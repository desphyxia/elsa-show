import type { CharacterRig } from '../rig/types';
import { OUTLINE, standardExpressions } from './common';

// The snow hare: a little creature Elsa shapes out of glittering snow. Profile facing left
// (like Sven), face turned toward us. Doesn't talk.
const PAL = {
  snow: '#FFFFFF',
  shade: '#DCEBF7',
  ice: '#BFE6F7',
  earInner: '#FFD9E3',
  nose: '#FF9FB3',
  blush: '#FF9FB3',
  sparkle: '#9BD9F7',
  coal: '#2B2D5C',
};

function makeHare(id: string, name: string, sceneScale: number, P: typeof PAL, sparkles: boolean): CharacterRig {
  return {
  id,
  name,
  size: [300, 300],
  ground: 286,
  faceBox: [40, 30, 140, 190],
  outline: OUTLINE,
  speaks: false,
  palette: P,
  sceneScale,
  motion: {
    breathe: 'body',
    head: 'head',
    wave: null,
    armsUp: null,
    kind: 'critter',
    turn: { 'eye-l': 5, 'eye-r': 5, mouth: 4, face: 3 },
    secondary: [
      { part: 'ear-l', gain: -0.06, axis: 'y' },
      { part: 'ear-r', gain: -0.05, axis: 'y' },
      { part: 'ear-l', gain: 0.05, axis: 'x' },
      { part: 'tail', gain: 0.08, axis: 'x' },
    ],
    feet: ['leg-f', 'leg-b'],
    mirrorWhenFacingRight: true,
    style: { speed: 1.3, stepRate: 3.2, bounce: 16, armSwing: 0, idle: 'ears', expressiveness: 1.2, gesture: 0 },
  },
  parts: [
    { kind: 'static', id: 'tail', parent: 'body', pivot: [232, 205], svg: `<circle cx="240" cy="200" r="17" fill="${P.snow}"/>` },
    {
      kind: 'static',
      id: 'leg-b',
      parent: 'body',
      pivot: [205, 240],
      svg: `<path fill="${P.snow}" d="M178 270 Q176 252 196 248 Q236 246 244 268 Q248 284 222 286 L190 286 Q176 284 178 270Z"/>`,
    },
    {
      kind: 'static',
      id: 'body',
      pivot: [170, 280],
      svg:
        `<ellipse cx="178" cy="222" rx="70" ry="54" fill="${P.snow}"/>` +
        `<path stroke="none" fill="${P.shade}" d="M206 178 Q252 210 236 252 Q216 274 180 276 Q232 240 206 178Z"/>` +
        (sparkles ? `<g stroke="none" fill="${P.sparkle}"><circle cx="160" cy="205" r="3"/><circle cx="196" cy="236" r="2.5"/><circle cx="214" cy="200" r="2"/></g>` : ''),
    },
    {
      kind: 'static',
      id: 'leg-f',
      parent: 'body',
      pivot: [128, 250],
      svg: `<path fill="${P.snow}" d="M114 252 Q112 240 126 238 Q142 238 142 254 L142 278 Q142 287 130 287 L120 287 Q108 287 110 278Z"/>`,
    },
    {
      kind: 'static',
      id: 'ear-r',
      parent: 'head',
      pivot: [122, 132],
      svg: `<ellipse cx="132" cy="84" rx="15" ry="46" fill="${P.snow}" transform="rotate(12 132 84)"/><ellipse cx="132" cy="90" rx="7" ry="30" fill="${P.earInner}" stroke="none" transform="rotate(12 132 90)"/>`,
    },
    {
      kind: 'static',
      id: 'ear-l',
      parent: 'head',
      pivot: [94, 134],
      svg: `<ellipse cx="80" cy="86" rx="15" ry="46" fill="${P.snow}" transform="rotate(-14 80 86)"/><ellipse cx="80" cy="92" rx="7" ry="30" fill="${P.earInner}" stroke="none" transform="rotate(-14 80 92)"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [118, 200],
      svg: `<ellipse cx="106" cy="168" rx="46" ry="42" fill="${P.snow}"/><path stroke="none" fill="${P.shade}" d="M132 140 Q160 168 140 198 Q122 210 104 210 Q150 186 132 140Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [106, 180],
      clip: '<ellipse cx="106" cy="168" rx="46" ry="42"/>',
      svg:
        `<g stroke="none"><ellipse cx="78" cy="184" rx="9" ry="5" fill="${P.blush}" opacity="0.5"/><ellipse cx="134" cy="184" rx="9" ry="5" fill="${P.blush}" opacity="0.5"/></g>` +
        `<path d="M100 180 L112 180 L106 188Z" fill="${P.nose}" stroke-width="3"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: [90, 164], spec: { style: 'coal', c: [90, 164], rx: 7, ry: 9, lid: P.snow, side: 'l' } },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: [122, 164], spec: { style: 'coal', c: [122, 164], rx: 7, ry: 9, lid: P.snow, side: 'r' } },
    {
      kind: 'mouth',
      id: 'mouth',
      parent: 'head',
      pivot: [106, 194],
      spec: {
        c: [106, 192],
        w: 16,
        fill: P.coal,
        tongue: P.nose,
        custom: { rest: `<path d="M98 192 Q102 197 106 192 Q110 197 114 192" fill="none" stroke-width="3"/>` },
        fallback: { mbp: 'rest', e: 'a', u: 'o' },
      },
    },
  ],
  poses: { idle: {}, nod: { head: { rot: 8 } } },
  expressions: (() => {
    const e = standardExpressions(0.4);
    const ears = (l: number) => ({ 'ear-l': { rot: -l }, 'ear-r': { rot: l } });
    Object.assign(e.ledsen.parts, ears(-30));
    Object.assign(e.blyg.parts, ears(-18));
    Object.assign(e.glad.parts, ears(8));
    Object.assign(e.forvanad.parts, ears(14));
    return e;
  })(),
};
}

/** Elsa's magic snow hare (glittery). */
export const snowhare = makeHare('snowhare', 'Snöharen', 0.42, PAL, true);

// The three hare kids under the big spruce: real winter hares (white with grey ear tips), smaller.
const KID = { ...PAL, shade: '#E2E4EA', earInner: '#C9CCD6', ice: '#E2E4EA' };
export const harunge1 = makeHare('harunge1', 'Harunge 1', 0.3, KID, false);
export const harunge2 = makeHare('harunge2', 'Harunge 2', 0.26, KID, false);
export const harunge3 = makeHare('harunge3', 'Harunge 3', 0.32, KID, false);
