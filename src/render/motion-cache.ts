// Per-timeline precomputation of everything that depends on history:
// positions along moves, smoothed turning, facing, and follow-through springs.
// Computed once per timeline (Remotion renders frames out of order).
import { BACKGROUNDS, depthAt, groundAt } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { DRIFT_SINK, surfaceY, wobbleBall } from '../fx';
import { easeInOut, lerp } from '../motion/core';
import {
  accel, actionFrame, arms, gaitFrame, idleLayer, overridePose, scalePose, springTrack, stance, talkGesture,
  type ActionFrame, type Pose,
} from '../motion';
import { mergePoses } from '../rig/render';
import type { CharacterRig } from '../rig/types';
import { DEPTH_DISTANCE, type PropState, type Timeline } from '../timeline/build';

/** Stage scale: character frame units -> 1080p pixels (times the rig's sceneScale). */
export const STAGE_SCALE = 1.6;

export function stageScale(rig: CharacterRig, tl: Timeline): number {
  return rig.sceneScale * STAGE_SCALE * (tl.height / 1080);
}

export function sceneAt(tl: Timeline, frame: number) {
  let s = tl.scenes[0];
  for (const x of tl.scenes) if (frame >= x.from) s = x;
  return s;
}

export interface Body {
  pose: Pose;
  lift: number;
  rot: number;
  sx: number;
  sy: number;
  pivot?: [number, number];
  /** Sitting on the ground, 0..1 (for 3D). */
  sit?: number;
  overrides: Partial<Pick<ActionFrame, 'expression' | 'mouth' | 'eyes' | 'lid' | 'turn' | 'face' | 'faceW' | 'look' | 'cross'>>;
  particles: { x: number; y: number; r: number }[];
  /** Direction of an active move (−1/+1) or 0. */
  moveDir: number;
}

/** Body pose from stance + walking + actions + personal idle (no face, turn or springs yet). */
export function bodyAt(tl: Timeline, rig: CharacterRig, seed: number, frame: number): Body {
  const t = frame / tl.fps;
  let base: Pose = stance(rig);
  let add: Pose = {};
  const body: Body = { pose: {}, lift: 0, rot: 0, sx: 1, sy: 1, overrides: {}, particles: [], moveDir: 0 };
  let busy = 0;
  const e = rig.motion.style.expressiveness;
  // gestures while talking (underneath moves and actions, which win)
  for (const sp of tl.speech) {
    if (sp.character !== rig.id || frame < sp.from || frame >= sp.from + sp.mouth.length) continue;
    const g = talkGesture(rig, frame - sp.from, sp.mouth.length, sp.accents, tl.fps, seed * 101 + sp.from);
    base = overridePose(base, g.target, g.w);
    body.rot += g.lean * e;
    body.lift += g.lift * e;
    busy = Math.max(busy, g.w * 0.6);
  }
  for (const m of tl.moves) {
    if (m.character !== rig.id || frame < m.from || frame > m.from + m.durationInFrames) continue;
    const dir = Math.sign(m.x1 - m.x0) || 1;
    // walking straight in or out of the room: the body stays facing the front
    const sideways = !intoRoom(m);
    const g = gaitFrame(rig, m.gait, (frame - m.from) / tl.fps, m.durationInFrames / tl.fps, dir, seed * 31 + m.from);
    base = overridePose(base, g.target, g.targetW);
    add = mergePoses(add, g.add);
    body.lift += g.lift;
    body.rot += g.rot;
    body.sx *= g.sx;
    body.sy *= g.sy;
    body.particles.push(...g.particles);
    body.moveDir = !sideways ? 0 : m.pose === 'backwards' ? -dir : dir;
    if (m.pose) {
      // riding styles, eased in and out over the first/last 0.35 s of the move
      const tm = (frame - m.from) / tl.fps;
      const w = Math.max(0, Math.min(1, tm / 0.35, (m.durationInFrames / tl.fps - tm) / 0.6));
      const ww = w * w * (3 - 2 * w);
      if (m.pose === 'onBack' && rig.motion.kind === 'reindeer') {
        // roll onto his back, legs up and kicking happily, head up to see where he's going
        const k = Math.sin(2 * Math.PI * 2.2 * tm);
        body.rot += 180 * ww;
        body.pivot = [rig.size[0] * 0.62, rig.ground - 96];
        body.lift -= 50 * ww;
        add = mergePoses(add, {
          'leg-fl': { rot: (25 + 12 * k) * ww }, 'leg-fr': { rot: (40 - 12 * k) * ww },
          'leg-bl': { rot: (-25 - 12 * k) * ww }, 'leg-br': { rot: (-40 + 12 * k) * ww },
          neck: { rot: -45 * ww }, [rig.motion.head]: { rot: -140 * ww },
        });
      } else if (m.pose === 'armsUp' || m.pose === 'onBack') {
        // arms straight up in the air, with a happy little wave
        const wv = 8 * Math.sin(2 * Math.PI * 1.6 * tm);
        base = overridePose(base, arms(rig, 142 + wv, -8, -142 + wv, 8), ww);
      }
    }
    busy = 1;
  }
  for (const a of tl.actions) {
    if (a.character !== rig.id || frame < a.from || frame > a.from + a.durationInFrames) continue;
    // a held action freezes halfway, in its pose, instead of ending (it lasts until the scene ends)
    const dur = a.durationInFrames / tl.fps;
    const at = (frame - a.from) / tl.fps;
    const f = actionFrame(rig, a.action, a.hold ? Math.min(at, dur / 2) : at, { dur, dir: a.dir, seed: seed * 17 + a.from });
    if (f.sit) body.sit = Math.max(body.sit ?? 0, f.sit);
    base = overridePose(base, f.target, f.targetW);
    // expressive characters do everything a bit bigger
    add = mergePoses(add, scalePose(f.add, e));
    body.lift += f.lift * e;
    body.rot += f.rot * e;
    body.sx *= 1 + (f.sx - 1) * e;
    body.sy *= 1 + (f.sy - 1) * e;
    if (f.pivot) body.pivot = f.pivot;
    if (f.particles) body.particles.push(...f.particles);
    for (const k of ['expression', 'mouth', 'eyes', 'lid', 'turn', 'face', 'faceW', 'look', 'cross'] as const) {
      if (f[k] !== undefined) (body.overrides as Record<string, unknown>)[k] = f[k];
    }
    busy = Math.max(busy, f.targetW > 0 ? f.targetW : 0.6);
  }
  const idle = idleLayer(rig, t, seed, 1 - busy);
  body.lift += idle.lift;
  body.rot += idle.rot;
  body.pose = mergePoses(base, add, idle.add);
  return body;
}

/** A move that mostly goes into (or out of) the room rather than sideways. */
export const intoRoom = (m: Timeline['moves'][number]) => Math.abs(m.x1 - m.x0) < 0.6 * Math.abs((m.z1 ?? 0) - (m.z0 ?? 0)) * DEPTH_DISTANCE;

export interface Track {
  /** Stage x (0..1) per frame; NaN when not in the scene. */
  x: Float32Array;
  /** Depth per frame (0 = front, 1 = back). */
  z: Float32Array;
  turn: Float32Array;
  /** Facing for mirroring (−1/0/+1). */
  heading: Int8Array;
  /** Vertical offset (stage px, negative = up) when standing on an ice structure. */
  yOff: Float32Array;
  /** Tilt in degrees (sitting in a sled on a slope). */
  tilt: Float32Array;
  /** x before riders are seated along a tilted sled (what a sled that follows this character goes by). */
  flatX: Float32Array;
  springs: { part: string; rot: Float32Array }[];
}

function buildTracks(tl: Timeline): Map<string, Track> {
  const ids = new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.character)));
  const N = tl.durationInFrames;
  const tracks = new Map<string, Track>();
  // 1) positions and facing
  for (const id of ids) {
    const x = new Float32Array(N).fill(NaN);
    const z = new Float32Array(N);
    const heading = new Int8Array(N);
    const moves = tl.moves.filter((m) => m.character === id);
    const faces = tl.faces.filter((f) => f.character === id);
    const rig = CHARACTERS[id];
    for (let f = 0; f < N; f++) {
      const sc = sceneAt(tl, f);
      const c = sc.cast.find((k) => k.character === id);
      if (!c) continue;
      let pos = c.x;
      let depth = c.depth ?? 0;
      let head = 0;
      let lastEvent = -1;
      for (const m of moves) {
        if (m.from < sc.from || m.from > f) continue;
        const u = Math.min(1, (f - m.from) / m.durationInFrames);
        // mostly constant speed, with soft starts and stops
        const p = 0.7 * u + 0.3 * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
        pos = m.x0 + (m.x1 - m.x0) * p;
        depth = (m.z0 ?? 0) + ((m.z1 ?? 0) - (m.z0 ?? 0)) * p;
        const dir = intoRoom(m) ? 0 : Math.sign(m.x1 - m.x0) * (m.pose === 'backwards' ? -1 : 1);
        if (u < 1) head = dir;
        else if (rig.motion.mirrorWhenFacingRight) head = dir; // Sven keeps facing the way he went
        else head = 0;
        lastEvent = m.from;
      }
      for (const fc of faces) {
        if (fc.from < sc.from || fc.from > f || fc.from < lastEvent) continue;
        const moving = moves.some((m) => f >= m.from && f < m.from + m.durationInFrames);
        if (!moving) head = fc.dir;
      }
      x[f] = pos;
      z[f] = depth;
      heading[f] = head;
    }
    // follow the terrain (hills) — and Elsa's ice when walking/sliding on it, or her giant
    // snowball when riding it (the rider's x then follows the ball, into the snowdrift).
    // Stepping back onto plain ground is eased, so nobody pops out of a drift in one frame.
    const yOff = new Float32Array(N);
    const ease = 1 - Math.exp(-1 / tl.fps / 0.12);
    let lastScene = -1;
    let y = 0;
    for (let f = 0; f < N; f++) {
      if (Number.isNaN(x[f])) {
        lastScene = -1;
        continue;
      }
      const sc = sceneAt(tl, f);
      const bg = BACKGROUNDS[sc.background];
      const baseY = bg.ground * tl.height;
      let target = (groundAt(bg, x[f]) - bg.ground) * tl.height;
      let on: string | undefined = sc.cast.find((k) => k.character === id)?.on;
      for (const m of moves) if (m.from >= sc.from && m.from <= f) on = m.on;
      const fx = on ? tl.fx.find((e) => e.id === on && e.from >= sc.from && e.from <= f) : undefined;
      const surface = on && !fx ? bg.surfaces?.[on] : undefined;
      let ice = false;
      if (surface) {
        // up on the bed (or bench…): eased both ways, a little hop up or down
        const px = x[f] * 1920;
        if (px >= surface.x0 && px <= surface.x1) target = (surface.y / 1080 - bg.ground - depthAt(bg, z[f]).dy) * tl.height;
      } else if (fx?.kind === 'wobble') {
        const b = wobbleBall(fx, (f - fx.from) / tl.fps, fx.durationInFrames / tl.fps, tl.width, tl.height, baseY);
        x[f] = b.x / tl.width;
        target = b.y - b.R - baseY + DRIFT_SINK * (tl.height / 1080) * b.drift;
        ice = true;
      } else if (fx) {
        const sy = surfaceY(fx, x[f] * tl.width, tl.width, tl.height, baseY);
        if (sy !== null) {
          target = sy - baseY;
          ice = true;
        }
      }
      y = ice || lastScene !== sc.from ? target : y + (target - y) * ease;
      yOff[f] = y;
      lastScene = sc.from;
    }
    tracks.set(id, { x, z, turn: new Float32Array(N), heading, yOff, tilt: new Float32Array(N), flatX: x.slice(), springs: [] });
  }
  sledRiders(tl, tracks);
  // 2) smoothed turning: walking direction > explicit facing > toward whoever speaks
  for (const [id, tr] of tracks) {
    const k = 1 - Math.exp(-1 / tl.fps / 0.12);
    let turn = 0;
    const exprs = tl.expressions.filter((e) => e.character === id);
    let ei = -1;
    for (let f = 0; f < N; f++) {
      while (ei + 1 < exprs.length && exprs[ei + 1].from <= f) ei++;
      if (Number.isNaN(tr.x[f])) continue;
      const asleep = ei >= 0 && exprs[ei].expression === 'sover';
      const moving = tl.moves.some((m) => m.character === id && f >= m.from && f < m.from + m.durationInFrames);
      let target = tr.heading[f] * (moving ? 1 : 0.7);
      if (!moving && tr.heading[f] === 0 && !asleep) {
        const sp = tl.speech.find((s) => s.character !== id && f >= s.from && f < s.from + s.mouth.length);
        const ox = sp ? tracks.get(sp.character)?.x[f] : undefined;
        if (ox !== undefined && !Number.isNaN(ox)) target = Math.sign(ox - tr.x[f]) * 0.35;
      }
      turn += (target - turn) * k;
      tr.turn[f] = turn;
    }
  }
  // 3) follow-through springs, driven by acceleration in the character's own frame units
  [...tracks.entries()].forEach(([id, tr]) => {
    const rig = CHARACTERS[id];
    if (!rig.motion.secondary.length) return;
    const s = stageScale(rig, tl);
    const xu = new Float32Array(N);
    const yu = new Float32Array(N);
    for (let f = 0; f < N; f++) {
      xu[f] = Number.isNaN(tr.x[f]) ? xu[Math.max(0, f - 1)] : (tr.x[f] * tl.width) / s;
      yu[f] = Number.isNaN(tr.x[f]) ? 0 : bodyAt(tl, rig, seedFor(tl, id), f).lift + tr.yOff[f] / s;
    }
    const ax = accel(xu, tl.fps);
    const ay = accel(yu, tl.fps);
    const mirror = (f: number) => (rig.motion.mirrorWhenFacingRight && tr.heading[f] > 0 ? -1 : 1);
    for (let f = 0; f < N; f++) ax[f] *= mirror(f);
    tr.springs = rig.motion.secondary.map((spec) => ({ part: spec.part, rot: springTrack(spec, ax, ay, tl.fps) }));
  });
  return tracks;
}

let cacheKey = '';
let cacheVal: Map<string, Track> | null = null;

/** Memoised per timeline (by content fingerprint, since Remotion may hand us fresh objects). */
export function motionTracks(tl: Timeline): Map<string, Track> {
  const key = `${tl.title}|${tl.durationInFrames}|${tl.moves.length}|${tl.actions.length}|${tl.speech.length}|${tl.faces.length}|${tl.fx.length}|${JSON.stringify(tl.moves).length}`;
  if (cacheVal && key === cacheKey) return cacheVal;
  cacheVal = buildTracks(tl);
  cacheKey = key;
  return cacheVal;
}

/** Seed per character: stable across scenes (index in the global cast list). */
export function seedFor(tl: Timeline, id: string): number {
  return [...new Set(tl.scenes.flatMap((s) => s.cast.map((c) => c.character)))].indexOf(id) + 1;
}

/** Is the character visible at this frame, and how far into a magical appearance (0..1, 1 = fully there)? */
export function presenceAt(tl: Timeline, id: string, frame: number): { visible: boolean; pop: number } {
  let ev: Timeline['presence'][number] | undefined;
  for (const p of tl.presence) if (p.character === id && p.from <= frame) ev = p;
  if (!ev) return { visible: true, pop: 1 };
  if (!ev.visible) return { visible: false, pop: 0 };
  if (ev.style !== 'magic') return { visible: true, pop: 1 };
  const u = Math.min(1, (frame - ev.from) / (0.45 * tl.fps));
  const c = 1.7;
  return { visible: true, pop: u >= 1 ? 1 : 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2 };
}

/** Where the whole body faces: the smoothed track, or an action's `face` blended in. */
export function bodyTurn(track: number, ov: Body['overrides']): number {
  if (ov.face === undefined) return track;
  const w = ov.faceW ?? 1;
  return track + (ov.face - track) * w;
}

/** A prop's state at a frame, gliding between states when the script asks for a tween. */
export function propStateAt(events: PropState[], frame: number): PropState | null {
  let i = -1;
  for (let k = 0; k < events.length; k++) if (events[k].from <= frame) i = k;
  if (i < 0) return null;
  const cur = events[i];
  const prev = events[i - 1];
  if (!prev || !cur.tween || frame >= cur.from + cur.tween || cur.attach || prev.attach) return cur;
  const u = easeInOut((frame - cur.from) / cur.tween);
  return { ...cur, x: lerp(prev.x, cur.x, u), z: lerp(prev.z ?? 0, cur.z ?? 0, u), y: lerp(prev.y, cur.y, u), scale: lerp(prev.scale, cur.scale, u), rot: lerp(prev.rot, cur.rot, u) };
}


/**
 * Riders sitting in a sled that follows the slope (a prop with `follow` + tilt): a rigid sled on a slope is
 * shorter across the picture than on the flat, and its back end is higher up. Each rider keeps their place in
 * the sled (their offset from its middle on the flat) and sits along its tilted line, tilted with it.
 */
function sledRiders(tl: Timeline, tracks: Map<string, Track>) {
  const W = tl.width;
  const H = tl.height;
  tl.props.forEach((pr) => {
    const sc = tl.scenes[pr.scene];
    if (!sc || !pr.events.some((e) => e.follow?.tilt)) return;
    const bg = BACKGROUNDS[sc.background];
    if (!bg.groundAt) return;
    const riding = tl.actions.filter((a) => a.action === 'sledRide' && a.from >= sc.from && a.from < sc.from + sc.durationInFrames);
    for (let f = sc.from; f < sc.from + sc.durationInFrames && f < tl.durationInFrames; f++) {
      const st = propStateAt(pr.events, f);
      if (!st?.visible || !st.follow?.tilt) continue;
      const lead = tracks.get(st.follow.character);
      if (!lead || Number.isNaN(lead.flatX[f])) continue;
      const px = lead.flatX[f] + st.follow.dx;
      const a = Math.atan2((groundAt(bg, px + 0.02) - groundAt(bg, px - 0.02)) * H, 0.04 * W);
      if (Math.abs(a) < 1e-4) continue;
      const Xc = px * W;
      const Yc = groundAt(bg, px) * H;
      for (const r of riding) {
        if (f < r.from || f > r.from + r.durationInFrames) continue;
        const tr = tracks.get(r.character);
        if (!tr || Number.isNaN(tr.x[f])) continue;
        const D = (tr.x[f] - px) * W;
        if (Math.abs(D) > 0.5 * W) continue;
        tr.x[f] = (Xc + D * Math.cos(a)) / W;
        tr.yOff[f] = Yc + D * Math.sin(a) - bg.ground * H;
        tr.tilt[f] = (a * 180) / Math.PI;
      }
    }
  });
}
