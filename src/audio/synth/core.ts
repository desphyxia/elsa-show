// A tiny deterministic synthesizer: stereo float buffers, envelopes, filters,
// seeded noise and a soft reverb. Everything the show sounds like is made here.
export const SR = 44100;

export class Stereo {
  l: Float32Array;
  r: Float32Array;
  constructor(public length: number) {
    this.l = new Float32Array(length);
    this.r = new Float32Array(length);
  }
  static seconds(s: number) {
    return new Stereo(Math.ceil(s * SR));
  }
  /** Add a mono signal at time t (s) with gain and pan (−1 left … 1 right, equal power). */
  addMono(sig: Float32Array, t: number, gain = 1, pan = 0) {
    const off = Math.round(t * SR);
    const a = ((Math.max(-1, Math.min(1, pan)) + 1) * Math.PI) / 4;
    const gl = Math.cos(a) * gain;
    const gr = Math.sin(a) * gain;
    for (let i = 0; i < sig.length; i++) {
      const j = off + i;
      if (j < 0) continue;
      if (j >= this.length) break;
      this.l[j] += sig[i] * gl;
      this.r[j] += sig[i] * gr;
    }
  }
  addStereo(src: Stereo, t: number, gain = 1) {
    const off = Math.round(t * SR);
    for (let i = 0; i < src.length; i++) {
      const j = off + i;
      if (j < 0) continue;
      if (j >= this.length) break;
      this.l[j] += src.l[i] * gain;
      this.r[j] += src.r[i] * gain;
    }
  }
  /** Multiply by a per-sample gain curve (e.g. ducking). */
  applyGain(g: Float32Array) {
    for (let i = 0; i < this.length; i++) {
      this.l[i] *= g[i] ?? 1;
      this.r[i] *= g[i] ?? 1;
    }
  }
}

/** Seeded PRNG (mulberry32) → white noise in [−1, 1). */
export function noiseGen(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Attack/decay envelope: linear attack (s), exponential decay with time constant tau (s). */
export const adEnv = (t: number, attack: number, tau: number) => (t < attack ? t / attack : Math.exp(-(t - attack) / tau));

/** One-pole low-pass / high-pass filters (cutoff in Hz), in place. */
export function lowpass(x: Float32Array, hz: number) {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / SR);
  let y = 0;
  for (let i = 0; i < x.length; i++) x[i] = y += a * (x[i] - y);
  return x;
}
export function highpass(x: Float32Array, hz: number) {
  const a = 1 - Math.exp((-2 * Math.PI * hz) / SR);
  let lp = 0;
  for (let i = 0; i < x.length; i++) {
    lp += a * (x[i] - lp);
    x[i] = x[i] - lp;
  }
  return x;
}
/** Resonant band-pass (biquad, constant peak gain), in place. */
export function bandpass(x: Float32Array, hz: number, q = 2) {
  const w = (2 * Math.PI * hz) / SR;
  const alpha = Math.sin(w) / (2 * q);
  const b0 = alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * Math.cos(w);
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] - b0 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    x[i] = y;
  }
  return x;
}

/** Sum of decaying sine partials: [ratio, amp, tau]. The building block of bells, glockenspiel and music box. */
export function partials(hz: number, dur: number, parts: [number, number, number][], attack = 0.002, phaseSeed = 0): Float32Array {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (const [ratio, amp, tau] of parts) {
    const f = hz * ratio;
    if (f > SR / 2.2) continue;
    const ph = (phaseSeed * 0.7 + ratio) % (2 * Math.PI);
    const w = (2 * Math.PI * f) / SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] += amp * adEnv(t, attack, tau) * Math.sin(w * i + ph);
    }
  }
  return out;
}

/** A filtered noise burst (snow crunches, swishes, breaths). */
export function noiseBurst(seed: number, dur: number, env: (t: number) => number, shape?: (x: Float32Array) => void): Float32Array {
  const rnd = noiseGen(seed);
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rnd();
  shape?.(out);
  for (let i = 0; i < n; i++) out[i] *= env(i / SR);
  return out;
}

/** Soft stereo reverb (Schroeder: parallel damped combs + allpasses). Returns the wet signal only. */
export function reverb(src: Stereo, size = 1, damp = 0.35, feedback = 0.8): Stereo {
  const out = new Stereo(src.length + Math.round(1.5 * SR));
  const combsL = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => Math.round(d * size));
  const combsR = combsL.map((d) => d + 23);
  const aps = [556, 441, 341].map((d) => Math.round(d * size));
  const run = (inp: Float32Array, combs: number[], dst: Float32Array) => {
    const tmp = new Float32Array(dst.length);
    for (const d of combs) {
      const buf = new Float32Array(d);
      let idx = 0;
      let lp = 0;
      for (let i = 0; i < dst.length; i++) {
        const y = buf[idx];
        lp = y * (1 - damp) + lp * damp;
        buf[idx] = (i < inp.length ? inp[i] : 0) + lp * feedback;
        tmp[i] += y;
        idx = (idx + 1) % d;
      }
    }
    for (const d of aps) {
      const buf = new Float32Array(d);
      let idx = 0;
      for (let i = 0; i < dst.length; i++) {
        const b = buf[idx];
        const y = -tmp[i] + b;
        buf[idx] = tmp[i] + b * 0.5;
        tmp[i] = y;
        idx = (idx + 1) % d;
      }
    }
    for (let i = 0; i < dst.length; i++) dst[i] = tmp[i] / combs.length;
  };
  run(src.l, combsL, out.l);
  run(src.r, combsR, out.r);
  return out;
}

/** Gentle peak limiter + 16-bit stereo WAV encoding. */
export function toWav(buf: Stereo, ceiling = 0.89): Buffer {
  let peak = 0;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf.l[i]), Math.abs(buf.r[i]));
  const g = peak > ceiling ? ceiling / peak : 1;
  const n = buf.length;
  const b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * 4, 4);
  b.write('WAVE', 8);
  b.write('fmt ', 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 4, 28);
  b.writeUInt16LE(4, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    // soft clip for safety, then quantise
    const sl = Math.tanh(buf.l[i] * g * 1.1) / 1.1;
    const sr = Math.tanh(buf.r[i] * g * 1.1) / 1.1;
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sl)) * 32767), 44 + i * 4);
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sr)) * 32767), 46 + i * 4);
  }
  return b;
}
