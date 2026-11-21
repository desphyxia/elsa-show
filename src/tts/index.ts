// Cached TTS. Each line is stored under a hash of text + voice + model + settings,
// so only changed lines are generated again.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseBuffer } from 'music-metadata';
import { pitchShift } from '../audio/ffmpeg';
import { synthesizeWithTimestamps } from './elevenlabs';
import { estimateDuration, fakeTimings, silentWav } from './fake';
import type { CharTiming, TtsLine, VoiceConfig } from './types';

export * from './types';

const CACHE_VERSION = 1;

export function lineKey(text: string, voice: VoiceConfig, fake: boolean): string {
  const payload = JSON.stringify({
    v: CACHE_VERSION,
    fake,
    text,
    voiceId: voice.voiceId,
    model: voice.model,
    language: voice.language,
    settings: voice.settings,
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 20);
}

interface Meta {
  key: string;
  text: string;
  voice: string;
  model: string;
  durationSec: number;
  timings: CharTiming[];
  audio: string;
  fake: boolean;
  createdAt: string;
}

/** Characters this line would bill if it is not cached yet (0 when cached or fake). */
export function pendingChars(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean): number {
  if (fake) return 0;
  const { post: _post, ...raw } = voice;
  const key = lineKey(text, raw, fake);
  return fs.existsSync(path.join(cacheRoot, 'tts', `${key}.json`)) ? 0 : [...text].length;
}

/** Characters a batch would bill, counting each uncached raw take once. */
export function pendingCharsBatch(cacheRoot: string, items: { text: string; voice: VoiceConfig }[], fake: boolean): number {
  if (fake) return 0;
  const seen = new Set<string>();
  let n = 0;
  for (const { text, voice } of items) {
    const { post: _post, ...raw } = voice;
    const key = lineKey(text, raw, fake);
    if (seen.has(key)) continue;
    seen.add(key);
    n += pendingChars(cacheRoot, text, voice, fake);
  }
  return n;
}

/** Get a line; post-processing (pitch) is applied to a cached raw take, so variants never re-bill. */
export async function getLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean): Promise<TtsLine> {
  const { post, ...raw } = voice;
  const base = await getRawLine(cacheRoot, text, raw, fake);
  if (!post?.pitch || post.pitch === 1 || fake) return base;
  const tag = crypto.createHash('sha256').update(JSON.stringify(post)).digest('hex').slice(0, 8);
  const rel = `tts/${base.key}-p${tag}.mp3`;
  const abs = path.join(cacheRoot, rel);
  if (!fs.existsSync(abs)) pitchShift(path.join(cacheRoot, base.audio), abs, post.pitch);
  return { ...base, audio: rel };
}

async function getRawLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean): Promise<TtsLine> {
  const dir = path.join(cacheRoot, 'tts');
  fs.mkdirSync(dir, { recursive: true });
  const key = lineKey(text, voice, fake);
  const metaFile = path.join(dir, `${key}.json`);
  if (fs.existsSync(metaFile)) {
    const m = JSON.parse(fs.readFileSync(metaFile, 'utf8')) as Meta;
    return { key, audio: m.audio, durationSec: m.durationSec, timings: m.timings, fake: m.fake, cached: true, charsBilled: 0 };
  }
  let audioRel: string;
  let durationSec: number;
  let timings: CharTiming[];
  let charsBilled = 0;
  if (fake) {
    durationSec = estimateDuration(text, voice.settings.speed ?? 1);
    timings = fakeTimings(text, durationSec);
    audioRel = `tts/${key}.wav`;
    fs.writeFileSync(path.join(cacheRoot, audioRel), silentWav(durationSec));
  } else {
    const r = await synthesizeWithTimestamps(text, voice);
    audioRel = `tts/${key}.mp3`;
    fs.writeFileSync(path.join(cacheRoot, audioRel), r.audio);
    const mm = await parseBuffer(r.audio, { mimeType: 'audio/mpeg' }, { duration: true });
    const lastEnd = r.timings.length ? r.timings[r.timings.length - 1].end : 0;
    durationSec = Math.max(mm.format.duration ?? 0, lastEnd);
    timings = r.timings;
    charsBilled = [...text].length;
  }
  const meta: Meta = {
    key,
    text,
    voice: voice.name,
    model: voice.model,
    durationSec,
    timings,
    audio: audioRel,
    fake,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
  return { key, audio: audioRel, durationSec, timings, fake, cached: false, charsBilled };
}

export function logUsage(cacheRoot: string, entry: Record<string, unknown>) {
  fs.mkdirSync(cacheRoot, { recursive: true });
  fs.appendFileSync(path.join(cacheRoot, 'usage-log.jsonl'), JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
}
