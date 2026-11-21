// Fake TTS: silent WAV with an estimated duration and evenly spread character
// timings, so the whole pipeline can run without spending credits.
import type { CharTiming } from './types';

/** Estimated pace at normal speed: about 15 characters per second (measured on the real voices), plus a little lead-out. */
export function estimateDuration(text: string, speed = 1): number {
  const chars = [...text].length;
  const commas = (text.match(/[,;:]/g) ?? []).length;
  return (chars / 15 + commas * 0.1 + 0.15) / speed;
}

export function fakeTimings(text: string, duration: number): CharTiming[] {
  const chars = [...text];
  const speak = duration - 0.15;
  const step = speak / Math.max(1, chars.length);
  return chars.map((c, i) => ({ char: c, start: i * step, end: (i + 1) * step }));
}

export function silentWav(durationSec: number, sampleRate = 22050): Buffer {
  const samples = Math.ceil(durationSec * sampleRate);
  const data = samples * 2;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + data, 4);
  b.write('WAVE', 8);
  b.write('fmt ', 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); // PCM
  b.writeUInt16LE(1, 22); // mono
  b.writeUInt32LE(sampleRate, 24);
  b.writeUInt32LE(sampleRate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(data, 40);
  return b;
}
