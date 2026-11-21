// Motion library: pure functions of time -> pose layers. Everything eases;
// nothing snaps or flashes (style guide §12).
import { mergePoses } from '../rig/render';
import type { CharacterRig, Expression, PartTransform } from '../rig/types';

export const ACTIONS = ['wave', 'jump', 'surprised', 'nod'] as const;
export type Action = (typeof ACTIONS)[number];

/** Default durations in seconds. */
/** Default durations in seconds ("Peppa tempo": brisk, but still eased). */
export const ACTION_DURATION: Record<Action, number> = { wave: 1.4, jump: 0.8, surprised: 0.9, nod: 0.6 };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth in/out envelope: 0 -> 1 over `fade` s, holds, 1 -> 0 over the last `fade` s. */
export function envelope(t: number, dur: number, fade: number): number {
  if (t <= 0 || t >= dur) return 0;
  return easeInOut(clamp(Math.min(t / fade, (dur - t) / fade)));
}

export type Pose = Record<string, PartTransform>;

export function scalePose(pose: Pose | undefined, w: number): Pose {
  const out: Pose = {};
  if (!pose) return out;
  for (const [id, t] of Object.entries(pose)) {
    out[id] = {
      rot: (t.rot ?? 0) * w,
      dx: (t.dx ?? 0) * w,
      dy: (t.dy ?? 0) * w,
      sx: 1 + ((t.sx ?? 1) - 1) * w,
      sy: 1 + ((t.sy ?? 1) - 1) * w,
    };
  }
  return out;
}

/** Blend from pose a to pose b (both full transforms) by w. */
export function blendPose(a: Pose, b: Pose, w: number): Pose {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
  const out: Pose = {};
  for (const id of ids) {
    const x = a[id] ?? {};
    const y = b[id] ?? {};
    out[id] = {
      rot: lerp(x.rot ?? 0, y.rot ?? 0, w),
      dx: lerp(x.dx ?? 0, y.dx ?? 0, w),
      dy: lerp(x.dy ?? 0, y.dy ?? 0, w),
      sx: lerp(x.sx ?? 1, y.sx ?? 1, w),
      sy: lerp(x.sy ?? 1, y.sy ?? 1, w),
    };
  }
  return out;
}

/** Deterministic pseudo-random in [0,1). */
export function rand(seed: number, i: number): number {
  let h = (seed * 374761393 + i * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Blink every 3–5 s, 0.13 s long; deterministic per seed. */
export function isBlinking(t: number, seed: number): boolean {
  let at = 0.8 + rand(seed, 0) * 2;
  for (let i = 1; at <= t; i++) {
    if (t < at + 0.13) return true;
    at += 3 + rand(seed, i) * 2;
  }
  return false;
}

/** Breathing and a slow, small head sway. Always on. */
export function idleLayer(rig: CharacterRig, t: number, seed: number): Pose {
  const ph = rand(seed, 99) * Math.PI * 2;
  return {
    [rig.motion.breathe]: { sy: 1 + 0.015 * Math.sin((2 * Math.PI * t) / 3.2 + ph) },
    [rig.motion.head]: { rot: 1.2 * Math.sin((2 * Math.PI * t) / 5.5 + ph) },
  };
}

/** Small head bob while talking (keeps speakers alive, not busy). */
export function talkLayer(rig: CharacterRig, t: number): Pose {
  return { [rig.motion.head]: { rot: 1.6 * Math.sin(2 * Math.PI * 1.1 * t), dy: -1.5 * Math.abs(Math.sin(2 * Math.PI * 1.1 * t)) } };
}

export interface ActionFrame {
  pose: Pose;
  /** Whole-character transform: lift (px, frame units, negative = up) and squash around the feet. */
  lift: number;
  sx: number;
  sy: number;
  expression?: Expression;
}

/** Evaluate an action at local time t (seconds since it started). */
export function actionFrame(rig: CharacterRig, action: Action, t: number, dur = ACTION_DURATION[action]): ActionFrame {
  const out: ActionFrame = { pose: {}, lift: 0, sx: 1, sy: 1 };
  if (t < 0 || t > dur) return out;
  const head = rig.motion.head;
  if (action === 'wave' && !rig.motion.wave) action = 'nod';
  switch (action) {
    case 'wave': {
      const w = envelope(t, dur, 0.25);
      const wave = rig.motion.wave!;
      const swing = 16 * Math.sin(2 * Math.PI * 2.2 * (t - 0.25)) * w;
      out.pose = mergePoses(scalePose(rig.poses[wave.pose], w), { [wave.joint]: { rot: swing } });
      break;
    }
    case 'jump': {
      // phases as fractions of the duration: anticipation 17%, air 50%, landing squash 20%, settle
      const h = 70;
      const u = t / dur;
      const [a1, a2, a3] = [0.17, 0.67, 0.87];
      if (u < a1) {
        const k = easeInOut(u / a1);
        out.sy = 1 - 0.07 * k;
        out.sx = 1 + 0.04 * k;
      } else if (u < a2) {
        const k = (u - a1) / (a2 - a1);
        out.lift = -h * Math.sin(Math.PI * k);
        out.sy = 1 + 0.04 * Math.sin(Math.PI * k);
        out.sx = 1 - 0.02 * Math.sin(Math.PI * k);
      } else if (u < a3) {
        const k = Math.sin((Math.PI * (u - a2)) / (a3 - a2));
        out.sy = 1 - 0.06 * k;
        out.sx = 1 + 0.035 * k;
      }
      if (rig.motion.armsUp) out.pose = scalePose(rig.poses[rig.motion.armsUp], 0.55 * envelope(t, dur * 0.85, dur * 0.2));
      break;
    }
    case 'surprised': {
      const hopDur = dur * 0.35;
      const hop = t < hopDur ? Math.sin((Math.PI * t) / hopDur) : 0;
      out.lift = -22 * hop;
      const w = envelope(t, dur, Math.min(0.2, dur * 0.25));
      if (rig.motion.armsUp) out.pose = scalePose(rig.poses[rig.motion.armsUp], 0.45 * w);
      out.pose = mergePoses(out.pose, { [head]: { rot: -3 * w, dy: -3 * w } });
      out.expression = 'forvanad';
      break;
    }
    case 'nod': {
      const w = envelope(t, dur, Math.min(0.15, dur * 0.25));
      out.pose = { [head]: { rot: 7 * Math.sin((2 * Math.PI * 2 * t) / (dur / 0.6)) * w } };
      break;
    }
  }
  return out;
}
