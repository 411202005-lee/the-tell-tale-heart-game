/**
 * Validate the draft story segmentation and timeline against the read-only
 * raw texts / MP3 metadata.
 *
 * Usage:
 *   node scripts/validate-story-data.mjs
 *
 * Exit code 1 means a hard error (IDs, coverage, text mismatch, broken time
 * ranges). Warnings are printed but do not fail the build.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  AUDIO_DIR,
  RAW_EN_PATH,
  RAW_MP3_PATH,
  RAW_ZH_PATH,
  STORY_DIR,
  ZH_READING_SPEED_HIGH,
  ZH_READING_SPEED_WARN,
  countReadingChars,
  countWords,
  normalizeText,
  readStoryParagraphs,
  readUtf8,
  relPath,
  sha256File,
} from './lib/draft-utils.mjs';

const SEG_PATH = path.join(STORY_DIR, 'scene-segmentation.draft.json');
const TIMELINE_PATH = path.join(AUDIO_DIR, 'timeline.draft.json');

const errors = [];
const warnings = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};
const warn = (condition, message) => {
  if (condition) warnings.push(message);
};

if (!fs.existsSync(SEG_PATH)) errors.push(`Missing ${relPath(SEG_PATH)}; run build-story-data.mjs first.`);
if (!fs.existsSync(TIMELINE_PATH)) {
  errors.push(`Missing ${relPath(TIMELINE_PATH)}; run build-timeline-draft.mjs first.`);
}
if (errors.length) {
  for (const error of errors) console.error(`ERROR ${error}`);
  process.exitCode = 1;
} else {
  const segmentation = JSON.parse(readUtf8(SEG_PATH));
  const timeline = JSON.parse(readUtf8(TIMELINE_PATH));
  const enParagraphs = readStoryParagraphs(RAW_EN_PATH, 'EN', 18);
  const zhParagraphs = readStoryParagraphs(RAW_ZH_PATH, 'ZH', 24);

  // ---- Source integrity -------------------------------------------------
  check(
    segmentation.sources.textEn.sha256 === sha256File(RAW_EN_PATH),
    'English source hash does not match the current raw text.',
  );
  check(
    segmentation.sources.textZhTW.sha256 === sha256File(RAW_ZH_PATH),
    'Chinese source hash does not match the current raw text.',
  );
  check(
    segmentation.sources.audio.sha256 === sha256File(RAW_MP3_PATH),
    'MP3 source hash does not match the current raw audio.',
  );

  // ---- Segmentation -----------------------------------------------------
  const scenes = segmentation.scenes || [];
  const units = scenes.flatMap((scene) => scene.units || []);
  check(scenes.length === 8, `Expected 8 scenes, found ${scenes.length}.`);
  check(units.length === 18, `Expected 18 units, found ${units.length}.`);

  const sceneIds = new Set();
  const unitIds = new Set();
  const enUsed = new Map();
  const zhUsed = new Map();
  const enById = new Map(enParagraphs.map((paragraph) => [paragraph.id, paragraph]));
  const zhById = new Map(zhParagraphs.map((paragraph) => [paragraph.id, paragraph]));

  for (const scene of scenes) {
    check(!sceneIds.has(scene.id), `Duplicate scene id: ${scene.id}.`);
    sceneIds.add(scene.id);
    check(scene.order > 0, `Scene ${scene.id} has invalid order.`);
    check(Array.isArray(scene.units) && scene.units.length > 0, `Scene ${scene.id} has no units.`);

    let previousOrder = 0;
    for (const unit of scene.units) {
      check(!unitIds.has(unit.id), `Duplicate unit id: ${unit.id}.`);
      unitIds.add(unit.id);
      check(unit.sceneId === scene.id, `Unit ${unit.id} has mismatched sceneId.`);
      check(unit.order > previousOrder, `Unit ${unit.id} order is not increasing.`);
      previousOrder = unit.order;
      check(unit.reviewStatus === 'draft', `Unit ${unit.id} should have reviewStatus=draft.`);

      const en = enById.get(unit.sourceEn.paragraphId);
      check(Boolean(en), `Unit ${unit.id} references missing ${unit.sourceEn.paragraphId}.`);
      if (en) {
        check(
          normalizeText(unit.textEn) === normalizeText(en.text),
          `Unit ${unit.id} English text no longer matches ${en.id}.`,
        );
        enUsed.set(en.id, (enUsed.get(en.id) || 0) + 1);
      }

      const zhTexts = [];
      for (const source of unit.sourceZhTW) {
        const zh = zhById.get(source.paragraphId);
        check(Boolean(zh), `Unit ${unit.id} references missing ${source.paragraphId}.`);
        if (zh) {
          zhTexts.push(zh.text);
          zhUsed.set(zh.id, (zhUsed.get(zh.id) || 0) + 1);
        }
      }
      const joinedZh = zhTexts.join('\n\n');
      check(
        normalizeNoWhitespace(unit.textZhTW) === normalizeNoWhitespace(joinedZh),
        `Unit ${unit.id} Chinese text no longer matches its source paragraphs.`,
      );
      check(
        unit.zhAlignment === (zhTexts.length === 1 ? 'one-to-one' : 'one-to-many'),
        `Unit ${unit.id} has inconsistent zhAlignment.`,
      );
    }
  }

  for (const paragraph of enParagraphs) {
    check(enUsed.get(paragraph.id) === 1, `${paragraph.id} should be used exactly once.`);
  }
  for (const paragraph of zhParagraphs) {
    check(zhUsed.get(paragraph.id) === 1, `${paragraph.id} should be used exactly once.`);
  }

  // ---- Timeline ---------------------------------------------------------
  const audio = timeline.audio || {};
  check(
    audio.sha256 === segmentation.sources.audio.sha256,
    'Timeline audio hash does not match segmentation audio hash.',
  );
  check(
    Number(audio.durationMs) > 0,
    'Timeline audio duration is missing.',
  );

  const timelineScenes = timeline.scenes || [];
  check(
    timelineScenes.length === scenes.length,
    `Timeline has ${timelineScenes.length} scenes; segmentation has ${scenes.length}.`,
  );

  const cueIds = new Set();
  const cuesByUnit = new Map();
  const allCues = timelineScenes.flatMap((scene) => scene.cues || []);

  for (const scene of timelineScenes) {
    check(sceneIds.has(scene.id), `Timeline has unknown scene id: ${scene.id}.`);
    check(Array.isArray(scene.cues) && scene.cues.length > 0, `Scene ${scene.id} has no cues.`);
    if (!scene.cues?.length) continue;

    check(
      scene.startMs === scene.cues[0].startMs,
      `Scene ${scene.id} startMs does not match its first cue.`,
    );
    check(
      scene.endMs === scene.cues[scene.cues.length - 1].endMs,
      `Scene ${scene.id} endMs does not match its last cue.`,
    );

    let previousEnd = -1;
    for (const cue of scene.cues) {
      check(!cueIds.has(cue.id), `Duplicate cue id: ${cue.id}.`);
      cueIds.add(cue.id);
      check(cue.sceneId === scene.id, `Cue ${cue.id} has mismatched sceneId.`);
      check(Number.isFinite(cue.startMs) && Number.isFinite(cue.endMs), `Cue ${cue.id} has invalid times.`);
      check(cue.startMs < cue.endMs, `Cue ${cue.id} startMs is not before endMs.`);
      check(cue.startMs >= previousEnd, `Cue ${cue.id} overlaps the previous cue.`);
      check(cue.startMs >= 0 && cue.endMs <= audio.durationMs, `Cue ${cue.id} is outside the audio.`);
      check(cue.reviewStatus === 'needs-listening', `Cue ${cue.id} should be marked needs-listening.`);
      check(Boolean(cue.textEn?.trim()), `Cue ${cue.id} has empty English text.`);
      check(Boolean(cue.textZhTW?.trim()), `Cue ${cue.id} has empty Chinese text.`);

      const expectedReadingChars = countReadingChars(cue.textZhTW);
      check(
        cue.zhReadingChars === expectedReadingChars,
        `Cue ${cue.id} zhReadingChars does not match its Chinese text.`,
      );
      if (cue.durationMs > 0) {
        const expectedSpeed = Number(
          (expectedReadingChars / (cue.durationMs / 1000)).toFixed(1),
        );
        const expectedFlag =
          expectedSpeed >= ZH_READING_SPEED_HIGH
            ? 'reading-speed-high'
            : expectedSpeed >= ZH_READING_SPEED_WARN
              ? 'reading-speed-warn'
              : null;
        check(
          cue.readingSpeedCharsPerSec === expectedSpeed,
          `Cue ${cue.id} readingSpeedCharsPerSec should be ${expectedSpeed}.`,
        );
        check(
          cue.readingSpeedFlag === expectedFlag,
          `Cue ${cue.id} readingSpeedFlag should be ${expectedFlag}.`,
        );
      }

      warn(cue.endMs - cue.startMs < 800, `Cue ${cue.id} is shorter than 800ms.`);
      warn(cue.endMs - cue.startMs > 30_000, `Cue ${cue.id} is longer than 30s.`);
      warn(countWords(cue.textEn) > 60, `Cue ${cue.id} has more than 60 English words.`);

      if (!cuesByUnit.has(cue.unitId)) cuesByUnit.set(cue.unitId, []);
      cuesByUnit.get(cue.unitId).push(cue);
      previousEnd = cue.endMs;
    }
  }

  for (const unit of units) {
    const cues = cuesByUnit.get(unit.id) || [];
    check(cues.length > 0, `Unit ${unit.id} has no cues.`);
    if (!cues.length) continue;

    const cueEn = cues.map((cue) => cue.textEn).join(' ');
    const cueZh = cues.map((cue) => cue.textZhTW).join('');
    check(
      normalizeText(cueEn) === normalizeText(unit.textEn),
      `Cues for ${unit.id} do not reconstruct the English unit text.`,
    );
    check(
      normalizeNoWhitespace(cueZh) === normalizeNoWhitespace(unit.textZhTW),
      `Cues for ${unit.id} do not reconstruct the Chinese unit text.`,
    );

    const first = cues[0];
    const last = cues[cues.length - 1];
    const unitStart = timeline.lowConfidenceUnits?.find((entry) => entry.unitId === unit.id);
    if (unitStart) {
      check(first.startMs === unitStart.startMs, `Unit ${unit.id} cue start does not match boundary.`);
      check(last.endMs === unitStart.endMs, `Unit ${unit.id} cue end does not match boundary.`);
    }
  }

  // ---- Summary ----------------------------------------------------------
  console.log(
    `Checked ${scenes.length} scenes, ${units.length} units, ${allCues.length} cues, ` +
      `${enParagraphs.length} EN paragraphs, ${zhParagraphs.length} ZH paragraphs.`,
  );
  if (warnings.length) {
    console.log(`Warnings (${warnings.length}):`);
    for (const warning of warnings) console.log(`  WARN ${warning}`);
  }
  if (errors.length) {
    console.error(`Errors (${errors.length}):`);
    for (const error of errors) console.error(`  ERROR ${error}`);
    process.exitCode = 1;
  } else {
    console.log('Validation passed: IDs, coverage, source texts, cue ranges and reconstruction all OK.');
  }
}

function normalizeNoWhitespace(text) {
  return String(text).replace(/\s+/g, '');
}
