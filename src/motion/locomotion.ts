// Gaits: walking, running, tiptoeing, hopping, sliding, skating (and trot/gallop for Sven).
import type { CharacterRig } from '../rig/types';
import { mergePoses as mergeAdd } from '../rig/render';
import { arms, envelope, snowSpray, TAU, type Pose } from './core';

export const GAITS = ['walk', 'run', 'tiptoe', 'hop', 'slide', 'trot', 'gallop', 'skate'] as const;
export type Gait = (typeof GAITS)[number];

/** Base speed in stage widths per second (times the character's style.speed). */
const SPEED: Record<Gait, number> = { walk: 0.2, run: 0.42, tiptoe: 0.1, hop: 0.22, slide: 0.45, trot: 0.28, gallop: 0.5, skate: 0.3 };

/** Each body type has its own way of doing a gait. */
export function resolveGait(rig: CharacterRig, gait: Gait): Gait {
  const k = rig.motion.kind;
  // only people skate stride by stride; a snowman, a reindeer or a hare on the ice just slides
  if (k === 'critter') return gait === 'slide' || gait === 'skate' ? 'slide' : 'hop';
  if (k === 'reindeer') return gait === 'run' || gait === 'gallop' ? 'gallop' : gait === 'slide' || gait === 'skate' ? 'slide' : 'trot';
  if (k === 'snowman') return gait === 'slide' || gait === 'skate' ? 'slide' : gait === 'tiptoe' ? 'tiptoe' : 'hop';
  return gait === 'trot' ? 'walk' : gait === 'gallop' ? 'run' : gait;
}

export function gaitSpeed(rig: CharacterRig, gait: Gait, requested: Gait): number {
  const fast = rig.motion.kind === 'snowman' && requested === 'run' ? 1.6 : 1;
  return SPEED[gait] * rig.motion.style.speed * fast;
}

export interface GaitFrame {
  target: Pose; // absolute (arms)
  targetW: number;
  add: Pose; // additive (feet, swing)
  lift: number;
  rot: number;
  sx: number;
  sy: number;
  particles: { x: number; y: number; r: number }[];
}

/** Evaluate a gait at time t (s) into a move of `dur` seconds, moving in direction dir (−1 left, +1 right). */
export function gaitFrame(rig: CharacterRig, gait: Gait, t: number, dur: number, dir: number, seed: number): GaitFrame {
  const st = rig.motion.style;
  const w = envelope(t, dur, Math.min(0.18, dur / 3));
  const out: GaitFrame = { target: {}, targetW: 0, add: {}, lift: 0, rot: 0, sx: 1, sy: 1, particles: [] };
  const [f1, f2, f3, f4] = rig.motion.feet;
  const rate = st.stepRate * (gait === 'run' ? 1.5 : gait === 'tiptoe' ? 0.8 : gait === 'gallop' ? 1.4 : 1);
  const p = t * rate;
  const s = Math.sin(Math.PI * p); // one step per half cycle
  const a = Math.abs(s);
  const feet = (h: number, tilt = 6): Pose => ({
    ...(f1 ? { [f1]: { dy: -h * Math.max(0, s), rot: dir * tilt * Math.max(0, s) } } : {}),
    ...(f2 ? { [f2]: { dy: -h * Math.max(0, -s), rot: dir * tilt * Math.max(0, -s) } } : {}),
  });
  switch (gait) {
    case 'walk':
    case 'run': {
      const run = gait === 'run';
      out.add = mergeAdd(feet(run ? 18 : 10), {
        'arm-l-upper': { rot: st.armSwing * (run ? 1.6 : 1) * s },
        'arm-r-upper': { rot: st.armSwing * (run ? 1.6 : 1) * s },
        [rig.motion.head]: { rot: -1.5 * s },
      });
      out.lift = -st.bounce * (run ? 2 : 1) * a;
      out.rot = 2.5 * s + (run ? dir * 3 : 0);
      if (run) {
        out.target = arms(rig, 25, -60, -25, 60);
        out.targetW = w;
      }
      break;
    }
    case 'tiptoe': {
      out.add = feet(7, 3);
      out.lift = -6 - 3 * a;
      out.sy = 1.02;
      out.rot = 1.5 * s;
      out.target = arms(rig, 30, -85, -30, 85);
      out.targetW = w;
      break;
    }
    case 'hop': {
      // Olof: bouncy, wobbly, a little unconventional
      out.add = feet(8, 10);
      out.lift = -st.bounce * 1.3 * a;
      out.sy = 1 - 0.05 * (1 - a);
      out.sx = 1 + 0.03 * (1 - a);
      out.rot = 5 * Math.sin((Math.PI * p) / 2);
      break;
    }
    case 'slide': {
      out.target = arms(rig, 80, 10, -80, -10);
      out.targetW = w;
      out.rot = -dir * 5 + 1.5 * Math.sin(TAU * 0.8 * t);
      out.particles = snowSpray(seed, t, [rig.size[0] / 2 - dir * 40, rig.ground - 10], 120, 24, 0.5);
      break;
    }
    case 'skate': {
      // skating: long gliding strides, each foot pushing out sideways in turn; the body leans into the stride
      // and sways gently from side to side, arms a little out for balance. No bounce: it glides.
      const g = Math.sin(Math.PI * t * 0.9); // one push per half cycle, slower than walking
      out.add = {
        ...(f1 ? { [f1]: { dx: -14 * Math.max(0, g), dy: -8 * Math.max(0, g), rot: -dir * 14 * Math.max(0, g) } } : {}),
        ...(f2 ? { [f2]: { dx: 14 * Math.max(0, -g), dy: -8 * Math.max(0, -g), rot: -dir * 14 * Math.max(0, -g) } } : {}),
        'arm-l-upper': { rot: 10 * g },
        'arm-r-upper': { rot: 10 * g },
      };
      out.target = arms(rig, 55, 25, -55, -25);
      out.targetW = w * 0.8;
      out.rot = dir * 5 + 4 * g;
      out.lift = -2 * Math.abs(g);
      break;
    }
    case 'trot':
    case 'gallop': {
      // diagonal leg pairs swing together; gallop rocks the body
      const amp = gait === 'gallop' ? 30 : 22;
      out.add = {
        ...(f1 ? { [f1]: { rot: amp * s } } : {}),
        ...(f2 ? { [f2]: { rot: amp * s } } : {}),
        ...(f3 ? { [f3]: { rot: -amp * s } } : {}),
        ...(f4 ? { [f4]: { rot: -amp * s } } : {}),
        [rig.motion.head]: { dy: 3 * a },
      };
      out.lift = -st.bounce * (gait === 'gallop' ? 2.5 : 1) * a;
      out.rot = gait === 'gallop' ? 4 * Math.sin(Math.PI * p) : 0;
      break;
    }
  }
  // fade everything in/out at the ends of the move
  out.lift *= w;
  out.rot *= w;
  out.sx = 1 + (out.sx - 1) * w;
  out.sy = 1 + (out.sy - 1) * w;
  for (const k of Object.keys(out.add)) {
    const x = out.add[k];
    out.add[k] = { rot: (x.rot ?? 0) * w, dx: (x.dx ?? 0) * w, dy: (x.dy ?? 0) * w };
  }
  return out;
}
