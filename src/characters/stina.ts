import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

// Stina, who runs Storgården, the big red farm in Bygden (episode 4): the first of the kingdom's townspeople and
// farm folk with a part of her own. Warm and cheerful, sturdy and rosy-cheeked: a red kerchief over her hair,
// a knitted shawl in Bygden's warm yellow (docs/world-design.md §4), a long rust skirt and a white apron with a
// blue stripe, and wooden-soled boots for the farmyard. Our own design in the show's style.
const P = {
  skin: '#FBD7BE',
  hair: '#8A5A3B',
  hairShade: '#6E4530',
  brow: '#6E4530',
  kerchief: '#C8453C',
  kerchiefShade: '#A8362F',
  dots: '#FFF4E0',
  shawl: '#E0A93A',
  shawlShade: '#C48E28',
  skirt: '#9A4A3A',
  skirtShade: '#823B2E',
  apron: '#FFF9EF',
  stripe: '#5C8CC0',
  boots: '#5A3E2B',
  iris: '#6B8A4A',
  blush: '#F28C8C',
  freckle: '#D99A78',
  mouth: '#C9506A',
  tongue: '#F29CA8',
};
const HEAD = '<ellipse cx="200" cy="212" rx="92" ry="86"/>';
const SKIRT = 'M150 310 Q200 298 250 310 Q284 430 304 540 Q200 562 96 540 Q116 430 150 310Z';
const [eyeL, eyeR] = humanEyes([162, 228], [238, 228], { rx: 19, ry: 23, iris: P.iris, lid: P.skin, irisScale: 0.72 });

export const stina: CharacterRig = {
  id: 'stina',
  name: 'Stina',
  size: [400, 600],
  ground: 565,
  faceBox: [90, 80, 220, 236],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.9, // a little shorter than the queen, and broader
  motion: humanMotion({
    feet: ['foot-l', 'foot-r'],
    style: { speed: 0.95, stepRate: 2.2, bounce: 7, armSwing: 20, idle: 'steady', expressiveness: 1.2, gesture: 0.8 },
    // the kerchief's knot-ends flutter behind her head
    secondary: [{ part: 'knot', gain: 0.04, axis: 'x', stiffness: 50, damping: 6 }],
  }),
  parts: [
    // the bun at the back of her head and the kerchief's knot-ends, behind everything
    {
      kind: 'static',
      id: 'knot',
      parent: 'head',
      pivot: [270, 250],
      svg: `<path fill="${P.kerchief}" d="M266 246 Q306 262 312 300 Q290 292 270 272Z"/><path fill="${P.kerchiefShade}" d="M262 254 Q286 284 284 318 Q266 300 258 270Z"/>`,
    },
    { kind: 'static', id: 'foot-l', pivot: [170, 545], svg: `<ellipse cx="170" cy="552" rx="27" ry="15" fill="${P.boots}"/>` },
    { kind: 'static', id: 'foot-r', pivot: [230, 545], svg: `<ellipse cx="230" cy="552" rx="27" ry="15" fill="${P.boots}"/>` },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 540],
      svg:
        `<defs><clipPath id="{{p}}skirt"><path d="${SKIRT}"/></clipPath></defs>` +
        `<path fill="${P.skirt}" d="${SKIRT}"/>` +
        `<g clip-path="url(#{{p}}skirt)" stroke="none"><path fill="${P.skirtShade}" d="M238 318 Q270 430 292 546 L246 552 Q254 430 226 322Z"/></g>` +
        // the white apron with a blue stripe near its hem
        `<path fill="${P.apron}" d="M152 380 Q200 372 248 380 Q260 460 266 536 Q200 552 134 536 Q140 460 152 380Z"/>` +
        `<path fill="none" stroke="${P.stripe}" stroke-width="10" d="M140 506 Q200 520 262 506"/>` +
        `<path fill="none" stroke-width="3" d="M150 384 Q200 376 250 384"/>` +
        // the knitted yellow shawl over her shoulders, tied in front
        `<path fill="${P.shawl}" d="M140 316 Q200 296 260 316 Q272 352 252 384 L210 404 L200 392 L190 404 L148 384 Q128 352 140 316Z"/>` +
        `<path fill="none" stroke="${P.shawlShade}" stroke-width="4" d="M150 340 Q200 324 250 340 M146 362 Q200 348 254 362"/>` +
        `<path fill="${P.shawl}" d="M192 394 L182 432 L196 430 L200 400 L204 430 L218 432 L208 394Z"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 304],
      svg:
        `<ellipse cx="200" cy="212" rx="92" ry="86" fill="${P.skin}"/>` +
        // hair peeking out under the kerchief, a soft wave each side
        `<path fill="${P.hair}" d="M110 214 Q108 150 160 140 L240 140 Q292 150 290 214 Q282 184 252 176 Q200 186 148 176 Q118 184 110 214Z"/>` +
        // the red kerchief with white dots, over the top of her head
        `<path fill="${P.kerchief}" d="M102 196 Q96 104 200 100 Q304 104 298 196 Q282 160 200 158 Q118 160 102 196Z"/>` +
        `<path fill="none" stroke="${P.kerchiefShade}" stroke-width="4" d="M114 180 Q200 146 286 180"/>` +
        `<g stroke="none" fill="${P.dots}"><circle cx="150" cy="130" r="5"/><circle cx="196" cy="118" r="5"/><circle cx="244" cy="128" r="5"/><circle cx="174" cy="146" r="4"/><circle cx="222" cy="144" r="4"/><circle cx="268" cy="152" r="4"/><circle cx="128" cy="156" r="4"/></g>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 254],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="138" cy="266" rx="18" ry="11" fill="${P.blush}" opacity="0.55"/><ellipse cx="262" cy="266" rx="18" ry="11" fill="${P.blush}" opacity="0.55"/>` +
        `<g fill="${P.freckle}"><circle cx="128" cy="252" r="2.6"/><circle cx="140" cy="248" r="2.6"/><circle cx="134" cy="258" r="2.2"/><circle cx="272" cy="252" r="2.6"/><circle cx="260" cy="248" r="2.6"/><circle cx="266" cy="258" r="2.2"/></g></g>` +
        `<path d="M194 254 Q200 260 206 254" stroke="#E09C82" stroke-width="4" fill="none"/>`,
    },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [162, 194], svg: `<path d="M146 198 Q162 188 178 194" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [238, 194], svg: `<path d="M222 194 Q238 188 254 198" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 276], spec: { c: [200, 274], w: 38, fill: P.mouth, tongue: P.tongue } },
    // arms in the yellow shawl's knitted sleeves
    ...armParts({ side: 'l', x: 156, top: 314, upperLen: 62, lowerLen: 66, w: 30, sleeve: P.shawl, hand: P.skin, handR: 16, parent: 'body' }),
    ...armParts({ side: 'r', x: 244, top: 314, upperLen: 62, lowerLen: 66, w: 30, sleeve: P.shawl, hand: P.skin, handR: 16, parent: 'body' }),
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 12 }, 'arm-r-upper': { rot: -12 }, 'arm-l-lower': { rot: -8 }, 'arm-r-lower': { rot: 8 } },
    wave: { 'arm-l-upper': { rot: 12 }, 'arm-r-upper': { rot: -130 }, 'arm-r-lower': { rot: -28 }, head: { rot: 3 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1),
};
