// Instruments for the show's music: glockenspiel, music box, celesta, plucked bass,
// a soft pad, sleigh bells, shaker and wood block. Winter-bright and gentle.
import { SR, adEnv, bandpass, highpass, lowpass, midiHz, noiseBurst, noiseGen, partials } from './core';

/** Glockenspiel: bright metal bar (inharmonic partials), short ring. */
export const glock = (note: number, vel = 1) =>
  scale(partials(midiHz(note), 1.6, [[1, 1, 0.7], [2.756, 0.45, 0.25], [5.404, 0.2, 0.12], [8.933, 0.08, 0.06]], 0.0015, note), 0.5 * vel);

/** Music box: thin comb tines, long gentle ring. */
export const musicBox = (note: number, vel = 1) =>
  scale(partials(midiHz(note), 2.6, [[1, 1, 1.1], [2, 0.25, 0.45], [3.01, 0.12, 0.25], [4.2, 0.05, 0.15]], 0.002, note), 0.45 * vel);

/** Celesta: soft, round, sparkly. */
export const celesta = (note: number, vel = 1) =>
  scale(partials(midiHz(note), 1.8, [[1, 1, 0.8], [2, 0.35, 0.35], [4, 0.1, 0.15]], 0.003, note), 0.42 * vel);

/** Plucked bass (Karplus–Strong string). */
export function pizz(note: number, vel = 1, dur = 0.9): Float32Array {
  const f = midiHz(note);
  const n = Math.ceil(dur * SR);
  const p = Math.max(2, Math.round(SR / f));
  const rnd = noiseGen(note * 97 + 13);
  const buf = new Float32Array(p);
  for (let i = 0; i < p; i++) buf[i] = rnd();
  const out = new Float32Array(n);
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const a = buf[idx];
    const b = buf[(idx + 1) % p];
    buf[idx] = 0.5 * (a + b) * 0.994;
    out[i] = a;
    idx = (idx + 1) % p;
  }
  lowpass(out, 900);
  for (let i = 0; i < n; i++) out[i] *= adEnv(i / SR, 0.004, 0.35) * 0.9 * vel;
  return out;
}

/** Soft pad: a few detuned sines with a slow swell (for night, magic, the lullaby). */
export function pad(notes: number[], dur: number, vel = 1): Float32Array {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (const note of notes) {
    const f = midiHz(note);
    for (const [det, amp] of [[0, 1], [0.004, 0.6], [-0.005, 0.6], [1, 0.12]] as const) {
      const ff = det === 1 ? f * 2 : f * (1 + det);
      const w = (2 * Math.PI * ff) / SR;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 0.8);
        out[i] += amp * env * Math.sin(w * i + 0.3 * Math.sin(2 * Math.PI * 0.2 * t));
      }
    }
  }
  return scale(out, (0.09 * vel) / Math.max(1, notes.length * 0.6));
}

/** Sleigh bells: a cluster of tiny metal jingles. */
export function sleigh(seed: number, vel = 1): Float32Array {
  const rnd = noiseGen(seed);
  const out = new Float32Array(Math.ceil(0.35 * SR));
  for (let k = 0; k < 5; k++) {
    const f = 3800 + rnd() * 2500 + 2500;
    const d = Math.round((0.004 + 0.02 * Math.abs(rnd())) * SR);
    const p = partials(f, 0.3, [[1, 1, 0.07], [1.47, 0.6, 0.05], [2.21, 0.3, 0.03]], 0.0005, k + seed);
    for (let i = 0; i < p.length && i + d < out.length; i++) out[i + d] += p[i] * 0.25;
  }
  const n = noiseBurst(seed + 7, 0.12, (t) => adEnv(t, 0.002, 0.03), (x) => highpass(x, 6000));
  for (let i = 0; i < n.length; i++) out[i] += n[i] * 0.3;
  return scale(out, 0.35 * vel);
}

export const shaker = (seed: number, vel = 1) => scale(noiseBurst(seed, 0.09, (t) => adEnv(t, 0.012, 0.025), (x) => highpass(x, 5000)), 0.18 * vel);

export const woodblock = (note = 84, vel = 1) =>
  scale(
    mix(partials(midiHz(note), 0.2, [[1, 1, 0.04], [2.3, 0.4, 0.02]], 0.0005), noiseBurst(note, 0.03, (t) => adEnv(t, 0.0005, 0.008), (x) => bandpass(x, 2500, 3))),
    0.35 * vel
  );

export function scale(x: Float32Array, g: number) {
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
}
export function mix(a: Float32Array, b: Float32Array) {
  const out = new Float32Array(Math.max(a.length, b.length));
  for (let i = 0; i < a.length; i++) out[i] += a[i];
  for (let i = 0; i < b.length; i++) out[i] += b[i];
  return out;
}
