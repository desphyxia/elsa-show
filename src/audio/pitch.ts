// Median pitch (F0) of a voice clip, by autocorrelation on voiced frames.
// Used to keep each character's voice at a steady pitch from line to line.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');

/** Decode any audio file to mono 16 kHz samples in [-1, 1]. */
export function decodeMono16k(file: string): Float32Array {
  const bundled = path.join(ROOT, 'node_modules/@remotion/compositor-linux-x64-gnu');
  const bin = process.env.FFMPEG_PATH ?? (fs.existsSync(path.join(bundled, 'ffmpeg')) ? path.join(bundled, 'ffmpeg') : 'ffmpeg');
  const env = { ...process.env, LD_LIBRARY_PATH: [bundled, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':') };
  const buf = execFileSync(bin, ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'wav', '-c:a', 'pcm_s16le', '-'], {
    env,
    maxBuffer: 256 * 1024 * 1024,
  });
  const pcm = new Int16Array(buf.buffer, buf.byteOffset + 44, Math.floor((buf.length - 44) / 2));
  const out = new Float32Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = pcm[i] / 32768;
  return out;
}

/**
 * Median F0 in Hz over voiced frames (0 if none found), using YIN
 * (cumulative mean normalised difference), which avoids the octave errors of plain autocorrelation.
 */
export function medianF0(file: string, fmin = 80, fmax = 500): number {
  const x = decodeMono16k(file);
  const sr = 16000;
  const n = 1024;
  const tmax = Math.floor(sr / fmin);
  const tmin = Math.floor(sr / fmax);
  const win = n - tmax;
  const d = new Float64Array(tmax);
  const f0s: number[] = [];
  for (let i = 0; i + n + tmax < x.length; i += n / 2) {
    let rms = 0;
    for (let j = 0; j < n; j++) rms += x[i + j] * x[i + j];
    if (Math.sqrt(rms / n) < 0.02) continue;
    for (let t = 1; t < tmax; t++) {
      let s2 = 0;
      for (let j = 0; j < win; j++) {
        const diff = x[i + j] - x[i + j + t];
        s2 += diff * diff;
      }
      d[t] = s2;
    }
    // cumulative mean normalised difference
    let run = 0;
    let tau = -1;
    const cm = new Float64Array(tmax);
    cm[0] = 1;
    for (let t = 1; t < tmax; t++) {
      run += d[t];
      cm[t] = run > 0 ? (d[t] * t) / run : 1;
    }
    for (let t = tmin; t < tmax; t++) {
      if (cm[t] < 0.12) {
        while (t + 1 < tmax && cm[t + 1] < cm[t]) t++;
        tau = t;
        break;
      }
    }
    if (tau > 0) f0s.push(sr / tau);
  }
  if (!f0s.length) return 0;
  f0s.sort((a, b) => a - b);
  return f0s[Math.floor(f0s.length / 2)];
}
