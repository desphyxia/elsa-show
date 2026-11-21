// Motion building blocks: easing, envelopes, pose arithmetic, keyframes, randomness.
import type { CharacterRig, PartTransform } from '../rig/types';

export type Pose = Record<string, PartTransform>;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const TAU = Math.PI * 2;

/** Smooth in/out envelope: 0 -> 1 over `fade` s, holds, 1 -> 0 over the last `fade` s. */
export function envelope(t: number, dur: number, fade: number): number {
  if (t <= 0 || t >= dur) return 0;
  return easeInOut(clamp(Math.min(t / fade, (dur - t) / fade)));
}

/** A short bump 0 -> 1 -> 0 over `len` seconds starting at 0. */
export const bump = (t: number, len: number) => (t <= 0 || t >= len ? 0 : Math.sin((Math.PI * t) / len));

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

/** Replace the listed parts of `base` with `target`, blended by w (absolute, not additive). */
export function overridePose(base: Pose, target: Pose, w: number): Pose {
  if (w <= 0) return base;
  const out: Pose = { ...base };
  for (const [id, t] of Object.entries(target)) out[id] = blendPose({ x: base[id] ?? {} }, { x: t }, w).x;
  return out;
}

/** Keyframed pose over u in [0,1]; eased between keys. */
export function keyed(u: number, keys: [number, Pose][]): Pose {
  if (u <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [u1, p1] = keys[i];
    const [u0, p0] = keys[i - 1];
    if (u <= u1) return blendPose(p0, p1, easeInOut((u - u0) / Math.max(1e-6, u1 - u0)));
  }
  return keys[keys.length - 1][1];
}

/** Keyframed number over u in [0,1]. */
export function keyedN(u: number, keys: [number, number][]): number {
  return keyed(u, keys.map(([k, v]) => [k, { v: { dx: v } }] as [number, Pose])).v?.dx ?? 0;
}

/** Swap left/right parts and mirror rotations: makes any one-sided gesture work toward the other side. */
export function mirrorPose(pose: Pose): Pose {
  const out: Pose = {};
  for (const [id, t] of Object.entries(pose)) {
    const m = id.replace(/-l(\b|-)/, '-§$1').replace(/-r(\b|-)/, '-l$1').replace('-§', '-r');
    out[m] = { ...t, rot: -(t.rot ?? 0), dx: -(t.dx ?? 0) };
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

/**
 * Arm pose in "human" terms, retargeted to each body type.
 * lu/ru = upper arm, ll/rl = forearm; 0 = hanging down. Left arm: + is outward, right arm: − is outward.
 */
export function arms(rig: CharacterRig, lu: number, ll: number, ru: number, rl: number): Pose {
  switch (rig.motion.kind) {
    case 'human':
      return { 'arm-l-upper': { rot: lu }, 'arm-l-lower': { rot: ll }, 'arm-r-upper': { rot: ru }, 'arm-r-lower': { rot: rl } };
    case 'snowman': {
      // Olof's sticks already point ~59° outward at rest: only move them when the gesture goes further
      const REST = 58.7;
      const map = (a: number, side: 1 | -1) => {
        const out = a * side;
        const o = out > REST ? out - REST : out < 0 ? out * 0.6 - 15 : 0;
        return o * side;
      };
      return { 'arm-l': { rot: map(lu + ll * 0.5, 1) }, 'arm-r': { rot: map(ru + rl * 0.5, -1) } };
    }
    default:
      return {};
  }
}

/** A deterministic burst of snow particles (frame coords), e.g. from digging or sliding. */
export function snowSpray(seed: number, t: number, origin: [number, number], spread: number, rate = 30, life = 0.6): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [];
  const n = Math.floor(t * rate);
  for (let i = Math.max(0, n - Math.ceil(life * rate)); i < n; i++) {
    const born = i / rate;
    const age = t - born;
    if (age < 0 || age > life) continue;
    const vx = (rand(seed, i) - 0.5) * 2 * spread;
    const vy = -(120 + rand(seed + 1, i) * 140);
    out.push({ x: origin[0] + vx * age, y: origin[1] + vy * age + 0.5 * 600 * age * age, r: 4 + rand(seed + 2, i) * 5 });
  }
  return out;
}
