// Design round: Mamma and Pappa (the queen and the king).
//   npx tsx tools/parents-drafts.ts   -> design/drafts/parents/*.svg + index.html (the choice page)
// Three options each, drawn as real rigs in style B "Mjuk & rund", so the chosen one can move into
// src/characters/ as it is. They are not registered in CHARACTERS until the family has chosen.
// Our own designs (docs/world-design.md, section 6): no film costumes.
import fs from 'node:fs';
import path from 'node:path';
import { anna } from '../src/characters/anna';
import { OUTLINE, armParts, humanEyes, humanMotion, standardExpressions } from '../src/characters/common';
import { elsa } from '../src/characters/elsa';
import { kristoffer } from '../src/characters/kristoffer';
import { expressionState, renderCharacter } from '../src/rig/render';
import type { CharacterRig, Expression } from '../src/rig/types';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'design/drafts/parents');

// ---------------- Pappa ----------------
type PappaOpt = {
  key: string; title: string; sv: string; points: string[];
  coat: string; coatShade: string; outfit: 'coat' | 'furcoat' | 'sweater';
  beard: 'short' | 'full' | 'moustache'; crown: 'circlet' | 'crown' | 'band'; iris: string;
};
const PAPPA: PappaOpt[] = [
  {
    key: 'a', title: 'Skogsgrön rock', sv: 'The forest-green coat',
    points: ['Long forest-green wool coat with a folk-embroidered hem in yellow and raspberry', 'Short round beard', 'A simple gold circlet', 'Matches the world bible'],
    coat: '#4F7A5A', coatShade: '#3F6649', outfit: 'coat', beard: 'short', crown: 'circlet', iris: '#6F86B0',
  },
  {
    key: 'b', title: 'Vinterrock med päls', sv: 'The winter coat with fur',
    points: ['Deep-blue coat with a big cream fur collar and fur hem', 'Full fluffy beard: the cosiest hug in the kingdom', 'A taller gold crown with three gems', 'The most "royal" of the three'],
    coat: '#3F5C99', coatShade: '#314A80', outfit: 'furcoat', beard: 'full', crown: 'crown', iris: '#6F86B0',
  },
  {
    key: 'c', title: 'Stickad tröja', sv: 'The knitted sweater',
    points: ['Raspberry knitted sweater with a Nordic star band, roll neck', 'Moustache and a little chin beard', 'A thin gold band with one gem', 'The most "dad at home"; easy to tell apart from Kristoffer'],
    coat: '#B8475E', coatShade: '#9A3A4F', outfit: 'sweater', beard: 'moustache', crown: 'band', iris: '#6F86B0',
  },
];

function pappa(o: PappaOpt): CharacterRig {
  const P = {
    skin: '#F4D2B8', hair: '#5A3A2A', hairBack: '#4A2F22', hairShade: '#3E271C', brow: '#3E271C', beard: '#6B4632',
    coat: o.coat, coatShade: o.coatShade, cream: '#FFF4E0', fur: '#F1E2C4', gold: '#F2C14E', rasp: '#D9577A', teal: '#3FB0A8',
    trousers: '#4A4F5C', boots: '#5A3E2B', belt: '#6B4A33', iris: o.iris, blush: '#F29C8A', mouth: '#C9506A', tongue: '#F29CA8',
  };
  const HEAD = '<ellipse cx="200" cy="196" rx="90" ry="84"/>';
  const [eyeL, eyeR] = humanEyes([164, 214], [236, 214], { rx: 19, ry: 23, iris: P.iris, lid: P.skin, irisScale: 0.72 });
  const coatLen = o.outfit === 'sweater' ? 458 : 522;

  const beard = {
    short: `<path fill="${P.beard}" d="M124 236 Q126 300 200 302 Q274 300 276 236 Q264 270 236 272 Q200 260 164 272 Q136 270 124 236Z"/>`,
    full: `<path fill="${P.beard}" d="M110 206 Q104 330 200 340 Q296 330 290 206 Q274 268 236 274 Q200 258 164 274 Q126 268 110 206Z"/>` +
      `<path fill="none" stroke-width="4" d="M150 300 Q160 316 172 318 M228 318 Q240 316 250 300"/>`,
    moustache: `<path fill="${P.beard}" d="M184 282 Q200 276 216 282 Q214 300 200 304 Q186 300 184 282Z"/>`,
  }[o.beard];
  const moustache = `<path fill="${P.beard}" d="M166 252 Q184 236 200 246 Q216 236 234 252 Q216 262 200 253 Q184 262 166 252Z"/>`;
  const crown = {
    circlet: `<path fill="${P.gold}" d="M150 118 L158 96 L170 114Z M190 110 L200 86 L210 110Z M230 114 L242 96 L250 118Z"/>` +
      `<path fill="${P.gold}" d="M132 122 Q200 104 268 122 L265 135 Q200 118 135 135Z"/><circle cx="200" cy="118" r="5" fill="${P.rasp}" stroke-width="3"/>`,
    crown: `<path fill="${P.gold}" d="M138 128 L134 84 L166 108 L200 70 L234 108 L266 84 L262 128 Q200 114 138 128Z"/>` +
      `<g stroke-width="3"><circle cx="200" cy="104" r="7" fill="${P.rasp}"/><circle cx="160" cy="116" r="5" fill="${P.teal}"/><circle cx="240" cy="116" r="5" fill="${P.teal}"/></g>`,
    band: `<path fill="${P.gold}" d="M134 124 Q200 108 266 124 L264 134 Q200 120 136 134Z"/><circle cx="200" cy="118" r="5" fill="${P.teal}" stroke-width="3"/>`,
  }[o.crown];

  let body = '';
  if (o.outfit === 'sweater') {
    body =
      `<defs><clipPath id="{{p}}sw"><path d="M148 284 Q200 270 252 284 L262 458 Q200 472 138 458Z"/></clipPath></defs>` +
      `<path fill="${P.coat}" d="M148 284 Q200 270 252 284 L262 458 Q200 472 138 458Z"/>` +
      `<g clip-path="url(#{{p}}sw)" stroke="none"><path fill="${P.coatShade}" d="M234 290 Q252 380 258 460 L230 466 Q238 380 220 292Z"/>` +
      `<rect x="130" y="318" width="140" height="40" fill="${P.cream}"/>` +
      [150, 176, 202, 228, 254].map((x) => `<path d="M${x} 330 l0 16 M${x - 8} 338 l16 0 M${x - 5} 333 l10 10 M${x + 5} 333 l-10 10" stroke="${P.coat}" stroke-width="3.5" stroke-linecap="round"/>`).join('') +
      `<rect x="130" y="440" width="140" height="24" fill="${P.coatShade}"/></g>` +
      `<path fill="none" stroke-width="4" d="M136 318 Q200 330 264 318 M136 358 Q200 370 264 358"/>` +
      `<path fill="${P.cream}" d="M170 276 Q200 268 230 276 L232 294 Q200 302 168 294Z"/>`;
  } else {
    const fur = o.outfit === 'furcoat';
    body =
      `<defs><clipPath id="{{p}}coat"><path d="M146 284 Q200 270 254 284 L274 522 Q200 538 126 522Z"/></clipPath></defs>` +
      `<path fill="${P.coat}" d="M146 284 Q200 270 254 284 L274 522 Q200 538 126 522Z"/>` +
      `<g clip-path="url(#{{p}}coat)" stroke="none"><path fill="${P.coatShade}" d="M236 292 Q256 400 268 524 L232 530 Q242 420 222 296Z"/>` +
      (fur
        ? `<rect x="110" y="494" width="180" height="50" fill="${P.fur}"/>`
        : `<rect x="110" y="486" width="180" height="50" fill="${P.cream}"/>` +
          [138, 164, 190, 216, 242, 268].map((x, i) => `<path d="M${x} 492 l8 12 l-8 12 l-8 -12Z" fill="${i % 2 ? P.rasp : P.gold}"/>`).join('') +
          `<rect x="110" y="486" width="180" height="4" fill="${P.rasp}"/>`) +
      `</g>` +
      `<path fill="none" stroke-width="4" d="M128 ${fur ? 494 : 486} Q200 ${fur ? 508 : 500} 272 ${fur ? 494 : 486}"/>` +
      `<path fill="none" stroke-width="4" d="M200 300 L200 ${coatLen + 8}"/>` +
      `<rect x="142" y="418" width="116" height="16" rx="4" fill="${P.belt}"/><rect x="190" y="414" width="20" height="24" rx="4" fill="${P.gold}" stroke-width="4"/>` +
      `<g stroke-width="3">${[336, 376].map((y) => `<circle cx="200" cy="${y}" r="6" fill="${fur ? '#DCE3EE' : P.gold}"/>`).join('')}</g>` +
      (fur
        ? `<path fill="${P.fur}" d="M146 276 Q200 300 254 276 Q268 298 252 316 Q200 336 148 316 Q132 298 146 276Z"/>`
        : `<path fill="${P.coatShade}" d="M166 278 Q200 298 234 278 L238 296 Q200 318 162 296Z"/>`);
  }
  const legTop = o.outfit === 'sweater' ? 452 : 500;
  const leg = (x: number, bx: string) =>
    `<rect x="${x}" y="${legTop}" width="36" height="${544 - legTop}" rx="10" fill="${P.trousers}"/>` + bx;

  return {
    id: `pappa-${o.key}`,
    name: 'Pappa',
    size: [400, 600],
    ground: 565,
    faceBox: [86, 66, 228, 280],
    outline: OUTLINE,
    speaks: true,
    palette: P,
    sceneScale: 1.0,
    motion: humanMotion({
      feet: ['leg-l', 'leg-r'],
      style: { speed: 0.95, stepRate: 1.9, bounce: 5, armSwing: 18, idle: 'steady', expressiveness: 1.1, gesture: 0.6 },
      extraTurn: { 'eye-l': 12, 'eye-r': 12, 'brow-l': 12, 'brow-r': 12, mouth: 10, face: 8, 'hair-back': -6 },
    }),
    parts: [
      { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 280], svg: `<path fill="${P.hairBack}" d="M108 200 Q102 100 200 96 Q298 100 292 200 Q292 230 280 240 L120 240 Q108 230 108 200Z"/>` },
      { kind: 'static', id: 'leg-l', pivot: [178, legTop + 6], svg: leg(160, `<path fill="${P.boots}" d="M150 548 Q150 528 178 528 Q198 528 198 548 Q198 564 176 564 Q150 564 150 548Z"/>`) },
      { kind: 'static', id: 'leg-r', pivot: [222, legTop + 6], svg: leg(204, `<path fill="${P.boots}" d="M202 548 Q202 528 222 528 Q250 528 250 548 Q250 564 224 564 Q202 564 202 548Z"/>`) },
      { kind: 'static', id: 'body', pivot: [200, 470], svg: body },
      {
        kind: 'static',
        id: 'head',
        parent: 'body',
        pivot: [200, 280],
        svg:
          `<ellipse cx="110" cy="210" rx="14" ry="19" fill="${P.skin}"/><ellipse cx="290" cy="210" rx="14" ry="19" fill="${P.skin}"/>` +
          `<ellipse cx="200" cy="196" rx="90" ry="84" fill="${P.skin}"/>` +
          beard + moustache +
          `<path fill="${P.hair}" d="M110 196 Q104 102 200 100 Q296 102 290 190 Q282 150 250 142 Q226 154 196 148 Q160 142 132 162 Q116 174 110 196Z"/>` +
          `<path fill="${P.hairShade}" stroke="none" d="M196 140 Q230 124 262 134 Q232 134 206 148Z"/>` +
          crown,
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
      { kind: 'mouth', id: 'mouth', parent: 'head', pivot: [200, 266], spec: { c: [200, 266], w: 38, fill: P.mouth, tongue: P.tongue } },
      ...armParts({ side: 'l', x: 150, top: 290, upperLen: 68, lowerLen: 74, w: 32, sleeve: P.coat, hand: P.skin, handR: 16, parent: 'body' }),
      ...armParts({ side: 'r', x: 250, top: 290, upperLen: 68, lowerLen: 74, w: 32, sleeve: P.coat, hand: P.skin, handR: 16, parent: 'body' }),
    ],
    poses: {
      idle: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -8 } },
      wave: { 'arm-l-upper': { rot: 8 }, 'arm-r-upper': { rot: -135 }, 'arm-r-lower': { rot: -25 } },
      armsUp: { 'arm-l-upper': { rot: 140 }, 'arm-r-upper': { rot: -140 }, 'arm-l-lower': { rot: 15 }, 'arm-r-lower': { rot: -15 } },
    },
    expressions: standardExpressions(1.1),
  };
}

// ---------------- Mamma ----------------
type MammaOpt = {
  key: string; title: string; sv: string; points: string[];
  dress: string; dressShade: string; hair: 'braidcrown' | 'long' | 'bun'; trim: 'flowers' | 'yoke' | 'shawl';
};
const MAMMA: MammaOpt[] = [
  {
    key: 'a', title: 'Flätkrona', sv: 'The braided crown',
    points: ['Reddish-brown hair braided into a crown around her head', 'Heather-violet dress with a wide band of Nordic flowers at the hem', 'A thin silver circlet with one snowflake, Elsa’s gift', 'Matches the world bible'],
    dress: '#8B6BB5', dressShade: '#7558A0', hair: 'braidcrown', trim: 'flowers',
  },
  {
    key: 'b', title: 'Långt hår', sv: 'Long loose hair',
    points: ['Long wavy reddish-brown hair down her back', 'Deep-blue dress with a white embroidered yoke and a pale-blue sash', 'A small gold tiara', 'Soft and flowing: lovely in movement'],
    dress: '#4F6FB0', dressShade: '#405C99', hair: 'long', trim: 'yoke',
  },
  {
    key: 'c', title: 'Knut och sjal', sv: 'Bun and shawl',
    points: ['Hair in a bun with a soft fringe, a tiny crown pin', 'Teal dress with a yellow flower border', 'A raspberry knitted shawl with fringes over her shoulders', 'The cosiest: a mamma for cocoa evenings'],
    dress: '#3F8F8A', dressShade: '#337873', hair: 'bun', trim: 'shawl',
  },
];

function mamma(o: MammaOpt): CharacterRig {
  const P = {
    skin: '#FFE2D2', hair: '#A9552F', hairBack: '#93472A', hairShade: '#7E3B22', brow: '#7E3B22',
    dress: o.dress, dressShade: o.dressShade, cream: '#FFF4E0', silver: '#DCE3EE', ice: '#9BD9F7', gold: '#F2C14E',
    rasp: '#D9577A', yellow: '#F2C14E', teal: '#3FB0A8', sash: '#96D4F4', shoes: '#5B4A8E',
    iris: '#4A8CCB', blush: '#FF9FB3', mouth: '#D9506A', tongue: '#FF9FB3',
  };
  const HEAD = '<ellipse cx="200" cy="208" rx="94" ry="88"/>';
  const [eyeL, eyeR] = humanEyes([160, 226], [240, 226], { rx: 22, ry: 27, iris: P.iris, lid: P.skin });

  const hairBack = {
    braidcrown: `<path fill="${P.hairBack}" d="M104 214 Q98 106 200 100 Q302 106 296 214 Q298 296 282 316 L118 316 Q102 296 104 214Z"/>`,
    long: `<path fill="${P.hairBack}" d="M100 214 Q94 104 200 98 Q306 104 300 214 Q312 330 290 404 Q262 418 240 396 L160 396 Q138 418 110 404 Q88 330 100 214Z"/>`,
    bun: `<circle cx="200" cy="102" r="40" fill="${P.hairBack}"/><path fill="${P.hairBack}" d="M106 214 Q100 108 200 104 Q300 108 294 214 Q296 262 282 282 L118 282 Q104 262 106 214Z"/>`,
  }[o.hair];
  // the braid that wraps her head like a crown: overlapping rounds along an arc
  const braidCrown = Array.from({ length: 11 }, (_, i) => {
    const a = Math.PI * (1.08 + (0.84 * i) / 10);
    return `<circle cx="${(200 + Math.cos(a) * 96).toFixed(1)}" cy="${(196 + Math.sin(a) * 78).toFixed(1)}" r="16" fill="${P.hair}" stroke-width="5"/>`;
  }).join('');
  const snow = (x: number, y: number, r: number) =>
    `<path d="${[0, 1, 2].map((k) => { const a = (k * Math.PI) / 3; return `M${(x - Math.cos(a) * r).toFixed(1)} ${(y - Math.sin(a) * r).toFixed(1)} L${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join(' ')}" stroke="${P.ice}" stroke-width="3.5" stroke-linecap="round"/>`;
  const hairFront = {
    braidcrown:
      `<path fill="${P.hair}" d="M106 204 Q102 118 200 114 Q298 118 294 204 Q282 166 240 158 Q206 152 182 166 Q146 184 106 204Z"/>` + braidCrown +
      `<path fill="${P.silver}" d="M140 164 Q200 144 260 164 L258 174 Q200 156 142 174Z"/><circle cx="200" cy="152" r="9" fill="#FFFFFF" stroke-width="3"/>` + snow(200, 152, 6),
    long:
      `<path fill="${P.hair}" d="M104 210 Q98 112 200 108 Q302 112 296 210 Q296 170 262 152 Q226 140 196 152 Q170 176 140 180 Q118 186 104 210Z"/>` +
      `<path fill="${P.hairShade}" stroke="none" d="M196 146 Q226 132 262 144 Q226 142 204 156Z"/>` +
      `<path fill="${P.gold}" d="M164 130 L174 112 L186 124 L200 102 L214 124 L226 112 L236 130 Q200 120 164 130Z"/><circle cx="200" cy="120" r="5" fill="${P.rasp}" stroke-width="3"/>`,
    bun:
      `<path fill="${P.hair}" d="M106 206 Q102 114 200 110 Q298 114 294 206 Q280 160 236 152 Q200 150 176 160 Q150 150 128 172 Q114 186 106 206Z"/>` +
      `<path fill="${P.hairShade}" stroke="none" d="M150 150 Q170 138 196 144 Q170 146 158 158Z"/>` +
      `<path fill="${P.gold}" d="M246 128 L250 114 L258 124 L264 110 L270 124 L278 116 L278 132 Q262 126 246 128Z"/>`,
  }[o.hair];

  const dressPath = 'M158 300 Q200 290 242 300 Q266 420 292 538 Q200 560 108 538 Q134 420 158 300Z';
  let trim = '';
  if (o.trim === 'flowers') {
    trim = `<rect x="96" y="482" width="208" height="46" fill="${P.cream}"/>` +
      [124, 152, 180, 208, 236, 264, 290].map((x, i) => {
        const c = [P.rasp, P.yellow, P.teal][i % 3];
        return `<circle cx="${x}" cy="505" r="9" fill="${c}"/><circle cx="${x}" cy="505" r="3.5" fill="${P.cream}"/><ellipse cx="${x + 13}" cy="512" rx="5" ry="3" fill="#78C29A"/>`;
      }).join('');
  } else if (o.trim === 'yoke') {
    trim = `<rect x="96" y="508" width="208" height="20" fill="${P.dressShade}"/>`;
  } else {
    trim = `<rect x="96" y="496" width="208" height="32" fill="${P.yellow}"/>` +
      [118, 146, 174, 202, 230, 258, 286].map((x) => `<circle cx="${x}" cy="512" r="7" fill="${P.cream}"/><circle cx="${x}" cy="512" r="3" fill="${P.rasp}"/>`).join('');
  }
  const extra = {
    flowers: `<path fill="none" stroke-width="4" d="M170 306 Q200 326 230 306"/>`,
    yoke:
      `<path fill="${P.cream}" d="M164 302 Q200 292 236 302 L232 352 Q200 368 168 352Z"/>` +
      `<g stroke="none">${[[184, 320], [200, 334], [216, 320], [200, 312]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${P.dress}"/>`).join('')}</g>` +
      `<path fill="${P.sash}" d="M150 384 Q200 396 250 384 L254 404 Q200 416 146 404Z"/>`,
    shawl: '',
  }[o.trim];
  const shawl =
    `<path fill="${P.rasp}" d="M140 300 Q200 280 260 300 L280 356 Q200 392 120 356Z"/>` +
    `<path fill="none" stroke-width="4" d="${[132, 152, 172, 192, 212, 232, 252, 270].map((x) => `M${x} ${360 + (x > 200 ? (x - 200) * -0.02 : 0)} l${x < 200 ? -2 : 2} 16`).join(' ')}"/>` +
    `<path fill="none" stroke="${P.cream}" stroke-width="3" stroke-dasharray="2 8" d="M136 340 Q200 368 264 340"/>`;

  return {
    id: `mamma-${o.key}`,
    name: 'Mamma',
    size: [400, 600],
    ground: 565,
    faceBox: [86, 76, 228, 240],
    outline: OUTLINE,
    speaks: true,
    palette: P,
    sceneScale: 0.92,
    motion: humanMotion({
      feet: ['foot-l', 'foot-r'],
      style: { speed: 0.9, stepRate: 2.1, bounce: 6, armSwing: 16, idle: 'clasped', expressiveness: 1.2, gesture: 0.75 },
      secondary: o.trim === 'shawl' ? [{ part: 'shawl', gain: 0.02, axis: 'x', stiffness: 40, damping: 6 }] : [],
    }),
    parts: [
      { kind: 'static', id: 'hair-back', parent: 'head', pivot: [200, 300], svg: hairBack },
      { kind: 'static', id: 'foot-l', pivot: [174, 545], svg: `<ellipse cx="174" cy="552" rx="24" ry="14" fill="${P.shoes}"/>` },
      { kind: 'static', id: 'foot-r', pivot: [226, 545], svg: `<ellipse cx="226" cy="552" rx="24" ry="14" fill="${P.shoes}"/>` },
      {
        kind: 'static',
        id: 'body',
        pivot: [200, 540],
        svg:
          `<defs><clipPath id="{{p}}dress"><path d="${dressPath}"/></clipPath></defs>` +
          `<path fill="${P.dress}" d="${dressPath}"/>` +
          `<g clip-path="url(#{{p}}dress)" stroke="none"><path fill="${P.dressShade}" d="M232 312 Q256 420 280 540 L236 548 Q246 430 222 316Z"/>${trim}</g>` +
          `<path fill="none" stroke-width="4" d="M${o.trim === 'flowers' ? '112 484 Q200 504 288 484' : o.trim === 'shawl' ? '112 498 Q200 516 288 498' : '112 508 Q200 528 288 508'}"/>` +
          extra,
      },
      ...(o.trim === 'shawl' ? [{ kind: 'static' as const, id: 'shawl', parent: 'body', pivot: [200, 300] as [number, number], svg: shawl }] : []),
      {
        kind: 'static',
        id: 'head',
        parent: 'body',
        pivot: [200, 300],
        svg: `<ellipse cx="200" cy="208" rx="94" ry="88" fill="${P.skin}"/>` + hairFront,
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
      // a soft lash flick at the outer corners: the one grown-up detail on the face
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
}

// ---------------- the choice page ----------------
const rigsP = PAPPA.map((o) => ({ o, rig: pappa(o) }));
const rigsM = MAMMA.map((o) => ({ o, rig: mamma(o) }));
const svg = (inner: string, vb: string, cls = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${cls ? ` class="${cls}"` : ''}>${inner}</svg>`;
const FACES: [Expression, string][] = [['glad', 'glad'], ['skrattar', 'skrattar'], ['forvanad', 'förvånad'], ['fundersam', 'fundersam'], ['ledsen', 'ledsen']];

function card(who: 'pappa' | 'mamma', o: PappaOpt | MammaOpt, rig: CharacterRig) {
  const full = svg(renderCharacter(rig, expressionState(rig, 'glad', 'wave'), `${rig.id}-big-`), '0 0 400 600', 'fig');
  const fb = rig.faceBox.join(' ');
  const faces = FACES.map(([e, l]) => `<figure>${svg(renderCharacter(rig, expressionState(rig, e), `${rig.id}-${e}-`), fb)}<figcaption>${l}</figcaption></figure>`).join('');
  fs.writeFileSync(path.join(OUT, `${rig.id}.svg`), svg(renderCharacter(rig, expressionState(rig, 'glad', 'wave'), 'f-'), '0 0 400 600') + '\n');
  return `<article class="card" id="${rig.id}">
  <div class="stage">${full}</div>
  <div class="body"><span class="tag">${o.key.toUpperCase()}</span><h3>${o.title}</h3><p class="sv">${o.sv}</p>
  <ul>${o.points.map((p) => `<li>${p}</li>`).join('')}</ul>
  <div class="faces">${faces}</div>
  <label class="pick"><input type="radio" name="${who}" value="${o.key}"${o.key === 'a' ? ' checked' : ''}> Choose ${who === 'pappa' ? 'Pappa' : 'Mamma'} ${o.key.toUpperCase()}</label></div>
</article>`;
}

// Family photo: Pappa, Mamma, Elsa, Anna at their scene scales on one snow line (Kristoffer for height, faded).
function placed(rig: CharacterRig, x: number, G: number, expr: Expression, pose: string, pre: string) {
  const s = rig.sceneScale;
  return `<g transform="translate(${x} ${(G - rig.ground * s).toFixed(1)}) scale(${s})">${renderCharacter(rig, expressionState(rig, expr, pose), pre)}</g>`;
}
const G = 600;
const slots = { pappa: 40, mamma: 400, elsa: 740, anna: 1040, kristoffer: 1380 };
const familyVariants = {
  pappa: Object.fromEntries(rigsP.map(({ o, rig }) => [o.key, placed(rig, slots.pappa, G, 'glad', 'idle', `fam-${rig.id}-`)])),
  mamma: Object.fromEntries(rigsM.map(({ o, rig }) => [o.key, placed(rig, slots.mamma, G, 'glad', 'idle', `fam-${rig.id}-`)])),
};
const W = 1800;
const familyStatic =
  placed(elsa, slots.elsa, G, 'glad', 'idle', 'fam-elsa-') + placed(anna, slots.anna, G, 'glad', 'wave', 'fam-anna-') +
  `<g opacity="0.35">${placed(kristoffer, slots.kristoffer, G, 'neutral', 'idle', 'fam-kr-')}</g>`;
const familySvg = (p: string, m: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 690" class="family" role="img" aria-label="Family lineup">` +
  `<defs><linearGradient id="famsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDEBFA"/><stop offset="1" stop-color="#F4FBFF"/></linearGradient></defs>` +
  `<rect width="${W}" height="690" fill="url(#famsky)"/>` +
  `<path d="M-10 ${G - 18} Q${W / 4} ${G - 50} ${W / 2} ${G - 22} Q${(3 * W) / 4} ${G - 48} ${W + 10} ${G - 18} V700 H-10Z" fill="#FFFFFF" stroke="#8FA8CF" stroke-width="3"/>` +
  `<g id="slot-pappa">${p}</g><g id="slot-mamma">${m}</g>${familyStatic}` +
  `<g font-family="Fredoka, system-ui, sans-serif" font-size="30" font-weight="600" fill="#2B2D5C" text-anchor="middle">` +
  `<text x="${slots.pappa + 200}" y="${G + 62}">Pappa</text><text x="${slots.mamma + 184}" y="${G + 62}">Mamma</text>` +
  `<text x="${slots.elsa + 164}" y="${G + 62}">Elsa</text><text x="${slots.anna + 156}" y="${G + 62}">Anna</text>` +
  `<text x="${slots.kristoffer + 188}" y="${G + 62}" opacity="0.5">Kristoffer (height)</text></g></svg>`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'family-a-a.svg'), familySvg(familyVariants.pappa.a, familyVariants.mamma.a) + '\n');

const page = `<title>Mamma och Pappa</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Nunito:wght@400;600;700&display=swap">
<!-- Generated by tools/parents-drafts.ts. Edit that, not this file. -->
<style>
/* Layout: a design-round board. The family photo on top (live with the picks), then Pappa's three options, then Mamma's. */
:root {
  --bg: #F4FBFF; --surface: #FFFFFF; --ink: #2B2D5C; --muted: #5A5E8C; --line: #D6E6F2;
  --accent: #D9577A; --accent-ink: #FFFFFF; --stage: #EAF6FD; --gold: #F2C14E;
  --display: Fredoka, 'Trebuchet MS', sans-serif; --body: Nunito, 'Segoe UI', system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {
  --bg: #1C1E3D; --surface: #262955; --ink: #EEF0FF; --muted: #B5B8E0; --line: #3C4079; --accent: #FF8FAD; --accent-ink: #1C1E3D; --stage: #CDEBFA; color-scheme: dark;
} }
:root[data-theme="dark"] { --bg: #1C1E3D; --surface: #262955; --ink: #EEF0FF; --muted: #B5B8E0; --line: #3C4079; --accent: #FF8FAD; --accent-ink: #1C1E3D; --stage: #CDEBFA; color-scheme: dark; }
* { box-sizing: border-box; }
body { background: var(--bg); color: var(--ink); font: 16px/1.5 var(--body); }
.wrap { max-width: 1320px; margin: 0 auto; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); padding-block: 22px 44px; display: grid; gap: 22px; }
h1 { font: 600 clamp(1.7rem, 3vw + .6rem, 2.5rem)/1.1 var(--display); margin: 0; text-wrap: balance; }
h2 { font: 600 1.5rem/1.2 var(--display); margin: 8px 0 0; }
.lede { margin: 6px 0 0; color: var(--muted); max-width: 68ch; }
.photo { background: var(--surface); border-radius: 20px; padding: 12px; box-shadow: 0 8px 26px rgba(43,45,92,.1); }
.photo svg { width: 100%; height: auto; display: block; border-radius: 12px; }
.choice { display: flex; flex-wrap: wrap; gap: 8px 18px; padding: 10px 6px 2px; font-weight: 700; }
.choice output { font-family: var(--display); font-weight: 600; color: var(--accent); }
.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
@media (max-width: 980px) { .grid { grid-template-columns: minmax(0, 1fr); } }
.card { background: var(--surface); border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; border: 3px solid transparent; min-width: 0; }
.card.on { border-color: var(--accent); }
.stage { background: linear-gradient(#CDEBFA, #F4FBFF); }
.stage svg { width: 100%; height: auto; max-height: 420px; display: block; }
.body { padding: 14px 18px 18px; display: grid; gap: 6px; }
.tag { justify-self: start; font: 600 .8rem var(--display); letter-spacing: .08em; color: var(--accent-ink); background: var(--accent); border-radius: 6px; padding: 2px 9px; }
h3 { font: 600 1.35rem/1.15 var(--display); margin: 2px 0 0; }
.sv { margin: 0; color: var(--muted); font-style: italic; }
ul { margin: 4px 0; padding-left: 18px; }
.faces { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin-top: 4px; }
.faces figure { margin: 0; background: var(--stage); border-radius: 10px; padding: 4px; text-align: center; }
.faces svg { width: 100%; height: auto; display: block; }
.faces figcaption { font-size: .72rem; color: #5A5E8C; }
.pick { margin-top: 6px; display: flex; gap: 8px; align-items: center; font-weight: 700; cursor: pointer; }
.pick input { width: 20px; height: 20px; accent-color: var(--accent); }
.pick input:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
footer { color: var(--muted); font-size: .85rem; }
</style>
<div class="wrap">
  <header>
    <h1>Mamma och Pappa: design round</h1>
    <p class="lede">The queen and the king, drawn three ways each in the show's own style. Pick one Pappa and one Mamma (they mix and match), and the family photo updates. Every option is already a working puppet with all the expressions, mouth shapes and movements.</p>
  </header>
  <section class="photo" aria-label="Family photo">
    ${familySvg(familyVariants.pappa.a, familyVariants.mamma.a)}
    <div class="choice">Your picks: <span>Pappa <output id="outP">A</output></span><span>Mamma <output id="outM">A</output></span></div>
  </section>
  <h2>Pappa · Kungen</h2>
  <div class="grid">${rigsP.map(({ o, rig }) => card('pappa', o, rig)).join('\n')}</div>
  <h2>Mamma · Drottningen</h2>
  <div class="grid">${rigsM.map(({ o, rig }) => card('mamma', o, rig)).join('\n')}</div>
  <footer>Generated by <code>tools/parents-drafts.ts</code> · style B “Mjuk &amp; rund” · design notes in <code>docs/world-design.md</code>, section 6. Heights are true to scale against Elsa, Anna and Kristoffer.</footer>
</div>
<script>
const VARIANTS = ${JSON.stringify(familyVariants)};
function update() {
  for (const who of ['pappa', 'mamma']) {
    const v = document.querySelector('input[name="' + who + '"]:checked').value;
    document.getElementById('slot-' + who).innerHTML = VARIANTS[who][v];
    document.getElementById(who === 'pappa' ? 'outP' : 'outM').textContent = v.toUpperCase();
    document.querySelectorAll('.card[id^="' + who + '-"]').forEach((c) => c.classList.toggle('on', c.id === who + '-' + v));
  }
}
document.querySelectorAll('.pick input').forEach((i) => i.addEventListener('change', update));
update();
</script>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), page);
console.log('wrote design/drafts/parents/ (6 options, family photo, index.html)');
