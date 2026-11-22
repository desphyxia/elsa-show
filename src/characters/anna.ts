import type { CharacterRig } from '../rig/types';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from './common';

const P = {
  skin: '#FFE5D6',
  hair: '#D2703F',
  hairBack: '#C8643B',
  hairShade: '#A9512E',
  brow: '#A9512E',
  freckle: '#D98A6A',
  dress: '#6B4A8E',
  dressShade: '#583A78',
  apron: '#FFF4E0',
  raspberry: '#D9577A',
  yellow: '#F2C14E',
  teal: '#3FB0A8',
  boots: '#8A5A3B',
  iris: '#3FA7D6',
  blush: '#FF9FB3',
  mouth: '#D9506A',
  tongue: '#FF9FB3',
};
const HEAD = '<ellipse cx="200" cy="212" rx="98" ry="92"/>';
const [eyeL, eyeR] = humanEyes([158, 228], [242, 228], { rx: 26, ry: 31, iris: P.iris, lid: P.skin });
const braid = (x: number, sgn: number) =>
  `<g stroke-width="5" fill="${P.hair}">` +
  `<circle cx="${x}" cy="276" r="21"/><circle cx="${x - 2 * sgn}" cy="310" r="19"/><circle cx="${x - 2 * sgn}" cy="342" r="17"/><circle cx="${x}" cy="370" r="15"/>` +
  `<path d="M${x - 7} 386 Q${x} 380 ${x + 7} 386 L${x + 14} 412 Q${x} 418 ${x - 14} 412Z"/><circle cx="${x}" cy="386" r="7" fill="${P.teal}"/></g>`;

export const anna: CharacterRig = {
  id: 'anna',
  name: 'Anna',
  size: [400, 600],
  ground: 565,
  faceBox: [92, 86, 216, 224],
  outline: OUTLINE,
  speaks: true,
  palette: P,
  sceneScale: 0.78,
  motion: humanMotion({
    feet: ['foot-l', 'foot-r'],
    style: { speed: 1.15, stepRate: 2.6, bounce: 12, armSwing: 30, idle: 'bouncy', expressiveness: 1.5, gesture: 1 },
    secondary: [
      { part: 'braid-l', gain: 0.07, axis: 'x' },
      { part: 'braid-r', gain: 0.07, axis: 'x' },
      { part: 'braid-l', gain: -0.04, axis: 'y' },
      { part: 'braid-r', gain: 0.04, axis: 'y' },
    ],
    extraTurn: { 'braid-l': -5, 'braid-r': -5 },
  }),
  parts: [
    { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 300], svg: `<path fill="${P.hairBack}" d="M100 214 Q94 102 200 96 Q306 102 300 214 Q300 250 290 262 L110 262 Q100 250 100 214Z"/>` },
    { kind: 'static', id: 'foot-l', pivot: [174, 540], svg: `<path fill="${P.boots}" d="M152 552 Q152 532 174 532 Q196 532 196 552 Q196 564 174 564 Q152 564 152 552Z"/>` },
    { kind: 'static', id: 'foot-r', pivot: [226, 540], svg: `<path fill="${P.boots}" d="M204 552 Q204 532 226 532 Q248 532 248 552 Q248 564 226 564 Q204 564 204 552Z"/>` },
    {
      kind: 'static',
      id: 'body',
      pivot: [200, 540],
      svg:
        `<defs><clipPath id="{{p}}apron"><path d="M166 356 L234 356 L252 512 Q200 526 148 512Z"/></clipPath></defs>` +
        `<path fill="${P.dress}" d="M160 302 Q200 292 240 302 Q262 420 284 520 Q200 546 116 520 Q138 420 160 302Z"/>` +
        `<path fill="${P.dressShade}" stroke="none" d="M232 312 Q254 420 274 516 Q250 526 230 530 Q240 430 222 316Z"/>` +
        `<g clip-path="url(#{{p}}apron)" stroke="none"><rect x="140" y="350" width="120" height="180" fill="${P.apron}"/>` +
        `<rect x="174" y="350" width="10" height="180" fill="${P.raspberry}"/><rect x="216" y="350" width="10" height="180" fill="${P.raspberry}"/>` +
        `<rect x="196" y="350" width="8" height="180" fill="${P.yellow}"/><rect x="150" y="350" width="6" height="180" fill="${P.teal}"/><rect x="244" y="350" width="6" height="180" fill="${P.teal}"/></g>` +
        `<path fill="none" stroke-width="5" d="M166 356 L234 356 L252 512 Q200 526 148 512Z"/>` +
        `<g stroke="none"><circle cx="184" cy="330" r="6" fill="${P.yellow}"/><circle cx="184" cy="330" r="2.5" fill="${P.raspberry}"/>` +
        `<circle cx="216" cy="330" r="6" fill="${P.yellow}"/><circle cx="216" cy="330" r="2.5" fill="${P.raspberry}"/><circle cx="200" cy="340" r="4" fill="${P.apron}"/></g>`,
    },
    {
      kind: 'static',
      id: 'capelet',
      parent: 'body',
      pivot: [200, 300],
      svg:
        `<path fill="${P.raspberry}" d="M144 300 Q200 284 256 300 L268 344 Q200 364 132 344Z"/>` +
        `<circle cx="190" cy="318" r="7" fill="${P.apron}" stroke-width="4"/><circle cx="210" cy="318" r="7" fill="${P.apron}" stroke-width="4"/>`,
    },
    {
      kind: 'static',
      id: 'head',
      parent: 'body',
      pivot: [200, 300],
      svg:
        `<ellipse cx="200" cy="212" rx="98" ry="92" fill="${P.skin}"/>` +
        `<path fill="${P.hair}" d="M103 202 Q98 108 200 104 Q302 108 298 202 Q284 152 238 144 Q216 162 200 150 Q176 170 138 174 Q114 182 103 202Z"/>` +
        `<path fill="${P.hairShade}" stroke="none" d="M206 140 Q222 118 262 126 Q232 128 214 148Z"/>`,
    },
    {
      kind: 'static',
      id: 'face',
      parent: 'head',
      pivot: [200, 250],
      clip: HEAD,
      svg:
        `<g stroke="none"><ellipse cx="140" cy="266" rx="14" ry="8.5" fill="${P.blush}" opacity="0.45"/><ellipse cx="260" cy="266" rx="14" ry="8.5" fill="${P.blush}" opacity="0.45"/>` +
        `<g fill="${P.freckle}"><circle cx="138" cy="258" r="2.6"/><circle cx="148" cy="266" r="2.6"/><circle cx="134" cy="270" r="2.6"/>` +
        `<circle cx="262" cy="258" r="2.6"/><circle cx="252" cy="266" r="2.6"/><circle cx="266" cy="270" r="2.6"/></g></g>` +
        `<path d="M196 256 Q200 260 204 256" stroke="#E2A58C" stroke-width="4" fill="none"/>`,
    },
    { kind: 'static', id: 'braid-l', parent: 'head', pivot: [110, 258], svg: braid(110, 1) },
    { kind: 'static', id: 'braid-r', parent: 'head', pivot: [290, 258], svg: braid(290, -1) },
    { kind: 'eye', id: 'eye-l', parent: 'head', pivot: eyeL.c, spec: eyeL },
    { kind: 'eye', id: 'eye-r', parent: 'head', pivot: eyeR.c, spec: eyeR },
    { kind: 'static', id: 'brow-l', parent: 'head', pivot: [157, 181], svg: `<path d="M140 186 Q156 174 174 182" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'static', id: 'brow-r', parent: 'head', pivot: [243, 181], svg: `<path d="M226 182 Q244 174 260 186" fill="none" stroke="${P.brow}" stroke-width="7"/>` },
    { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 276], spec: { c: [200, 268], w: 44, fill: P.mouth, tongue: P.tongue } },
    ...armParts({ side: 'l', x: 163, top: 306, upperLen: 58, lowerLen: 62, w: 28, sleeve: P.dress, hand: P.skin, handR: 15, parent: 'body' }),
    ...armParts({ side: 'r', x: 237, top: 306, upperLen: 58, lowerLen: 62, w: 28, sleeve: P.dress, hand: P.skin, handR: 15, parent: 'body' }),
  ],
  poses: {
    idle: { 'arm-l-upper': { rot: 10 }, 'arm-r-upper': { rot: -10 }, 'arm-l-lower': { rot: -6 }, 'arm-r-lower': { rot: 6 } },
    wave: { 'arm-l-upper': { rot: 12 }, 'arm-r-upper': { rot: -125 }, 'arm-r-lower': { rot: -30 }, head: { rot: -4 } },
    armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
  },
  expressions: standardExpressions(1),
};
