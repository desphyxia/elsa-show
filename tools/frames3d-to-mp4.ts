// Rendered 3D frames + the timeline's sound (music, effects, voices) -> MP4.
//   npx tsx tools/frames3d-to-mp4.ts out/acting-reel.timeline.json [--frames out/3d/acting-reel] [--every 1] [--out out/3d/acting-reel.mp4]
// Uses whatever frame-NNNNN.png files exist (from blender/animate3d.py); sound starts at the first one.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { buildSoundtrack } from '../src/audio/soundtrack';
import { toWav } from '../src/audio/synth/core';
import type { Timeline } from '../src/timeline/build';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const FF_DIR = path.join(ROOT, 'node_modules/@remotion/compositor-linux-x64-gnu');
const args = process.argv.slice(2);
const opt = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const tlFile = args.find((a) => a.endsWith('.timeline.json'));
if (!tlFile) {
  console.error('usage: npx tsx tools/frames3d-to-mp4.ts <x.timeline.json> [--frames dir] [--every N] [--out file.mp4]');
  process.exit(1);
}
const tl = JSON.parse(fs.readFileSync(tlFile, 'utf8')) as Timeline;
const name = path.basename(tlFile, '.timeline.json');
const dir = path.resolve(opt('--frames') ?? path.join(ROOT, 'out', '3d', name));
const every = Number(opt('--every') ?? 1);
const out = path.resolve(opt('--out') ?? path.join(ROOT, 'out', '3d', `${name}.mp4`));
const audioOnly = opt('--audio-only');
const frames = audioOnly ? [] : fs.readdirSync(dir).filter((f) => /^frame-\d{5}\.png$/.test(f)).sort();
if (!audioOnly && !frames.length) throw new Error(`no frames in ${dir}`);
const first = audioOnly ? 0 : Number(frames[0].slice(6, 11));
const last = audioOnly ? tl.durationInFrames - 1 : Number(frames[frames.length - 1].slice(6, 11));
const fps = tl.fps / every;

// the frames, in order, each shown for `every` timeline frames
const list = path.join(audioOnly ? path.dirname(path.resolve(audioOnly)) : dir, 'frames.txt');
if (!audioOnly) fs.writeFileSync(list, frames.map((f) => `file '${path.join(dir, f)}'\nduration ${(every / tl.fps).toFixed(5)}`).join('\n') + `\nfile '${path.join(dir, frames[frames.length - 1])}'\n`);

// sound: the music/effects track (cached by content, as in the 2D tool) plus every voice line
const key = crypto.createHash('sha256').update(JSON.stringify({ v: 1, timeline: { ...tl, soundtrack: undefined } })).digest('hex').slice(0, 20);
const st = path.join(CACHE, 'sound', `${key}.wav`);
if (!fs.existsSync(st)) {
  fs.mkdirSync(path.dirname(st), { recursive: true });
  fs.writeFileSync(st, toWav(buildSoundtrack(tl)));
}
const t0 = first / tl.fps;
const dur = (last + every - first) / tl.fps;
const voices = tl.audio.filter((a) => a.from + a.durationInFrames > first && a.from <= last);
const off = audioOnly ? 1 : 2; // input index of the first voice
const inputs = audioOnly ? ['-ss', t0.toFixed(3), '-i', st] : ['-f', 'concat', '-safe', '0', '-i', list, '-ss', t0.toFixed(3), '-i', st];
for (const v of voices) inputs.push('-i', path.join(CACHE, v.src));
const mix = voices.map((v, i) => {
  const delay = Math.max(0, Math.round(((v.from - first) / tl.fps) * 1000));
  const skip = Math.max(0, (first - v.from) / tl.fps);
  return `[${i + off}:a]atrim=start=${skip.toFixed(3)},asetpts=PTS-STARTPTS,volume=${v.volume ?? 1},adelay=${delay}|${delay},aformat=channel_layouts=stereo[v${i}]`;
});
const filter = [...mix, `[${off - 1}:a]aformat=channel_layouts=stereo[st]`, `[st]${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length + 1}:normalize=0:duration=first[a]`].join(';');
if (audioOnly) {
  fs.mkdirSync(path.dirname(path.resolve(audioOnly)), { recursive: true });
  execFileSync(path.join(FF_DIR, 'ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '[a]',
    '-c:a', 'aac', '-b:a', '192k', '-t', dur.toFixed(3), '-f', 'mp4', audioOnly], { env: { ...process.env, LD_LIBRARY_PATH: FF_DIR }, stdio: 'inherit' });
  console.log(`${audioOnly}: ${dur.toFixed(1)} s of sound, ${voices.length} voice lines`);
  process.exit(0);
}
execFileSync(path.join(FF_DIR, 'ffmpeg'), [
  '-hide_banner', '-loglevel', 'error', '-y', ...inputs,
  '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(fps),
  '-c:a', 'aac', '-b:a', '160k', '-t', dur.toFixed(3), '-movflags', '+faststart', out,
], { env: { ...process.env, LD_LIBRARY_PATH: FF_DIR }, stdio: 'inherit' });
console.log(`${path.relative(process.cwd(), out)}: ${frames.length} frames, ${dur.toFixed(1)} s, ${voices.length} voice lines`);
