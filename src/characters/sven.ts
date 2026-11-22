import type { CharacterRig } from '../rig/types';
import { OUTLINE, doubleStroke, humanEyes, standardExpressions } from './common';

const P = {
  fur: '#A0704A',
  furDark: '#7E5434',
  furShade: '#8C5F3C',
  cream: '#F1E2C4',
  earInner: '#E9B9A0',
  antler: '#E3CFA6',
  hoof: '#4A3426',
  nose: '#3B2A22',
  noseHi: '#7A6458',
  collar: '#C8453C',
  gold: '#F2C14E',
  brow: '#5E3E26',
  iris: '#7A4B2A',
  mouth: '#8E3B45',
  tongue: '#F29CA8',
};
const [eyeL, eyeR] = humanEyes([184, 240], [244, 240], { rx: 16, ry: 20, iris: P.iris, lid: P.fur, irisScale: 0.72 });
eyeL.pupil!.color = '#2B1C14';
eyeR.pupil!.color = '#2B1C14';
const ANTLERS =
  'M184 200 Q156 150 116 104 M156 156 Q124 150 98 160 M138 130 Q142 100 152 78 M116 104 Q104 86 108 66 ' +
  'M250 200 Q278 150 318 104 M278 156 Q310 150 336 160 M296 130 Q292 100 282 78 M318 104 Q330 86 326 66';
const leg = (x: number, color: string, hoofW = 22) =>
  `<rect x="${x}" y="456" width="32" height="96" rx="15" fill="${color}"/><ellipse cx="${x + 16}" cy="556" rx="${hoofW}" ry="11" fill="${P.hoof}"/>`;

export const sven: CharacterRig = {
  id: 'sven',
  name: 'Sven',
  size: [500, 600],
  ground: 566,
  faceBox: [80, 56, 270, 304],
  outline: OUTLINE,
  speaks: false, // Sven doesn't talk: he snorts, nods and makes faces
  palette: P,
  sceneScale: 0.94,
  motion: {
    breathe: 'body',
    head: 'head',
    wave: null,
    armsUp: null,
    kind: 'reindeer',
    turn: { 'eye-l': 6, 'eye-r': 6, 'brow-l': 6, 'brow-r': 6, mouth: 5 },
    secondary: [
      { part: 'ear-l', gain: -0.05, axis: 'y' },
      { part: 'ear-r', gain: 0.05, axis: 'y' },
      { part: 'tail', gain: 0.08, axis: 'x' },
      { part: 'tail', gain: -0.05, axis: 'y' },
    ],
    feet: ['leg-fr', 'leg-bl', 'leg-fl', 'leg-br'],
    mirrorWhenFacingRight: true,
    style: { speed: 1.0, stepRate: 3.0, bounce: 8, armSwing: 0, idle: 'ears', expressiveness: 1.2, gesture: 0 },
  },
  parts: [
    {
      kind: 'static',
      id: 'tail',
      parent: 'body',
      pivot: [424, 402],
      svg: `<path fill="${P.fur}" d="M420 392 Q438 360 456 372 Q452 398 428 410Z"/><path stroke="none" fill="${P.cream}" d="M438 382 Q448 376 450 380 Q446 394 434 398Z"/>`,
    },
    { kind: 'static', id: 'leg-fl', parent: 'body', pivot: [251, 460], svg: leg(235, P.furDark, 20) },
    { kind: 'static', id: 'leg-bl', parent: 'body', pivot: [367, 460], svg: leg(351, P.furDark, 20) },
    {
      kind: 'static',
      id: 'body',
      pivot: [310, 490],
      svg:
        `<ellipse cx="310" cy="420" rx="132" ry="72" fill="${P.fur}"/>` +
        `<path stroke="none" fill="${P.cream}" d="M214 452 Q310 500 404 452 Q310 482 214 452Z"/>` +
        `<path stroke="none" fill="${P.furShade}" d="M330 352 Q420 360 440 420 Q420 380 330 352Z"/>`,
    },
    { kind: 'static', id: 'leg-fr', parent: 'body', pivot: [216, 462], svg: leg(200, P.fur) },
    { kind: 'static', id: 'leg-br', parent: 'body', pivot: [332, 462], svg: leg(316, P.fur) },
    {
      kind: 'static',
      id: 'neck',
      parent: 'body',
      pivot: [216, 400],
      svg:
        `<path fill="${P.fur}" d="M180 404 Q168 340 180 300 L248 300 Q256 360 252 404Z"/>` +
        `<path stroke="none" fill="${P.cream}" d="M196 400 Q188 354 196 322 L232 322 Q240 360 236 404Z"/>` +
        `<path fill="${P.collar}" d="M178 340 Q214 354 252 340 L254 362 Q214 376 176 362Z"/>` +
        `<path fill="none" stroke="${P.gold}" stroke-width="3" d="M186 352 L194 346 L202 354 L210 348 L218 356 L226 348 L234 354 L242 346 L248 352"/>` +
        `<circle cx="214" cy="380" r="14" fill="${P.gold}"/><path d="M208 384 L220 384" stroke-width="4"/>`,
    },
    { kind: 'static', id: 'antlers', parent: 'head', pivot: [214, 200], svg: doubleStroke(ANTLERS, P.antler, 22, 10) },
    {
      kind: 'static',
      id: 'ear-l',
      parent: 'head',
      pivot: [154, 244],
      svg: `<path fill="${P.fur}" d="M156 236 Q110 206 92 230 Q118 258 156 252Z"/><path stroke="none" fill="${P.earInner}" d="M146 238 Q116 222 106 232 Q122 248 146 246Z"/>`,
    },
    {
      kind: 'static',
      id: 'ear-r',
      parent: 'head',
      pivot: [274, 244],
      svg: `<path fill="${P.fur}" d="M272 236 Q318 206 336 230 Q310 258 272 252Z"/><path stroke="none" fill="${P.earInner}" d="M282 238 Q312 222 322 232 Q306 248 282 246Z"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'neck',
      pivot: [214, 310],
      svg:
        `<ellipse cx="214" cy="248" rx="74" ry="66" fill="${P.fur}"/>` +
        `<path fill="${P.furShade}" d="M196 186 Q206 170 214 186 Q222 170 232 186" stroke-width="4"/>` +
        `<ellipse cx="214" cy="302" rx="60" ry="40" fill="${P.cream}"/>` +
        `<ellipse cx="214" cy="286" rx="28" ry="17" fill="${P.nose}"/>` +
        `<ellipse cx="206" cy="280" rx="8" ry="4" fill="${P.noseHi}" stroke="none"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [182, 210], svg: `<path d="M168 212 Q182 206 196 212" fill="none" stroke="${P.brow}" stroke-width="6"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [246, 210], svg: `<path d="M232 212 Q246 206 260 212" fill="none" stroke="${P.brow}" stroke-width="6"/>` },
    {
      kind: 'mouth',
      id: 'mouth',
      parent: 'head',
      pivot: [214, 320],
      spec: {
        c: [214, 316],
        w: 36,
        fill: P.mouth,
        tongue: P.tongue,
        fallback: { mbp: 'rest', e: 'a', u: 'o' },
      },
    },
  ],
  poses: {
    idle: {},
    nod: { head: { rot: 8 } },
    happy: { tail: { rot: -20 }, 'ear-l': { rot: -10 }, 'ear-r': { rot: 10 }, head: { rot: -4 } },
  },
  expressions: (() => {
    // Sven's ears carry his feelings
    const e = standardExpressions(0.7);
    const ears = (l: number) => ({ 'ear-l': { rot: l }, 'ear-r': { rot: -l } });
    Object.assign(e.ledsen.parts, ears(-40));
    Object.assign(e.blyg.parts, ears(-20));
    Object.assign(e.somnig.parts, ears(-25));
    Object.assign(e.sover.parts, ears(-30));
    Object.assign(e.glad.parts, ears(14));
    Object.assign(e.skrattar.parts, ears(18));
    Object.assign(e.forvanad.parts, ears(24));
    Object.assign(e.stolt.parts, ears(10));
    return e;
  })(),
};
