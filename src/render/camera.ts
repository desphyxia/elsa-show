// The camera. A smooth track computed once per timeline:
//  - "auto": frames everyone on stage (follows walkers through wide places)
//  - script shots: wide, group, medium, close, follow
//  - Elsa's magic adds a gentle push-in toward her, then pulls back to reveal the result
// Everything eases; there are no cuts inside a scene.
import { BACKGROUNDS, groundAt, stageWidth } from '../backgrounds';
import { CHARACTERS } from '../characters';
import type { FxEvent } from '../fx';
import { clamp, easeInOut } from '../motion/core';
import type { Timeline } from '../timeline/build';
import { motionTracks, presenceAt, sceneAt, stageScale } from './motion-cache';

export interface Camera {
  zoom: number;
  /** Stage point (px) the camera centres on. */
  cx: number;
  cy: number;
}

import type { Shot } from './shots';
export { SHOTS, type Shot } from './shots';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where a character is on stage this frame (px): feet, top of head, face centre, half width. */
function bodyBox(tl: Timeline, id: string, frame: number) {
  const tr = motionTracks(tl).get(id);
  if (!tr || Number.isNaN(tr.x[frame])) return null;
  const rig = CHARACTERS[id];
  const s = stageScale(rig, tl);
  const sc = sceneAt(tl, frame);
  const bg = BACKGROUNDS[sc.background];
  const x = tr.x[frame] * tl.width;
  const feet = bg.ground * tl.height + tr.yOff[frame];
  const [, fy, , fh] = rig.faceBox;
  return {
    x,
    feet,
    top: feet - (rig.ground - fy + 20) * s,
    face: feet - (rig.ground - (fy + fh / 2)) * s,
    faceH: fh * s,
    half: rig.size[0] * 0.3 * s,
  };
}

/** The shot the script asks for at this frame (latest camera beat in the scene). */
function shotAt(tl: Timeline, frame: number) {
  const sc = sceneAt(tl, frame);
  let ev: Timeline['cameras'][number] | undefined;
  for (const c of tl.cameras) if (c.from >= sc.from && c.from <= frame) ev = c;
  return ev ?? { from: sc.from, shot: 'auto' as Shot, on: [] as string[] };
}

function targetFor(tl: Timeline, frame: number): Camera {
  const W = tl.width;
  const H = tl.height;
  const sc = sceneAt(tl, frame);
  const bg = BACKGROUNDS[sc.background];
  const stageW = stageWidth(bg) * W;
  const shot = shotAt(tl, frame);
  const visible = sc.cast
    .map((c) => c.character)
    .filter((id) => presenceAt(tl, id, frame).visible)
    .map((id) => ({ id, b: bodyBox(tl, id, frame) }))
    .filter((v): v is { id: string; b: NonNullable<ReturnType<typeof bodyBox>> } => !!v.b && v.b.x > -0.05 * W && v.b.x < stageW + 0.05 * W);
  const pick = shot.on.length ? visible.filter((v) => shot.on.includes(v.id)) : visible;
  const groundY = groundAt(bg, (pick[0]?.b.x ?? stageW / 2) / W) * H;
  const frameGroup = (vs: typeof visible, maxZoom: number): Camera => {
    if (!vs.length) return { zoom: 1, cx: Math.min(stageW / 2, W / 2), cy: H / 2 };
    const minX = Math.min(...vs.map((v) => v.b.x - v.b.half));
    const maxX = Math.max(...vs.map((v) => v.b.x + v.b.half));
    const minY = Math.min(...vs.map((v) => v.b.top));
    const maxY = Math.max(...vs.map((v) => v.b.feet));
    const mx = 0.12 * W;
    const zoom = clamp(Math.min(W / (maxX - minX + 2 * mx), H / (maxY - minY + 0.2 * H)), 1, maxZoom);
    const cx = (minX + maxX) / 2;
    // keep the feet in the lower part of the frame
    const cy = Math.max((minY + maxY) / 2, maxY + 0.07 * H - H / (2 * zoom));
    return { zoom, cx, cy };
  };
  const one = pick[0]?.b;
  switch (shot.shot) {
    case 'wide':
      return { zoom: 1, cx: visible.length ? visible.reduce((a, v) => a + v.b.x, 0) / visible.length : stageW / 2, cy: H / 2 };
    case 'group':
      return frameGroup(pick, 1.7);
    case 'medium':
      if (!one) break;
      return { zoom: clamp((0.8 * H) / (one.feet - one.top), 1, 2.2), cx: one.x, cy: (one.top + one.feet) / 2 - 0.04 * H };
    case 'close':
      if (!one) break;
      return { zoom: clamp((0.42 * H) / one.faceH, 1.4, 3), cx: one.x, cy: one.face + 0.04 * H };
    case 'follow': {
      if (!one) break;
      // lead the walker: aim where they will be in ~0.4 s, so they stay in the picture
      const tr = motionTracks(tl).get(pick[0].id)!;
      const ahead = tr.x[Math.min(tl.durationInFrames - 1, frame + Math.round(0.4 * tl.fps))];
      const lead = Number.isNaN(ahead) ? one.x : ahead * W + (ahead * W - one.x) * 0.6;
      return { zoom: 1.15, cx: lead, cy: Math.max(H / 2, groundY + 0.07 * H - H / 2.3) };
    }
  }
  return frameGroup(visible, 1.15);
}

function clampToStage(c: Camera, W: number, H: number, stageW: number): Camera {
  const hw = W / (2 * c.zoom);
  const hh = H / (2 * c.zoom);
  return { zoom: c.zoom, cx: clamp(c.cx, hw, Math.max(hw, stageW - hw)), cy: clamp(c.cy, hh, H - hh) };
}

function buildTrack(tl: Timeline): Camera[] {
  const out: Camera[] = [];
  let cur: Camera | null = null;
  let scene = -1;
  for (let f = 0; f < tl.durationInFrames; f++) {
    const sc = sceneAt(tl, f);
    const bg = BACKGROUNDS[sc.background];
    const stageW = stageWidth(bg) * tl.width;
    const tgt = clampToStage(targetFor(tl, f), tl.width, tl.height, stageW);
    if (sc.from !== scene || !cur) {
      cur = tgt; // a new place starts already framed
      scene = sc.from;
    } else {
      const shot = shotAt(tl, f).shot;
      const k = 1 - Math.exp(-1 / tl.fps / (shot === 'follow' ? 0.25 : shot !== 'auto' ? 0.45 : 0.7));
      cur = {
        zoom: Math.exp(lerp(Math.log(cur.zoom), Math.log(tgt.zoom), k)),
        cx: lerp(cur.cx, tgt.cx, k),
        cy: lerp(cur.cy, tgt.cy, k),
      };
    }
    out.push(clampToStage(cur, tl.width, tl.height, stageW));
  }
  return out;
}

let trackKey = '';
let trackVal: Camera[] = [];
export function cameraTrack(tl: Timeline): Camera[] {
  const key = `${tl.title}|${tl.durationInFrames}|${tl.cameras.length}|${tl.moves.length}|${tl.fx.length}|${JSON.stringify(tl.cameras).length}`;
  if (key !== trackKey) {
    trackVal = buildTrack(tl);
    trackKey = key;
  }
  return trackVal;
}

/** How much each spell pushes in (big building spells push more). */
const PUSH: Record<FxEvent['kind'], number> = {
  snowflakes: 0.16,
  frostWave: 0.12,
  iceBridge: 0.18,
  iceSlide: 0.14,
  snowCreature: 0.22,
  nightLight: 0.24,
  frostWriting: 0.08,
  wobble: 0.14,
};

/** The camera at a frame: the smooth track plus the magic push-in. */
export function cameraAt(tl: Timeline, fxList: FxEvent[], frame: number, groundY: number): Camera {
  const W = tl.width;
  const H = tl.height;
  const base = cameraTrack(tl)[Math.min(frame, tl.durationInFrames - 1)] ?? { zoom: 1, cx: W / 2, cy: H / 2 };
  const sc = sceneAt(tl, frame);
  const stageW = stageWidth(BACKGROUNDS[sc.background]) * W;
  let zoom = base.zoom;
  let wMax = 0;
  let fx = 0;
  let fy = 0;
  for (const e of fxList) {
    const t = (frame - e.from) / tl.fps;
    const dur = e.durationInFrames / tl.fps;
    const w = Math.min(easeInOut(clamp(t / 0.9)), 1 - easeInOut(clamp((t - dur * 0.65) / (dur * 0.35 + 0.8))));
    if (w <= 0) continue;
    zoom = Math.max(zoom, base.zoom * (1 + PUSH[e.kind] * w));
    if (w > wMax) {
      wMax = w;
      fx = (e.kind === 'frostWave' ? e.cx : (e.cx * 2 + e.x1) / 3) * W;
      fy = groundY - 0.32 * H;
    }
  }
  let cx = lerp(base.cx, fx, wMax * 0.8);
  let cy = lerp(base.cy, fy, wMax * 0.6);
  // keep frost writing and night lights in the frame
  for (const e of fxList) {
    if ((e.kind !== 'frostWriting' && e.kind !== 'nightLight') || frame < e.from || frame > e.until) continue;
    const top = e.y * H - (e.kind === 'frostWriting' ? 0.16 : 0.2) * H;
    if (top < cy - H / (2 * zoom)) zoom = Math.max(1, Math.min(zoom, H / (2 * Math.max(1e-3, cy - top))));
    cy = Math.min(cy, top + H / (2 * zoom));
  }
  return clampToStage({ zoom, cx, cy }, W, H, stageW);
}

export const cameraTransform = (c: Camera, W: number, H: number) =>
  `translate(${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}) scale(${c.zoom.toFixed(4)}) translate(${(-c.cx).toFixed(1)} ${(-c.cy).toFixed(1)})`;
