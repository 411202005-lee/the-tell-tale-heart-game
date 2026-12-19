import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

export const RAW_TEXT_DIR = path.join(PROJECT_ROOT, 'workspace', 'raw_text');
export const RAW_AUDIO_DIR = path.join(PROJECT_ROOT, 'workspace', 'raw_audio');
export const STORY_DIR = path.join(PROJECT_ROOT, 'workspace', 'story');
export const AUDIO_DIR = path.join(PROJECT_ROOT, 'workspace', 'audio');

export const RAW_EN_PATH = path.join(RAW_TEXT_DIR, 'The Tell-Tale Heart.txt');
export const RAW_ZH_PATH = path.join(RAW_TEXT_DIR, 'The Tell-Tale Heart_zh-TW.txt');
export const RAW_MP3_PATH = path.join(
  RAW_AUDIO_DIR,
  'The Tell-Tale Heart by Edgar Allan Poe.mp3',
);

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function readUtf8(file) {
  return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
}

export function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

export function writeJson(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export function writeText(file, text) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, text, 'utf8');
}

export function relPath(file) {
  return path.relative(PROJECT_ROOT, file).split(path.sep).join('/');
}

export function normalizeText(text) {
  return String(text)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

/**
 * Split a text file into blank-line separated blocks while keeping the
 * 1-based line range of each block. Line endings are normalised to \n.
 */
export function splitParagraphBlocks(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let current = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === '') {
      if (current) {
        blocks.push(current);
        current = null;
      }
      continue;
    }
    if (!current) {
      current = { startLine: i + 1, endLine: i + 1, lines: [] };
    }
    current.lines.push(line.trim());
    current.endLine = i + 1;
  }
  if (current) blocks.push(current);

  return blocks.map((block) => ({
    text: block.lines.join('\n').trim(),
    startLine: block.startLine,
    endLine: block.endLine,
  }));
}

/**
 * The raw files have a title block, N story paragraphs, then author/year.
 * `expectedStoryCount` guards against accidental file changes.
 */
export function readStoryParagraphs(file, prefix, expectedStoryCount) {
  const blocks = splitParagraphBlocks(readUtf8(file));
  const story = blocks.slice(1, -2).map((block, index) => ({
    id: `${prefix}-${String(index + 1).padStart(2, '0')}`,
    index: index + 1,
    ...block,
  }));

  if (story.length !== expectedStoryCount) {
    throw new Error(
      `${relPath(file)}: expected ${expectedStoryCount} story paragraphs, found ${story.length}.`,
    );
  }
  return story;
}

export const ZH_READING_SPEED_WARN = 10;
export const ZH_READING_SPEED_HIGH = 13;

export function countWords(text) {
  return (String(text).match(/[A-Za-z0-9’'\-]+/g) || []).length;
}

export function countChars(text) {
  return String(text).replace(/\s/g, '').length;
}

/**
 * Count characters a viewer actually reads: letters, numbers and CJK.
 * Punctuation and whitespace are excluded so the reading-speed estimate is
 * not inflated by subtitle punctuation.
 */
export function countReadingChars(text) {
  return (String(text).match(/[\p{L}\p{N}]/gu) || []).length;
}

export function segmentSentences(text, locale = 'en') {
  const segmenter = new Intl.Segmenter(locale, { granularity: 'sentence' });
  return [...segmenter.segment(String(text))]
    .map((entry) => entry.segment.trim())
    .filter(Boolean);
}

export function formatTimecode(ms, { hours = false } = {}) {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  const milli = total % 1000;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  const mmm = String(milli).padStart(3, '0');
  if (hours) return `${String(h).padStart(2, '0')}:${mm}:${ss}.${mmm}`;
  return `${String(h * 60 + m).padStart(2, '0')}:${ss}.${mmm}`;
}

export function escapeMarkdownCell(value) {
  return String(value)
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>')
    .trim();
}

export function excerpt(text, maxLength = 64) {
  const flat = String(text).replace(/\s+/g, ' ').trim();
  if (flat.length <= maxLength) return flat;
  return `${flat.slice(0, maxLength - 1)}…`;
}

export function rankConfidence(values) {
  const rank = { high: 3, medium: 2, low: 1 };
  return values.reduce(
    (worst, value) => (rank[value] < rank[worst] ? value : worst),
    'high',
  );
}

export function csvEscape(value) {
  const text = String(value ?? '');
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function normalizeNoWhitespace(text) {
  return String(text).replace(/\s+/g, '');
}

/**
 * Resolve a cue English spec against the unit text.
 *
 * spec is an array whose items are either:
 *   - a sentence number (1-based): use the whole sentence
 *   - { s, from, to }: use words `from`..`to` (1-based, inclusive) of sentence `s`
 *
 * This lets the editorial alignment split a long sentence without retyping
 * the raw text.
 */
export function resolveCueEnglish(textEn, spec) {
  const sentences = segmentSentences(textEn, 'en');
  const parts = [];

  for (const item of spec) {
    if (typeof item === 'number') {
      const sentence = sentences[item - 1];
      if (!sentence) {
        throw new Error(
          `Sentence ${item} does not exist (1-${sentences.length}): ${excerpt(textEn, 60)}`,
        );
      }
      parts.push(sentence);
      continue;
    }

    const sentence = sentences[item.s - 1];
    if (!sentence) {
      throw new Error(
        `Sentence ${item.s} does not exist (1-${sentences.length}): ${excerpt(textEn, 60)}`,
      );
    }
    const tokens = sentence.split(/\s+/);
    const from = Number(item.from);
    const to = Number(item.to);
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 1 ||
      to < from ||
      to > tokens.length
    ) {
      throw new Error(
        `Invalid word range ${item.from}-${item.to} for sentence ${item.s} (1-${tokens.length}).`,
      );
    }
    parts.push(tokens.slice(from - 1, to).join(' '));
  }

  return parts.join(' ');
}
