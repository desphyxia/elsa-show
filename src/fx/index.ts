// Elsa's magic: procedural, deterministic SVG effects (style guide §3, §12:
// ice blue, white and soft pink; eased; no flashing).
import type { Action } from '../motion';

export const SPELLS = ['snowflakes', 'frostWave', 'iceBridge', 'iceSlide', 'snowCreature', 'nightLight', 'frostWriting', 'wobble'] as const;
export type Spell = (typeof SPELLS)[number];
export type Mood = 'calm' | 'worried';

/** Default lengths in seconds. */
export const SPELL_DURATION: Record<Spell, number> = {
  snowflakes: 2.0,
  frostWave: 2.8,
  iceBridge: 3.2,
  iceSlide: 3.4,
  snowCreature: 2.8,
  nightLight: 2.6,
  frostWriting: 3.6,
  wobble: 3.6,
};

/** The pose the caster makes for each spell. */
export const SPELL_POSE: Record<Spell, Action> = {
  snowflakes: 'blow',
  frostWave: 'castSpin',
  iceBridge: 'castForward',
  iceSlide: 'castForward',
  snowCreature: 'shapeSnow',
  nightLight: 'shapeSnow',
  frostWriting: 'castForward',
  wobble: 'castWobble',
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
