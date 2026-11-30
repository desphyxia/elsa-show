// Drawing helpers for the advent printables: the show's own characters (rendered from their rigs), and small icons
// in the style guide's style (navy outline, round shapes, the show's palette). Everything returns SVG markup.
import { CHARACTERS } from '../characters';
import { PROPS } from '../props';
import { expressionState, renderCharacter } from '../rig/render';
import type { Expression } from '../rig/types';
import type { IconId, WindowPic } from './days';

export const C = {
  navy: '#2B2D5C',
  ink: '#5A6080',
  sky: '#CDEBFA',
  skyLight: '#F4FBFF',
  ice: '#CFEFFC',
  iceDeep: '#9BD9F7',
  iceBlue: '#5FA8D6',
  snowShade: '#DCEBF7',
  bgLine: '#8FA8CF',
  pine: '#9ED6B6',
  pineShade: '#86C7A3',
  stone: '#F1EEE6',
  stoneShade: '#DCD6C8',
  roof: '#7183AA',
  roofShade: '#5C6E95',
  band: '#6B4A33',
  window: '#F6C945',
  windowLight: '#FCE7A0',
  raspberry: '#D9577A',
  yellow: '#F2C14E',
  teal: '#3FB0A8',
  red: '#C8453C',
  pink: '#FF9FB3',
  carrot: '#F28C38',
  brown: '#A8774F',
  ginger: '#C27C4A',
  cream: '#FFF4E0',
};

const O = (w = 6) => `stroke="${C.navy}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

let uid = 0;
const nextId = (p: string) => `${p}${++uid}-`;

/** A whole character, standing, in a frame of its rig size (400×600, Sven 500×600). */
export function character(
  id: string,
  opts: { expression?: Expression; pose?: string; hide?: string[]; mirror?: boolean } = {},
): { svg: string; w: number; h: number } {
  const rig = CHARACTERS[id];
  const state = expressionState(rig, opts.expression ?? 'glad', opts.pose && rig.poses[opts.pose] ? opts.pose : 'idle');
  if (opts.hide) state.hidden = opts.hide;
  const [w, h] = rig.size;
  let svg = renderCharacter(rig, state, nextId(id));
  if (opts.mirror) svg = `<g transform="translate(${w} 0) scale(-1 1)">${svg}</g>`;
  return { svg, w, h };
}

/** A standalone <svg> of a character (fits the box it's placed in). */
export function characterSvg(id: string, opts: Parameters<typeof character>[1] = {}, attrs = ''): string {
  const { svg, w, h } = character(id, opts);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 ${w + 20} ${h + 20}" ${attrs}>${svg}</svg>`;
}

/** The character's face, cropped by its rig's faceBox, as a nested <svg> filling a 200×200 box. */
export function face(id: string, expression: Expression = 'glad'): string {
  const rig = CHARACTERS[id];
  const [x, y, w, h] = rig.faceBox;
  const side = Math.max(w, h) * 1.12;
  const cx = x + w / 2, cy = y + h / 2;
  const { svg } = character(id, { expression });
  return `<svg x="0" y="0" width="200" height="200" viewBox="${cx - side / 2} ${cy - side / 2} ${side} ${side}">${svg}</svg>`;
}

const star5 = (cx: number, cy: number, R: number, r: number, rot = -90) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r : R;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
};

/** A six-armed snowflake centred at (cx, cy). */
export function snowflake(cx: number, cy: number, r: number, color = C.iceBlue, w = 8): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * 60 * Math.PI) / 180;
    const ux = Math.cos(a), uy = Math.sin(a);
    const px = (t: number) => cx + ux * r * t, py = (t: number) => cy + uy * r * t;
    d += `M${cx} ${cy} L${px(1).toFixed(1)} ${py(1).toFixed(1)} `;
    for (const [t, l] of [[0.55, 0.3], [0.8, 0.2]] as const) {
      for (const sgn of [-1, 1]) {
        const b = a + (sgn * 50 * Math.PI) / 180;
        d += `M${px(t).toFixed(1)} ${py(t).toFixed(1)} l${(Math.cos(b) * r * l).toFixed(1)} ${(Math.sin(b) * r * l).toFixed(1)} `;
      }
    }
  }
  return `<path d="${d}" fill="none" stroke="${C.navy}" stroke-width="${w + 6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
}

export function starShape(cx: number, cy: number, R: number, fill = C.yellow, w = 6): string {
  return `<polygon points="${star5(cx, cy, R, R * 0.48)}" fill="${fill}" ${O(w)}/>`;
}

/** A prop from the show's library, scaled and placed so its middle sits at (cx, cy). */
function prop(id: string, cx: number, cy: number, s: number, lift: number, rot = 0): string {
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s}) translate(0 ${lift})">${PROPS[id].svg}</g>`;
}

/** Icons, each drawn in a 200×200 box. */
export const ICONS: Record<IconId, () => string> = {
  snowflake: () => snowflake(100, 100, 78),
  ice: () =>
    `<g ${O()}><path d="M40 70 L100 40 L160 70 L160 140 L100 170 L40 140Z" fill="${C.ice}"/><path d="M40 70 L100 100 L160 70 M100 100 V170" fill="none"/><path d="M100 100 L160 70 L160 140 L100 170Z" fill="${C.iceDeep}"/></g>` +
    `<path d="M58 88 L58 118 M70 82 L70 96" stroke="#fff" stroke-width="8" stroke-linecap="round"/>` +
    `<circle cx="128" cy="38" r="7" fill="${C.pink}"/><circle cx="168" cy="52" r="5" fill="${C.pink}"/>`,
  star: () => starShape(100, 106, 84),
  clock: () =>
    `<g ${O()}><circle cx="100" cy="100" r="80" fill="${C.cream}"/><circle cx="100" cy="100" r="64" fill="#fff" stroke-width="4"/></g>` +
    [0, 3, 6, 9].map((h) => {
      const a = ((h * 30 - 90) * Math.PI) / 180;
      return `<circle cx="${(100 + Math.cos(a) * 52).toFixed(1)}" cy="${(100 + Math.sin(a) * 52).toFixed(1)}" r="6" fill="${C.navy}"/>`;
    }).join('') +
    `<path d="M100 100 L100 56" stroke="${C.iceBlue}" stroke-width="10" stroke-linecap="round"/><path d="M100 100 L130 118" stroke="${C.raspberry}" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="100" r="9" fill="${C.navy}"/>`,
  pinecone: () => {
    let scales = '';
    for (let r = 0; r < 5; r++) {
      const y = 58 + r * 24, half = [26, 38, 44, 40, 28][r];
      for (let x = -half + 12; x <= half - 12; x += 22)
        scales += `<path d="M${100 + x - 11} ${y} Q${100 + x} ${y + 22} ${100 + x + 11} ${y}" fill="#8A5A3B" ${O(3)}/>`;
    }
    return `<path d="M100 30 C150 40 160 110 130 160 Q100 186 70 160 C40 110 50 40 100 30Z" fill="${C.brown}" ${O()}/>` + scales +
      `<path d="M100 30 Q96 18 104 10" fill="none" ${O(6)}/>`;
  },
  carrot: () => `<g transform="translate(100 100) rotate(-35) scale(2.1) translate(-19 0)">${PROPS.carrot.svg}</g>`,
  lantern: () => prop('lantern', 100, 104, 1.9, 40),
  gift: () =>
    `<g ${O()}><rect x="38" y="78" width="124" height="94" rx="10" fill="${C.raspberry}"/><rect x="30" y="58" width="140" height="30" rx="8" fill="${C.raspberry}"/>` +
    `<rect x="88" y="58" width="24" height="114" fill="${C.yellow}"/><path d="M100 58 Q66 20 58 44 Q54 60 100 58 Q134 20 142 44 Q146 60 100 58Z" fill="${C.yellow}"/></g>`,
  gingerbread: () =>
    `<path d="M100 172 C40 130 22 98 30 70 C38 40 80 36 100 66 C120 36 162 40 170 70 C178 98 160 130 100 172Z" fill="${C.ginger}" ${O()}/>` +
    `<path d="M100 150 C58 120 44 98 50 78 C56 58 84 58 100 82 C116 58 144 58 150 78 C156 98 142 120 100 150Z" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>`,
  lussekatt: () => {
    // an S of dough with both ends rolled in, a raisin in each curl
    const d = 'M128 58 C110 30 60 36 62 70 C64 100 136 96 138 130 C140 166 86 172 72 142';
    return `<path d="${d}" fill="none" stroke="${C.navy}" stroke-width="46" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${C.window}" stroke-width="34" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="#E9B84A" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 26"/>` +
      `<circle cx="126" cy="62" r="10" fill="#5A3A3A" ${O(3)}/><circle cx="74" cy="138" r="10" fill="#5A3A3A" ${O(3)}/>`;
  },
  cabin: () =>
    `<g ${O()}><rect x="40" y="92" width="120" height="78" fill="${C.ginger}"/><path d="M26 98 L100 36 L174 98Z" fill="${C.red}"/><path d="M30 94 Q100 70 170 94 L174 98 L26 98Z" fill="#fff"/>` +
    `<rect x="84" y="118" width="32" height="52" rx="6" fill="#7A5236"/><rect x="52" y="108" width="24" height="24" rx="4" fill="${C.window}"/><rect x="126" y="108" width="24" height="24" rx="4" fill="${C.window}"/></g>` +
    `<path d="M40 150 H84 M116 150 H160 M40 132 H52 M148 132 H160" stroke="#7A5236" stroke-width="4"/>`,
  candycane: () =>
    `<path d="M120 178 V70 Q120 30 86 30 Q52 30 52 64" fill="none" stroke="${C.navy}" stroke-width="40" stroke-linecap="round"/>` +
    `<path d="M120 178 V70 Q120 30 86 30 Q52 30 52 64" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round"/>` +
    `<path d="M120 178 V70 Q120 30 86 30 Q52 30 52 64" fill="none" stroke="${C.red}" stroke-width="28" stroke-dasharray="14 16"/>`,
  cards: () =>
    `<g ${O()}><rect x="30" y="56" width="70" height="100" rx="10" fill="${C.raspberry}" transform="rotate(-16 65 106)"/><rect x="66" y="44" width="70" height="100" rx="10" fill="${C.teal}"/><rect x="102" y="56" width="70" height="100" rx="10" fill="${C.yellow}" transform="rotate(16 137 106)"/></g>` +
    `<polygon points="${star5(101, 94, 18, 8)}" fill="#fff"/>`,
  letter: () =>
    `<text x="100" y="152" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="150" fill="${C.ice}" stroke="${C.navy}" stroke-width="6" paint-order="stroke">E</text>` +
    `<circle cx="150" cy="50" r="7" fill="${C.pink}"/><circle cx="44" cy="60" r="5" fill="${C.pink}"/><circle cx="160" cy="150" r="5" fill="#fff" stroke="${C.iceBlue}" stroke-width="3"/>`,
  crown: () =>
    `<g ${O()}><rect x="30" y="120" width="140" height="40" rx="12" fill="#fff"/>` +
    [52, 84, 116, 148].map((x) => `<rect x="${x - 9}" y="70" width="18" height="52" rx="5" fill="#fff"/>`).join('') + `</g>` +
    [52, 84, 116, 148].map((x) => `<path d="M${x} 66 Q${x - 10} 52 ${x} 36 Q${x + 10} 52 ${x} 66Z" fill="${C.window}" ${O(4)}/>`).join('') +
    `<path d="M36 140 Q60 128 84 140 T132 140 T170 136" fill="none" stroke="${C.pine}" stroke-width="10" stroke-linecap="round"/><circle cx="66" cy="140" r="6" fill="${C.red}"/><circle cx="128" cy="140" r="6" fill="${C.red}"/>`,
  salt: () =>
    `<g ${O()}><path d="M62 70 H138 L146 170 H54Z" fill="#fff"/><path d="M62 70 Q62 40 100 40 Q138 40 138 70Z" fill="${C.iceDeep}"/></g>` +
    `<circle cx="88" cy="56" r="4" fill="${C.navy}"/><circle cx="100" cy="50" r="4" fill="${C.navy}"/><circle cx="112" cy="56" r="4" fill="${C.navy}"/>` +
    `<text x="100" y="138" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="34" fill="${C.navy}">SALT</text>`,
};

/** The picture for a window: a face or an icon, in a 200×200 box. */
export function windowPic(p: WindowPic): string {
  return 'face' in p ? face(p.face) : ICONS[p.icon]();
}
