// Timeline -> per-frame motion for the 3D renderer (Blender). The 2D motion engine is the single
// source of truth for every movement (gaits, actions, turning, springs, blinking, lip sync); this
// exports what it computes, and blender/animate3d.py turns it into 3D bone rotations.
//   npx tsx tools/export-motion3d.ts out/acting-reel.timeline.json [--from 0] [--to 300] [--step 1]
//   -> out/acting-reel.motion3d.json
import fs from 'node:fs';
import { BACKGROUNDS } from '../src/backgrounds';
import { CHARACTERS } from '../src/characters';
import { cameraRaw } from '../src/render/camera';
import { characterFrame } from '../src/render/frame';
import { bodyAt, bodyTurn, motionTracks, presenceAt, sceneAt, seedFor } from '../src/render/motion-cache';
import type { Expression } from '../src/rig/types';
import type { Timeline } from '../src/timeline/build';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a));
if (!file) {
  console.error('usage: npx tsx tools/export-motion3d.ts <x.timeline.json> [--from F] [--to F] [--step N]');
  process.exit(1);
}
const opt = (f: string, d: number) => (args.includes(f) ? Number(args[args.indexOf(f) + 1]) : d);
const tl = JSON.parse(fs.readFileSync(file, 'utf8')) as Timeline;
const from = opt('--from', 0);
const to = Math.min(opt('--to', tl.durationInFrames - 1), tl.durationInFrames - 1);
const step = opt('--step', 1);
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Parts the 3D rigs use (rotations in the screen plane, plus dx/dy offsets for a few). */
const PARTS = [
  'arm-l-upper', 'arm-l-lower', 'arm-r-upper', 'arm-r-lower', 'head', 'body', 'foot-l', 'foot-r', 'braid', 'braid-l', 'braid-r', 'cape',
  'arm-l', 'arm-r', 'torso', 'base', 'leg-l', 'leg-r', 'hair',
  'neck', 'ear-l', 'ear-r', 'tail', 'leg-fl', 'leg-fr', 'leg-bl', 'leg-br', 'leg-f', 'leg-b', 'capelet',
];

function expressionNow(id: string, frame: number): Expression {
  let e: Expression = 'neutral';
  for (const x of tl.expressions) if (x.character === id && x.from <= frame) e = x.expression;
  return e;
}

const tracks = motionTracks(tl);
const frames: unknown[] = [];
for (let f = from; f <= to; f += step) {
  const sc = sceneAt(tl, f);
  const si = tl.scenes.indexOf(sc);
  const bg = BACKGROUNDS[sc.background];
  const fxList = tl.fx.filter((e) => e.from >= sc.from && e.from < sc.from + sc.durationInFrames);
  const cam = cameraRaw(tl, f); // 3D may zoom out wider than the 2D stage allows
  const chars: Record<string, unknown> = {};
  for (const c of sc.cast) {
    const rig = CHARACTERS[c.character];
    const pres = presenceAt(tl, rig.id, f);
    const tr = tracks.get(rig.id)!;
    if (!pres.visible || Number.isNaN(tr.x[f])) continue;
    const { state, body, mirror } = characterFrame(tl, rig, f);
    const ov = bodyAt(tl, rig, seedFor(tl, rig.id), f).overrides;
    const pose: Record<string, number[]> = {};
    for (const p of PARTS) {
      const t = state.pose?.[p];
      if (!t) continue;
      const v = [r2(t.rot ?? 0), r2(t.dx ?? 0), r2(t.dy ?? 0)];
      if (v.some((x) => x !== 0)) pose[p] = v;
    }
    chars[rig.id] = {
      x: Math.round(tr.x[f] * tl.width * 10) / 10, // stage px
      y: r2(tr.yOff[f]), // px, negative = up (hills, bridges, slides)
      ...(tr.z[f] ? { z: r2(tr.z[f]) } : {}), // depth into the place, 0 = front … 1 = back
      turn: r2(bodyTurn(tr.turn[f], ov)),
      mirror: mirror ? 1 : 0,
      pop: r2(pres.pop),
      lift: r2(body.lift), rot: r2(body.rot), sx: r2(body.sx), sy: r2(body.sy),
      ...(body.pivot ? { pivot: body.pivot } : {}),
      ...(body.sit ? { sit: r2(body.sit) } : {}),
      pose,
      ex: ov.expression ?? expressionNow(rig.id, f),
      mouth: state.mouth ?? 'rest',
      ...(state.eyeShape ? { eyes: state.eyeShape } : {}),
      ...(state.blink ? { blink: 1 } : {}),
      lid: r2(state.lid ?? 0),
      look: (state.look ?? [0, 0]).map(r2),
      ...(state.cross ? { cross: r2(state.cross) } : {}),
      ...(state.hidden?.length ? { hidden: state.hidden } : {}),
    };
  }
  frames.push({ f, scene: si, bg: sc.background, cam: { x: Math.round(cam.cx), y: Math.round(cam.cy), zoom: Math.round(cam.zoom * 1000) / 1000 }, chars });
}
const out = file.replace(/\.timeline\.json$/, '.motion3d.json');
fs.writeFileSync(out, JSON.stringify({ fps: tl.fps, width: tl.width, height: tl.height, title: tl.title, from, to, step, scenes: tl.scenes.map((s) => ({ from: s.from, durationInFrames: s.durationInFrames, background: s.background })), fx: tl.fx, props: tl.props, audio: tl.audio, soundtrack: tl.soundtrack, frames }));
console.log(`${out}: ${frames.length} frames`);
