// Build the review page's files for an episode: one video per scene, the list of lines (plus the stretches without
// lines) with their times in it, and each line's voice on its own. Then publish out/review/ as an artifact.
//
//   npx tsx tools/review.ts ep03            # out/ep03.mp4 + out/ep03.timeline.json -> out/review/ep03/
//
// out/review/index.html is the page (copied from tools/review/index.html); out/review/episodes.json lists the
// episodes that have been built. Scene videos are 960×540 H.264 with AAC, small enough to publish a whole episode.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BACKGROUNDS } from '../src/backgrounds';
import { CHARACTERS } from '../src/characters';
import type { Timeline } from '../src/timeline/build';

const ROOT = path.resolve(import.meta.dirname, '..');
const name = process.argv[2];
if (!name) {
  console.error('usage: npx tsx tools/review.ts <episode, e.g. ep03>');
  process.exit(1);
}
const video = path.join(ROOT, 'out', `${name}.mp4`);
const tl: Timeline = JSON.parse(fs.readFileSync(path.join(ROOT, 'out', `${name}.timeline.json`), 'utf8'));
const OUT = path.join(ROOT, 'out', 'review');
const EP = path.join(OUT, name);
for (const d of ['c', 't', 's', 'v']) fs.rmSync(path.join(EP, d), { recursive: true, force: true }); // c, t: older per-line clips
for (const d of ['s', 'v']) fs.mkdirSync(path.join(EP, d), { recursive: true });

const fps = tl.fps;
const sec = (f: number) => Math.round((f / fps) * 100) / 100;
const who = (id: string) => (id === 'narrator' ? 'Berättaren' : (CHARACTERS[id]?.name ?? id));

export interface Item {
  id: string;
  /** Running number in the episode, shown as #n on the page: what you say when you point at a clip. */
  n: number;
  scene: number;
  /** Start and end in the episode, seconds. */
  t0: number;
  t1: number;
  kind: 'line' | 'moment';
  speaker?: string;
  chorus?: string[];
  text: string;
  voice?: string;
}

// what happens in a stretch without lines: music, sounds, magic, who moves
function describe(f0: number, f1: number): string {
  const inside = <T extends { from: number }>(xs: T[]) => xs.filter((x) => x.from >= f0 && x.from < f1);
  const parts: string[] = [];
  const music = inside(tl.music).map((m) => m.cue);
  if (music.length) parts.push(`musik: ${music.join(', ')}`);
  const fx = inside(tl.fx).map((e) => e.kind);
  if (fx.length) parts.push(`magi: ${[...new Set(fx)].join(', ')}`);
  const moving = [...new Set(inside(tl.moves).map((m) => who(m.character)))];
  if (moving.length) parts.push(`rör sig: ${moving.join(', ')}`);
  const acts = [...new Set(inside(tl.actions).map((a) => `${who(a.character)} ${a.action}`))].slice(0, 4);
  if (acts.length) parts.push(acts.join(', '));
  const sfx = [...new Set(inside(tl.sfx).map((s) => s.sound))];
  if (sfx.length) parts.push(`ljud: ${sfx.join(', ')}`);
  return parts.join(' · ') || 'Utan repliker';
}

const items: Item[] = [];
const PAD = Math.round(0.3 * fps);
const GAP = Math.round(2.5 * fps); // a pause at least this long gets its own clip
const MAX_MOMENT = Math.round(8 * fps);
tl.scenes.forEach((sc, si) => {
  const end = sc.from + sc.durationInFrames;
  // one item per line (a chorus is one line said by several)
  const lines = new Map<number, Timeline['audio']>();
  for (const a of tl.audio) if (a.from >= sc.from && a.from < end) lines.set(a.from, [...(lines.get(a.from) ?? []), a]);
  const starts = [...lines.keys()].sort((a, b) => a - b);
  let k = 0;
  const add = (it: Omit<Item, 'id' | 'n' | 'scene'>) => {
    const id = `s${si}-${String(++k).padStart(2, '0')}`;
    items.push({ ...it, id, n: items.length + 1, scene: si });
  };
  const moments = (f0: number, f1: number) => {
    for (let f = f0; f1 - f >= Math.round(1.2 * fps); f += MAX_MOMENT) {
      const g1 = Math.min(f1, f + MAX_MOMENT);
      add({ t0: sec(f), t1: sec(g1), kind: 'moment', text: describe(f, g1) });
    }
  };
  let cursor = sc.from;
  for (const s of starts) {
    const group = lines.get(s)!;
    if (s - cursor >= GAP) moments(cursor, s - PAD);
    const len = Math.max(...group.map((a) => a.durationInFrames));
    const main = group[0];
    add({
      t0: sec(Math.max(sc.from, s - PAD)),
      t1: sec(Math.min(end, s + len + PAD)),
      kind: 'line',
      speaker: who(main.character),
      ...(group.length > 1 ? { chorus: group.slice(1).map((a) => who(a.character)) } : {}),
      text: main.text,
      voice: `${name}/v/${path.basename(main.src)}`,
    });
    cursor = s + len;
  }
  if (end - cursor >= GAP) moments(cursor, end);
});

const scenes = tl.scenes.map((s, i) => ({
  index: i,
  place: BACKGROUNDS[s.background]?.name ?? s.background,
  background: s.background,
  t0: sec(s.from),
  t1: sec(s.from + s.durationInFrames),
  video: `${name}/s/${i}.mp4`,
  poster: `${name}/s/${i}.jpg`,
}));

// cut the scene videos and posters, a few at a time; copy the voices
const jobs: string[][] = [];
for (const sc of scenes) {
  jobs.push(['-ss', sc.t0.toFixed(2), '-i', video, '-t', (sc.t1 - sc.t0).toFixed(2), '-vf', 'scale=960:-2', '-c:v', 'libx264', '-preset', 'veryfast',
    '-crf', '30', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(OUT, sc.video)]);
  jobs.push(['-ss', Math.min(sc.t0 + 2, (sc.t0 + sc.t1) / 2).toFixed(2), '-i', video, '-frames:v', '1', '-vf', 'scale=960:-2', '-q:v', '5', path.join(OUT, sc.poster)]);
}
for (const it of items) {
  if (it.voice) {
    const src = tl.audio.find((a) => it.voice!.endsWith(path.basename(a.src)))!.src;
    fs.copyFileSync(path.join(ROOT, 'cache', src), path.join(OUT, it.voice));
  }
}
const run = (args: string[]) =>
  new Promise<void>((ok, fail) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
    p.on('exit', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${args.join(' ')}`))));
  });
let next = 0;
let done = 0;
await Promise.all(
  Array.from({ length: Math.max(2, os.cpus().length) }, async () => {
    while (next < jobs.length) {
      await run(jobs[next++]);
      if (++done % 40 === 0) console.log(`  ${done}/${jobs.length}`);
    }
  }),
);

const rendered = fs.statSync(video).mtime.toISOString();
fs.writeFileSync(path.join(EP, 'items.json'), JSON.stringify({ episode: name, title: tl.title, rendered, duration: sec(tl.durationInFrames), scenes, items }));
const listFile = path.join(OUT, 'episodes.json');
const list: { episode: string; title: string; rendered: string }[] = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')) : [];
fs.writeFileSync(listFile, JSON.stringify([...list.filter((e) => e.episode !== name), { episode: name, title: tl.title, rendered }].sort((a, b) => a.episode.localeCompare(b.episode))));
fs.copyFileSync(path.join(ROOT, 'tools', 'review', 'index.html'), path.join(OUT, 'index.html'));
const size = (d: string) => fs.readdirSync(d).reduce((n, f) => n + fs.statSync(path.join(d, f)).size, 0);
console.log(`✔ out/review/${name}: ${scenes.length} scenes, ${items.length} lines and moments, ${(['s', 'v'].reduce((n, d) => n + size(path.join(EP, d)), 0) / 1e6).toFixed(1)} MB`);
