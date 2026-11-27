// Cached TTS. Each line is stored under a hash of text + voice + model + settings,
// so only changed lines are generated again.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseBuffer } from 'music-metadata';
import { pitchShift } from '../audio/ffmpeg';
import { decodeMono16k, medianF0 } from '../audio/pitch';
import { synthesizeWithTimestamps } from './elevenlabs';
import { estimateDuration, fakeTimings, silentWav } from './fake';
import type { CharTiming, TtsLine, VoiceConfig } from './types';

export * from './types';

const CACHE_VERSION = 1;

export function lineKey(text: string, voice: VoiceConfig, fake: boolean, take = 0): string {
  const payload = JSON.stringify({
    ...(take ? { take } : {}),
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

/** Speaking pace in letters per second (punctuation, spaces and pauses at the edges excluded). */
export function pace(line: Pick<TtsLine, 'timings'>): number {
  const t = line.timings.filter((c) => /\p{L}/u.test(c.char));
  if (t.length < 2) return 0;
  return t.length / Math.max(0.01, t[t.length - 1].end - t[0].start);
}

/**
 * Longest single letter in a take, in seconds. A known TTS glitch stretches one sound for 1–3 s
 * (normal letters last < 0.25 s). Intentionally long sounds are ignored: runs of the same letter
 * ("Wiii", "Zzz", "Hmm") and the letter right before an ellipsis or a dash.
 */
export function longestLetter(line: Pick<TtsLine, 'timings'>): number {
  const t = line.timings;
  let worst = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i].char.toLowerCase();
    if (!/\p{L}/u.test(c)) continue;
    const run = t[i - 1]?.char.toLowerCase() === c || t[i + 1]?.char.toLowerCase() === c;
    const beforePause = /[…—-]/.test(t[i + 1]?.char ?? '');
    if (run || beforePause) continue;
    worst = Math.max(worst, t[i].end - t[i].start);
  }
  return worst;
}

export function isGlitchy(line: Pick<TtsLine, 'timings'>, _text?: string): boolean {
  return longestLetter(line) > 0.6;
}

const LOUD = 0.1; // frame RMS above this is voice, not a pause (speech peaks around 0.3-0.6)
const MAX_LOUD_PAUSE = 0.5;

/**
 * Longest stretch of loud sound inside one pause, in seconds. The other known TTS glitch: the aligner
 * puts a 1-2 s pause after "!" or "," but the audio there is a garbled, stretched sound, not silence.
 * Pauses right after an intentional run of letters ("Wiii!", "Zzz…") are ignored.
 */
export function loudPause(line: Pick<TtsLine, 'timings'>, samples: Float32Array, sr = 16000): number {
  const t = line.timings;
  const isLetter = (c: string) => /\p{L}/u.test(c);
  const frame = Math.floor(0.05 * sr);
  let worst = 0;
  for (let i = 0; i < t.length; ) {
    if (isLetter(t[i].char)) {
      i++;
      continue;
    }
    let j = i;
    while (j < t.length && !isLetter(t[j].char)) j++;
    const prev = t[i - 1]?.char.toLowerCase();
    const intentional = prev !== undefined && t[i - 2]?.char.toLowerCase() === prev;
    if (!intentional) {
      const a = Math.floor(t[i].start * sr);
      const b = Math.min(samples.length, Math.floor(t[j - 1].end * sr));
      let run = 0;
      for (let k = a; k + frame <= b; k += frame) {
        let e = 0;
        for (let m = k; m < k + frame; m++) e += samples[m] * samples[m];
        run = Math.sqrt(e / frame) > LOUD ? run + 0.05 : 0;
        worst = Math.max(worst, run);
      }
    }
    i = j;
  }
  return worst;
}

/** How odd a real take sounds: 0 is clean; above 1 is a glitch (a stretched letter or a loud pause). */
export function oddness(cacheRoot: string, line: Pick<TtsLine, 'timings' | 'audio'>): number {
  const samples = decodeMono16k(path.join(cacheRoot, line.audio));
  return Math.max(longestLetter(line) / 0.6, loudPause(line, samples) / MAX_LOUD_PAUSE);
}

const MAX_RETAKES = 4;

/**
 * Get a line; post-processing (pitch) is applied to a cached raw take, so variants never re-bill.
 * Glitchy takes are re-recorded with a new seed (up to MAX_RETAKES) and the most normal take is used.
 * Deterministic: later runs pick the same take from the cache without billing.
 */
export async function getLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean): Promise<TtsLine & { retakes: number; glitchy: boolean }> {
  const { post, ...raw } = voice;
  let best = await getRawLine(cacheRoot, text, raw, fake, 0);
  let charsBilled = best.charsBilled;
  let retakes = 0;
  let worst = fake ? 0 : oddness(cacheRoot, best);
  if (worst > 1) {
    for (let take = 1; take <= MAX_RETAKES; take++) {
      const r = await getRawLine(cacheRoot, text, raw, fake, take);
      charsBilled += r.charsBilled;
      retakes++;
      const odd = oddness(cacheRoot, r);
      if (odd < worst) [best, worst] = [r, odd];
      if (odd <= 1) break;
    }
  }
  const out = { ...best, charsBilled, retakes, glitchy: worst > 1 };
  return applyPost(cacheRoot, out, post, fake);
}

function applyPost<T extends TtsLine>(cacheRoot: string, base: T, post: VoiceConfig['post'], fake: boolean): T {
  if (fake || !post || (!post.targetF0 && (!post.pitch || post.pitch === 1))) return base;
  // v2: YIN pitch analysis (v1 autocorrelation had octave errors)
  const tag = crypto.createHash('sha256').update(JSON.stringify({ ...post, v: 2 })).digest('hex').slice(0, 8);
  const rel = `tts/${base.key}-p${tag}.mp3`;
  const abs = path.join(cacheRoot, rel);
  if (!fs.existsSync(abs)) {
    const src = path.join(cacheRoot, base.audio);
    let factor = post.pitch ?? 1;
    if (post.targetF0) {
      const f0 = medianF0(src);
      if (f0 > 0) {
        const max = post.maxShift ?? 1.15;
        const pull = Math.pow(post.targetF0 / f0, post.strength ?? 0.6);
        factor *= Math.min(max, Math.max(1 / max, pull));
      }
    }
    if (Math.abs(factor - 1) < 0.01) fs.copyFileSync(src, abs);
    else pitchShift(src, abs, factor);
  }
  return { ...base, audio: rel };
}

async function getRawLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean, take: number): Promise<TtsLine> {
  const dir = path.join(cacheRoot, 'tts');
  fs.mkdirSync(dir, { recursive: true });
  const key = lineKey(text, voice, fake, take);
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
    const r = await synthesizeWithTimestamps(text, voice, take ? 1000 + take : undefined);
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
