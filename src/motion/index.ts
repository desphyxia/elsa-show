// Motion library: pure functions of time -> pose layers. Everything eases;
// nothing snaps or flashes (style guide §12).
import type { CharacterRig } from '../rig/types';
import { arms, bump, rand, TAU, type Pose } from './core';

export * from './core';
export * from './actions';
export * from './locomotion';
export * from './secondary';

/** Blink every 3–5 s, 0.13 s long; deterministic per seed. */
export function isBlinking(t: number, seed: number): boolean {
  let at = 0.8 + rand(seed, 0) * 2;
  for (let i = 1; at <= t; i++) {
    if (t < at + 0.13) return true;
    at += 3 + rand(seed, i) * 2;
  }
  return false;
}

/** The character's resting stance (absolute pose), e.g. Elsa's clasped hands. */
export function stance(rig: CharacterRig): Pose {
  const base = rig.poses.idle ?? {};
  if (rig.motion.style.idle === 'clasped') return { ...base, ...arms(rig, -6, -55, 6, 55) };
  return base;
}

export interface IdleExtras {
  add: Pose;
  lift: number;
  rot: number;
}

/** Breathing, head sway and each character's own small recurring gesture. `calm` 0..1 fades the gesture out while busy. */
export function idleLayer(rig: CharacterRig, t: number, seed: number, calm = 1): IdleExtras {
  const ph = rand(seed, 99) * TAU;
  const out: IdleExtras = {
    add: {
      [rig.motion.breathe]: { sy: 1 + 0.015 * Math.sin((TAU * t) / 3.2 + ph) },
      [rig.motion.head]: { rot: 1.2 * Math.sin((TAU * t) / 5.5 + ph) },
    },
    lift: 0,
    rot: 0,
  };
  switch (rig.motion.style.idle) {
    case 'bouncy': {
      // Anna can't stand still: a quick bounce on her toes every few seconds
      const period = 3.4;
      const k = Math.floor(t / period);
      const local = t - k * period - rand(seed, k) * 1.2;
      out.lift = -9 * bump(local, 0.35) * calm;
      break;
    }
    case 'sway':
      out.rot = 3 * Math.sin((TAU * t) / 2.6 + ph) * calm;
      break;
    case 'steady':
      out.rot = 1.2 * Math.sin((TAU * t) / 7 + ph) * calm;
      break;
    case 'ears': {
      // Sven flicks an ear and swishes his tail now and then
      const period = 2.8;
      const k = Math.floor(t / period);
      const local = t - k * period - rand(seed, k) * 1.0;
      const ear = rand(seed + 5, k) > 0.5 ? 'ear-l' : 'ear-r';
      out.add[ear] = { rot: (ear === 'ear-l' ? 18 : -18) * bump(local, 0.3) * calm };
      out.add.tail = { rot: 12 * Math.sin(TAU * 0.7 * t + ph) * calm };
      break;
    }
  }
  return out;
}

/** Head nods on stressed words while talking (accents = frames into the line). */
export function talkLayer(rig: CharacterRig, frameInLine: number, accents: number[], fps: number, strength = 1): Pose {
  let n = 0;
  for (const a of accents) n += bump((frameInLine - a) / fps, 0.28);
  return { [rig.motion.head]: { rot: 3 * n * strength, dy: 1.5 * n * strength } };
}
