import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

// Mamma, the queen (working name Drottningen). Chosen in the design round: option B, "Långt hår"
// (design/drafts/parents). Our own design: no film costume.
const P = {
  skin: '#FFE2D2',
  hair: '#A9552F',
  hairBack: '#93472A',
  hairShade: '#7E3B22',
  brow: '#7E3B22',
  dress: '#4F6FB0',
  dressShade: '#405C99',
  yoke: '#FFF4E0',
  sash: '#96D4F4',
  gold: '#F2C14E',
  raspberry: '#D9577A',
  shoes: '#5B4A8E',
  iris: '#4A8CCB',
  blush: '#FF9FB3',
  mouth: '#D9506A',
  tongue: '#FF9FB3',
};
const HEAD = '<ellipse cx="200" cy="208" rx="94" ry="88"/>';
const DRESS = 'M158 300 Q200 290 242 300 Q266 420 292 538 Q200 560 108 538 Q134 420 158 300Z';
const [eyeL, eyeR] = humanEyes([160, 226], [240, 226], { rx: 22, ry: 27, iris: P.iris, lid: P.skin });

export const mamma: CharacterRig = {
  id: 'mamma',
  name: 'Mamma',
  size: [400, 600],
  ground: 565,
  faceBox: [86, 76, 228, 240],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.92, // taller than Elsa, a little shorter than Kristoffer
  motion: humanMotion({
    feet: ['foot-l', 'foot-r'],
    style: { speed: 0.9, stepRate: 2.1, bounce: 6, armSwing: 16, idle: 'clasped', expressiveness: 1.2, gesture: 0.75 },
    // her long hair swings a little behind her
    secondary: [{ part: 'hair-back', gain: 0.03, axis: 'x', stiffness: 40, damping: 6 }],
  }),
  parts: [
    {
      kind: 'static',
      id: 'hair-back',
      parent: 'head',
      pivot: [200, 300],
      svg: `<path fill="${P.hairBack}" d="M100 214 Q94 104 200 98 Q306 104 300 214 Q312 330 290 404 Q262 418 240 396 L160 396 Q138 418 110 404 Q88 330 100 214Z"/>`,
    },
    { kind: 'static', id: 'foot-l', pivot: [174, 545], svg: `<ellipse cx="174" cy="552" rx="24" ry="14" fill="${P.shoes}"/>` },
    { kind: 'static', id: 'foot-r', pivot: [226, 545], svg: `<ellipse cx="226" cy="552" rx="24" ry="14" fill="${P.shoes}"/>` },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 540],
      svg:
        `<defs><clipPath id="{{p}}dress"><path d="${DRESS}"/></clipPath></defs>` +
        `<path fill="${P.dress}" d="${DRESS}"/>` +
        `<g clip-path="url(#{{p}}dress)" stroke="none"><path fill="${P.dressShade}" d="M232 312 Q256 420 280 540 L236 548 Q246 430 222 316Z"/>` +
        `<rect x="96" y="508" width="208" height="20" fill="${P.dressShade}"/></g>` +
        `<path fill="none" stroke-width="4" d="M112 508 Q200 528 288 508"/>` +
        // the white embroidered yoke and the pale-blue sash
        `<path fill="${P.yoke}" d="M164 302 Q200 292 236 302 L232 352 Q200 368 168 352Z"/>` +
        `<g stroke="none"><circle cx="184" cy="320" r="5" fill="${P.dress}"/><circle cx="200" cy="334" r="5" fill="${P.dress}"/><circle cx="216" cy="320" r="5" fill="${P.dress}"/><circle cx="200" cy="312" r="5" fill="${P.dress}"/></g>` +
        `<path fill="${P.sash}" d="M150 384 Q200 396 250 384 L254 404 Q200 416 146 404Z"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 300],
      svg:
        `<ellipse cx="200" cy="208" rx="94" ry="88" fill="${P.skin}"/>` +
        `<path fill="${P.hair}" d="M104 210 Q98 112 200 108 Q302 112 296 210 Q296 170 262 152 Q226 140 196 152 Q170 176 140 180 Q118 186 104 210Z"/>` +
        `<path fill="${P.hairShade}" stroke="none" d="M196 146 Q226 132 262 144 Q226 142 204 156Z"/>` +
        // the small gold tiara
        `<path fill="${P.gold}" d="M164 130 L174 112 L186 124 L200 102 L214 124 L226 112 L236 130 Q200 120 164 130Z"/><circle cx="200" cy="120" r="5" fill="${P.raspberry}" stroke-width="3"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 250],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="140" cy="260" rx="13" ry="8" fill="${P.blush}" opacity="0.5"/><ellipse cx="260" cy="260" rx="13" ry="8" fill="${P.blush}" opacity="0.5"/></g>` +
        `<path d="M196 250 Q200 255 205 250" stroke="#E2A58C" stroke-width="4" fill="none"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    // a soft lash flick at the outer corners: the one grown-up detail on her face
    { kind: 'static', id: 'lashes', parent: 'head', pivot: [200, 226], svg: `<path fill="none" stroke-width="5" d="M136 214 l-10 -6 M264 214 l10 -6"/>` },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [160, 190], svg: `<path d="M142 194 Q160 184 178 190" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [240, 190], svg: `<path d="M222 190 Q240 184 258 194" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 272], spec: { c: [200, 270], w: 36, fill: P.mouth, tongue: P.tongue } },
    ...armParts({ side: 'l', x: 161, top: 306, upperLen: 62, lowerLen: 66, w: 28, sleeve: P.dress, hand: P.skin, handR: 15, parent: 'body' }),
    ...armParts({ side: 'r', x: 239, top: 306, upperLen: 62, lowerLen: 66, w: 28, sleeve: P.dress, hand: P.skin, handR: 15, parent: 'body' }),
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 10 }, 'arm-r-upper': { rot: -10 }, 'arm-l-lower': { rot: -6 }, 'arm-r-lower': { rot: 6 } },
    wave: { 'arm-l-upper': { rot: 10 }, 'arm-r-upper': { rot: -130 }, 'arm-r-lower': { rot: -28 }, head: { rot: 3 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1),
};
