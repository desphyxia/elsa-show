// The action library. Each action is a pure function of local time.
// Arm gestures are written once in "human" terms and retargeted (Olof's sticks);
// Sven has his own versions where it matters.
import { mergePoses } from '../rig/render';
import type { CharacterRig, Expression, EyeShape, MouthShape } from '../rig/types';
import { arms, bump, clamp, envelope, keyed, keyedN, mirrorPose, scalePose, snowSpray, TAU, type Pose } from './core';

export const ACTIONS = [
  'wave', 'jump', 'surprised', 'nod', 'point', 'clap', 'hug', 'holdHand', 'laugh', 'fallLaugh',
  'think', 'shrug', 'crossArms', 'dig', 'sniff', 'lookAround', 'shiver', 'dance', 'sneeze', 'breathe',
  'shakeHead', 'highFive', 'munch', 'prance', 'sitDown', 'headOff', 'tailWag', 'crossEyes',
  // episode 2: bouncing on a bed, flopping back into it, unwrapping, holding something up, shaking the
  // snow globe, riding a sled, and Olof's head hopping over to someone next to him
  'bounce', 'flopBack', 'unwrap', 'holdUp', 'shakeGlobe', 'sledRide', 'headHop',
  // episode 3: wobbling for balance on new skates; lying down (asleep in bed)
  'teeter', 'lieDown',
  // episode 4: sitting up in bed (under a quilt that reaches the floor)
  'sitUp',
  // magic poses (usually triggered by a magic beat)
  'blow', 'castForward', 'castSpin', 'shapeSnow', 'castWobble', 'castUp',
] as const;
export type Action = (typeof ACTIONS)[number];

/** Default durations in seconds ("Peppa tempo"); a script can override with `seconds`. */
export const ACTION_DURATION: Record<Action, number> = {
  wave: 1.4, jump: 0.8, surprised: 0.9, nod: 0.6, point: 1.2, clap: 1.2, hug: 1.6, holdHand: 1.6,
  laugh: 1.4, fallLaugh: 2.2, think: 1.8, shrug: 1.0, crossArms: 1.8, dig: 1.6, sniff: 1.2,
  lookAround: 1.8, shiver: 1.2, dance: 2.0, sneeze: 1.4, breathe: 3.0, shakeHead: 0.9, highFive: 1.0,
  munch: 1.4, prance: 1.4, sitDown: 1.6, headOff: 2.4, tailWag: 1.2, crossEyes: 1.8,
  bounce: 1.8, flopBack: 2.0, unwrap: 1.6, holdUp: 1.8, shakeGlobe: 2.4, sledRide: 3.0, headHop: 3.0,
  teeter: 2.4, lieDown: 2.0, sitUp: 1.2,
  blow: 1.6, castForward: 2.2, castSpin: 2.0, shapeSnow: 2.0, castWobble: 2.8, castUp: 2.6,
};

export interface ActionCtx {
  dur: number;
  /** Direction of the target: −1 left, +1 right. */
  dir: number;
  seed: number;
}

export interface ActionFrame {
  /** Absolute pose for the parts the action controls, blended in by targetW. */
  target: Pose;
  targetW: number;
  /** Additive pose on top of everything. */
  add: Pose;
  /** Whole-character transform around the feet (or `pivot`). */
  lift: number;
  rot: number;
  sx: number;
  sy: number;
  pivot?: [number, number];
  /** How far the character is sitting on the ground, 0..1 (3D sits for real instead of squashing). */
  sit?: number;
  expression?: Expression;
  mouth?: MouthShape;
  eyes?: EyeShape;
  lid?: number;
  /** Override where the character is turned (−1..1). */
  turn?: number;
  /** Turn the whole body to `face` (−1..1), blended in by faceW; unlike `turn`, the 3D body turns too. */
  face?: number;
  faceW?: number;
  look?: [number, number];
  /** 0..1: cross-eyed. */
  cross?: number;
  particles?: { x: number; y: number; r: number }[];
}

/** Arms spread wide, forearms up: a "ta-da" (where castUp holds them); the hands stay clear of the big head. */
export const CAST_UP = (rig: CharacterRig): Pose => arms(rig, 112, 30, -112, -30);

const empty = (): ActionFrame => ({ target: {}, targetW: 0, add: {}, lift: 0, rot: 0, sx: 1, sy: 1 });

/** Fallbacks for things a body type can't do. */
function resolve(rig: CharacterRig, a: Action): Action {
  const k = rig.motion.kind;
  if (k === 'reindeer' || k === 'critter') {
    const map: Partial<Record<Action, Action>> = {
      wave: 'nod', point: 'nod', clap: 'prance', hug: 'nod', holdHand: 'nod', think: 'sniff', shrug: 'shakeHead',
      crossArms: 'nod', dig: 'sniff', highFive: 'nod', fallLaugh: 'sitDown', headOff: 'laugh', dance: 'prance',
      blow: 'nod', castForward: 'nod', castSpin: 'prance', shapeSnow: 'nod', castWobble: 'shakeHead', castUp: 'prance',
      bounce: 'prance', flopBack: 'sitDown', unwrap: 'sniff', holdUp: 'nod', shakeGlobe: 'nod', headHop: 'laugh',
      teeter: 'shakeHead', lieDown: 'sitDown', sitUp: 'sitDown',
    };
    return map[a] ?? a;
  }
  if ((a === 'headOff' || a === 'headHop') && k !== 'snowman') return 'laugh';
  if (a === 'tailWag') return 'dance';
  if (a === 'prance') return 'jump';
  return a;
}

export function actionFrame(rig: CharacterRig, action: Action, t: number, ctx: ActionCtx): ActionFrame {
  const out = empty();
  const { dur, dir, seed } = ctx;
  if (t < 0 || t > dur) return out;
  const a = resolve(rig, action);
  const u = t / dur;
  const head = rig.motion.head;
  const human = rig.motion.kind === 'human';
  const sven = rig.motion.kind === 'reindeer';
  const env = (fade = 0.2) => envelope(t, dur, Math.min(fade, dur / 3));
  const side = (p: Pose) => (dir < 0 ? mirrorPose(p) : p);
  /** Magical wind while casting: braid and cape lift, she floats a little. Only parts the rig has are used. */
  const windAndFloat = (w: number, float: number) => {
    out.add = mergePoses(out.add, {
      braid: { rot: (-dir * 16 + 6 * Math.sin(TAU * 1.3 * t)) * w },
      cape: { rot: (-dir * 6 + 2 * Math.sin(TAU * 1.1 * t)) * w },
      'braid-l': { rot: 10 * Math.sin(TAU * 1.3 * t) * w },
      'braid-r': { rot: -10 * Math.sin(TAU * 1.3 * t) * w },
    });
    out.lift += -float * w * (1 + 0.15 * Math.sin(TAU * 0.9 * t));
  };
  switch (a) {
    case 'wave': {
      const w = env(0.25);
      const wave = rig.motion.wave!;
      out.target = rig.poses[wave.pose];
      out.targetW = w;
      out.add = { [wave.joint]: { rot: 16 * Math.sin(TAU * 2.2 * (t - 0.25)) * w } };
      break;
    }
    case 'jump': {
      const [a1, a2, a3] = [0.17, 0.67, 0.87];
      if (u < a1) {
        const k = Math.sin((Math.PI / 2) * (u / a1));
        out.sy = 1 - 0.07 * k;
        out.sx = 1 + 0.04 * k;
      } else if (u < a2) {
        const k = (u - a1) / (a2 - a1);
        out.lift = -70 * Math.sin(Math.PI * k);
        out.sy = 1 + 0.04 * Math.sin(Math.PI * k);
        out.sx = 1 - 0.02 * Math.sin(Math.PI * k);
      } else if (u < a3) {
        const k = Math.sin((Math.PI * (u - a2)) / (a3 - a2));
        out.sy = 1 - 0.06 * k;
        out.sx = 1 + 0.035 * k;
      }
      if (rig.motion.armsUp) {
        out.target = rig.poses[rig.motion.armsUp];
        out.targetW = 0.55 * envelope(t, dur * 0.85, dur * 0.2);
      }
      break;
    }
    case 'surprised': {
      out.lift = -22 * bump(t, dur * 0.35);
      const w = env(0.2);
      if (rig.motion.armsUp) {
        out.target = rig.poses[rig.motion.armsUp];
        out.targetW = 0.45 * w;
      }
      out.add = { [head]: { rot: -3 * w, dy: -3 * w } };
      out.expression = 'forvanad';
      break;
    }
    case 'nod': {
      out.add = { [head]: { rot: 7 * Math.sin((TAU * 2 * t) / (dur / 0.6)) * env(0.15) } };
      if (sven) out.add.neck = { rot: 4 * Math.sin((TAU * 2 * t) / (dur / 0.6)) * env(0.15) };
      break;
    }
    case 'point': {
      out.target = side(arms(rig, 0, 0, -85, -5));
      out.targetW = env(0.2);
      out.turn = dir * 0.7;
      break;
    }
    case 'clap': {
      const open = 0.5 + 0.5 * Math.cos(TAU * 3 * t);
      out.target = arms(rig, 15, -95 + 25 * open, -15, 95 - 25 * open);
      out.targetW = env(0.2);
      out.expression = 'glad';
      break;
    }
    case 'hug': {
      out.target = keyed(u, [
        [0, arms(rig, 70, -20, -70, 20)],
        [0.35, arms(rig, 70, -20, -70, 20)],
        [0.5, arms(rig, 20, -115, -20, 115)],
      ]);
      out.targetW = env(0.25);
      out.rot = dir * 4 * env(0.3);
      out.expression = 'glad';
      out.eyes = u > 0.45 && u < 0.9 ? 'happy' : undefined;
      break;
    }
    case 'holdHand': {
      out.target = side(arms(rig, 0, 0, -48, -8));
      out.targetW = env(0.25);
      out.turn = dir * 0.4;
      break;
    }
    case 'laugh': {
      const w = env(0.15);
      out.sy = 1 + 0.03 * Math.sin(TAU * 5 * t) * w;
      out.add = { [head]: { rot: (-5 + 3 * Math.sin(TAU * 5 * t)) * w } };
      if (sven) out.add.tail = { rot: 20 * Math.sin(TAU * 4 * t) * w };
      out.expression = 'skrattar';
      out.mouth = Math.sin(TAU * 5 * t) > 0 ? 'smile' : 'a';
      break;
    }
    case 'fallLaugh':
    case 'sitDown': {
      // plop down on the bum (front view: squash down, feet kick up). A long sit (falling asleep in a chair)
      // keeps the plop quick: at most 0.3 s down and 0.3 s up again.
      const r = Math.min(0.18, 0.3 / dur);
      const down = keyedN(u, [[0, 0], [r, 1], [1 - r, 1], [1, 0]]);
      out.sy = 1 - 0.18 * down;
      out.sx = 1 + 0.06 * down;
      const kick = a === 'fallLaugh' ? Math.abs(Math.sin(TAU * 2.5 * t)) : 0.4;
      const [f1, f2] = rig.motion.feet;
      out.add = {
        ...(f1 ? { [f1]: { dy: -26 * down * kick, rot: 20 * down * kick } } : {}),
        ...(f2 ? { [f2]: { dy: -26 * down * (1 - kick * 0.5), rot: -20 * down * kick } } : {}),
      };
      out.rot = (a === 'fallLaugh' ? 6 * Math.sin(TAU * 1.2 * t) : 0) * down;
      out.sit = down;
      if (sven) {
        // Sven sits on his rump: tip back around the hind legs, front legs up
        out.sy = 1;
        out.sx = 1;
        out.rot = 16 * down;
        out.pivot = [380, 556];
        out.add = { 'leg-fr': { rot: -35 * down }, 'leg-fl': { rot: -25 * down } };
      }
      out.target = arms(rig, 60, 30, -60, -30);
      out.targetW = down;
      if (a === 'fallLaugh') {
        out.expression = 'skrattar';
        out.mouth = Math.sin(TAU * 5 * t) > 0 ? 'smile' : 'a';
        out.add = mergePoses(out.add, { [head]: { rot: 4 * Math.sin(TAU * 5 * t) * down } });
      } else if (dur <= 3) {
        out.expression = u < 0.35 ? 'forvanad' : 'glad';
      } // a long sit (settling down, falling asleep) keeps the face the script gives
      break;
    }
    case 'think': {
      out.target = arms(rig, 5, 0, 22, 150);
      out.targetW = env(0.3);
      out.add = { [head]: { rot: -4 * env(0.3) } };
      out.expression = 'fundersam';
      break;
    }
    case 'shrug': {
      const w = env(0.25);
      out.target = arms(rig, 35, 70, -35, -70);
      out.targetW = w;
      out.sy = 1 + 0.03 * w;
      out.add = { [head]: { rot: 6 * w }, 'brow-l': { dy: -6 * w }, 'brow-r': { dy: -6 * w } };
      break;
    }
    case 'crossArms': {
      out.target = arms(rig, -10, -100, 10, 100);
      out.targetW = env(0.3);
      break;
    }
    case 'dig': {
      const w = env(0.2);
      const s = Math.sin(TAU * 3 * t);
      out.sy = 1 - 0.08 * w;
      out.target = arms(rig, 25 + 20 * s, -40 + 30 * s, -25 + 20 * s, 40 + 30 * s);
      out.targetW = w;
      out.add = { [head]: { dy: 6 * w } };
      out.particles = snowSpray(seed, t * w, [rig.size[0] / 2, rig.ground - 60], 220, 26, 0.55);
      break;
    }
    case 'sniff': {
      const w = env(0.2);
      const sn = Math.max(0, Math.sin(TAU * 4 * t));
      if (sven) {
        out.add = { neck: { rot: -20 * w }, [head]: { dy: 3 * sn * w } };
      } else {
        out.add = { [head]: { dy: 4 * sn * w, rot: 2 * sn * w } };
      }
      out.eyes = sn > 0.7 ? 'closed' : undefined;
      break;
    }
    case 'crossEyes': {
      // looking at your own nose: eyes cross, head tips down a little, a slow blink at the end
      const w = env(0.25);
      out.cross = w;
      out.add = { [head]: { rot: 3 * w, dy: 3 * w } };
      out.eyes = u > 0.9 ? 'closed' : undefined;
      break;
    }
    case 'lookAround': {
      out.turn = keyedN(u, [[0, 0], [0.25, -0.9], [0.45, -0.9], [0.7, 0.9], [0.85, 0.9], [1, 0]]);
      out.look = [out.turn, -0.2];
      break;
    }
    case 'shiver': {
      const w = env(0.2);
      out.sx = 1 + 0.015 * Math.sin(TAU * 12 * t) * w;
      out.target = arms(rig, -5, -110, 5, 110);
      out.targetW = w;
      out.expression = 'frustrerad';
      break;
    }
    case 'dance': {
      const w = env(0.25);
      out.lift = -10 * Math.abs(Math.sin(TAU * 2 * t)) * w;
      out.rot = 6 * Math.sin(TAU * t) * w;
      const s = Math.sin(TAU * t);
      out.target = arms(rig, 120 + 25 * s, 20, -120 + 25 * s, -20);
      out.targetW = w;
      out.expression = 'skrattar';
      break;
    }
    case 'sneeze': {
      // "ah… ah…" (head back, squint) then ATJO (snap forward)
      const ah = keyedN(u, [[0, 0], [0.4, 1], [0.48, 1], [0.52, 0]]);
      const atjo = bump(u - 0.46, 0.2);
      out.lid = 0.55 * ah;
      out.eyes = atjo > 0.2 ? 'closed' : undefined;
      out.sy = 1 - 0.08 * atjo;
      out.add = { [head]: { rot: -4 * ah + 10 * atjo, dy: -4 * ah } };
      out.mouth = ah > 0.3 ? 'o' : atjo > 0.2 ? 'a' : undefined;
      if (rig.motion.kind === 'snowman') {
        // Olof's head flies up… and lands a little crooked
        const fly = keyedN(u, [[0, 0], [0.48, 0], [0.62, 1], [0.78, 0], [1, 0]]);
        const crooked = keyedN(u, [[0, 0], [0.7, 0], [0.8, 1], [1, 1]]);
        out.add = { [head]: { dy: -170 * fly - 4 * ah, rot: 25 * fly + 12 * crooked } };
      }
      break;
    }
    case 'breathe': {
      // in… (shoulders up) and out… (eyes closed)
      const inh = keyedN(u, [[0, 0], [0.42, 1], [0.55, 1], [0.95, 0], [1, 0]]);
      out.sy = 1 + 0.05 * inh;
      out.add = {
        [head]: { dy: -3 * inh },
        ...(human ? { 'arm-l-upper': { dy: -5 * inh }, 'arm-r-upper': { dy: -5 * inh } } : {}),
      };
      out.eyes = u > 0.5 && u < 0.92 ? 'closed' : undefined;
      break;
    }
    case 'shakeHead': {
      const w = env(0.15);
      out.add = { [head]: { rot: 8 * Math.sin(TAU * 3 * t) * w } };
      out.turn = 0.3 * Math.sin(TAU * 3 * t) * w;
      if (sven) out.add.neck = { rot: 3 * Math.sin(TAU * 3 * t) * w };
      break;
    }
    case 'highFive': {
      const slap = keyedN(u, [[0, 0], [0.45, 0], [0.55, 1], [0.7, 0], [1, 0]]);
      out.target = side(arms(rig, 0, 0, -150 + 25 * slap, -10));
      out.targetW = env(0.2);
      out.expression = 'glad';
      out.eyes = slap > 0.5 ? 'happy' : undefined;
      break;
    }
    case 'munch': {
      const w = env(0.25);
      const chew = Math.sin(TAU * 4 * t) > 0;
      if (sven) out.add = { neck: { rot: -22 * w }, [head]: { dy: 2 * (chew ? 1 : 0) * w } };
      else {
        out.target = arms(rig, 0, 0, 20, 140);
        out.targetW = w;
      }
      out.mouth = w > 0.5 ? (chew ? 'a' : 'mbp') : undefined;
      out.eyes = u > 0.5 ? 'happy' : undefined;
      break;
    }
    case 'prance': {
      const w = env(0.2);
      const s = Math.sin(TAU * 2.5 * t);
      out.lift = -22 * Math.abs(s) * w;
      const [f1, f2, f3, f4] = rig.motion.feet;
      out.add = {
        ...(f1 ? { [f1]: { rot: 25 * s * w } } : {}),
        ...(f3 ? { [f3]: { rot: -25 * s * w } } : {}),
        ...(f2 ? { [f2]: { rot: -15 * s * w } } : {}),
        ...(f4 ? { [f4]: { rot: 15 * s * w } } : {}),
        tail: { rot: 25 * Math.sin(TAU * 4 * t) * w },
      };
      out.expression = 'glad';
      break;
    }
    case 'headOff': {
      // Olof laughs so hard his head falls off, rolls… and pops back on
      const off = keyedN(u, [[0, 0], [0.15, 0], [0.35, 1], [0.7, 1], [0.9, 0], [1, 0]]);
      const roll = keyedN(u, [[0, 0], [0.35, 0], [0.55, 1], [0.7, 1], [1, 0]]);
      out.add = { [head]: { dy: 190 * off, dx: 70 * roll, rot: 90 * roll } };
      out.expression = 'skrattar';
      out.mouth = Math.sin(TAU * 5 * t) > 0 ? 'smile' : 'a';
      break;
    }
    case 'blow': {
      // a hand by the mouth, palm up, blowing a snowflake away
      const w = env(0.25);
      out.target = side(arms(rig, 0, 0, 20, 150));
      out.targetW = w;
      out.add = { [head]: { rot: dir * -4 * w } };
      out.mouth = u > 0.3 && u < 0.75 ? 'u' : undefined;
      out.turn = dir * 0.3;
      break;
    }
    case 'castUp': {
      // hands together at the chest gathering the magic, then a sweep up and open, high above the head
      const w = env(0.15);
      out.target = keyed(u, [
        [0, arms(rig, -5, -78, 5, 78)],
        [0.15, arms(rig, -5, -78, 5, 78)],
        [0.3, CAST_UP(rig)],
      ]);
      out.targetW = w;
      out.lift = -12 * bump(u - 0.32, 0.12);
      out.eyes = u > 0.3 && u < 0.85 ? 'happy' : undefined;
      out.mouth = u > 0.28 && u < 0.5 ? 'o' : undefined;
      out.face = 0; // turn to face us, so both arms open into a clear V
      out.faceW = env(0.45); // a calm turn, not a snap
      windAndFloat(w, 18);
      break;
    }
    case 'castForward':
    case 'castWobble': {
      // both arms reach toward the target; fingers wiggle the magic out
      const w = env(0.3);
      const wig = Math.sin(TAU * 3 * t) * 8;
      const shake = a === 'castWobble' ? Math.sin(TAU * 11 * t) * 9 : 0;
      out.target = side(arms(rig, -20, -75 + wig + shake, -78 + shake, -12 - wig));
      out.targetW = w;
      out.rot = dir * 5 * w;
      out.turn = dir * 0.6;
      if (a === 'castForward') windAndFloat(w, 16);
      if (a === 'castWobble') {
        out.sx = 1 + 0.012 * Math.sin(TAU * 12 * t) * w;
        out.add = { [head]: { rot: 3 * Math.sin(TAU * 7 * t) * w } };
      }
      break;
    }
    case 'castSpin': {
      // a twirl (front view: the face sweeps round) with arms out, ending arms up
      const w = env(0.25);
      out.turn = Math.sin(TAU * 1.5 * u) * 0.95;
      out.target = keyed(u, [
        [0, arms(rig, 85, 0, -85, 0)],
        [0.7, arms(rig, 85, 0, -85, 0)],
        [0.9, arms(rig, 125, 25, -125, -25)],
      ]);
      out.targetW = w;
      out.rot = 5 * Math.sin(TAU * 1.5 * u) * w;
      out.lift = -10 * bump(u - 0.75, 0.25);
      out.eyes = u > 0.15 && u < 0.7 ? 'happy' : undefined;
      windAndFloat(w, 20);
      break;
    }
    case 'shapeSnow': {
      // hands together in front, rolling snow… then opening to show what was made
      const w = env(0.25);
      const roll = Math.sin(TAU * 2.5 * t) * 12 * (u < 0.7 ? 1 : 0);
      out.target = keyed(u, [
        [0, arms(rig, -5, -78 + roll, 5, 78 + roll)],
        [0.65, arms(rig, -5, -78 + roll, 5, 78 + roll)],
        [0.8, arms(rig, 38, 48, -38, -48)],
      ]);
      out.targetW = w;
      out.sy = 1 - 0.03 * w * (u < 0.7 ? 1 : 0);
      out.add = { [head]: { dy: 4 * w * (u < 0.7 ? 1 : 0) } };
      out.look = u < 0.7 ? [0, 1] : undefined;
      windAndFloat(w, 12);
      break;
    }
    case 'tailWag': {
      out.add = { tail: { rot: 22 * Math.sin(TAU * 4 * t) * env(0.15) } };
      break;
    }
    case 'bounce': {
      // three happy hops on the spot (on a bed), arms up
      const w = env(0.15);
      out.lift = -46 * Math.abs(Math.sin((TAU * 3 * t) / dur / 2)) * w;
      if (rig.motion.armsUp) {
        out.target = rig.poses[rig.motion.armsUp];
        out.targetW = 0.7 * w;
      }
      out.expression = 'skrattar';
      break;
    }
    case 'flopBack': {
      // falls back onto the pillow as if fainting: sinks down behind the quilt, tips back, arms out, eyes closed.
      // A long one (asleep in bed when the scene opens, then up with a start) lies down and sits up quickly.
      const r1 = dur > 4 ? 0.4 / dur : 0.2;
      const r2 = dur > 4 ? 0.36 / dur : 0.12;
      const down = keyedN(u, [[0, 0], [r1, 1], [1 - r2, 1], [1, 0]]);
      out.lift = 130 * down;
      out.rot = -dir * 9 * down;
      out.target = arms(rig, 95, 20, -95, -20);
      out.targetW = down;
      out.eyes = down > 0.6 ? 'closed' : undefined;
      out.mouth = down > 0.6 ? 'o' : undefined;
      break;
    }
    case 'sitUp': {
      // sitting up in bed, the back against the pillow at the head end (`toward`): sunk into the bed so the
      // quilt comes up to the chest, leaning back a little; the legs are under the quilt (folded away, so they
      // never show below it). For a bed whose quilt is furniture in front of the sleeper (Gästrummet): stand
      // behind it at the floor (a move off the bed without `on`) and sit up there; with `hold` they stay sitting.
      const r = Math.min(0.4, 0.45 / dur);
      const up = keyedN(u, [[0, 0], [r, 1], [1 - r, 1], [1, 0]]);
      const e = rig.motion.style.expressiveness || 1;
      const hip = rig.ground - 0.3 * (rig.ground - rig.faceBox[1]);
      out.pivot = [rig.size[0] / 2, hip];
      out.rot = (dir * 8 * up) / e;
      out.lift = 0.05 * (rig.ground - rig.faceBox[1]) * up; // down (lift is in the frame's y, like lieDown's)
      // hands resting on the quilt in front; the legs folded away under it
      const legs = rig.parts.filter((p) => /^(leg|foot)-/.test(p.id)).map((p) => [p.id, { sy: 0.05 }]);
      out.target = { ...arms(rig, 22, 30, -22, -30), ...Object.fromEntries(legs) };
      out.targetW = up;
      break;
    }
    case 'lieDown': {
      // lies down on the back, on whatever is underfoot (a bed: `on` it in the script), the head toward
      // `toward` and the legs the other way. Quickly down, and quickly up again at the end: in a long one
      // (asleep when the scene opens) that is sitting up with a start. Held, it stays lying.
      const r1 = Math.min(0.3, 0.5 / dur);
      const r2 = Math.min(0.25, 0.4 / dur);
      const down = keyedN(u, [[0, 0], [r1, 1], [1 - r2, 1], [1, 0]]);
      // expressive characters do everything bigger: lying is lying, so undo that here
      const e = rig.motion.style.expressiveness || 1;
      // turn around the hips; the side then rests on what is underfoot
      const hip = rig.ground - 0.3 * (rig.ground - rig.faceBox[1]);
      const thick = 0.1 * rig.size[0]; // sinks a little into the mattress
      out.pivot = [rig.size[0] / 2, hip];
      out.rot = (dir * 80 * down) / e; // the pillow raises the head a little
      out.lift = ((rig.ground - hip - thick) * down) / e;
      // calm breathing
      out.sy = 1 + (0.012 * Math.sin((TAU * t) / 3.4) * down) / e;
      out.target = arms(rig, 6, 4, -6, -4);
      out.targetW = down;
      out.look = down > 0.5 ? [0, 0] : undefined;
      break;
    }
    case 'unwrap': {
      // hands down in front tearing at the paper (left, right, left…), then a little "ta-da"
      const w = env(0.2);
      const tear = Math.sin(TAU * 3.2 * t);
      out.target = keyed(u, [
        [0, arms(rig, -15 + 18 * tear, -60, 15 + 18 * tear, 60)],
        [0.72, arms(rig, -15 + 18 * tear, -60, 15 + 18 * tear, 60)],
        [0.85, arms(rig, 70, 30, -70, -30)],
      ]);
      out.targetW = w;
      out.add = { [head]: { dy: (u < 0.72 ? 5 : 0) * w } };
      out.look = u < 0.72 ? [0, 1] : undefined;
      out.expression = u > 0.75 ? 'glad' : undefined;
      break;
    }
    case 'holdUp': {
      // shows something held in both hands, raised in front of the chest
      const w = env(0.25);
      out.target = arms(rig, 28, -112, -28, 112);
      out.targetW = w;
      out.add = { [head]: { rot: -3 * w } };
      out.expression = 'glad';
      break;
    }
    case 'shakeGlobe': {
      // both hands hold it up and shake it… then hold still and watch the snow fall
      const w = env(0.2);
      const sh = u < 0.42 ? Math.sin(TAU * 5 * t) : 0;
      out.target = arms(rig, 28 + 14 * sh, -112, -28 + 14 * sh, 112);
      out.targetW = w;
      out.rot = 2 * sh * w;
      out.look = u > 0.42 ? [0, -0.4] : undefined;
      out.expression = u > 0.42 ? 'glad' : undefined;
      break;
    }
    case 'sledRide': {
      // sitting low on a sled the whole way, arms in the air, bobbing over the snow
      const down = keyedN(u, [[0, 0], [0.08, 1], [0.94, 1], [1, 0]]);
      out.sy = 1 - 0.16 * down;
      out.sx = 1 + 0.05 * down;
      out.lift = -4 * Math.abs(Math.sin(TAU * 2.2 * t)) * down;
      out.sit = down;
      if (sven) {
        out.sy = 1;
        out.sx = 1;
        out.rot = 10 * down;
        out.pivot = [380, 556];
      } else if (rig.motion.armsUp) {
        out.target = rig.poses[rig.motion.armsUp];
        out.targetW = 0.85 * down;
      }
      out.expression = 'skrattar';
      out.mouth = 'a';
      break;
    }
    case 'teeter': {
      // wobbling on new skates: arms windmill (each its own way), the body rocks side to side, little catches
      const w = env(0.2);
      const r1 = Math.sin(TAU * 1.6 * t), r2 = Math.sin(TAU * 1.6 * t + 2.2);
      out.target = arms(rig, 70 + 40 * r1, 20 + 50 * r2, -70 - 40 * r2, -20 - 50 * r1);
      out.targetW = w;
      out.rot = 9 * Math.sin(TAU * 0.9 * t) * w;
      out.lift = -6 * Math.abs(Math.sin(TAU * 1.8 * t)) * w;
      const [f1, f2] = rig.motion.feet;
      out.add = {
        ...(f1 ? { [f1]: { dx: -10 * Math.max(0, Math.sin(TAU * 0.9 * t)) * w, rot: 12 * Math.sin(TAU * 0.9 * t) * w } } : {}),
        ...(f2 ? { [f2]: { dx: 10 * Math.max(0, -Math.sin(TAU * 0.9 * t)) * w, rot: 12 * Math.sin(TAU * 0.9 * t) * w } } : {}),
      };
      out.expression = 'forvanad';
      out.mouth = 'o';
      break;
    }
    case 'headHop': {
      // Olof's head flies up and over to the side (onto someone's antlers)… stays there… and hops back
      const hop = keyedN(u, [[0, 0], [0.08, 0], [0.25, 1], [0.82, 1], [0.97, 0], [1, 0]]);
      const arc = Math.sin(Math.PI * clamp((u - 0.08) / 0.17)) * (u < 0.25 ? 1 : 0) + Math.sin(Math.PI * clamp((u - 0.82) / 0.15)) * (u > 0.82 ? 1 : 0);
      out.add = { [head]: { dx: dir * 215 * hop, dy: -205 * hop - 90 * arc, rot: dir * 20 * hop } };
      out.expression = 'skrattar';
      break;
    }
  }
  return out;
}

/** Scale a frame's target weight (used when actions overlap). */
export function weightFrame(f: ActionFrame, w: number): ActionFrame {
  return { ...f, targetW: f.targetW * w, add: scalePose(f.add, w) };
}
