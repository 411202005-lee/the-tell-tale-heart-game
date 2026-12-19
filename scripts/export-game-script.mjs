/**
 * Export the reviewed draft timeline into the game-facing script JSON.
 *
 * Reads:
 *   - workspace/audio/timeline.draft.json
 *   - workspace/story/scene-segmentation.draft.json (for source refs)
 *   - workspace/raw_audio/The Tell-Tale Heart by Edgar Allan Poe.mp3
 *
 * Writes:
 *   - assets/data/script.json
 *   - assets/data/script-data.js (local-file browser fallback)
 *   - assets/audio/narration.mp3 (copy of the raw MP3; raw file stays read-only)
 *
 * Usage:
 *   node scripts/export-game-script.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const TIMELINE_PATH = path.join(ROOT, 'workspace', 'audio', 'timeline.draft.json');
const SEG_PATH = path.join(ROOT, 'workspace', 'story', 'scene-segmentation.draft.json');
const RAW_MP3_PATH = path.join(
  ROOT,
  'workspace',
  'raw_audio',
  'The Tell-Tale Heart by Edgar Allan Poe.mp3',
);
const OUT_JSON = path.join(ROOT, 'assets', 'data', 'script.json');
const OUT_JS = path.join(ROOT, 'assets', 'data', 'script-data.js');
const OUT_MP3 = path.join(ROOT, 'assets', 'audio', 'narration.mp3');
const AUDIO_FIELD = 'assets/audio/narration.mp3';

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function ensureDir(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

const timeline = readJson(TIMELINE_PATH);
const segmentation = readJson(SEG_PATH);

const unitSources = new Map();
for (const scene of segmentation.scenes || []) {
  for (const unit of scene.units || []) {
    unitSources.set(unit.id, {
      sourceEn: unit.sourceEn?.file || 'The Tell-Tale Heart.txt',
      sourceZhTW:
        (unit.sourceZhTW || []).map((s) => s.file).filter(Boolean)[0] ||
        'The Tell-Tale Heart_zh-TW.txt',
    });
  }
}

const cues = (timeline.scenes || []).flatMap((scene) => scene.cues || []);
const script = cues.map((cue, index) => {
  const src = unitSources.get(cue.unitId) || {
    sourceEn: 'The Tell-Tale Heart.txt',
    sourceZhTW: 'The Tell-Tale Heart_zh-TW.txt',
  };
  return {
    id: cue.id,
    sceneId: cue.sceneId,
    order: index + 1,
    textEn: cue.textEn,
    textZhTW: cue.textZhTW,
    sourceEn: src.sourceEn,
    sourceZhTW: src.sourceZhTW,
    audio: AUDIO_FIELD,
    startMs: cue.startMs,
    endMs: cue.endMs,
    reviewStatus: cue.reviewStatus,
  };
});

ensureDir(OUT_JSON);
const serializedScript = JSON.stringify(script, null, 2);
fs.writeFileSync(OUT_JSON, serializedScript + '\n', 'utf8');
ensureDir(OUT_JS);
fs.writeFileSync(OUT_JS, `window.TELL_TALE_SCRIPT = ${serializedScript};\n`, 'utf8');

ensureDir(OUT_MP3);
fs.copyFileSync(RAW_MP3_PATH, OUT_MP3);

const scenes = (timeline.scenes || []).map((s) => ({
  id: s.id,
  startMs: s.startMs,
  endMs: s.endMs,
}));
console.log(`Wrote ${path.relative(ROOT, OUT_JSON).replace(/\\/g, '/')} (${script.length} cues)`);
console.log(`Wrote ${path.relative(ROOT, OUT_JS).replace(/\\/g, '/')}`);
console.log(`Copied ${path.relative(ROOT, OUT_MP3).replace(/\\/g, '/')}`);
console.log('Scenes:');
for (const s of scenes) console.log(`  ${s.id} ${s.startMs}-${s.endMs}`);
