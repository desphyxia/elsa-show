// Cached TTS. Each line is stored under a hash of text + voice + model + settings,
// so only changed lines are generated again.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseBuffer } from 'music-metadata';
import { decodePcm, pitchShift, writeMp3 } from '../audio/ffmpeg';
import { decodeMono16k, medianF0 } from '../audio/pitch';
import { synthesizeWithTimestamps } from './elevenlabs';
import { estimateDuration, fakeTimings, silentWav } from './fake';
import type { CharTiming, LineContext, TtsLine, VoiceConfig } from './types';

export * from './types';
export * from './context';

const CACHE_VERSION = 1;

export function lineKey(text: string, voice: VoiceConfig, fake: boolean, take = 0, context?: LineContext): string {
  const payload = JSON.stringify({
    ...(take ? { take } : {}),
    // only lines voiced with their neighbours get a different key, so every existing take stays valid
    ...(context?.previous || context?.next ? { context } : {}),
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
export function pendingChars(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean, context?: LineContext, take = 0): number {
  if (fake) return 0;
  const pieces = textParts(text);
  if (pieces.length > 1) return pieces.reduce((n, t) => n + pendingChars(cacheRoot, t, voice, fake, context, take), 0);
  const { post: _post, ...raw } = voice;
  const key = lineKey(text, raw, fake, take, context);
  return fs.existsSync(path.join(cacheRoot, 'tts', `${key}.json`)) ? 0 : [...text].length;
}

/** Characters a batch would bill, counting each uncached raw take once. */
export function pendingCharsBatch(cacheRoot: string, items: { text: string; voice: VoiceConfig; context?: LineContext; take?: number }[], fake: boolean): number {
  if (fake) return 0;
  const seen = new Set<string>();
  let n = 0;
  for (const { text: whole, voice, context, take } of items) {
    for (const text of textParts(whole)) {
      const { post: _post, ...raw } = voice;
      const key = lineKey(text, raw, fake, take ?? 0, context);
      if (seen.has(key)) continue;
      seen.add(key);
      n += pendingChars(cacheRoot, text, voice, fake, context, take ?? 0);
    }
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
 * (normal letters last < 0.25 s). Intentionally long sounds are ignored: runs of three or more of the
 * same letter ("Wiii", "Zzz"), a doubled letter in a short sound word ("Hmm", "Mm"), and the letter
 * right before an ellipsis or a dash. A doubled letter in an ordinary word ("till", "alla") is checked.
 */
export function longestLetter(line: Pick<TtsLine, 'timings'>): number {
  const t = line.timings;
  const isLetter = (k: number) => /\p{L}/u.test(t[k]?.char ?? '');
  const same = (k: number, c: string) => t[k]?.char.toLowerCase() === c;
  let worst = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i].char.toLowerCase();
    if (!/\p{L}/u.test(c)) continue;
    let a = i;
    let b = i;
    while (same(a - 1, c)) a--;
    while (same(b + 1, c)) b++;
    let w0 = i;
    let w1 = i;
    while (isLetter(w0 - 1)) w0--;
    while (isLetter(w1 + 1)) w1++;
    const run = b - a + 1 >= 3 || (b > a && w1 - w0 + 1 <= 3);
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
const VOICED = 0.04; // quieter sound that is still a voice (breaths and room tone stay below)
const MAX_VOICED_IN_PAUSE = 0.5;

/**
 * Longest stretch of loud sound inside one pause, in seconds. The other known TTS glitch: the aligner
 * puts a 1-2 s pause after "!" or "," but the audio there is a garbled, stretched sound, not silence.
 * Pauses right after an intentional run of letters ("Wiii!", "Zzz…") are ignored.
 */
export function loudPause(line: Pick<TtsLine, 'timings'>, samples: Float32Array, sr = 16000): number {
  return pauseSound(line, samples, sr).loud;
}

/**
 * What is heard inside the pauses: the longest stretch of loud sound (`loud`) and, per pause, the total
 * time of any voice at all (`voiced`): extra words mumbled into a pause ("Nej, nej! [nej]") are quieter
 * and come in short bits, so they show up there.
 */
export function pauseSound(line: Pick<TtsLine, 'timings'>, samples: Float32Array, sr = 16000): { loud: number; voiced: number } {
  const t = line.timings;
  const isLetter = (c: string) => /\p{L}/u.test(c);
  const frame = Math.floor(0.05 * sr);
  let worst = 0;
  let voicedWorst = 0;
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
      let voiced = 0;
      // the first and last 0.1 s of a pause may still hold the end/start of a word
      const inner0 = a + Math.floor(0.1 * sr);
      const inner1 = b - Math.floor(0.1 * sr);
      for (let k = a; k + frame <= b; k += frame) {
        let e = 0;
        for (let m = k; m < k + frame; m++) e += samples[m] * samples[m];
        const rms = Math.sqrt(e / frame);
        run = rms > LOUD ? run + 0.05 : 0;
        worst = Math.max(worst, run);
        if (rms > VOICED && k >= inner0 && k + frame <= inner1) voiced += 0.05;
      }
      voicedWorst = Math.max(voicedWorst, voiced);
    }
    i = j;
  }
  return { loud: worst, voiced: voicedWorst };
}

/** How odd a real take sounds: 0 is clean; above 1 is a glitch (a stretched letter or a loud pause). */
export function oddness(cacheRoot: string, line: Pick<TtsLine, 'timings' | 'audio'>): number {
  const samples = decodeMono16k(path.join(cacheRoot, line.audio));
  const p = pauseSound(line, samples);
  return Math.max(longestLetter(line) / 0.6, p.loud / MAX_LOUD_PAUSE, p.voiced / MAX_VOICED_IN_PAUSE);
}

const MAX_RETAKES = 4;

/**
 * Get a line; post-processing (pitch) is applied to a cached raw take, so variants never re-bill.
 * Glitchy takes are re-recorded with a new seed (up to MAX_RETAKES) and the most normal take is used.
 * Deterministic: later runs pick the same take from the cache without billing.
 * `take` starts from a chosen take instead of the first (a script's `take`, picked by tools/voice-takes.ts).
 */
export async function getLine(
  cacheRoot: string,
  text: string,
  voice: VoiceConfig,
  fake: boolean,
  context?: LineContext,
  first = 0
): Promise<TtsLine & { retakes: number; glitchy: boolean }> {
  if (textParts(text).length > 1) return getJoinedLine(cacheRoot, text, voice, fake, context, first);
  const { post, ...raw } = voice;
  let best = await getRawLine(cacheRoot, text, raw, fake, first, context);
  let charsBilled = best.charsBilled;
  let retakes = 0;
  let worst = fake ? 0 : oddness(cacheRoot, best);
  if (worst > 1) {
    for (let take = first + 1; take <= first + MAX_RETAKES; take++) {
      const r = await getRawLine(cacheRoot, text, raw, fake, take, context);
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

/** Where a line is cut into parts that are voiced one at a time and joined ("Pro|sit!"). */
export const PART_MARK = '|';
const textParts = (text: string): string[] => text.split(PART_MARK).map((t) => t.trim()).filter(Boolean);
const JOIN_PAD = 0.01; // seconds of quiet kept on each side where two parts meet
const JOIN_FADE = 0.015; // the parts overlap this long, fading into each other, so no gap is heard (short, so a final "s" is not faded away)
const JOIN_QUIET = 0.006; // RMS below this is silence (a soft "s" sits around 0.01-0.02)

/** First and last moment with sound in some samples, in seconds. */
function soundSpan(x: Float32Array, sr: number): { start: number; end: number } {
  const fr = Math.round(sr / 100);
  let start = -1;
  let end = 0;
  for (let i = 0; i + fr <= x.length; i += fr) {
    let e = 0;
    for (let k = i; k < i + fr; k++) e += x[k] * x[k];
    if (Math.sqrt(e / fr) > JOIN_QUIET) {
      if (start < 0) start = i;
      end = i + fr;
    }
  }
  return { start: Math.max(0, start) / sr, end: end / sr };
}

/**
 * A line written in parts ("Pro|sit!"): each part is voiced on its own, with the line's context, and the parts
 * are joined where their sound starts and ends, fading into each other, so they run together like one word. For
 * a word the voice keeps getting wrong when it is said whole, but says right in pieces. Timings follow the joined
 * audio; the joined file is cached by its parts.
 */
async function getJoinedLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean, context: LineContext | undefined, first: number): Promise<TtsLine & { retakes: number; glitchy: boolean }> {
  const pieces = textParts(text);
  if (fake) return getLine(cacheRoot, pieces.join(''), voice, fake, context, first);
  const got = [];
  for (const t of pieces) got.push(await getLine(cacheRoot, t, voice, fake, context, first));
  const last = got.length - 1;
  const sr = 44100;
  const pcm = got.map((l) => decodePcm(path.join(cacheRoot, l.audio), sr));
  const cuts = pcm.map((x, i) => {
    const s = soundSpan(x, sr);
    const len = x.length / sr;
    return { a: i > 0 ? Math.max(0, s.start - JOIN_PAD) : 0, b: i < last ? Math.min(len, s.end + JOIN_PAD) : len };
  });
  const fade = Math.round(JOIN_FADE * sr);
  const key = crypto.createHash('sha256').update(JSON.stringify({ join: got.map((l) => l.audio), cuts, fade: JOIN_FADE, v: 3 })).digest('hex').slice(0, 20);
  const rel = `tts/${key}-join.mp3`;
  const abs = path.join(cacheRoot, rel);
  if (!fs.existsSync(abs)) {
    const segs = pcm.map((x, i) => x.subarray(Math.round(cuts[i].a * sr), Math.round(cuts[i].b * sr)));
    const out = new Float32Array(segs.reduce((n, x) => n + x.length, 0) - fade * last);
    let at = 0;
    segs.forEach((x, i) => {
      const f = i > 0 ? Math.min(fade, x.length) : 0;
      for (let k = 0; k < x.length; k++) {
        const fin = k < f ? k / f : 1; // this part fades in over the previous one's tail
        const tail = i < last ? x.length - k : Infinity;
        const fout = tail < fade ? tail / fade : 1;
        out[at + k] += x[k] * fin * fout;
      }
      at += x.length - (i < last ? fade : 0);
    });
    writeMp3(out, abs, sr);
  }
  const timings: CharTiming[] = [];
  let at = 0;
  got.forEach((l, i) => {
    const { a, b } = cuts[i];
    for (const c of l.timings) if (c.end > a && c.start < b) timings.push({ char: c.char, start: at + Math.max(0, c.start - a), end: at + Math.min(b, c.end) - a });
    at += b - a - (i < last ? JOIN_FADE : 0);
  });
  return {
    key,
    audio: rel,
    durationSec: at,
    timings,
    fake,
    cached: got.every((l) => l.cached),
    charsBilled: got.reduce((n, l) => n + l.charsBilled, 0),
    retakes: got.reduce((n, l) => n + l.retakes, 0),
    glitchy: got.some((l) => l.glitchy),
  };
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

async function getRawLine(cacheRoot: string, text: string, voice: VoiceConfig, fake: boolean, take: number, context?: LineContext): Promise<TtsLine> {
  const dir = path.join(cacheRoot, 'tts');
  fs.mkdirSync(dir, { recursive: true });
  const key = lineKey(text, voice, fake, take, context);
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
    const r = await synthesizeWithTimestamps(text, voice, take ? 1000 + take : undefined, context);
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
