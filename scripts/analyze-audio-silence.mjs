/**
 * Analyse the raw narration MP3 and write workspace/audio/silence-analysis.json.
 *
 * Usage:
 *   node scripts/analyze-audio-silence.mjs
 *   node scripts/analyze-audio-silence.mjs --noise=-32dB --min-silence=0.35
 *
 * The raw MP3 is read only; it is never modified.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  AUDIO_DIR,
  RAW_MP3_PATH,
  formatTimecode,
  relPath,
  sha256File,
  writeJson,
} from './lib/draft-utils.mjs';
import path from 'node:path';

function parseArgs(argv) {
  const args = { noiseDb: -32, minSilenceSec: 0.35 };
  for (const arg of argv.slice(2)) {
    const noise = arg.match(/^--noise=(.+)$/);
    if (noise) {
      const value = Number(noise[1].replace(/dB$/i, ''));
      if (!Number.isFinite(value)) throw new Error(`Invalid --noise value: ${noise[1]}`);
      args.noiseDb = value;
    }
    const minSilence = arg.match(/^--min-silence=([0-9.]+)$/);
    if (minSilence) {
      args.minSilenceSec = Number(minSilence[1]);
    }
  }
  return args;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} exited with ${result.status}\n${result.stderr || result.stdout}`,
    );
  }
  return `${result.stdout || ''}\n${result.stderr || ''}`;
}

function probeAudio(file) {
  const output = run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration,size,bit_rate:stream=codec_name,sample_rate,channels,channel_layout,bit_rate',
    '-of',
    'json',
    file,
  ]);
  const data = JSON.parse(output);
  const stream = (data.streams || [])[0] || {};
  const format = data.format || {};
  return {
    durationMs: Math.round(Number(format.duration) * 1000),
    sizeBytes: Number(format.size),
    bitRate: Number(format.bit_rate),
    codec: stream.codec_name || null,
    sampleRate: Number(stream.sample_rate),
    channels: Number(stream.channels),
    channelLayout: stream.channel_layout || null,
  };
}

function parseSilenceLog(log, durationMs) {
  const intervals = [];
  let pendingStart = null;

  for (const line of log.split(/\r?\n/)) {
    let match = line.match(/silence_start:\s*(-?[0-9.]+)/);
    if (match) {
      pendingStart = Math.max(0, Number(match[1]) * 1000);
      continue;
    }
    match = line.match(
      /silence_end:\s*([0-9.]+)(?:\s*\|\s*silence_duration:\s*([0-9.]+))?/,
    );
    if (match && pendingStart !== null) {
      const endMs = Number(match[1]) * 1000;
      const duration = match[2] ? Number(match[2]) * 1000 : endMs - pendingStart;
      intervals.push({
        startMs: Math.round(pendingStart),
        endMs: Math.round(endMs),
        durationMs: Math.round(duration),
      });
      pendingStart = null;
    }
  }

  if (pendingStart !== null && pendingStart < durationMs) {
    intervals.push({
      startMs: Math.round(pendingStart),
      endMs: durationMs,
      durationMs: Math.round(durationMs - pendingStart),
    });
  }

  return intervals.map((interval, index) => ({
    index: index + 1,
    ...interval,
    midMs: Math.round((interval.startMs + interval.endMs) / 2),
  }));
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[middle - 1] + sorted[middle]) / 2)
    : sorted[middle];
}

const options = parseArgs(process.argv);
if (!fs.existsSync(RAW_MP3_PATH)) {
  throw new Error(`Raw MP3 not found: ${RAW_MP3_PATH}`);
}

const probe = probeAudio(RAW_MP3_PATH);
const noiseArg = `${options.noiseDb}dB`;
const devNull = process.platform === 'win32' ? 'NUL' : '/dev/null';
const log = run('ffmpeg', [
  '-hide_banner',
  '-nostats',
  '-i',
  RAW_MP3_PATH,
  '-af',
  `silencedetect=noise=${noiseArg}:d=${options.minSilenceSec}`,
  '-f',
  'null',
  devNull,
]);

const intervals = parseSilenceLog(log, probe.durationMs);
const durations = intervals.map((interval) => interval.durationMs);
const longest = intervals.reduce(
  (best, interval) => (!best || interval.durationMs > best.durationMs ? interval : best),
  null,
);

const output = {
  schemaVersion: '1.0.0-draft',
  generatedBy: 'scripts/analyze-audio-silence.mjs',
  status: 'derived-analysis',
  source: {
    path: relPath(RAW_MP3_PATH),
    fileName: path.basename(RAW_MP3_PATH),
    sizeBytes: probe.sizeBytes,
    sha256: sha256File(RAW_MP3_PATH),
    durationMs: probe.durationMs,
    durationTimecode: formatTimecode(probe.durationMs, { hours: true }),
    codec: probe.codec,
    sampleRate: probe.sampleRate,
    channels: probe.channels,
    channelLayout: probe.channelLayout,
    bitRate: probe.bitRate,
  },
  settings: {
    noiseThreshold: noiseArg,
    minSilenceSec: options.minSilenceSec,
    tool: 'ffmpeg silencedetect',
  },
  summary: {
    count: intervals.length,
    totalSilenceMs: durations.reduce((sum, value) => sum + value, 0),
    medianDurationMs: median(durations),
    longest,
  },
  silenceIntervals: intervals,
  notes: [
    '靜音偵測只用來提供時間軸草案的候選切點，不能證明旁白與文本逐字對應。',
    '若旁白含背景音樂、音效或淡出，部分停頓可能不會被偵測到；需人工聽校。',
    'priority 與字幕切點仍需以實際播放比對。',
  ],
};

const outFile = path.join(AUDIO_DIR, 'silence-analysis.json');
writeJson(outFile, output);

console.log(`Wrote ${relPath(outFile)}`);
console.log(
  `Audio ${output.source.durationTimecode}, ${intervals.length} silence intervals, ` +
    `total ${(output.summary.totalSilenceMs / 1000).toFixed(1)}s, median ${output.summary.medianDurationMs}ms.`,
);
