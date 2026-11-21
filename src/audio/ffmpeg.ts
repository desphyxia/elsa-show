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
