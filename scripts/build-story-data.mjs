/**
 * Build workspace/story/scene-segmentation.draft.json and .md
 * from the read-only raw texts and workspace/story/scene-map.json.
 *
 * Usage:
 *   node scripts/build-story-data.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  RAW_EN_PATH,
  RAW_MP3_PATH,
  RAW_ZH_PATH,
  STORY_DIR,
  countChars,
  countWords,
  escapeMarkdownCell,
  excerpt,
  formatTimecode,
  normalizeNoWhitespace,
  normalizeText,
  readStoryParagraphs,
  readUtf8,
  relPath,
  resolveCueEnglish,
  segmentSentences,
  sha256File,
  writeJson,
  writeText,
} from './lib/draft-utils.mjs';

const MAP_PATH = path.join(STORY_DIR, 'scene-map.json');
const CUE_ALIGNMENT_PATH = path.join(STORY_DIR, 'cue-alignment.json');
const OUT_JSON = path.join(STORY_DIR, 'scene-segmentation.draft.json');
const OUT_MD = path.join(STORY_DIR, 'scene-segmentation.draft.md');

const sceneMap = JSON.parse(readUtf8(MAP_PATH));
if (!fs.existsSync(CUE_ALIGNMENT_PATH)) {
  throw new Error(`Missing ${relPath(CUE_ALIGNMENT_PATH)}; manual cue alignment is required.`);
}
const cueAlignment = JSON.parse(readUtf8(CUE_ALIGNMENT_PATH));
const enParagraphs = readStoryParagraphs(
  RAW_EN_PATH,
  'EN',
  18,
).reduce((map, paragraph) => map.set(paragraph.index, paragraph), new Map());
const zhParagraphs = readStoryParagraphs(
  RAW_ZH_PATH,
  'ZH',
  24,
).reduce((map, paragraph) => map.set(paragraph.index, paragraph), new Map());

function checkBlock(condition, message) {
  if (!condition) throw new Error(message);
}

function sourceFileInfo(file, note) {
  return {
    path: relPath(file),
    fileName: path.basename(file),
    sizeBytes: fs.statSync(file).size,
    sha256: sha256File(file),
    note,
  };
}

function buildCueAlignment(unitId, textEn, textZhTW) {
  const alignment = cueAlignment.units[unitId];
  if (!alignment) return null;

  const cues = alignment.cues.map((cue, index) => {
    const cueEn = resolveCueEnglish(textEn, cue.en);
    checkBlock(
      Boolean(String(cue.zh || '').trim()),
      `${unitId}: cue ${index + 1} has empty Chinese text.`,
    );
    return { enSpec: cue.en, textEn: cueEn, textZhTW: cue.zh };
  });

  checkBlock(
    normalizeText(cues.map((cue) => cue.textEn).join(' ')) === normalizeText(textEn),
    `${unitId}: cue alignment does not reconstruct the English text.`,
  );
  checkBlock(
    normalizeNoWhitespace(cues.map((cue) => cue.textZhTW).join('')) ===
      normalizeNoWhitespace(textZhTW),
    `${unitId}: cue alignment does not reconstruct the Chinese text.`,
  );
  checkBlock(
    cues.length > 1,
    `${unitId}: cue alignment must contain at least two cues.`,
  );

  return cues.map((cue, index) => ({
    order: index + 1,
    enSpec: cue.enSpec,
    textEn: cue.textEn,
    textZhTW: cue.textZhTW,
  }));
}

function buildUnits(scene) {
  const units = scene.units.map((entry, index) => {
    const en = enParagraphs.get(entry.en);
    const zh = entry.zh.map((id) => zhParagraphs.get(id));
    if (!en) throw new Error(`${scene.id}: EN paragraph ${entry.en} not found.`);
    if (zh.some((paragraph) => !paragraph)) {
      throw new Error(`${scene.id}: missing ZH paragraph in [${entry.zh.join(', ')}].`);
    }

    const id = `${scene.id}-line-${String(index + 1).padStart(3, '0')}`;
    const textEn = en.text;
    const textZhTW = zh.map((paragraph) => paragraph.text).join('\n\n');
    const zhAlignment = zh.length === 1 ? 'one-to-one' : 'one-to-many';
    const reviewFlags = new Set(entry.reviewFlags || []);
    if (zh.length > 1) reviewFlags.add('zh-one-to-many');

    let zhBlocks = null;
    if (entry.zhBlocks) {
      const sentenceCount = segmentSentences(en.text, 'en').length;
      const unitZhIds = zh.map((paragraph) => paragraph.id);
      const enCovered = new Set();
      const zhCovered = new Set();
      zhBlocks = entry.zhBlocks.map((block) => {
        const blockZhIds = block.zh.map(
          (paragraphId) => `ZH-${String(paragraphId).padStart(2, '0')}`,
        );
        checkBlock(
          blockZhIds.every((paragraphId) => unitZhIds.includes(paragraphId)),
          `${id}: zhBlocks references a ZH paragraph outside this unit.`,
        );
        for (let sentence = block.enSentenceStart; sentence <= block.enSentenceEnd; sentence += 1) {
          checkBlock(!enCovered.has(sentence), `${id}: English sentence ${sentence} is covered twice.`);
          enCovered.add(sentence);
        }
        blockZhIds.forEach((paragraphId) => {
          checkBlock(!zhCovered.has(paragraphId), `${id}: ${paragraphId} is covered twice.`);
          zhCovered.add(paragraphId);
        });
        return {
          zh: blockZhIds,
          enSentenceStart: block.enSentenceStart,
          enSentenceEnd: block.enSentenceEnd,
        };
      });
      checkBlock(
        enCovered.size === sentenceCount,
        `${id}: zhBlocks cover ${enCovered.size}/${sentenceCount} English sentences.`,
      );
      checkBlock(
        zhCovered.size === unitZhIds.length,
        `${id}: zhBlocks cover ${zhCovered.size}/${unitZhIds.length} ZH paragraphs.`,
      );
    }

    return {
      id,
      sceneId: scene.id,
      order: index + 1,
      globalOrder: null,
      textEn,
      textZhTW,
      sourceEn: {
        file: path.basename(RAW_EN_PATH),
        paragraphId: en.id,
        lineStart: en.startLine,
        lineEnd: en.endLine,
      },
      sourceZhTW: zh.map((paragraph) => ({
        file: path.basename(RAW_ZH_PATH),
        paragraphId: paragraph.id,
        lineStart: paragraph.startLine,
        lineEnd: paragraph.endLine,
      })),
      metrics: {
        enWords: countWords(textEn),
        zhChars: countChars(zh.map((paragraph) => paragraph.text).join('')),
      },
      zhAlignment,
      zhBlocks,
      cueAlignment: buildCueAlignment(id, textEn, textZhTW),
      audio: null,
      startMs: null,
      endMs: null,
      reviewStatus: 'draft',
      needsHumanReview: true,
      reviewFlags: [...reviewFlags].sort(),
      notes: entry.notes || [],
    };
  });

  let globalOrder = 0;
  return units.map((unit) => {
    globalOrder += 1;
    return { ...unit, globalOrder };
  });
}

const scenes = [];
const usedEn = new Set();
const usedZh = new Set();
let globalOrder = 0;

for (const scene of sceneMap.scenes) {
  const units = buildUnits(scene).map((unit) => {
    globalOrder += 1;
    usedEn.add(unit.sourceEn.paragraphId);
    unit.sourceZhTW.forEach((source) => usedZh.add(source.paragraphId));
    return { ...unit, globalOrder };
  });

  const enWords = units.reduce((sum, unit) => sum + unit.metrics.enWords, 0);
  const zhChars = units.reduce((sum, unit) => sum + unit.metrics.zhChars, 0);

  scenes.push({
    id: scene.id,
    order: scene.order,
    titleEn: scene.titleEn,
    titleZhTW: scene.titleZhTW,
    summaryZhTW: scene.summaryZhTW,
    sourceEnParagraphs: units.map((unit) => unit.sourceEn.paragraphId),
    sourceZhTWParagraphs: units.flatMap((unit) =>
      unit.sourceZhTW.map((source) => source.paragraphId),
    ),
    unitIds: units.map((unit) => unit.id),
    metrics: { enWords, zhChars, unitCount: units.length },
    reviewStatus: 'draft',
    needsHumanReview: true,
    units,
  });
}

const missingEn = [...enParagraphs.keys()].filter((id) => !usedEn.has(`EN-${String(id).padStart(2, '0')}`));
const missingZh = [...zhParagraphs.keys()].filter((id) => !usedZh.has(`ZH-${String(id).padStart(2, '0')}`));
if (missingEn.length || missingZh.length) {
  throw new Error(
    `Scene map does not cover all paragraphs. Missing EN: ${missingEn.join(', ') || 'none'}; ` +
      `missing ZH: ${missingZh.join(', ') || 'none'}.`,
  );
}

const allUnits = scenes.flatMap((scene) => scene.units);
const oneToMany = allUnits
  .filter((unit) => unit.zhAlignment === 'one-to-many')
  .map((unit) => ({
    unitId: unit.id,
    enParagraph: unit.sourceEn.paragraphId,
    zhParagraphs: unit.sourceZhTW.map((source) => source.paragraphId),
    cueCount: unit.cueAlignment ? unit.cueAlignment.length : null,
    note: '英文單段被繁中拆成多段；字幕與時間軸需按繁中段落重新分配。',
  }));

for (const unit of allUnits) {
  if (unit.zhAlignment === 'one-to-many') {
    checkBlock(
      Boolean(unit.cueAlignment),
      `${unit.id}: one-to-many unit is missing an entry in cue-alignment.json.`,
    );
  }
}
const alignedUnits = allUnits.filter((unit) => unit.cueAlignment);
for (const key of Object.keys(cueAlignment.units)) {
  const unit = allUnits.find((entry) => entry.id === key);
  checkBlock(Boolean(unit), `cue-alignment.json references unknown unit: ${key}.`);
  const declaration = cueAlignment.units[key];
  if (declaration.enParagraph) {
    checkBlock(
      declaration.enParagraph === unit.sourceEn.paragraphId,
      `${key}: cue-alignment enParagraph does not match scene-map.`,
    );
  }
  if (declaration.zhParagraphs) {
    const expected = unit.sourceZhTW.map((source) => source.paragraphId);
    checkBlock(
      JSON.stringify(declaration.zhParagraphs) === JSON.stringify(expected),
      `${key}: cue-alignment zhParagraphs do not match scene-map.`,
    );
  }
}

const totalEnWords = allUnits.reduce((sum, unit) => sum + unit.metrics.enWords, 0);
const totalZhChars = allUnits.reduce((sum, unit) => sum + unit.metrics.zhChars, 0);

const output = {
  schemaVersion: '1.0.0-draft',
  status: 'draft-needs-review',
  generatedBy: 'scripts/build-story-data.mjs',
  generatedFrom: relPath(MAP_PATH),
  project: 'The Tell-Tale Heart',
  sources: {
    textEn: sourceFileInfo(RAW_EN_PATH, '唯讀原始英文文本；本腳本不修改。'),
    textZhTW: sourceFileInfo(RAW_ZH_PATH, '唯讀原始繁中譯文；本腳本不修改。'),
    audio: sourceFileInfo(RAW_MP3_PATH, '唯讀旁白 MP3；本腳本不修改。'),
    sceneMap: sourceFileInfo(MAP_PATH, '場景與段落對照的編輯來源。'),
    cueAlignment: sourceFileInfo(
      CUE_ALIGNMENT_PATH,
      '4 個一對多 line 的人工字幕對位；本腳本只讀取。',
    ),
  },
  summary: {
    sceneCount: scenes.length,
    unitCount: allUnits.length,
    totalEnWords,
    totalZhChars,
    oneToOneCount: allUnits.length - oneToMany.length,
    oneToManyCount: oneToMany.length,
  },
  segmentationRules: [
    '以英文段落的語意單位作為 line；英文 18 段全部保留，不切割英文原文。',
    '繁中段落依語意併入對應的英文 line；英文一段可對應繁中多段。',
    '不修改、不改寫、不補寫任何原文；notes 只記錄觀察與待確認事項。',
    '場景切分是遊戲節奏草案，不是唯一正解；可依垂直切片體驗調整。',
    '4 個一對多 line 的字幕切分改用 workspace/story/cue-alignment.json 的人工對位；其餘 line 由 build-timeline-draft.mjs 自動切分並標記為估算。',
  ],
  contentWarnings: sceneMap.contentWarnings,
  translationNotes: sceneMap.translationNotes,
  translationAlignment: {
    totalEnParagraphs: enParagraphs.size,
    totalZhTWParagraphs: zhParagraphs.size,
    oneToOneCount: allUnits.length - oneToMany.length,
    oneToManyCount: oneToMany.length,
    oneToMany,
    zhBlockAlignment: allUnits
      .filter((unit) => unit.zhBlocks)
      .map((unit) => ({
        unitId: unit.id,
        blocks: unit.zhBlocks,
        note: '以英文句序範圍對應繁中段落，作為人工字幕對位的粗對照。',
      })),
    manualCueAlignment: alignedUnits.map((unit) => ({
      unitId: unit.id,
      enParagraph: unit.sourceEn.paragraphId,
      zhParagraphs: unit.sourceZhTW.map((source) => source.paragraphId),
      cueCount: unit.cueAlignment.length,
      source: relPath(CUE_ALIGNMENT_PATH),
      note: '逐 cue 人工對位；文字可完整重建，時間仍待聽校。',
    })),
    notes: [
      '其餘 14 個英文段落與繁中段落為一對一。',
      '一對一僅代表語意段落對應，不代表英文句與繁中句逐句對齊。',
      '4 個一對多 line 已逐句人工對位，不再依字數比例猜測繁中切分點。',
    ],
  },
  scenes,
  reviewChecklist: sceneMap.reviewChecklist,
  handoff: {
    forCodex: [
      '可直接讀取 scenes[].units[].textEn / textZhTW；不要假設英文與繁中句數相同。',
      'startMs / endMs 在切分草案中刻意留 null；時間軸草案見 workspace/audio/timeline.draft.json。',
      'unit.reviewFlags 可用來決定是否顯示「待校對」提示或切換字幕語言。',
    ],
    forAntigravity: [
      '請以 360×640、390×844、430×932 等直式尺寸檢查長段落字幕的可讀性。',
      'scene-04 與 scene-08 的句子密度最高，優先檢查字幕換行與遮擋。',
    ],
    forHumanReviewer: sceneMap.reviewChecklist,
  },
};

const md = [];
md.push('# 故事場景切分草案：The Tell-Tale Heart');
md.push('');
md.push('> 狀態：**draft-needs-review**（未經人工校對）');
md.push('> 產生指令：`node scripts/build-story-data.mjs`');
md.push('> 原始文本與 MP3 均為唯讀，本草案另存新檔，未修改原始素材。');
md.push('');
md.push('## 1. 範圍與來源');
md.push('');
md.push('| 素材 | 路徑 | SHA-256（前 16 碼） |');
md.push('|---|---|---|');
for (const [label, info] of [
  ['英文原文', output.sources.textEn],
  ['繁中譯文', output.sources.textZhTW],
  ['旁白 MP3', output.sources.audio],
  ['場景對照', output.sources.sceneMap],
  ['字幕人工對位', output.sources.cueAlignment],
]) {
  md.push(`| ${label} | \`${info.path}\` | \`${info.sha256.slice(0, 16)}\` |`);
}
md.push('');
md.push(`- 場景數：${output.summary.sceneCount}`);
md.push(`- line 數：${output.summary.unitCount}`);
md.push(`- 英文詞數（故事正文）：${output.summary.totalEnWords}`);
md.push(`- 繁中字數（不含空白）：${output.summary.totalZhChars}`);
md.push(`- 英繁一對一：${output.summary.oneToOneCount} 段；一對多：${output.summary.oneToManyCount} 段`);
md.push('');
md.push('## 2. 切分原則');
md.push('');
for (const rule of output.segmentationRules) md.push(`- ${rule}`);
md.push('');
md.push('## 3. 場景總表');
md.push('');
md.push('| # | sceneId | 場景 | 英文段落 | 繁中段落 | 英文詞數 | 繁中字數 |');
md.push('|---|---|---|---|---|---:|---:|');
for (const scene of scenes) {
  md.push(
    `| ${scene.order} | \`${scene.id}\` | ${escapeMarkdownCell(scene.titleZhTW)} | ` +
      `${scene.sourceEnParagraphs.join(', ')} | ${scene.sourceZhTWParagraphs.join(', ')} | ` +
      `${scene.metrics.enWords} | ${scene.metrics.zhChars} |`,
  );
}
md.push('');
md.push('## 4. 逐場 line 對照');
md.push('');
for (const scene of scenes) {
  md.push(`### ${scene.order}. ${scene.titleZhTW}（\`${scene.id}\`）`);
  md.push('');
  md.push(`> ${scene.summaryZhTW}`);
  md.push('');
  md.push('| lineId | 來源段落 | 英文開頭 | 繁中開頭 | 對照 | 待確認 |');
  md.push('|---|---|---|---|---|---|');
  for (const unit of scene.units) {
    md.push(
      `| \`${unit.id}\` | ${unit.sourceEn.paragraphId} → ${unit.sourceZhTW
        .map((source) => source.paragraphId)
        .join(', ')} | ${escapeMarkdownCell(excerpt(unit.textEn, 58))} | ` +
        `${escapeMarkdownCell(excerpt(unit.textZhTW, 42))} | ${unit.zhAlignment} | ` +
        `${unit.reviewFlags.join(', ') || '—'} |`,
    );
  }
  md.push('');
}
md.push('## 5. 英繁對照差異（需人工校對）');
md.push('');
md.push('### 5.1 英文一段 → 繁中多段');
md.push('');
md.push('| lineId | 英文段落 | 繁中段落 |');
md.push('|---|---|---|');
for (const entry of oneToMany) {
  md.push(`| \`${entry.unitId}\` | ${entry.enParagraph} | ${entry.zhParagraphs.join(', ')} |`);
}
md.push('');
md.push('- 這 4 個 line 另提供 `zhBlocks`（英文句序 ↔ 繁中段落）與逐 cue 人工對位：`workspace/story/cue-alignment.json`。');
for (const entry of output.translationAlignment.manualCueAlignment) {
  md.push(`  - \`${entry.unitId}\`：${entry.cueCount} 個 cue，已人工對位。`);
}
md.push('');
for (const note of output.translationNotes) md.push(`- ${note}`);
md.push('');
md.push('### 5.2 譯文風格與內容警示');
md.push('');
md.push(`- 內容警示：${output.contentWarnings.join('、')}`);
md.push('- 各 line 的具體譯文差異記在 JSON 的 `notes` 與 `reviewFlags`，未擅自改寫。');
md.push('');
md.push('## 6. 需要人工確認 / 聽校');
md.push('');
for (const item of output.reviewChecklist) md.push(`- [ ] ${item}`);
md.push('');
md.push('## 7. 交接');
md.push('');
md.push('### 給 Codex');
for (const item of output.handoff.forCodex) md.push(`- ${item}`);
md.push('');
md.push('### 給 Antigravity');
for (const item of output.handoff.forAntigravity) md.push(`- ${item}`);
md.push('');
md.push('### 檔案');
md.push('');
md.push('- `workspace/story/scene-map.json`：可編輯的場景/段落對照來源。');
md.push('- `workspace/story/cue-alignment.json`：4 個一對多 line 的人工字幕對位。');
md.push('- `workspace/story/scene-segmentation.draft.json`：前端可讀的切分草案。');
md.push('- `workspace/story/scene-segmentation.draft.md`：本文件。');
md.push('');

writeJson(OUT_JSON, output);
writeText(OUT_MD, md.join('\n'));

console.log(`Wrote ${relPath(OUT_JSON)}`);
console.log(`Wrote ${relPath(OUT_MD)}`);
console.log(
  `Scenes=${scenes.length}, lines=${allUnits.length}, EN words=${totalEnWords}, ` +
    `ZH chars=${totalZhChars}, one-to-many=${oneToMany.length}.`,
);
console.log(`First unit: ${allUnits[0].id} (${allUnits[0].sourceEn.paragraphId}).`);
console.log(`Last unit: ${allUnits[allUnits.length - 1].id}.`);
console.log(`Duration if linear at 134 wpm: ${formatTimecode((totalEnWords / 134) * 60000)}`);
