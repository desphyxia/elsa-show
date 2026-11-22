import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

const P = {
  skin: '#FFE5D6',
  hair: '#F8F0DC',
  hairBack: '#EADDBE',
  hairShade: '#E6D7B5',
  braid: '#F3E8CF',
  brow: '#D3BF95',
  dress: '#96D4F4',
  dressShade: '#74BEE8',
  sleeve: '#7FC6EE',
  cape: '#D4EFFC',
  shoes: '#5B79D6',
  iris: '#3D8FE0',
  blush: '#FF9FB3',
  accent: '#FF8FA8',
  mouth: '#D9506A',
  tongue: '#FF9FB3',
};
const HEAD = '<ellipse cx="200" cy="212" rx="98" ry="90"/>';
const [eyeL, eyeR] = humanEyes([160, 226], [240, 226], { rx: 24, ry: 30, iris: P.iris, lid: P.skin });

export const elsa: CharacterRig = {
  id: 'elsa',
  name: 'Elsa',
  size: [400, 600],
  ground: 565,
  faceBox: [92, 86, 216, 224],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.82,
  motion: humanMotion({
    feet: ['foot-l', 'foot-r'],
    style: { speed: 0.9, stepRate: 2.2, bounce: 7, armSwing: 18, idle: 'clasped', expressiveness: 1.25, gesture: 0.8 },
    secondary: [
      { part: 'braid', gain: 0.06, axis: 'x' },
      { part: 'cape', gain: 0.025, axis: 'x', stiffness: 40, damping: 6 },
    ],
    extraTurn: { braid: -6 },
  }),
  parts: [
    { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 300], svg: `<path fill="${P.hairBack}" d="M100 214 Q94 102 200 96 Q306 102 300 214 Q302 256 286 266 L114 266 Q98 256 100 214Z"/>` },
    { kind: 'static', id: 'cape', parent: 'body', pivot: [200, 300], svg: `<path fill="${P.cape}" d="M152 304 Q200 294 248 304 L304 540 Q200 562 96 540Z"/>` },
    { kind: 'static', id: 'foot-l', pivot: [174, 545], svg: `<ellipse cx="174" cy="550" rx="24" ry="15" fill="${P.shoes}"/>` },
    { kind: 'static', id: 'foot-r', pivot: [226, 545], svg: `<ellipse cx="226" cy="550" rx="24" ry="15" fill="${P.shoes}"/>` },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 540],
      svg:
        `<path fill="${P.dress}" d="M160 302 Q200 292 240 302 Q262 420 284 520 Q200 546 116 520 Q138 420 160 302Z"/>` +
        `<path fill="${P.dressShade}" stroke="none" d="M232 312 Q254 420 274 516 Q250 526 230 530 Q240 430 222 316Z"/>` +
        `<path fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="0 16" d="M126 500 Q200 520 274 500"/>` +
        `<path fill="none" stroke-width="4" d="M166 340 Q200 350 234 340"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 300],
      svg:
        `<ellipse cx="200" cy="212" rx="98" ry="90" fill="${P.skin}"/>` +
        `<path fill="${P.hair}" d="M103 194 Q98 110 200 104 Q302 110 298 190 Q286 160 250 154 Q210 152 178 166 Q140 180 103 194Z"/>` +
        `<path fill="${P.hairShade}" stroke="none" d="M180 158 Q214 140 256 146 Q218 148 190 166Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 250],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="138" cy="262" rx="14" ry="8.5" fill="${P.blush}" opacity="0.6"/><ellipse cx="262" cy="262" rx="14" ry="8.5" fill="${P.blush}" opacity="0.6"/></g>` +
        `<path d="M196 252 Q200 256 204 252" stroke="#E2A58C" stroke-width="4" fill="none"/>`,
    },
    {
      kind: 'static',
      id: 'braid',
      parent: 'head',
      pivot: [116, 262],
      svg:
        `<g stroke-width="5" fill="${P.braid}">` +
        `<circle cx="116" cy="282" r="23"/><circle cx="120" cy="318" r="21"/><circle cx="125" cy="352" r="19"/><circle cx="129" cy="384" r="17"/><circle cx="132" cy="413" r="15"/>` +
        `<path d="M124 432 Q132 424 140 432 L148 462 Q132 470 116 462Z"/><circle cx="132" cy="430" r="8" fill="${P.accent}"/></g>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [160, 187], svg: `<path d="M144 190 Q160 183 176 188" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [240, 187], svg: `<path d="M224 188 Q240 183 256 190" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 275], spec: { c: [200, 268], w: 34, fill: P.mouth, tongue: P.tongue } },
    ...armParts({ side: 'l', x: 163, top: 306, upperLen: 58, lowerLen: 62, w: 28, sleeve: P.sleeve, hand: P.skin, handR: 15, parent: 'body' }),
    ...armParts({ side: 'r', x: 237, top: 306, upperLen: 58, lowerLen: 62, w: 28, sleeve: P.sleeve, hand: P.skin, handR: 15, parent: 'body' }),
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 10 }, 'arm-r-upper': { rot: -10 }, 'arm-l-lower': { rot: -6 }, 'arm-r-lower': { rot: 6 } },
    wave: { 'arm-l-upper': { rot: 10 }, 'arm-r-upper': { rot: -140 }, 'arm-r-lower': { rot: -25 }, head: { rot: 4 } },
    magic: { 'arm-l-upper': { rot: 14 }, 'arm-r-upper': { rot: -100 }, 'arm-r-lower': { rot: -12 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1),
};
