/**
 * Build a small listening-calibration sheet from the draft timeline.
 *
 * One row per anchor: the first cue of every unit (its start is the unit
 * boundary, where proportional timing drifts most), plus the final cue.
 * The user fills `actualStartTimecode` / `actualStartMs` while listening;
 * those anchors are later used to re-allocate cue times piecewise.
 *
 * Reads:  workspace/audio/timeline.draft.json
 * Writes: workspace/audio/listening-sheet.csv (UTF-8 BOM, for Excel)
 *
 * Usage:
 *   node scripts/build-listening-sheet.mjs
 */
import path from 'node:path';
import {
  AUDIO_DIR,
  csvEscape,
  formatTimecode,
  readUtf8,
  relPath,
  writeText,
} from './lib/draft-utils.mjs';

const TIMELINE_PATH = path.join(AUDIO_DIR, 'timeline.draft.json');
const OUT_CSV = path.join(AUDIO_DIR, 'listening-sheet.csv');

const timeline = JSON.parse(readUtf8(TIMELINE_PATH));
const cues = (timeline.scenes || []).flatMap((scene) => scene.cues || []);

const anchors = [];
for (const cue of cues) {
  if (cue.order === 1) {
    anchors.push({ ...cue, anchorType: 'unit-start' });
  }
}
const last = cues[cues.length - 1];
if (last) anchors.push({ ...last, anchorType: 'final-end' });

const header = [
  'anchorNo',
  'anchorType',
  'sceneId',
  'unitId',
  'cueId',
  'estStartTimecode',
  'estStartMs',
  'estEndMs',
  'timingConfidence',
  'textEn',
  'textZhTW',
  'actualStartTimecode',
  'actualStartMs',
  'userNote',
];

const rows = anchors.map((cue, index) => [
  index + 1,
  cue.anchorType,
  cue.sceneId,
  cue.unitId,
  cue.id,
  formatTimecode(cue.startMs, { hours: true }),
  cue.startMs,
  cue.endMs,
  cue.timingConfidence,
  cue.textEn,
  cue.textZhTW,
  '',
  '',
  '',
]);

const csv =
  `\uFEFF${[header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n')}\r\n`;
writeText(OUT_CSV, csv);

console.log(`Wrote ${relPath(OUT_CSV)} (${rows.length} anchors).`);
