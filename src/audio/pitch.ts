// Median pitch (F0) of a voice clip, by autocorrelation on voiced frames.
// Used to keep each character's voice at a steady pitch from line to line.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');

function decodeMono16k(file: string): Float32Array {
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

/** Median F0 in Hz over voiced frames (0 if none found). */
export function medianF0(file: string): number {
  const x = decodeMono16k(file);
  const sr = 16000;
  const n = 640;
  const lo = Math.floor(sr / 450);
  const hi = Math.floor(sr / 80);
  const w = new Float32Array(n);
  const f0s: number[] = [];
  for (let i = 0; i + n < x.length; i += n / 2) {
    let rms = 0;
    for (let j = 0; j < n; j++) {
      w[j] = x[i + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / (n - 1)));
      rms += w[j] * w[j];
    }
    if (Math.sqrt(rms / n) < 0.02) continue;
    let ac0 = 0;
    for (let j = 0; j < n; j++) ac0 += w[j] * w[j];
    let best = -Infinity;
    let bk = lo;
    for (let k = lo; k <= hi; k++) {
      let s = 0;
      for (let j = 0; j + k < n; j++) s += w[j] * w[j + k];
      if (s > best) {
        best = s;
        bk = k;
      }
    }
    if (best > 0.4 * ac0) f0s.push(sr / bk);
  }
  if (!f0s.length) return 0;
  f0s.sort((a, b) => a - b);
  return f0s[Math.floor(f0s.length / 2)];
}
