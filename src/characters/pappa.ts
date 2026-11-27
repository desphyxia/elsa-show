import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

// Pappa, the king (working name Kungen). Chosen in the design round: option B, "Vinterrock med päls"
// (design/drafts/parents). Our own design: no film costume.
const P = {
  skin: '#F4D2B8',
  hair: '#5A3A2A',
  hairBack: '#4A2F22',
  hairShade: '#3E271C',
  brow: '#3E271C',
  beard: '#6B4632',
  coat: '#3F5C99',
  coatShade: '#314A80',
  fur: '#F1E2C4',
  silver: '#DCE3EE',
  gold: '#F2C14E',
  raspberry: '#D9577A',
  teal: '#3FB0A8',
  belt: '#6B4A33',
  trousers: '#4A4F5C',
  boots: '#5A3E2B',
  iris: '#6F86B0',
  blush: '#F29C8A',
  mouth: '#C9506A',
  tongue: '#F29CA8',
};
const HEAD = '<ellipse cx="200" cy="196" rx="90" ry="84"/>';
const COAT = 'M146 284 Q200 270 254 284 L274 522 Q200 538 126 522Z';
const [eyeL, eyeR] = humanEyes([164, 214], [236, 214], { rx: 19, ry: 23, iris: P.iris, lid: P.skin, irisScale: 0.72 });
const leg = (x: number, boot: string) => `<rect x="${x}" y="500" width="36" height="44" rx="10" fill="${P.trousers}"/>` + boot;

export const pappa: CharacterRig = {
  id: 'pappa',
  name: 'Pappa',
  size: [400, 600],
  ground: 565,
  faceBox: [86, 66, 228, 280],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 1.0, // the tallest in the cast, a little taller than Kristoffer
  motion: humanMotion({
    feet: ['leg-l', 'leg-r'],
    style: { speed: 0.95, stepRate: 1.9, bounce: 5, armSwing: 18, idle: 'steady', expressiveness: 1.1, gesture: 0.6 },
    extraTurn: { 'eye-l': 12, 'eye-r': 12, 'brow-l': 12, 'brow-r': 12, mouth: 10, beard: 8, face: 8, 'hair-back': -6 },
  }),
  parts: [
    { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 280], svg: `<path fill="${P.hairBack}" d="M108 200 Q102 100 200 96 Q298 100 292 200 Q292 230 280 240 L120 240 Q108 230 108 200Z"/>` },
    { kind: 'static', id: 'leg-l', pivot: [178, 506], svg: leg(160, `<path fill="${P.boots}" d="M150 548 Q150 528 178 528 Q198 528 198 548 Q198 564 176 564 Q150 564 150 548Z"/>`) },
    { kind: 'static', id: 'leg-r', pivot: [222, 506], svg: leg(204, `<path fill="${P.boots}" d="M202 548 Q202 528 222 528 Q250 528 250 548 Q250 564 224 564 Q202 564 202 548Z"/>`) },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 470],
      svg:
        `<defs><clipPath id="{{p}}coat"><path d="${COAT}"/></clipPath></defs>` +
        `<path fill="${P.coat}" d="${COAT}"/>` +
        `<g clip-path="url(#{{p}}coat)" stroke="none"><path fill="${P.coatShade}" d="M236 292 Q256 400 268 524 L232 530 Q242 420 222 296Z"/>` +
        `<rect x="110" y="494" width="180" height="50" fill="${P.fur}"/></g>` +
        `<path fill="none" stroke-width="4" d="M128 494 Q200 508 272 494"/>` +
        `<path fill="none" stroke-width="4" d="M200 300 L200 530"/>` +
        `<rect x="142" y="418" width="116" height="16" rx="4" fill="${P.belt}"/><rect x="190" y="414" width="20" height="24" rx="4" fill="${P.gold}" stroke-width="4"/>` +
        `<g stroke-width="3"><circle cx="200" cy="336" r="6" fill="${P.silver}"/><circle cx="200" cy="376" r="6" fill="${P.silver}"/></g>` +
        // the big fur collar
        `<path fill="${P.fur}" d="M146 276 Q200 300 254 276 Q268 298 252 316 Q200 336 148 316 Q132 298 146 276Z"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 280],
      svg:
        `<ellipse cx="110" cy="210" rx="14" ry="19" fill="${P.skin}"/><ellipse cx="290" cy="210" rx="14" ry="19" fill="${P.skin}"/>` +
        `<ellipse cx="200" cy="196" rx="90" ry="84" fill="${P.skin}"/>` +
        `<path fill="${P.hair}" d="M110 196 Q104 102 200 100 Q296 102 290 190 Q282 150 250 142 Q226 154 196 148 Q160 142 132 162 Q116 174 110 196Z"/>` +
        `<path fill="${P.hairShade}" stroke="none" d="M196 140 Q230 124 262 134 Q232 134 206 148Z"/>` +
        // the crown: three points, three gems
        `<path fill="${P.gold}" d="M138 128 L134 84 L166 108 L200 70 L234 108 L266 84 L262 128 Q200 114 138 128Z"/>` +
        `<g stroke-width="3"><circle cx="200" cy="104" r="7" fill="${P.raspberry}"/><circle cx="160" cy="116" r="5" fill="${P.teal}"/><circle cx="240" cy="116" r="5" fill="${P.teal}"/></g>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 230],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="148" cy="238" rx="12" ry="7" fill="${P.blush}" opacity="0.4"/><ellipse cx="252" cy="238" rx="12" ry="7" fill="${P.blush}" opacity="0.4"/></g>` +
        `<path d="M194 230 Q200 240 208 232" stroke="#D49A7C" stroke-width="5" fill="none"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [164, 184], svg: `<path d="M144 188 Q164 178 184 184" fill="none" stroke="${P.brow}" stroke-width="10"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [236, 184], svg: `<path d="M216 184 Q236 178 256 188" fill="none" stroke="${P.brow}" stroke-width="10"/>` },
    ...armParts({ side: 'l', x: 150, top: 290, upperLen: 68, lowerLen: 74, w: 32, sleeve: P.coat, hand: P.skin, handR: 16, parent: 'body' }),
    ...armParts({ side: 'r', x: 250, top: 290, upperLen: 68, lowerLen: 74, w: 32, sleeve: P.coat, hand: P.skin, handR: 16, parent: 'body' }),
    // The full, fluffy beard and the moustache come after the arms, so the beard falls over the shoulders and
    // the sleeves stay behind it; the mouth still sits on top of the beard.
    {
      kind: 'static',
      id: 'beard',
      parent: 'head',
      pivot: [200, 280],
      svg:
        `<path fill="${P.beard}" d="M110 206 Q104 330 200 340 Q296 330 290 206 Q274 268 236 274 Q200 258 164 274 Q126 268 110 206Z"/>` +
        `<path fill="none" stroke-width="4" d="M150 300 Q160 316 172 318 M228 318 Q240 316 250 300"/>` +
        `<path fill="${P.beard}" d="M166 252 Q184 236 200 246 Q216 236 234 252 Q216 262 200 253 Q184 262 166 252Z"/>`,
    },
    { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 266], spec: { c: [200, 266], w: 38, fill: P.mouth, tongue: P.tongue } },
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -8 } },
    wave: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -135 }, 'arm-r-lower': { rot: -25 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1.1),
};
