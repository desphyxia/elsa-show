// The camera. A smooth track computed once per timeline:
//  - "auto": frames everyone on stage (follows walkers through wide places)
//  - script shots: wide, group, medium, close, follow
//  - Elsa's magic adds a gentle push-in toward her, then pulls back to reveal the result
// Everything eases; there are no cuts inside a scene.
// The camera never crops the scene much: everyone on stage stays in the picture, and it
// pushes in at most MAX_ZOOM. Shots on someone just lean the framing toward them.
import { BACKGROUNDS, depthAt, groundAt, stageTop, stageWidth } from '../backgrounds';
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

/** The furthest the camera ever pushes in (1 = the whole screen-wide stage). */
export const MAX_ZOOM = 1.0;

/** Room left on each side of the group when the camera has to move (share of the screen width). */
const ROOM = 0.1;

/** Where a character is on stage this frame (px): feet, top of head, face centre, half width. */
function bodyBox(tl: Timeline, id: string, frame: number) {
  const tr = motionTracks(tl).get(id);
  if (!tr || Number.isNaN(tr.x[frame])) return null;
  const rig = CHARACTERS[id];
  const sc = sceneAt(tl, frame);
  const bg = BACKGROUNDS[sc.background];
  const dz = depthAt(bg, tr.z[frame]);
  const s = stageScale(rig, tl) * dz.scale;
  const x = tr.x[frame] * tl.width;
  const feet = (bg.ground + dz.dy) * tl.height + tr.yOff[frame];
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

/** Characters on stage this frame (body boxes), with their move: where they are heading, if moving. */
function onStage(tl: Timeline, frame: number) {
  const W = tl.width;
  const sc = sceneAt(tl, frame);
  const stageW = stageWidth(BACKGROUNDS[sc.background]) * W;
  const out: { id: string; b: NonNullable<ReturnType<typeof bodyBox>>; to?: number; leaving: boolean }[] = [];
  for (const c of sc.cast) {
    if (!presenceAt(tl, c.character, frame).visible) continue;
    const b = bodyBox(tl, c.character, frame);
    if (!b) continue;
    const mv = tl.moves.find((m) => m.character === c.character && frame >= m.from && frame < m.from + m.durationInFrames);
    const to = mv ? mv.x1 * W : undefined;
    const offStage = (x: number) => x < -0.02 * W || x > stageW + 0.02 * W;
    // walking off the stage: let them go (the camera stays with the others)
    const leaving = to !== undefined && offStage(to);
    const here = !offStage(b.x);
    if (!here && (to === undefined || leaving)) continue;
    out.push({ id: c.character, b, to: to !== undefined && !offStage(to) ? to : undefined, leaving });
  }
  return out;
}

/**
 * The camera holds still. It only moves when it has to:
 *  - someone is about to walk in (the camera makes room early, so they enter into the picture),
 *  - the group no longer fits (it pans, and in 3D it may zoom out; 2D can only pan),
 *  - the script asks it to follow a walker ("follow").
 * It never zooms in and never leans toward whoever is talking.
 */
function buildTrack(tl: Timeline): Camera[] {
  const W = tl.width;
  const H = tl.height;
  const out: Camera[] = [];
  let cur: Camera | null = null;
  let tgt: Camera | null = null;
  let scene = -1;
  const k = 1 - Math.exp(-1 / tl.fps / 0.6); // unhurried, smooth moves
  const kFollow = 1 - Math.exp(-1 / tl.fps / 0.3);
  const margin = 0.06 * W;
  const cyFor = (zoom: number) => tl.height * 0.9 - 0.4 * H / zoom; // keeps the ground line where it is in the frame
  // tall places (a long hill): the camera also rises and sinks, dy px above the usual height (≤ 0)
  let dy = 0;
  for (let f = 0; f < tl.durationInFrames; f++) {
    const sc = sceneAt(tl, f);
    const bg = BACKGROUNDS[sc.background];
    const stageW = stageWidth(bg) * W;
    const top = stageTop(bg) * H;
    const shot = shotAt(tl, f);
    const people = onStage(tl, f).filter((p) => !p.leaving || p.b.x > 0);
    // the stretch that has to be in the picture: where everyone is, and where walkers are heading
    let lo = Infinity;
    let hi = -Infinity;
    for (const p of people) {
      if (p.leaving) continue;
      // someone walking somewhere counts where they are heading, not where they set off from
      // (an entrance starts outside the picture: framing that would pull the camera away from everyone)
      const x = p.to !== undefined ? p.to : p.b.x;
      lo = Math.min(lo, x - p.b.half);
      hi = Math.max(hi, x + p.b.half);
    }
    const fit = (zoom: number, cx: number): Camera => {
      if (!Number.isFinite(lo)) return { zoom, cx, cy: cyFor(zoom) };
      const half = W / (2 * zoom) - margin;
      if (lo >= cx - half && hi <= cx + half) return { zoom, cx, cy: cyFor(zoom) }; // everyone fits: hold
      // it has to move: frame the whole group in the middle, with room on both sides,
      // zooming out only if they do not fit (3D; 2D can only pan, clamped to the stage)
      const z = Math.min(zoom, Math.max(0.55, W / (hi - lo + 2 * ROOM * W)));
      return { zoom: z, cx: (lo + hi) / 2, cy: cyFor(z) };
    };
    // how high the camera wants to be: the lowest feet on the usual ground line of the picture,
    // unless that would cut off someone's head higher up
    const wantDy = (group: typeof people) => {
      if (!top || !group.length) return 0;
      const feet = Math.max(...group.map((p) => p.b.feet));
      const head = Math.min(...group.map((p) => p.b.top));
      return clamp(Math.min(feet - 0.9 * H, head - 0.05 * H), -top, 0);
    };
    if (sc.from !== scene || !cur) {
      // a new place starts already framed: everyone in, the stage's edges respected
      scene = sc.from;
      const mid = Number.isFinite(lo) ? (lo + hi) / 2 : W / 2;
      dy = wantDy(people);
      cur = fit(1, clamp(mid, W / 2, Math.max(W / 2, stageW - W / 2)));
      cur.cy += dy;
      tgt = cur;
    }
    if (shot.shot === 'follow' && shot.on.length) {
      const p = people.find((x) => x.id === shot.on[0]) ?? onStage(tl, f).find((x) => x.id === shot.on[0]);
      if (p) {
        // lead the walker: aim where they will be in ~0.4 s
        const tr = motionTracks(tl).get(p.id)!;
        const ahead = tr.x[Math.min(tl.durationInFrames - 1, f + Math.round(0.4 * tl.fps))];
        const lead = Number.isNaN(ahead) ? p.b.x : ahead * W + (ahead * W - p.b.x) * 0.6;
        // and up or down the hill with them, looking ahead: down a slope their feet sit a bit higher in the picture
        // (and whoever rides with them, the lowest one's feet kept in the picture)
        if (top) {
          const step = (Number.isNaN(ahead) ? p.b.x / W : ahead) - p.b.x / W;
          let feet = -Infinity;
          let head = Infinity;
          for (const q of people) {
            if (Math.abs(q.b.x - p.b.x) > 0.45 * W) continue;
            const qx = q.b.x / W;
            const d = (groundAt(bg, qx + step) - groundAt(bg, qx)) * H;
            feet = Math.max(feet, q.b.feet + d);
            head = Math.min(head, q.b.top + d);
          }
          // the lowest feet on the usual ground line if everyone fits, otherwise the group in the middle
          const want = feet - head < 0.85 * H ? feet - 0.9 * H : (feet + head) / 2 - 0.5 * H;
          dy += (clamp(want, -top, 0) - dy) * kFollow;
        }
        tgt = { zoom: cur.zoom, cx: lead, cy: cyFor(cur.zoom) + dy };
        cur = { zoom: cur.zoom, cx: cur.cx + (lead - cur.cx) * kFollow, cy: cyFor(cur.zoom) + dy };
        out.push(cur);
        continue;
      }
    }
    // hold: only move if someone would otherwise be (or come) out of the picture; never zoom back in
    tgt = fit(Math.min(cur.zoom, tgt!.zoom), tgt!.cx);
    dy += (wantDy(people) - dy) * k;
    cur = {
      zoom: Math.exp(lerp(Math.log(cur.zoom), Math.log(tgt.zoom), k)),
      cx: lerp(cur.cx, tgt.cx, k),
      cy: cyFor(Math.exp(lerp(Math.log(cur.zoom), Math.log(tgt.zoom), k))) + dy,
    };
    out.push(cur);
  }
  return out;
}

function clampToStage(c: Camera, W: number, H: number, stageW: number, top = 0): Camera {
  const hw = W / (2 * c.zoom);
  const hh = H / (2 * c.zoom);
  return { zoom: c.zoom, cx: clamp(c.cx, hw, Math.max(hw, stageW - hw)), cy: clamp(c.cy, hh - top, H - hh) };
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

/** The camera at a frame, for the 3D renderer: may zoom out wider than the 2D stage allows. */
export function cameraRaw(tl: Timeline, frame: number): Camera {
  return cameraTrack(tl)[Math.min(frame, tl.durationInFrames - 1)] ?? { zoom: 1, cx: tl.width / 2, cy: tl.height / 2 };
}

/** The camera at a frame, for 2D: never closer than the whole screen width, never past the stage's edges. */
export function cameraAt(tl: Timeline, _fxList: FxEvent[], frame: number, _groundY: number): Camera {
  const W = tl.width;
  const H = tl.height;
  const base = cameraRaw(tl, frame);
  const sc = sceneAt(tl, frame);
  const stageW = stageWidth(BACKGROUNDS[sc.background]) * W;
  // 2D keeps the ground line where it is, except in tall places, where the camera rises with the hill
  const dy = base.cy - (H * 0.9 - (0.4 * H) / base.zoom);
  return clampToStage({ zoom: Math.max(1, base.zoom), cx: base.cx, cy: H / 2 + dy }, W, H, stageW, stageTop(BACKGROUNDS[sc.background]) * H);
}

export const cameraTransform = (c: Camera, W: number, H: number) =>
  `translate(${(W / 2).toFixed(1)} ${(H / 2).toFixed(1)}) scale(${c.zoom.toFixed(4)}) translate(${(-c.cx).toFixed(1)} ${(-c.cy).toFixed(1)})`;
