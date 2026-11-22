import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

const P = {
  skin: '#F4D2B8',
  hair: '#EFCB72',
  hairBack: '#D9AE4E',
  brow: '#B98E3A',
  sweater: '#6E8B5E',
  vest: '#7A5236',
  fur: '#EADBBE',
  belt: '#4A3426',
  buckle: '#F2C14E',
  scarf: '#5C8C9A',
  trousers: '#4A4F5C',
  boots: '#6B4A33',
  gloves: '#5A3E2B',
  iris: '#6F92B5',
  blush: '#F29C8A',
  mouth: '#C9506A',
  tongue: '#F29CA8',
};
const HEAD = '<ellipse cx="200" cy="190" rx="92" ry="86"/>';
const [eyeL, eyeR] = humanEyes([162, 208], [238, 208], { rx: 20, ry: 24, iris: P.iris, lid: P.skin, irisScale: 0.72 });

export const kristoffer: CharacterRig = {
  id: 'kristoffer',
  name: 'Kristoffer',
  size: [400, 600],
  ground: 565,
  faceBox: [90, 80, 220, 214],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.94,
  motion: humanMotion({
    feet: ['leg-l', 'leg-r'],
    style: { speed: 1.0, stepRate: 2.0, bounce: 6, armSwing: 20, idle: 'steady', expressiveness: 1.15, gesture: 0.6 },
    extraTurn: { 'eye-l': 12, 'eye-r': 12, 'brow-l': 12, 'brow-r': 12, mouth: 10, face: 8, 'hair-back': -6 },
  }),
  parts: [
    { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 276], svg: `<path fill="${P.hairBack}" d="M104 196 Q100 96 200 92 Q300 96 296 196 Q296 226 284 236 L116 236 Q104 226 104 196Z"/>` },
    {
      kind: 'static',
      id: 'leg-l',
      pivot: [178, 466],
      svg: `<rect x="160" y="460" width="36" height="80" rx="10" fill="${P.trousers}"/><path fill="${P.boots}" d="M152 548 Q152 528 178 528 Q198 528 198 548 Q198 564 176 564 Q152 564 152 548Z"/>`,
    },
    {
      kind: 'static',
      id: 'leg-r',
      pivot: [222, 466],
      svg: `<rect x="204" y="460" width="36" height="80" rx="10" fill="${P.trousers}"/><path fill="${P.boots}" d="M202 548 Q202 528 222 528 Q248 528 248 548 Q248 564 224 564 Q202 564 202 548Z"/>`,
    },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 470],
      svg:
        `<path fill="${P.sweater}" d="M150 282 Q200 270 250 282 L262 470 Q200 484 138 470Z"/>` +
        `<path fill="${P.vest}" d="M150 282 Q170 276 186 278 L180 474 Q158 474 138 470Z"/>` +
        `<path fill="${P.vest}" d="M250 282 Q230 276 214 278 L220 474 Q242 474 262 470Z"/>` +
        `<path fill="none" stroke="${P.fur}" stroke-width="7" d="M184 286 L178 466 M216 286 L222 466"/>` +
        `<rect x="140" y="438" width="120" height="18" rx="4" fill="${P.belt}"/>` +
        `<rect x="190" y="434" width="20" height="26" rx="4" fill="${P.buckle}" stroke-width="4"/>` +
        `<path fill="${P.scarf}" d="M156 276 Q200 296 244 276 L246 298 Q200 318 154 298Z"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 276],
      svg:
        `<ellipse cx="108" cy="204" rx="15" ry="20" fill="${P.skin}"/><ellipse cx="292" cy="204" rx="15" ry="20" fill="${P.skin}"/>` +
        `<ellipse cx="200" cy="190" rx="92" ry="86" fill="${P.skin}"/>` +
        // fringe: tips kept above the brow line so brows always sit on skin
        `<path fill="${P.hair}" d="M108 186 Q100 98 200 94 Q300 98 292 176 L278 146 L268 160 L252 140 L238 158 L218 136 L202 156 L184 134 L168 156 L150 136 L138 158 L124 148Z"/>` +
        `<path fill="${P.hairBack}" stroke="none" d="M150 116 Q190 100 238 110 Q200 106 162 122Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 230],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="142" cy="238" rx="13" ry="8" fill="${P.blush}" opacity="0.4"/><ellipse cx="258" cy="238" rx="13" ry="8" fill="${P.blush}" opacity="0.4"/></g>` +
        `<path d="M194 232 Q200 240 208 234" stroke="#D49A7C" stroke-width="5" fill="none"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [162, 176], svg: `<path d="M143 177 L181 175" fill="none" stroke="${P.brow}" stroke-width="9"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [239, 173], svg: `<path d="M221 175 Q239 169 257 175" fill="none" stroke="${P.brow}" stroke-width="9"/>` },
    {
      kind: 'mouth',
      id: 'mouth',
      parent: 'head',
      pivot: [202, 254],
      spec: {
        c: [202, 248],
        w: 42,
        fill: P.mouth,
        tongue: P.tongue,
        // his signature lopsided half-smile as the resting mouth
        custom: { rest: `<path d="M182 250 Q204 262 222 244" fill="none" stroke-width="5"/>` },
      },
    },
    ...armParts({ side: 'l', x: 154, top: 288, upperLen: 64, lowerLen: 72, w: 32, sleeve: P.sweater, hand: P.gloves, handR: 17, parent: 'body' }),
    ...armParts({ side: 'r', x: 246, top: 288, upperLen: 64, lowerLen: 72, w: 32, sleeve: P.sweater, hand: P.gloves, handR: 17, parent: 'body' }),
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -8 } },
    wave: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -135 }, 'arm-r-lower': { rot: -25 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1),
};
