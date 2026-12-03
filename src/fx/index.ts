// Elsa's magic: procedural, deterministic SVG effects (style guide §3, §12:
// ice blue, white and soft pink; eased; no flashing).
import type { Action } from '../motion';
import { clamp, easeInOut, lerp } from '../motion/core';

export const SPELLS = [
  'snowflakes', 'frostWave', 'iceBridge', 'iceSlide', 'snowCreature', 'nightLight', 'frostWriting', 'wobble',
  // episode 2: a frost star breathed onto a window, an ice star for the Christmas tree, a frosty breath (glassgröt),
  // and the snow that swirls inside a snow globe someone shakes
  'frostStar', 'iceStar', 'frostBreath', 'globeSnow',
] as const;
export type Spell = (typeof SPELLS)[number];
export type Mood = 'calm' | 'worried';

/** Default lengths in seconds. */
export const SPELL_DURATION: Record<Spell, number> = {
  snowflakes: 3.0, // the flakes keep drifting down after this
  frostWave: 2.8,
  iceBridge: 3.2,
  iceSlide: 3.4,
  snowCreature: 2.8,
  nightLight: 2.6,
  frostWriting: 3.6,
  wobble: 3.6,
  frostStar: 2.6,
  iceStar: 4.2,
  frostBreath: 2.2,
  globeSnow: 4.5,
};

/** The pose the caster makes for each spell. */
export const SPELL_POSE: Record<Spell, Action> = {
  snowflakes: 'castUp',
  frostWave: 'castSpin',
  iceBridge: 'castForward',
  iceSlide: 'castForward',
  snowCreature: 'shapeSnow',
  nightLight: 'shapeSnow',
  frostWriting: 'castForward',
  wobble: 'castWobble',
  frostStar: 'blow',
  iceStar: 'shapeSnow',
  frostBreath: 'blow',
  globeSnow: 'shakeGlobe',
};

/** Structures that stay until the end of the scene. */
export const PERSISTS: Record<Spell, boolean> = {
  snowflakes: false,
  frostWave: true, // frost flowers + revealed tracks
  iceBridge: true,
  iceSlide: true,
  snowCreature: false,
  nightLight: true,
  frostWriting: true,
  wobble: true, // the giant snowball stays where it rolled
  frostStar: true, // the frost star stays on the glass
  iceStar: true, // the star stays on top of the tree, glowing softly
  frostBreath: false,
  globeSnow: false,
};

export interface FxEvent {
  id?: string;
  kind: Spell;
  caster: string;
  from: number;
  durationInFrames: number;
  /** Last frame of the scene (persistent effects stop there). */
  until: number;
  mood: Mood;
  dir: number;
  /** Stage fractions: the caster's x when casting, and the effect's span/target. */
  cx: number;
  x0: number;
  x1: number;
  /** Stage fraction from the top: slide top, light height, text line. */
  y: number;
  text?: string;
  creature?: string;
}

/** Height of the ice surface at stage x (px), or null if x is outside it. */
export function surfaceY(fx: FxEvent, xPx: number, W: number, H: number, groundY: number): number | null {
  const a = fx.x0 * W;
  const b = fx.x1 * W;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  if (xPx < lo || xPx > hi) return null;
  const u = (xPx - a) / (b - a);
  if (fx.kind === 'iceBridge') return groundY - 0.15 * H * Math.sin(Math.PI * u);
  if (fx.kind === 'iceSlide') {
    const top = fx.y * H;
    return top + (groundY - top) * (1 - (1 - u) ** 2);
  }
  return null;
}

const easeOutBack = (u: number) => {
  const c = 1.7;
  return u <= 0 ? 0 : u >= 1 ? 1 : 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
};

export interface Snowball {
  /** Centre (px) and radius; R = 0 before it forms and after it has become a drift. */
  x: number;
  y: number;
  R: number;
  /** Rolling angle (degrees). */
  rot: number;
  /** 0 → 1 as it rolls into a snowdrift at the end (`x` is then the drift's centre). */
  drift: number;
  /** Where the ball forms (px): stand a rider here. */
  x0: number;
}

/** Full size of the worried giant snowball, px at 1080p. */
export const SNOWBALL_R = 125;

/**
 * The worried giant snowball (shared by the drawing and by anyone riding it): it forms in front of
 * the caster, grows, rolls (speeding up) to `x1`, and ends in a soft snowdrift. `t`/`dur` in seconds.
 */
export function wobbleBall(fx: FxEvent, t: number, dur: number, W: number, H: number, groundY: number): Snowball {
  const k = H / 1080;
  const x0 = fx.cx * W + fx.dir * 210 * k;
  const grow = t < dur * 0.35 ? 0 : easeOutBack(clamp((t - dur * 0.35) / (dur * 0.18)));
  const uc = clamp((t - dur * 0.55) / (dur * 0.45));
  const x = lerp(x0, fx.x1 * W, uc * uc);
  const drift = easeInOut(clamp((t - dur) / 0.35));
  const R = SNOWBALL_R * k * grow * (1 - drift);
  const y = groundY - R - 6 * k * Math.abs(Math.sin(uc * 9)) * (1 - drift);
  return { x, y, R, rot: ((x - x0) / (SNOWBALL_R * k)) * (180 / Math.PI), drift, x0 };
}

/** How far a rider sinks into the snowdrift (px at 1080p): only Olof's head sticks up. */
export const DRIFT_SINK = 95;
