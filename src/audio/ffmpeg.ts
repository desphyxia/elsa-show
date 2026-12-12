// Locate an ffmpeg binary: $FFMPEG_PATH, the one bundled with Remotion, or the system one.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');

export function ffmpeg(args: string[]): void {
  const bundled = path.join(ROOT, 'node_modules/@remotion/compositor-linux-x64-gnu');
  const bin = process.env.FFMPEG_PATH ?? (fs.existsSync(path.join(bundled, 'ffmpeg')) ? path.join(bundled, 'ffmpeg') : 'ffmpeg');
  const env = { ...process.env };
  if (bin.startsWith(bundled)) env.LD_LIBRARY_PATH = [bundled, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  execFileSync(bin, ['-hide_banner', '-v', 'error', '-y', ...args], { env, stdio: ['ignore', 'ignore', 'inherit'] });
}

/** Pitch-shift without changing duration (so character timestamps stay valid). */
export function pitchShift(input: string, output: string, pitch: number, sampleRate = 44100): void {
  const tempo = 1 / pitch;
  ffmpeg(['-i', input, '-af', `asetrate=${Math.round(sampleRate * pitch)},aresample=${sampleRate},atempo=${tempo.toFixed(5)}`, '-c:a', 'libmp3lame', '-b:a', '128k', output]);
}

/** Decode any audio file to mono float samples in [-1, 1] at `sampleRate` (through 16-bit WAV, which every ffmpeg build has). */
export function decodePcm(input: string, sampleRate = 44100): Float32Array {
  const buf = ffmpegOut(['-i', input, '-ac', '1', '-ar', String(sampleRate), '-f', 'wav', '-c:a', 'pcm_s16le', '-']);
  // find the data chunk: ffmpeg may write other chunks (LIST) before it
  let at = 12;
  while (at + 8 <= buf.length && buf.toString('ascii', at, at + 4) !== 'data') at += 8 + buf.readUInt32LE(at + 4);
  const from = at + 8;
  const pcm = new Int16Array(buf.buffer.slice(buf.byteOffset + from, buf.byteOffset + from + Math.floor((buf.length - from) / 2) * 2));
  return Float32Array.from(pcm, (v) => v / 32768);
}

/** Encode mono float samples to an MP3 file. */
export function writeMp3(samples: Float32Array, output: string, sampleRate = 44100): void {
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + samples.length * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  ffmpegOut(['-f', 'wav', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', output], wav);
}

function ffmpegOut(args: string[], input?: Buffer): Buffer {
  const bundled = path.join(ROOT, 'node_modules/@remotion/compositor-linux-x64-gnu');
  const bin = process.env.FFMPEG_PATH ?? (fs.existsSync(path.join(bundled, 'ffmpeg')) ? path.join(bundled, 'ffmpeg') : 'ffmpeg');
  const env = { ...process.env };
  if (bin.startsWith(bundled)) env.LD_LIBRARY_PATH = [bundled, env.LD_LIBRARY_PATH].filter(Boolean).join(':');
  return execFileSync(bin, ['-hide_banner', '-v', 'error', '-y', ...args], { env, input, maxBuffer: 256 * 1024 * 1024 });
}
