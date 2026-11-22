import type { CharacterRig, Expression, ExpressionSpec, EyeSpec, MotionStyle, SecondarySpec, Vec2 } from '../rig/types';

export const OUTLINE = { color: '#2B2D5C', width: 6 };

/** Standard expression set. `k` scales brow travel for smaller faces. */
export function standardExpressions(k = 1): Record<Expression, ExpressionSpec> {
  return {
    neutral: { mouth: 'rest', lid: 0, look: [0, 0], parts: {} },
    glad: {
      mouth: 'smile',
      lid: 0,
      look: [0, 0],
      parts: { 'brow-l': { dy: -5 * k }, 'brow-r': { dy: -5 * k } },
    },
    ledsen: {
      mouth: 'sad',
      lid: 0.32,
      look: [0, 0.7],
      parts: { 'brow-l': { rot: -16, dy: -2 * k }, 'brow-r': { rot: 16, dy: -2 * k } },
    },
    forvanad: {
      mouth: 'surprised',
      lid: 0,
      look: [0, 0],
      eyeScale: 1.1,
      parts: { 'brow-l': { dy: -12 * k }, 'brow-r': { dy: -12 * k } },
    },
    fundersam: {
      mouth: 'thinking',
      lid: 0.18,
      look: [0.7, -0.7],
      parts: { 'brow-l': { dy: -9 * k, rot: -8 }, 'brow-r': { dy: 3 * k, rot: -6 } },
    },
    skrattar: {
      mouth: 'smile',
      lid: 0,
      look: [0, 0],
      eyes: 'happy',
      parts: { 'brow-l': { dy: -7 * k }, 'brow-r': { dy: -7 * k } },
    },
    blyg: {
      mouth: 'rest',
      lid: 0.25,
      look: [0.6, 0.7],
      parts: { 'brow-l': { rot: -6, dy: -2 * k }, 'brow-r': { rot: 6, dy: -2 * k } },
    },
    stolt: {
      mouth: 'rest',
      lid: 0.35,
      look: [0, -0.2],
      parts: { 'brow-l': { dy: -3 * k }, 'brow-r': { dy: -3 * k }, head: { dy: -3 } },
    },
    somnig: {
      mouth: 'rest',
      lid: 0.6,
      look: [0, 0.3],
      parts: { 'brow-l': { dy: 2 * k }, 'brow-r': { dy: 2 * k } },
    },
    // asleep: eyes shut (no blinking), face relaxed
    sover: {
      mouth: 'rest',
      lid: 1,
      look: [0, 0],
      eyes: 'closed',
      parts: { 'brow-l': { dy: 3 * k }, 'brow-r': { dy: 3 * k } },
    },
    frustrerad: {
      mouth: 'mbp',
      lid: 0.15,
      look: [0, 0],
      parts: { 'brow-l': { rot: 12, dy: 2 * k }, 'brow-r': { rot: -12, dy: 2 * k } },
    },
  };
}

export function humanEyes(
  l: Vec2,
  r: Vec2,
  o: { rx: number; ry: number; iris: string; lid: string; irisScale?: number }
): [EyeSpec, EyeSpec] {
  const s = o.irisScale ?? 0.75;
  const base = {
    style: 'human' as const,
    rx: o.rx,
    ry: o.ry,
    iris: { color: o.iris, rx: o.rx * s, ry: o.ry * s, dy: o.ry * 0.2 },
    pupil: { color: '#1F2A55', rx: o.rx * s * 0.5, ry: o.ry * s * 0.52, dy: o.ry * 0.32 },
    lid: o.lid,
  };
  return [
    { ...base, c: l, side: 'l' },
    { ...base, c: r, side: 'r' },
  ];
}

/** Two-pass stroke for sticks/antlers: thick outline under a thinner colour line. */
export function doubleStroke(d: string, color: string, outer: number, inner: number, outline = OUTLINE.color): string {
  return (
    `<path d="${d}" fill="none" stroke="${outline}" stroke-width="${outer}"/>` +
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${inner}"/>`
  );
}

/** Arm made of upper + lower segments (lower includes the hand). */
export function armParts(o: {
  side: 'l' | 'r';
  x: number; // centre x of the arm
  top: number; // shoulder top y
  upperLen: number;
  lowerLen: number;
  w: number;
  sleeve: string;
  hand: string;
  handR: number;
  parent: string;
}) {
  const sx = o.x - o.w / 2;
  const shoulder: Vec2 = [o.x, o.top + o.w / 2];
  const elbowY = o.top + o.upperLen - o.w / 2;
  const elbow: Vec2 = [o.x, elbowY];
  const lowerTop = elbowY - o.w / 2;
  const handY = lowerTop + o.lowerLen;
  return [
    {
      kind: 'static' as const,
      id: `arm-${o.side}-lower`,
      parent: `arm-${o.side}-upper`,
      pivot: elbow,
      svg:
        `<rect x="${sx}" y="${lowerTop}" width="${o.w}" height="${o.lowerLen}" rx="${o.w / 2}" fill="${o.sleeve}"/>` +
        `<circle cx="${o.x}" cy="${handY}" r="${o.handR}" fill="${o.hand}"/>`,
    },
    {
      kind: 'static' as const,
      id: `arm-${o.side}-upper`,
      parent: o.parent,
      pivot: shoulder,
      svg: `<rect x="${sx}" y="${o.top}" width="${o.w}" height="${o.upperLen}" rx="${o.w / 2}" fill="${o.sleeve}"/>`,
    },
  ];
}

/** Motion config shared by the human characters. */
export function humanMotion(o: {
  feet: string[];
  style: MotionStyle;
  secondary?: SecondarySpec[];
  extraTurn?: Record<string, number>;
}): CharacterRig['motion'] {
  return {
    breathe: 'body',
    head: 'head',
    wave: { pose: 'wave', joint: 'arm-r-lower' },
    armsUp: 'armsUp',
    kind: 'human',
    turn: { 'eye-l': 14, 'eye-r': 14, 'brow-l': 14, 'brow-r': 14, mouth: 12, face: 10, 'hair-back': -8, ...o.extraTurn },
    secondary: o.secondary ?? [],
    feet: o.feet,
    mirrorWhenFacingRight: false,
    style: o.style,
  };
}
