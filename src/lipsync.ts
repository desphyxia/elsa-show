// Character timestamps (from ElevenLabs `with-timestamps`) -> one mouth shape per frame.
import type { LipShape } from './rig/types';
import type { CharTiming } from './tts/types';

const VOWEL: Record<string, LipShape> = {
  a: 'a', á: 'a', à: 'a', ä: 'a', æ: 'a',
  e: 'e', é: 'e', è: 'e', i: 'e',
  o: 'o', å: 'o', ó: 'o',
  u: 'u', y: 'u', ö: 'u', ø: 'u', ü: 'u',
};
const CLOSED = new Set(['m', 'b', 'p', 'f', 'v']);
/** Consonants keep a smaller version of the neighbouring vowel. */
const REDUCE: Record<LipShape, LipShape> = { a: 'e', e: 'e', o: 'u', u: 'u', mbp: 'e', rest: 'e' };

export function charShape(c: string, prev: LipShape): LipShape | 'hold' {
  const ch = c.toLowerCase();
  if (VOWEL[ch]) return VOWEL[ch];
  if (CLOSED.has(ch)) return 'mbp';
  if (/[.!?…,;:]/.test(ch)) return 'rest';
  if (/\s/.test(ch)) return 'hold';
  if (/\p{L}/u.test(ch)) return REDUCE[prev];
  return 'hold';
}

/** Per-frame mouth shapes for a line of `frames` frames. */
export function mouthTrack(timings: CharTiming[], fps: number, frames: number): LipShape[] {
  // shape per character, resolving holds
  const shapes: LipShape[] = [];
  let prev: LipShape = 'rest';
  for (const t of timings) {
    const s = charShape(t.char, prev);
    const v: LipShape = s === 'hold' ? prev : s;
    shapes.push(v);
    prev = v;
  }
  const out: LipShape[] = [];
  let i = 0;
  const end = timings.length ? timings[timings.length - 1].end : 0;
  for (let f = 0; f < frames; f++) {
    const t = (f + 0.5) / fps;
    if (t >= end || !timings.length) {
      out.push('rest');
      continue;
    }
    while (i < timings.length - 1 && timings[i].end <= t) i++;
    // long silent gaps between words close the mouth
    const gap = timings[i].start > t ? timings[i].start - t : 0;
    out.push(gap > 0.12 ? 'rest' : shapes[i]);
  }
  return smooth(out);
}

/** Remove 1-frame flickers (keep closures: they read well even when short). */
export function smooth(track: LipShape[]): LipShape[] {
  const out = track.slice();
  for (let f = 1; f < out.length - 1; f++) {
    if (out[f] !== out[f - 1] && out[f] !== out[f + 1] && out[f] !== 'mbp') out[f] = out[f - 1];
  }
  return out;
}
