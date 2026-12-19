/**
 * Build workspace/audio/timeline.draft.json, .md and .csv from:
 *   - workspace/story/scene-segmentation.draft.json
 *   - workspace/audio/silence-analysis.json
 *
 * This is an ESTIMATE, not a verified subtitle timeline. Paragraph boundaries
 * are allocated by English word count inside an assumed narration window and
 * snapped to detected silence pauses. Every cue is marked "needs-listening".
 *
 * Usage:
 *   node scripts/build-timeline-draft.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  AUDIO_DIR,
  STORY_DIR,
  ZH_READING_SPEED_HIGH,
  ZH_READING_SPEED_WARN,
  countChars,
  countReadingChars,
  countWords,
  csvEscape,
  escapeMarkdownCell,
  excerpt,
  formatTimecode,
  rankConfidence,
  readUtf8,
  relPath,
  segmentSentences,
  writeJson,
  writeText,
} from './lib/draft-utils.mjs';

const SEG_PATH = path.join(STORY_DIR, 'scene-segmentation.draft.json');
const SILENCE_PATH = path.join(AUDIO_DIR, 'silence-analysis.json');
const OUT_JSON = path.join(AUDIO_DIR, 'timeline.draft.json');
const OUT_MD = path.join(AUDIO_DIR, 'timeline.draft.md');
const OUT_CSV = path.join(AUDIO_DIR, 'timeline.draft.csv');

const TARGET_BEAT_WORDS = 18;
const MAX_BEAT_WORDS = 30;

// 繁中閱讀速度門檻（字元／秒）。字幕顯示時間僅有 cue 長度，譯文比英文長，
// 因此另外標記可能看不完的 cue。

const segmentation = JSON.parse(readUtf8(SEG_PATH));
const silence = JSON.parse(readUtf8(SILENCE_PATH));
const audio = silence.source;
const durationMs = audio.durationMs;

const units = [];
for (const scene of segmentation.scenes) {
  for (const unit of scene.units) {
    units.push({
      ...unit,
      sceneOrder: scene.order,
      sceneTitleZhTW: scene.titleZhTW,
    });
  }
}
units.sort((a, b) => a.globalOrder - b.globalOrder);

const totalWords = units.reduce((sum, unit) => sum + countWords(unit.textEn), 0);

function findIntroBoundary() {
  const candidates = silence.silenceIntervals.filter(
    (interval) =>
      interval.endMs >= 5_000 &&
      interval.endMs <= 20_000 &&
      interval.durationMs >= 1_000,
  );
  return candidates.sort((a, b) => b.durationMs - a.durationMs)[0] || null;
}

function findOutroBoundary() {
  const candidates = silence.silenceIntervals.filter(
    (interval) =>
      interval.startMs >= durationMs - 60_000 &&
      interval.endMs <= durationMs - 5_000 &&
      interval.durationMs >= 500,
  );
  return candidates.sort((a, b) => b.startMs - a.startMs)[0] || null;
}

const intro = findIntroBoundary();
const outro = findOutroBoundary();
const detectedNarrationStartMs = intro ? intro.endMs : 0;
const detectedNarrationEndMs = outro ? outro.startMs : Math.max(0, durationMs - 1_000);

// 使用者已於 2026-12-14 聽校確認：
//   1. 正文從第 11 秒左右開始
//   2. 正文在 16:12 左右結束
//   3. 旁白逐字朗讀英文全文，沒有刪節或額外口白
// 靜音偵測結果必須落在確認值附近，否則視為音訊或參數改變，停止產出。
const CONFIRMED_NARRATION = {
  startMs: 11_208,
  endMs: 972_150,
  toleranceMs: 500,
  confirmedBy: 'user-listening',
  confirmedOn: '2026-12-14',
};

if (Math.abs(detectedNarrationStartMs - CONFIRMED_NARRATION.startMs) > CONFIRMED_NARRATION.toleranceMs) {
  throw new Error(
    `Detected narration start ${detectedNarrationStartMs}ms differs from the confirmed ` +
      `${CONFIRMED_NARRATION.startMs}ms. Re-check the audio or silence settings.`,
  );
}
if (Math.abs(detectedNarrationEndMs - CONFIRMED_NARRATION.endMs) > CONFIRMED_NARRATION.toleranceMs) {
  throw new Error(
    `Detected narration end ${detectedNarrationEndMs}ms differs from the confirmed ` +
      `${CONFIRMED_NARRATION.endMs}ms. Re-check the audio or silence settings.`,
  );
}

const narrationStartMs = detectedNarrationStartMs;
const narrationEndMs = detectedNarrationEndMs;

if (narrationEndMs - narrationStartMs < 10_000) {
  throw new Error('Narration window is too short; check silence analysis settings.');
}

const spanMs = narrationEndMs - narrationStartMs;
const wordsPerMinute = totalWords / (spanMs / 60_000);

const pauses = silence.silenceIntervals
  .filter(
    (interval) =>
      interval.durationMs >= 350 &&
      interval.midMs > narrationStartMs + 500 &&
      interval.midMs < narrationEndMs - 500,
  )
  .sort((a, b) => a.midMs - b.midMs);

const usedPauseIndexes = new Set();

function nearestPause(candidates, expectedMs) {
  let best = null;
  for (const pause of candidates) {
    const distance = Math.abs(pause.midMs - expectedMs);
    if (!best || distance < best.distance) best = { pause, distance };
  }
  return best;
}

/**
 * Pick a pause for a paragraph/scene boundary. Prefer pauses >= 450ms so we
 * do not anchor to a tiny sentence gap. Tolerances are intentionally wide
 * because the narration pace is not constant.
 */
function pickBoundary(expectedMs, previousMs, toleranceMs) {
  const candidates = pauses.filter(
    (pause) =>
      pause.midMs > previousMs + 1_200 &&
      pause.midMs < narrationEndMs - 400 &&
      !usedPauseIndexes.has(pause.index),
  );
  const longPauses = candidates.filter((pause) => pause.durationMs >= 450);

  let picked = nearestPause(longPauses, expectedMs);
  if (!picked || picked.distance > toleranceMs) {
    const any = nearestPause(candidates, expectedMs);
    if (any && any.distance <= toleranceMs && (!picked || any.distance < picked.distance)) {
      picked = any;
    }
  }
  if (!picked || picked.distance > toleranceMs) return null;

  usedPauseIndexes.add(picked.pause.index);
  const confidence =
    picked.distance <= 2_000 && picked.pause.durationMs >= 450 ? 'high' : 'medium';
  return {
    timeMs: Math.round(picked.pause.midMs),
    confidence,
    source: 'silence-anchor',
    expectedMs: Math.round(expectedMs),
    deltaMs: Math.round(picked.pause.midMs - expectedMs),
    pauseDurationMs: picked.pause.durationMs,
    pauseIndex: picked.pause.index,
  };
}

const boundaries = [
  {
    timeMs: narrationStartMs,
    confidence: 'high',
    source: 'human-confirmed-intro',
    expectedMs: narrationStartMs,
    deltaMs: 0,
    pauseDurationMs: intro ? intro.durationMs : null,
    pauseIndex: intro ? intro.index : null,
    note: '使用者已聽校確認：正文從此處（00:11.208）開始，之前為書名／作者／引言／開場音樂。',
  },
];

let cumulativeWords = 0;
for (let i = 0; i < units.length - 1; i += 1) {
  const unit = units[i];
  const next = units[i + 1];
  cumulativeWords += countWords(unit.textEn);
  const expectedMs = narrationStartMs + (spanMs * cumulativeWords) / totalWords;
  const sceneBoundary = unit.sceneId !== next.sceneId;
  const toleranceMs = sceneBoundary ? 12_000 : 8_000;
  const previousMs = boundaries[boundaries.length - 1].timeMs;

  let picked = pickBoundary(expectedMs, previousMs, toleranceMs);
  if (!picked) {
    picked = {
      timeMs: Math.round(expectedMs),
      confidence: 'low',
      source: 'proportional-interpolation',
      expectedMs: Math.round(expectedMs),
      deltaMs: 0,
      pauseDurationMs: null,
      pauseIndex: null,
      note: '附近沒有可用的靜音切點，改用英文詞數比例估算。',
    };
  }
  const minTime = previousMs + 1_200;
  if (picked.timeMs < minTime) {
    picked = { ...picked, timeMs: minTime, source: 'proportional-interpolation', confidence: 'low' };
  }

  boundaries.push({
    ...picked,
    afterUnitId: unit.id,
    nextUnitId: next.id,
    sceneBoundary,
  });
}

boundaries.push({
  timeMs: narrationEndMs,
  confidence: 'high',
  source: 'human-confirmed-outro',
  expectedMs: narrationEndMs,
  deltaMs: 0,
  pauseDurationMs: outro ? outro.durationMs : null,
  pauseIndex: outro ? outro.index : null,
  note: '使用者已聽校確認：正文在此處（00:16:12.150）結束，之後為結尾音樂／名單／空白。',
});

// ---- User listening anchors: piecewise recalibration ---------------------
// workspace/audio/listening-sheet.csv is filled by the user while listening
// to the MP3: one row per unit start with the actual speech onset. When a
// sheet with actuals exists, unit boundaries move to those times (source
// 'user-listening-anchor') and cues inside each unit are re-allocated
// between neighbouring anchors. The first unit keeps the precisely
// confirmed intro boundary (11208 ms); the sheet value there is second
// precision. Internal cue times remain estimates until further listening.
const LISTENING_SHEET_PATH = path.join(AUDIO_DIR, 'listening-sheet.csv');
const appliedListeningAnchors = [];
const skippedListeningAnchors = [];

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const clean = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''));
      field = '';
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }
  return rows.filter((entry) => entry.some((cell) => String(cell).trim() !== ''));
}

function parseActualAnchorMs(row) {
  const msText = String(row.actualStartMs || '').trim();
  if (msText) {
    const value = Number(msText);
    if (Number.isFinite(value)) return Math.round(value);
  }
  const tc = String(row.actualStartTimecode || '').trim();
  if (!tc) return null;
  const parts = tc.split(':').map((part) => Number(part.replace(',', '.')));
  if (parts.some((value) => !Number.isFinite(value))) return null;
  if (parts.length === 3) return Math.round(((parts[0] * 60 + parts[1]) * 60 + parts[2]) * 1000);
  if (parts.length === 2) return Math.round((parts[0] * 60 + parts[1]) * 1000);
  if (parts.length === 1) return Math.round(parts[0] * 1000);
  return null;
}

if (fs.existsSync(LISTENING_SHEET_PATH)) {
  const sheetRows = parseCsvRows(readUtf8(LISTENING_SHEET_PATH));
  const [header, ...dataRows] = sheetRows;
  const records = dataRows.map((cells) =>
    Object.fromEntries(header.map((name, index) => [String(name).trim(), cells[index] || ''])),
  );

  let previousAnchorMs = boundaries[0].timeMs;
  for (const record of records) {
    if (record.anchorType !== 'unit-start') continue;
    const actualMs = parseActualAnchorMs(record);
    if (actualMs === null) {
      skippedListeningAnchors.push({ cueId: record.cueId, unitId: record.unitId, reason: 'no actual time filled' });
      continue;
    }
    const unitIndex = units.findIndex((unit) => unit.id === record.unitId);
    if (unitIndex < 0) {
      throw new Error(`Listening sheet references unknown unit: ${record.unitId}.`);
    }
    if (unitIndex === 0) {
      skippedListeningAnchors.push({
        cueId: record.cueId,
        unitId: record.unitId,
        actualMs,
        reason: 'kept human-confirmed intro boundary 11208 ms (sheet is second precision)',
      });
      continue;
    }
    if (actualMs <= previousAnchorMs + 1_200 || actualMs >= narrationEndMs - 1_200) {
      throw new Error(
        `Listening anchor for ${record.cueId} (${actualMs} ms) is not strictly inside the narration window / not monotonic.`,
      );
    }
    const boundary = boundaries[unitIndex];
    const estimatedMs = boundary.timeMs;
    boundary.timeMs = actualMs;
    boundary.confidence = 'high';
    boundary.source = 'user-listening-anchor';
    if (Number.isFinite(boundary.expectedMs)) {
      boundary.deltaMs = actualMs - boundary.expectedMs;
    }
    boundary.note = `使用者聽校錨點：${record.cueId} 實際起始 ${actualMs} ms（原估算 ${estimatedMs} ms）。`;
    appliedListeningAnchors.push({
      cueId: record.cueId,
      unitId: record.unitId,
      sceneId: record.sceneId,
      estimatedMs,
      actualMs,
      offsetMs: actualMs - estimatedMs,
    });
    previousAnchorMs = actualMs;
  }
}

function splitLongSentence(sentence, maxWords) {
  const chunks = sentence.split(/(?<=[;:,—])\s+/).filter(Boolean);
  if (chunks.length === 1) {
    const words = sentence.split(/\s+/);
    const pieces = [];
    for (let i = 0; i < words.length; i += maxWords) {
      pieces.push(words.slice(i, i + maxWords).join(' '));
    }
    return pieces;
  }
  const pieces = [];
  for (const chunk of chunks) {
    if (countWords(chunk) > maxWords) pieces.push(...splitLongSentence(chunk, maxWords));
    else pieces.push(chunk);
  }
  return pieces;
}

function splitIntoBeats(textEn) {
  const sentences = segmentSentences(textEn, 'en');
  const groups = [];
  let current = [];
  let currentWords = 0;

  const push = () => {
    if (current.length) {
      groups.push(current.join(' '));
      current = [];
      currentWords = 0;
    }
  };

  for (const sentence of sentences) {
    const pieces =
      countWords(sentence) > MAX_BEAT_WORDS
        ? splitLongSentence(sentence, MAX_BEAT_WORDS)
        : [sentence];
    for (const piece of pieces) {
      const words = countWords(piece);
      if (current.length && currentWords + words > MAX_BEAT_WORDS) push();
      current.push(piece);
      currentWords += words;
      if (currentWords >= TARGET_BEAT_WORDS) push();
    }
  }
  push();

  if (groups.length > 1 && countWords(groups[groups.length - 1]) < 8) {
    groups[groups.length - 2] = `${groups[groups.length - 2]} ${groups.pop()}`;
  }
  return groups;
}

function splitChineseClauses(sentence) {
  const pieces = sentence.split(/(?<=[，；：])/).filter(Boolean);
  return pieces.length > 1 ? pieces : [sentence];
}

function allocateChineseSlices(textZhTW, fractions) {
  const normalized = String(textZhTW).replace(/\s+/g, '');
  let sentences = segmentSentences(normalized, 'zh-TW');
  if (sentences.length < fractions.length) {
    sentences = sentences.flatMap((sentence) => splitChineseClauses(sentence));
  }
  if (!sentences.length) return fractions.map(() => '');

  const lengths = sentences.map((sentence) => countChars(sentence));
  const totalChars = lengths.reduce((sum, value) => sum + value, 0);
  const cumulative = [];
  let running = 0;
  for (const length of lengths) {
    running += length;
    cumulative.push(running);
  }

  const slices = [];
  let startIndex = 0;
  for (let i = 0; i < fractions.length; i += 1) {
    if (i === fractions.length - 1) {
      slices.push(sentences.slice(startIndex).join(''));
      break;
    }
    const remainingBeats = fractions.length - i - 1;
    const minIndex = startIndex + 1;
    const maxIndex = sentences.length - remainingBeats;
    const target = fractions[i] * totalChars;
    let endIndex = minIndex;
    let bestDistance = Infinity;
    for (let j = minIndex; j <= maxIndex; j += 1) {
      const distance = Math.abs(cumulative[j - 1] - target);
      if (distance < bestDistance) {
        bestDistance = distance;
        endIndex = j;
      }
    }
    slices.push(sentences.slice(startIndex, endIndex).join(''));
    startIndex = endIndex;
  }
  return slices;
}

function buildUnitBeats(unit) {
  if (unit.cueAlignment?.length) {
    return {
      beats: unit.cueAlignment.map((cue) => cue.textEn),
      zhSlices: unit.cueAlignment.map((cue) => cue.textZhTW),
      manual: true,
    };
  }

  if (!unit.zhBlocks?.length) {
    const beats = splitIntoBeats(unit.textEn);
    let cumulative = 0;
    const fractions = beats.map((beat) => {
      cumulative += countWords(beat);
      return cumulative / Math.max(1, countWords(unit.textEn));
    });
    return { beats, zhSlices: allocateChineseSlices(unit.textZhTW, fractions), manual: false };
  }

  const sentences = segmentSentences(unit.textEn, 'en');
  const zhTexts = unit.textZhTW.split(/\n{2,}/);
  const zhById = new Map(
    unit.sourceZhTW.map((source, index) => [source.paragraphId, zhTexts[index] || '']),
  );

  const beats = [];
  const zhSlices = [];
  for (const block of unit.zhBlocks) {
    const blockSentences = sentences.slice(
      block.enSentenceStart - 1,
      block.enSentenceEnd,
    );
    const blockBeats = splitIntoBeats(blockSentences.join(' '));
    const blockWords = blockBeats.reduce((sum, beat) => sum + countWords(beat), 0);
    let cumulative = 0;
    const fractions = blockBeats.map((beat) => {
      cumulative += countWords(beat);
      return cumulative / Math.max(1, blockWords);
    });
    const blockZhText = block.zh.map((paragraphId) => zhById.get(paragraphId) || '').join('');
    const blockSlices = allocateChineseSlices(blockZhText, fractions);
    beats.push(...blockBeats);
    zhSlices.push(...blockSlices);
  }
  return { beats, zhSlices, manual: false };
}

function snapInternal(expectedMs, previousMs, unitEndMs, toleranceMs) {
  const candidates = pauses.filter(
    (pause) =>
      pause.midMs > previousMs + 700 &&
      pause.midMs < unitEndMs - 700 &&
      !usedPauseIndexes.has(pause.index),
  );
  const longPauses = candidates.filter((pause) => pause.durationMs >= 400);
  let picked = nearestPause(longPauses, expectedMs);
  if (!picked || picked.distance > toleranceMs) {
    const any = nearestPause(candidates, expectedMs);
    if (any && any.distance <= toleranceMs && (!picked || any.distance < picked.distance)) {
      picked = any;
    }
  }
  if (!picked || picked.distance > toleranceMs) return null;

  usedPauseIndexes.add(picked.pause.index);
  return {
    timeMs: Math.round(picked.pause.midMs),
    confidence: picked.distance <= 1_200 ? 'high' : 'medium',
    source: 'silence-anchor',
    expectedMs: Math.round(expectedMs),
    deltaMs: Math.round(picked.pause.midMs - expectedMs),
    pauseDurationMs: picked.pause.durationMs,
    pauseIndex: picked.pause.index,
  };
}

function combineTimingSource(start, end) {
  if (start.source === 'silence-anchor' && end.source === 'silence-anchor') {
    return 'silence-anchored';
  }
  if (start.source === 'silence-anchor' || end.source === 'silence-anchor') {
    return 'mixed';
  }
  return 'proportional-interpolation';
}

const scenes = [];
const allCues = [];

for (let unitIndex = 0; unitIndex < units.length; unitIndex += 1) {
  const unit = units[unitIndex];
  const startBoundary = boundaries[unitIndex];
  const endBoundary = boundaries[unitIndex + 1];
  const unitStartMs = startBoundary.timeMs;
  const unitEndMs = endBoundary.timeMs;
  const unitDurationMs = unitEndMs - unitStartMs;
  const unitWords = countWords(unit.textEn);
  const { beats, zhSlices, manual } = buildUnitBeats(unit);

  const cueBoundaries = [
    { ...startBoundary, timeMs: unitStartMs, kind: 'unit-start' },
  ];
  let beatWordsSoFar = 0;
  for (let i = 0; i < beats.length - 1; i += 1) {
    beatWordsSoFar += countWords(beats[i]);
    const expectedMs =
      unitStartMs + (unitDurationMs * beatWordsSoFar) / Math.max(1, unitWords);
    const previousMs = cueBoundaries[cueBoundaries.length - 1].timeMs;
    const toleranceMs = Math.min(3_000, Math.max(800, unitDurationMs * 0.15));
    const snapped = snapInternal(expectedMs, previousMs, unitEndMs, toleranceMs);
    const boundary = snapped || {
      timeMs: Math.round(expectedMs),
      confidence: 'low',
      source: 'proportional-interpolation',
      expectedMs: Math.round(expectedMs),
      deltaMs: 0,
      pauseDurationMs: null,
      pauseIndex: null,
    };
    const minTime = previousMs + 800;
    if (boundary.timeMs < minTime) {
      boundary.timeMs = minTime;
      boundary.confidence = 'low';
      boundary.source = 'proportional-interpolation';
    }
    cueBoundaries.push({ ...boundary, kind: 'beat' });
  }
  cueBoundaries.push({ ...endBoundary, timeMs: unitEndMs, kind: 'unit-end' });

  const cues = [];
  for (let i = 0; i < beats.length; i += 1) {
    const start = cueBoundaries[i];
    const end = cueBoundaries[i + 1];
    const confidence = rankConfidence([start.confidence, end.confidence]);
    const zhEstimated = !manual && (beats.length > 1 || unit.zhAlignment !== 'one-to-one');
    const durationMs = Math.round(end.timeMs - start.timeMs);
    const zhReadingChars = countReadingChars(zhSlices[i] || '');
    const readingSpeedCharsPerSec =
      durationMs > 0 ? Number((zhReadingChars / (durationMs / 1000)).toFixed(1)) : null;
    const readingSpeedFlag =
      readingSpeedCharsPerSec === null
        ? null
        : readingSpeedCharsPerSec >= ZH_READING_SPEED_HIGH
          ? 'reading-speed-high'
          : readingSpeedCharsPerSec >= ZH_READING_SPEED_WARN
            ? 'reading-speed-warn'
            : null;
    const cue = {
      id: `${unit.id}-cue-${String(i + 1).padStart(2, '0')}`,
      unitId: unit.id,
      sceneId: unit.sceneId,
      sceneOrder: unit.sceneOrder,
      order: i + 1,
      startMs: Math.round(start.timeMs),
      endMs: Math.round(end.timeMs),
      durationMs,
      textEn: beats[i],
      textZhTW: zhSlices[i] || '',
      zhAlignment: manual ? 'manual-aligned' : zhEstimated ? 'estimated-proportional' : 'direct',
      zhReviewRequired: manual ? false : zhEstimated,
      zhReadingChars,
      readingSpeedCharsPerSec,
      readingSpeedFlag,
      timingSource: combineTimingSource(start, end),
      timingConfidence: confidence,
      reviewStatus: 'needs-listening',
      reviewFlags: [
        ...new Set([
          ...(unit.reviewFlags || []),
          'timing-estimate',
          ...(readingSpeedFlag ? [readingSpeedFlag] : []),
        ]),
      ].sort(),
      notes: [
        '時間為估算值，需以實際播放聽校。',
        ...(manual
          ? ['繁中字幕切分為人工對位（cue-alignment.json），仍需確認顯示長度與斷句節奏。']
          : zhEstimated
            ? ['繁中字幕切分依字數比例估算，需人工校對。']
            : []),
        ...(readingSpeedFlag === 'reading-speed-high'
          ? [
              `繁中閱讀速度約 ${readingSpeedCharsPerSec} 字／秒，超過 ${ZH_READING_SPEED_HIGH} 字／秒上限，字幕可能看不完。`,
            ]
          : readingSpeedFlag === 'reading-speed-warn'
            ? [
                `繁中閱讀速度約 ${readingSpeedCharsPerSec} 字／秒，高於建議的 ${ZH_READING_SPEED_WARN} 字／秒，建議縮短或延長顯示。`,
              ]
            : []),
      ],
    };
    cues.push(cue);
    allCues.push(cue);
  }

  const existingScene = scenes.find((scene) => scene.id === unit.sceneId);
  if (!existingScene) {
    scenes.push({
      id: unit.sceneId,
      order: unit.sceneOrder,
      titleZhTW: unit.sceneTitleZhTW,
      startMs: cues[0].startMs,
      endMs: cues[cues.length - 1].endMs,
      durationMs: cues[cues.length - 1].endMs - cues[0].startMs,
      cueCount: cues.length,
      startBoundaryConfidence: startBoundary.confidence,
      endBoundaryConfidence: endBoundary.confidence,
      timingConfidence: 'high',
      cueConfidenceMin: 'high',
      lowCueCount: 0,
      reviewStatus: 'needs-listening',
      reviewFlags: [],
      cues,
    });
  } else {
    existingScene.endMs = cues[cues.length - 1].endMs;
    existingScene.durationMs = existingScene.endMs - existingScene.startMs;
    existingScene.cueCount += cues.length;
    existingScene.endBoundaryConfidence = endBoundary.confidence;
    existingScene.cues.push(...cues);
  }
}

// ---- Display-time extension: borrow the following pause ------------------
// User-confirmed rules: keep every Traditional Chinese onomatopoeia (e.g.
// 「砰砰」) and dramatic expansion verbatim; never shorten the translation.
// When a cue is too dense to read, extend its display endMs and shift the
// next cue's startMs by the same amount, keeping cues contiguous.
const DISPLAY_TARGET_CPS = 9;
const DISPLAY_GUARD_MS = 50;
const DISPLAY_MIN_NEXT_MS = 1_000;
const BORROW_PAUSE_UNITS = [
  'scene-03-line-002',
  'scene-04-line-002',
  'scene-07-line-001',
];

const unitIndexById = new Map(units.map((unit, index) => [unit.id, index]));
const flatCues = scenes.flatMap((scene) => scene.cues);

function refreshCueDerived(cue) {
  cue.durationMs = cue.endMs - cue.startMs;
  cue.readingSpeedCharsPerSec =
    cue.durationMs > 0
      ? Number((cue.zhReadingChars / (cue.durationMs / 1000)).toFixed(1))
      : null;
  cue.readingSpeedFlag =
    cue.readingSpeedCharsPerSec === null
      ? null
      : cue.readingSpeedCharsPerSec >= ZH_READING_SPEED_HIGH
        ? 'reading-speed-high'
        : cue.readingSpeedCharsPerSec >= ZH_READING_SPEED_WARN
          ? 'reading-speed-warn'
          : null;
  cue.reviewFlags = [
    ...new Set([
      ...cue.reviewFlags.filter((flag) => !flag.startsWith('reading-speed-')),
      ...(cue.readingSpeedFlag ? [cue.readingSpeedFlag] : []),
    ]),
  ].sort();
}

function extendCueDisplay(cue, extensionMs, reason) {
  const index = flatCues.indexOf(cue);
  const next = flatCues[index + 1];
  if (!next || !(extensionMs > 0)) return 0;
  const applied = Math.min(extensionMs, next.durationMs - DISPLAY_MIN_NEXT_MS);
  if (applied <= 0) return 0;

  cue.endMs += applied;
  next.startMs += applied;
  refreshCueDerived(cue);
  refreshCueDerived(next);

  if (next.order === 1) {
    const boundaryIndex = unitIndexById.get(next.unitId);
    if (boundaryIndex !== undefined) {
      const boundary = boundaries[boundaryIndex];
      boundary.timeMs = next.startMs;
      if (Number.isFinite(boundary.expectedMs)) {
        boundary.deltaMs = boundary.timeMs - boundary.expectedMs;
      }
    }
  }

  cue.reviewFlags = [...new Set([...cue.reviewFlags, 'display-time-extended'])].sort();
  cue.notes.push(
    `顯示時間自動延長 ${applied} ms（${reason}）；繁中文字未更動，保留擬聲詞與戲劇化補語。`,
  );
  return applied;
}

for (const cue of [...flatCues]) {
  if (!cue.readingSpeedFlag) continue;
  const targetMs = Math.ceil((cue.zhReadingChars / DISPLAY_TARGET_CPS) * 1000);
  extendCueDisplay(
    cue,
    targetMs - cue.durationMs,
    '借用後續空白間隔，降低繁中閱讀速度至 9 字／秒以下',
  );
}

for (const unitId of BORROW_PAUSE_UNITS) {
  const unitCues = flatCues.filter((cue) => cue.unitId === unitId);
  const last = unitCues[unitCues.length - 1];
  if (!last) continue;
  const pause = (silence.silenceIntervals || []).find(
    (interval) => last.endMs >= interval.startMs && last.endMs <= interval.endMs,
  );
  if (!pause) continue;
  extendCueDisplay(
    last,
    pause.endMs - last.endMs - DISPLAY_GUARD_MS,
    `邊界誤差較大（${unitId}），借用停頓後段至靜音結束前並保留 ${DISPLAY_GUARD_MS} ms 緩衝`,
  );
}

for (const scene of scenes) {
  scene.startMs = scene.cues[0].startMs;
  scene.endMs = scene.cues[scene.cues.length - 1].endMs;
  scene.durationMs = scene.endMs - scene.startMs;
}

for (const scene of scenes) {
  scene.timingConfidence = rankConfidence([
    scene.startBoundaryConfidence,
    scene.endBoundaryConfidence,
  ]);
  scene.cueConfidenceMin = rankConfidence(
    scene.cues.map((cue) => cue.timingConfidence),
  );
  scene.lowCueCount = scene.cues.filter(
    (cue) => cue.timingConfidence === 'low',
  ).length;
  scene.reviewFlags = [
    ...new Set(scene.cues.flatMap((cue) => cue.reviewFlags)),
  ].sort();
}

const lowConfidenceUnits = units
  .map((unit, index) => {
    const start = boundaries[index];
    const end = boundaries[index + 1];
    return {
      unitId: unit.id,
      sceneId: unit.sceneId,
      startMs: start.timeMs,
      endMs: end.timeMs,
      confidence: rankConfidence([start.confidence, end.confidence]),
      startSource: start.source,
      endSource: end.source,
      startDeltaMs: start.deltaMs,
      endDeltaMs: end.deltaMs,
      startPauseMs: start.pauseDurationMs,
      endPauseMs: end.pauseDurationMs,
    };
  })
  .filter((unit) => unit.confidence !== 'high');

const output = {
  schemaVersion: '1.0.0-draft',
  status: 'draft-needs-listening',
  generatedBy: 'scripts/build-timeline-draft.mjs',
  sourceSegmentation: relPath(SEG_PATH),
  sourceSilenceAnalysis: relPath(SILENCE_PATH),
  audio,
  timingModel: {
    method:
      '以英文詞數比例配置旁白時間；段落邊界優先吸附鄰近的靜音區間中點，字幕 cue 再於段落內依詞數插值並嘗試吸附。4 個一對多 line 改用人工 cue 對位。',
    narrationWindow: {
      startMs: narrationStartMs,
      endMs: narrationEndMs,
      startTimecode: formatTimecode(narrationStartMs, { hours: true }),
      endTimecode: formatTimecode(narrationEndMs, { hours: true }),
      spanMs,
      startSource: 'human-confirmed',
      endSource: 'human-confirmed',
      confirmedBy: CONFIRMED_NARRATION.confirmedBy,
      confirmedOn: CONFIRMED_NARRATION.confirmedOn,
    },
    intro: {
      startMs: 0,
      endMs: narrationStartMs,
      durationMs: narrationStartMs,
      note: '書名／作者／引言／開場音樂；使用者已聽校確認正文從 00:11.208 開始。',
    },
    outro: {
      startMs: narrationEndMs,
      endMs: durationMs,
      durationMs: durationMs - narrationEndMs,
      note: '結尾音樂／名單／空白；使用者已聽校確認正文在 00:16:12.150 結束。',
    },
    totalWords,
    wordsPerMinute: Number(wordsPerMinute.toFixed(1)),
    targetBeatWords: TARGET_BEAT_WORDS,
    maxBeatWords: MAX_BEAT_WORDS,
    snapTolerance: {
      paragraphMs: 8_000,
      sceneBoundaryMs: 12_000,
      internalCueMs: 3_000,
    },
    assumptions: [
      '正文旁白區間 00:11.208–00:16:12.150 已由使用者聽校確認，不再是推測值。',
      '使用者確認旁白逐字朗讀英文全文，沒有刪節、合併或額外口白。',
      '繁中字幕保留全部擬聲詞（如「砰砰」）與戲劇化補語，不精簡化、不改寫。',
      '閱讀速度過快的 cue 自動延長顯示 endMs（同步後移下一 cue 的 startMs，借用後續停頓／間隔），繁中文字不變。',
      '誤差較大的邊界（scene-03-line-002、scene-04-line-002、scene-07-line-001）僅小幅借用停頓後段，仍需人工聽校。',
      `使用者聽校錨點已套用 ${appliedListeningAnchors.length} 個 unit 起點（listening-sheet.csv，秒精度）；錨點之間的 cue 仍為段內估算。`,
      '語速在整段音訊中大致穩定；實際朗讀仍有快慢變化，cue 時間仍需聽校。',
      '靜音偵測可能漏掉被背景音樂或音效蓋住的停頓。',
    ],
    confidenceDefinitions: {
      high: '邊界吸附到明顯靜音且距離估算點在 2 秒內，或邊界已由人工聽校確認。',
      medium: '邊界吸附到靜音，但距離估算點較遠或停頓較短。',
      low: '沒有可靠靜音可吸附，使用比例插值。',
    },
  },
  scenes,
  lowConfidenceUnits,
  manualChineseAlignment: units
    .filter((unit) => unit.cueAlignment?.length)
    .map((unit) => ({
      unitId: unit.id,
      enParagraph: unit.sourceEn.paragraphId,
      zhParagraphs: unit.sourceZhTW.map((source) => source.paragraphId),
      cueCount: unit.cueAlignment.length,
      status: 'manual-aligned-needs-listening',
      note: '已逐 cue 人工對位；繁中文字可完整重建，時間與顯示長度仍需聽校。',
    })),
  listeningAnchors: {
    source: fs.existsSync(LISTENING_SHEET_PATH) ? relPath(LISTENING_SHEET_PATH) : null,
    applied: appliedListeningAnchors,
    skipped: skippedListeningAnchors,
    note: 'unit 邊界已改用使用者聽校錨點（actualStartMs 或 actualStartTimecode，秒精度）；unit 內 cue 仍依詞數比例與靜音吸附，屬段內估算。顯示延長可能使個別錨點邊界後移不到 1 秒。',
  },
  readability: {
    metric: 'zhReadingChars / cue 秒數（只計文字與數字，不含標點與空白）',
    warnCharsPerSec: ZH_READING_SPEED_WARN,
    highCharsPerSec: ZH_READING_SPEED_HIGH,
    cueCount: allCues.length,
    warnCueCount: allCues.filter((cue) => cue.readingSpeedFlag).length,
    highCueCount: allCues.filter((cue) => cue.readingSpeedFlag === 'reading-speed-high')
      .length,
    warnings: allCues
      .filter((cue) => cue.readingSpeedFlag)
      .map((cue) => ({
        cueId: cue.id,
        sceneId: cue.sceneId,
        durationMs: cue.durationMs,
        zhReadingChars: cue.zhReadingChars,
        readingSpeedCharsPerSec: cue.readingSpeedCharsPerSec,
        readingSpeedFlag: cue.readingSpeedFlag,
        textZhTW: cue.textZhTW,
      })),
  },
  reviewChecklist: [
    '逐一聽校 lowConfidenceUnits 列出的段落邊界，特別是 delta 較大的段落。',
    '確認 8 個場景的 startMs/endMs 是否符合遊戲節奏。',
    '抽查 scene-04（凝視與心跳）與 scene-08（崩潰招供）的字幕 cue 是否落在正確句子上。',
    '檢查 4 個人工對位 line 的繁中字幕顯示長度：scene-02-line-001、scene-04-line-001、scene-05-line-001、scene-08-line-001。',
    '確認其餘 14 個 line 由字數比例估算的繁中切分點是否需要微調。',
    `處理 ${allCues.filter((cue) => cue.readingSpeedFlag).length} 個繁中閱讀速度偏高的 cue（見 7.1；優先處理 reading-speed-high）。`,
    '確認最後一句「it is the beating of his hideous heart!」與 outro 的銜接。',
    '確認背景音樂或音效是否會蓋住旁白停頓，導致靜音切點不可靠。',
  ],
  handoff: {
    forCodex: [
      'scenes[].cues[] 可直接作為字幕與播放時間軸；所有 cue 都標記 needs-listening。',
      '請保留 timingConfidence 與 reviewStatus，讓 QA 能優先檢查 low 的 cue。',
      'cue.textZhTW 是繁中字幕草案；zhAlignment=manual-aligned 代表已人工對位，estimated-proportional 代表切分點仍待校對。',
      'cue.readingSpeedFlag 標記繁中可能看不完的 cue（reading-speed-warn / reading-speed-high）；詳細清單見 readability.warnings。',
      '音訊播放器請以 MP3 的實際時間為準；本檔的毫秒值只是草案。',
    ],
    forAntigravity: [
      '請以 timeline.draft.csv 搭配音訊播放，抽查 cue 與字幕是否同步。',
      '優先檢查 scene-04 與 scene-08 的長句與快速對話。',
      'readingSpeedFlag 非空的 cue 已在建置時自動延長顯示時間；若仍有警示，再縮短繁中字幕或拆 cue。',
    ],
  },
};

const md = [];
md.push('# 音訊／字幕時間軸草案：The Tell-Tale Heart');
md.push('');
md.push(
  `> 狀態：**draft-needs-listening**（unit 邊界已套用 ${appliedListeningAnchors.length} 個使用者聽校錨點，unit 內 cue 時間仍為估算值）`,
);
md.push('> 產生指令：`node scripts/build-timeline-draft.mjs`');
md.push('> 原始 MP3 唯讀，未切割、未修改。');
md.push('');
md.push('## 1. 音訊來源');
md.push('');
md.push('| 項目 | 值 |');
md.push('|---|---|');
md.push(`| 檔案 | \`${audio.path}\` |`);
md.push(`| 長度 | ${audio.durationTimecode}（${audio.durationMs} ms） |`);
md.push(`| 格式 | ${audio.codec}, ${audio.sampleRate} Hz, ${audio.channels} ch, ${audio.bitRate} bps |`);
md.push(`| SHA-256 | \`${audio.sha256}\` |`);
md.push('');
md.push('## 2. 時間軸模型');
md.push('');
md.push(`- 假設正文旁白區間：${formatTimecode(narrationStartMs, { hours: true })}–${formatTimecode(narrationEndMs, { hours: true })}（${(spanMs / 1000).toFixed(1)} 秒）`);
md.push(`- 英文正文詞數：${totalWords}`);
md.push(`- 估算語速：${wordsPerMinute.toFixed(1)} words/min`);
md.push(`- 段落邊界：以詞數比例估算，吸附到鄰近靜音；容許誤差 ${8_000} ms，場景邊界 ${12_000} ms`);
md.push(`- 字幕 cue：以每 ${TARGET_BEAT_WORDS} 詞為目標切分，最長 ${MAX_BEAT_WORDS} 詞；cue 邊界再嘗試吸附靜音`);
md.push('- 4 個一對多 line 使用人工 cue 對位，其餘 line 才用自動切分。');
md.push(`- 開頭（已聽校確認）：00:00–${formatTimecode(narrationStartMs, { hours: true })} 為書名／作者／引言／音樂`);
md.push(`- 結尾（已聽校確認）：${formatTimecode(narrationEndMs, { hours: true })}–${formatTimecode(durationMs, { hours: true })} 為音樂／名單／空白`);
md.push('');
md.push('### 時間仍然只是草案的原因');
md.push('');
for (const assumption of output.timingModel.assumptions) md.push(`- ${assumption}`);
md.push('');
md.push('## 3. 場景時間表');
md.push('');
md.push('| # | sceneId | 場景 | 開始 | 結束 | 長度 | cue 數 | 邊界信心 | cue 最低 | low cue 數 |');
md.push('|---|---|---|---|---|---:|---:|---|---|---:|');
for (const scene of scenes) {
  md.push(
    `| ${scene.order} | \`${scene.id}\` | ${escapeMarkdownCell(scene.titleZhTW)} | ` +
      `${formatTimecode(scene.startMs, { hours: true })} | ${formatTimecode(scene.endMs, { hours: true })} | ` +
      `${(scene.durationMs / 1000).toFixed(1)}s | ${scene.cueCount} | ${scene.timingConfidence} | ` +
      `${scene.cueConfidenceMin} | ${scene.lowCueCount} |`,
  );
}
md.push('');
md.push('## 4. 段落（line）時間表');
md.push('');
md.push('| lineId | 場景 | 開始 | 結束 | 信心 | 開始來源 | 結束來源 | 開始誤差 | 結束誤差 |');
md.push('|---|---|---|---|---|---|---:|---:|');
for (let i = 0; i < units.length; i += 1) {
  const unit = units[i];
  const start = boundaries[i];
  const end = boundaries[i + 1];
  md.push(
    `| \`${unit.id}\` | ${escapeMarkdownCell(unit.sceneTitleZhTW)} | ` +
      `${formatTimecode(start.timeMs, { hours: true })} | ${formatTimecode(end.timeMs, { hours: true })} | ` +
      `${rankConfidence([start.confidence, end.confidence])} | ${start.source} | ${end.source} | ` +
      `${start.deltaMs >= 0 ? '+' : ''}${start.deltaMs} ms | ${end.deltaMs >= 0 ? '+' : ''}${end.deltaMs} ms |`,
  );
}
md.push('');
md.push('## 5. 低信心段落（優先聽校）');
md.push('');
if (!lowConfidenceUnits.length) {
  md.push('目前沒有低信心段落。');
} else {
  md.push('| lineId | 場景 | 開始 | 結束 | 信心 | 開始來源 | 結束來源 |');
  md.push('|---|---|---|---|---|---|---|');
  for (const entry of lowConfidenceUnits) {
    md.push(
      `| \`${entry.unitId}\` | ${escapeMarkdownCell(entry.sceneId)} | ` +
        `${formatTimecode(entry.startMs, { hours: true })} | ${formatTimecode(entry.endMs, { hours: true })} | ` +
        `${entry.confidence} | ${entry.startSource} | ${entry.endSource} |`,
    );
  }
}
md.push('');
md.push('## 6. 字幕 cue 範例（前 5 個）');
md.push('');
md.push('| cueId | 開始 | 結束 | 信心 | 英文 | 繁中 |');
md.push('|---|---|---|---|---|---|');
for (const cue of allCues.slice(0, 5)) {
  md.push(
    `| \`${cue.id}\` | ${formatTimecode(cue.startMs, { hours: true })} | ${formatTimecode(cue.endMs, { hours: true })} | ` +
      `${cue.timingConfidence} | ${escapeMarkdownCell(excerpt(cue.textEn, 54))} | ` +
      `${escapeMarkdownCell(excerpt(cue.textZhTW, 30))} |`,
  );
}
md.push('');
md.push(`完整 ${allCues.length} 個 cue 見 \`workspace/audio/timeline.draft.json\` 與 \`workspace/audio/timeline.draft.csv\`。`);
md.push('');
md.push('## 7. 繁中字幕對位狀態');
md.push('');
md.push('4 個「英文一段 → 繁中多段」line 已逐 cue 人工對位（`workspace/story/cue-alignment.json`）；繁中文字可完整重建，時間與顯示長度仍需聽校。');
md.push('');
md.push('| lineId | 英文段落 | 繁中段落 | cue 數 | 狀態 |');
md.push('|---|---|---|---:|---|');
for (const entry of output.manualChineseAlignment) {
  md.push(
    `| \`${entry.unitId}\` | ${entry.enParagraph} | ${entry.zhParagraphs.join(', ')} | ` +
      `${entry.cueCount} | ${entry.status} |`,
  );
}
md.push('');
md.push('### 7.1 繁中閱讀速度警示');
md.push('');
md.push(
  `以「非標點字元數 ÷ cue 秒數」估算；≥ ${ZH_READING_SPEED_WARN} 字／秒標記 \`reading-speed-warn\`，` +
    `≥ ${ZH_READING_SPEED_HIGH} 字／秒標記 \`reading-speed-high\`。繁中譯文通常比英文長，這是顯示可讀性的風險，不是時間軸誤差。`,
);
md.push('');
md.push(
  `- 有警示的 cue：${output.readability.warnCueCount} / ${output.readability.cueCount}（其中 high：${output.readability.highCueCount}）`,
);
md.push('');
if (!output.readability.warnings.length) {
  md.push('目前沒有 cue 超過閱讀速度門檻。');
} else {
  md.push('| cueId | 場景 | 長度 | 繁中字數 | 字／秒 | 等級 | 繁中（節錄） |');
  md.push('|---|---|---:|---:|---:|---|---|');
  const flagged = [...output.readability.warnings].sort(
    (a, b) => b.readingSpeedCharsPerSec - a.readingSpeedCharsPerSec,
  );
  for (const warning of flagged) {
    md.push(
      `| \`${warning.cueId}\` | ${escapeMarkdownCell(warning.sceneId)} | ` +
        `${(warning.durationMs / 1000).toFixed(1)}s | ${warning.zhReadingChars} | ` +
        `${warning.readingSpeedCharsPerSec} | ${warning.readingSpeedFlag} | ` +
        `${escapeMarkdownCell(excerpt(warning.textZhTW, 24))} |`,
    );
  }
}
md.push('');
md.push('建置時已自動處理：閱讀速度過快的 cue 會延長顯示 endMs 並同步後移下一 cue 的 startMs（借用後續停頓／間隔，目標 9 字／秒以下），繁中文字不精簡；誤差較大的邊界僅借用停頓後段。仍有警示的 cue 見下表。');
md.push('');
md.push('## 8. 需要人工聽校 / 確認');
md.push('');
for (const item of output.reviewChecklist) md.push(`- [ ] ${item}`);
md.push('');
md.push('## 9. 信心定義');
md.push('');
for (const [level, definition] of Object.entries(output.timingModel.confidenceDefinitions)) {
  md.push(`- **${level}**：${definition}`);
}
md.push('');
md.push('## 10. 交接');
md.push('');
md.push('### 給 Codex');
for (const item of output.handoff.forCodex) md.push(`- ${item}`);
md.push('');
md.push('### 給 Antigravity');
for (const item of output.handoff.forAntigravity) md.push(`- ${item}`);
md.push('');
md.push('### 重新產生');
md.push('');
md.push('```powershell');
md.push('node scripts/analyze-audio-silence.mjs');
md.push('node scripts/build-story-data.mjs');
md.push('node scripts/build-timeline-draft.mjs');
md.push('node scripts/validate-story-data.mjs');
md.push('```');
md.push('');

writeJson(OUT_JSON, output);
writeText(OUT_MD, md.join('\n'));

const csvRows = [
  [
    'sceneId',
    'sceneOrder',
    'cueId',
    'unitId',
    'startMs',
    'endMs',
    'durationMs',
    'startTimecode',
    'endTimecode',
    'timingConfidence',
    'timingSource',
    'zhAlignment',
    'reviewStatus',
    'reviewFlags',
    'zhReadingChars',
    'readingSpeedCharsPerSec',
    'readingSpeedFlag',
    'textEn',
    'textZhTW',
  ],
  ...allCues.map((cue) => [
    cue.sceneId,
    cue.sceneOrder,
    cue.id,
    cue.unitId,
    cue.startMs,
    cue.endMs,
    cue.durationMs,
    formatTimecode(cue.startMs, { hours: true }),
    formatTimecode(cue.endMs, { hours: true }),
    cue.timingConfidence,
    cue.timingSource,
    cue.zhAlignment,
    cue.reviewStatus,
    cue.reviewFlags.join('|'),
    cue.zhReadingChars,
    cue.readingSpeedCharsPerSec,
    cue.readingSpeedFlag || '',
    cue.textEn,
    cue.textZhTW,
  ]),
];
const csv = `\uFEFF${csvRows.map((row) => row.map(csvEscape).join(',')).join('\r\n')}\r\n`;
writeText(OUT_CSV, csv);

console.log(`Wrote ${relPath(OUT_JSON)}`);
console.log(`Wrote ${relPath(OUT_MD)}`);
console.log(`Wrote ${relPath(OUT_CSV)}`);
console.log(
  `Narration window ${formatTimecode(narrationStartMs, { hours: true })}–` +
    `${formatTimecode(narrationEndMs, { hours: true })}, ${totalWords} words, ` +
    `${wordsPerMinute.toFixed(1)} wpm.`,
);
console.log(`Scenes=${scenes.length}, cues=${allCues.length}, low-confidence units=${lowConfidenceUnits.length}.`);
console.log(
  `Chinese reading-speed flags: ${output.readability.warnCueCount} ` +
    `(high=${output.readability.highCueCount}) out of ${allCues.length} cues.`,
);
