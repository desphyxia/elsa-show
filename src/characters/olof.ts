import type { CharacterRig } from '../rig/types';
import { OUTLINE, doubleStroke, standardExpressions } from './common';

const P = {
  snow: '#FFFFFF',
  snowShade: '#DCEBF7',
  stick: '#8B5E3C',
  carrot: '#F28C38',
  carrotLine: '#D86E22',
  scarf: '#F6C945',
  scarfStripe: '#EE9B3A',
  flower: '#FF9FB3',
  coal: '#2B2D5C',
  blush: '#FF9FB3',
  tongue: '#FF9FB3',
};
const HEAD = '<ellipse cx="200" cy="276" rx="84" ry="78"/>';
// Neutral sticks point down-and-out; poses rotate them around the shoulder.
const ARM_L = 'M158 396 L102 430 M122 418 L114 402 M102 430 L88 428 M102 430 L96 444';
const ARM_R = 'M242 396 L298 430 M278 418 L286 402 M298 430 L312 428 M298 430 L304 444';
const TWIGS = 'M200 200 L196 160 M196 172 L180 160 M214 198 L230 168 M188 200 L172 176';

export const olof: CharacterRig = {
  id: 'olof',
  name: 'Olof',
  size: [400, 600],
  ground: 565,
  faceBox: [108, 146, 184, 224],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.7,
  motion: {
    breathe: 'torso',
    head: 'head',
    wave: { pose: 'wave', joint: 'arm-r' },
    armsUp: 'armsUp',
    kind: 'snowman',
    turn: { 'eye-l': 14, 'eye-r': 14, 'brow-l': 14, 'brow-r': 14, mouth: 12, face: 10, nose: 20, hair: 4 },
    secondary: [
      { part: 'hair', gain: 0.08, axis: 'x' },
      { part: 'hair', gain: 0.05, axis: 'y' },
      { part: 'arm-l', gain: 0.03, axis: 'y' },
      { part: 'arm-r', gain: -0.03, axis: 'y' },
    ],
    feet: ['leg-l', 'leg-r'],
    mirrorWhenFacingRight: false,
    style: { speed: 1.0, stepRate: 2.6, bounce: 12, armSwing: 16, idle: 'sway', expressiveness: 1.3, gesture: 1 },
  },
  parts: [
    { kind: 'static', id: 'leg-l', parent: 'base', pivot: [174, 540], svg: `<ellipse cx="174" cy="550" rx="24" ry="15" fill="${P.snow}"/>` },
    { kind: 'static', id: 'leg-r', parent: 'base', pivot: [226, 540], svg: `<ellipse cx="226" cy="550" rx="24" ry="15" fill="${P.snow}"/>` },
    {
      kind: 'static',
      id: 'base',
      pivot: [200, 552],
      svg:
        `<circle cx="200" cy="486" r="66" fill="${P.snow}"/>` +
        `<path stroke="none" fill="${P.snowShade}" d="M246 438 Q276 486 238 534 Q206 552 168 546 Q238 520 246 438Z"/>` +
        `<circle cx="200" cy="476" r="7" fill="${P.coal}" stroke="none"/>`,
    },
    { kind: 'static', id: 'arm-l', parent: 'torso', pivot: [158, 396], svg: doubleStroke(ARM_L, P.stick, 14, 6) },
    { kind: 'static', id: 'arm-r', parent: 'torso', pivot: [242, 396], svg: doubleStroke(ARM_R, P.stick, 14, 6) },
    {
      kind: 'static',
      id: 'torso',
      parent: 'base',
      pivot: [200, 446],
      svg:
        `<circle cx="200" cy="400" r="50" fill="${P.snow}"/>` +
        `<path stroke="none" fill="${P.snowShade}" d="M232 364 Q256 400 228 436 Q212 446 192 448 Q238 420 232 364Z"/>` +
        `<g stroke="none" fill="${P.coal}"><circle cx="200" cy="392" r="7"/><circle cx="200" cy="420" r="7"/></g>` +
        `<path fill="${P.scarf}" d="M146 352 Q200 374 254 352 L256 372 Q200 394 144 372Z"/>` +
        `<path fill="${P.scarf}" d="M222 370 L232 426 L256 420 L242 366Z"/>` +
        `<g stroke="${P.scarfStripe}" stroke-width="4" fill="none"><path d="M170 364 L168 384"/><path d="M200 370 L200 390"/><path d="M230 364 L232 384"/><path d="M234 404 L252 400"/></g>`,
    },
    {
      kind: 'static',
      id: 'hair',
      parent: 'head',
      pivot: [200, 200],
      svg:
        doubleStroke(TWIGS, P.stick, 13, 5) +
        `<g stroke-width="4"><circle cx="236" cy="160" r="7" fill="${P.flower}"/><circle cx="246" cy="168" r="7" fill="${P.flower}"/><circle cx="238" cy="176" r="7" fill="${P.flower}"/><circle cx="228" cy="170" r="7" fill="${P.flower}"/><circle cx="237" cy="168" r="5" fill="${P.scarf}"/></g>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'torso',
      pivot: [200, 350],
      svg:
        `<ellipse cx="200" cy="276" rx="84" ry="78" fill="${P.snow}"/>` +
        `<path stroke="none" fill="${P.snowShade}" d="M262 232 Q296 280 260 330 Q232 352 196 352 Q270 320 262 232Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 290],
      clip: HEAD,
      svg: `<g stroke="none"><ellipse cx="148" cy="292" rx="13" ry="8" fill="${P.blush}" opacity="0.45"/><ellipse cx="252" cy="292" rx="13" ry="8" fill="${P.blush}" opacity="0.45"/></g>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: [170, 258], spec: { style: 'coal', c: [170, 258], rx: 14, ry: 18, lid: P.snow, side: 'l' } },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: [230, 258], spec: { style: 'coal', c: [230, 258], rx: 14, ry: 18, lid: P.snow, side: 'r' } },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [169, 223], svg: `<path d="M156 226 Q168 220 182 224" fill="none" stroke-width="6"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [231, 223], svg: `<path d="M218 224 Q232 220 244 226" fill="none" stroke-width="6"/>` },
    {
      kind: 'mouth',
      id: 'mouth',
      parent: 'head',
      pivot: [200, 318],
      spec: {
        c: [200, 312],
        w: 50,
        fill: P.coal,
        tongue: P.tongue,
        custom: {
          // coal-pebble smile when resting
          rest: `<g stroke="none" fill="${P.coal}"><circle cx="176" cy="311" r="5"/><circle cx="188" cy="320" r="5"/><circle cx="200" cy="323" r="5"/><circle cx="212" cy="320" r="5"/><circle cx="224" cy="311" r="5"/></g>`,
        },
      },
    },
    {
      kind: 'static',
      id: 'nose',
      parent: 'head',
      pivot: [200, 285],
      svg: `<path d="M198 274 L250 292 L198 296Z" fill="${P.carrot}"/><path d="M214 280 L216 290 M230 286 L231 292" stroke="${P.carrotLine}" stroke-width="3" fill="none"/>`,
    },
  ],
  poses: {
    idle: {},
    wave: { 'arm-l': { rot: 10 }, 'arm-r': { rot: -62 }, head: { rot: 5 } },
    hello: { 'arm-l': { rot: 72 }, 'arm-r': { rot: -82 } }, // the "both arms up" design pose
    armsUp: { 'arm-l': { rot: 80 }, 'arm-r': { rot: -80 } },
  },
  expressions: standardExpressions(0.8),
};
