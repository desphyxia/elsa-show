import type { CharacterRig } from '../rig/types';
import { OUTLINE, standardExpressions } from './common';

// Stjärna, Getrud's kid at Storgården (episode 4): a little white goat kid, drawn like Getrud on the farm's
// woodpile (goat() in src/backgrounds/places.ts: the same off-white coat, grey-brown horns, dark hooves; rule 8),
// only small and round, with horn buds instead of horns and floppy ears. A red collar with a little brass bell,
// so Stina can hear where she has skipped off to. Profile facing left (like Sven), face turned toward us.
// Doesn't talk: she bleats (sfx "bleat") and skips.
export const GOAT = {
  coat: '#F1EEE6',
  shade: '#DCD6CA',
  horn: '#8A7A6A',
  hoof: '#5A4A52',
  earInner: '#F4C6C2',
  nose: '#E8A0A0',
  blush: '#FF9FB3',
  collar: '#C8453C',
  bell: '#F2C14E',
  coal: '#2B2D5C',
};
const P = GOAT;
const leg = (x: number, col: string) =>
  `<rect x="${x - 9}" y="228" width="18" height="50" rx="8" fill="${col}"/><ellipse cx="${x}" cy="279" rx="10" ry="7" fill="${P.hoof}"/>`;

export const stjarna: CharacterRig = {
  id: 'stjarna',
  name: 'Stjärna',
  size: [300, 300],
  ground: 286,
  faceBox: [40, 70, 150, 150],
  outline: OUTLINE,
  speaks: false,
  palette: P,
  sceneScale: 0.32,
  motion: {
    breathe: 'body',
    head: 'head',
    wave: null,
    armsUp: null,
    kind: 'reindeer', // four legs: she trots and gallops, and her little bell jingles
    turn: { 'eye-l': 5, 'eye-r': 5, mouth: 4, face: 3 },
    secondary: [
      { part: 'ear-l', gain: -0.06, axis: 'y' },
      { part: 'ear-r', gain: 0.06, axis: 'y' },
      { part: 'tail', gain: 0.1, axis: 'x' },
    ],
    feet: ['leg-fr', 'leg-bl', 'leg-fl', 'leg-br'],
    mirrorWhenFacingRight: true,
    style: { speed: 1.25, stepRate: 3.6, bounce: 14, armSwing: 0, idle: 'ears', expressiveness: 1.3, gesture: 0 },
  },
  parts: [
    // the little tail, sticking up
    { kind: 'static', id: 'tail', parent: 'body', pivot: [242, 182], svg: `<path fill="${P.coat}" d="M236 186 Q242 154 258 158 Q262 174 246 194Z"/>` },
    { kind: 'static', id: 'leg-fl', parent: 'body', pivot: [148, 230], svg: leg(148, P.shade) },
    { kind: 'static', id: 'leg-bl', parent: 'body', pivot: [222, 230], svg: leg(222, P.shade) },
    {
      kind: 'static',
      id: 'body',
      pivot: [180, 270],
      svg:
        `<rect x="108" y="170" width="140" height="74" rx="36" fill="${P.coat}"/>` +
        `<path stroke="none" fill="${P.shade}" d="M204 176 Q244 182 244 212 Q240 236 210 240 Q240 214 204 176Z"/>`,
    },
    { kind: 'static', id: 'leg-fr', parent: 'body', pivot: [130, 230], svg: leg(130, P.coat) },
    { kind: 'static', id: 'leg-br', parent: 'body', pivot: [204, 230], svg: leg(204, P.coat) },
    {
      kind: 'static',
      id: 'neck',
      parent: 'body',
      pivot: [126, 190],
      svg:
        `<path fill="${P.coat}" d="M104 196 Q98 160 110 136 L148 140 Q152 170 146 200Z"/>` +
        // the red collar and its brass bell
        `<path fill="${P.collar}" d="M102 170 Q126 180 150 170 L150 184 Q126 194 102 184Z"/>` +
        `<circle cx="126" cy="196" r="9" fill="${P.bell}"/><path d="M121 199 h10" stroke-width="3"/>`,
    },
    {
      kind: 'static',
      id: 'ear-l',
      parent: 'head',
      pivot: [74, 118],
      svg: `<ellipse cx="56" cy="126" rx="26" ry="11" fill="${P.coat}" transform="rotate(24 56 126)"/><ellipse cx="58" cy="126" rx="15" ry="5" fill="${P.earInner}" stroke="none" transform="rotate(24 58 126)"/>`,
    },
    {
      kind: 'static',
      id: 'ear-r',
      parent: 'head',
      pivot: [134, 118],
      svg: `<ellipse cx="152" cy="126" rx="26" ry="11" fill="${P.coat}" transform="rotate(-24 152 126)"/><ellipse cx="150" cy="126" rx="15" ry="5" fill="${P.earInner}" stroke="none" transform="rotate(-24 150 126)"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'neck',
      pivot: [110, 150],
      svg:
        // horn buds, Getrud's grey-brown
        `<path fill="${P.horn}" d="M86 96 Q84 80 94 78 Q100 86 98 98Z M122 98 Q120 86 126 78 Q136 80 134 96Z"/>` +
        `<ellipse cx="104" cy="122" rx="40" ry="36" fill="${P.coat}"/>` +
        // the long goat muzzle, turned toward us
        `<ellipse cx="104" cy="152" rx="24" ry="20" fill="${P.coat}"/>` +
        `<path stroke="none" fill="${P.shade}" d="M126 100 Q148 124 134 148 Q124 156 116 156 Q140 130 126 100Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [104, 140],
      clip: '<ellipse cx="104" cy="122" rx="40" ry="36"/><ellipse cx="104" cy="152" rx="24" ry="20"/>',
      svg:
        `<g stroke="none"><ellipse cx="76" cy="136" rx="8" ry="5" fill="${P.blush}" opacity="0.5"/><ellipse cx="132" cy="136" rx="8" ry="5" fill="${P.blush}" opacity="0.5"/></g>` +
        `<path d="M96 148 Q104 144 112 148 Q104 156 96 148Z" fill="${P.nose}" stroke-width="3"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: [88, 120], spec: { style: 'coal', c: [88, 120], rx: 7, ry: 9, lid: P.coat, side: 'l' } },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: [120, 120], spec: { style: 'coal', c: [120, 120], rx: 7, ry: 9, lid: P.coat, side: 'r' } },
    {
      kind: 'mouth',
      id: 'mouth',
      parent: 'head',
      pivot: [104, 162],
      spec: {
        c: [104, 162],
        w: 16,
        fill: P.coal,
        tongue: P.nose,
        custom: { rest: `<path d="M97 161 Q100 166 104 161 Q108 166 111 161" fill="none" stroke-width="3"/>` },
        fallback: { mbp: 'rest', e: 'a', u: 'o' },
      },
    },
  ],
  poses: { idle: {}, nod: { head: { rot: 8 } }, happy: { tail: { rot: -20 }, 'ear-l': { rot: -10 }, 'ear-r': { rot: 10 } } },
  expressions: (() => {
    const e = standardExpressions(0.4);
    const ears = (l: number) => ({ 'ear-l': { rot: -l }, 'ear-r': { rot: l } });
    Object.assign(e.ledsen.parts, ears(-20));
    Object.assign(e.glad.parts, ears(10));
    Object.assign(e.skrattar.parts, ears(14));
    Object.assign(e.forvanad.parts, ears(18));
    return e;
  })(),
};
