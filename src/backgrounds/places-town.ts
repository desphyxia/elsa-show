// The capital (docs/world-design.md §5): the rest of the town's places. Rule 8: the square, its clock tower and
// houses are drawn by the same functions as on Stortorget (townHouse, clockTower), the harbour's warehouses, fish
// stalls, light and ship as in Hamnen (warehouse(), fishStall(), harbourLight(), tradingShip()), the castle by
// castleFar() and the stave church by staveChurch(). The shops' signs are the ones that hang over their doors on
// Stortorget.
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, castleFar, clouds, f, hills, line, mound, pineRow, sky, smoke, snowfall, stars, sunOrMoon, type Pal } from './kit';
import { clockTower, flame, frontSnow, gull, harbourLight, skyLayer, staveChurch, townFar, tradingShip } from './places';
import { COLS, crate, barrel, jar, room, shelf, table, type Ctx, type Two } from './rooms';

const WOOD: Two = ['#B08868', '#6E5A70'];
const WOOD_DARK: Two = ['#8A5A3B', '#4A3F5E'];

// ---------------------------------------------------------------- shared town pieces
/** A harbour warehouse, as in Hamnen: tall, gabled, with loading doors one above the other and a hoist beam. */
export function warehouse(p: Pal, x: number, base: number, w: number, h: number, col: string, rope = 0): string {
  return `<g ${line(p)}><rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="${col}"/>` +
    `<path d="M${x - w / 2 - 14} ${base - h} L${x} ${base - h - w * 0.5} L${x + w / 2 + 14} ${base - h}Z" fill="${col}"/><path d="M${x - w / 2 - 14} ${base - h} L${x} ${base - h - w * 0.5} L${x + w / 2 + 14} ${base - h}" fill="none" stroke="${p.snow}" stroke-width="8"/>` +
    `<rect x="${x - 34}" y="${base - h + 40}" width="68" height="80" fill="#8A5A3B"/><rect x="${x - 34}" y="${base - h + 160}" width="68" height="80" fill="#8A5A3B"/>` +
    `<path d="M${x} ${base - h - w * 0.3} v-30 h90 v${60 + rope}" fill="none" stroke="#5A4A52" stroke-width="6"/><rect x="${x + 76}" y="${base - h - 6 + rope}" width="28" height="24" fill="#C99A6B"/>` +
    `<rect x="${x - 50}" y="${base - 120}" width="100" height="120" fill="${p.night ? '#4A3F5E' : '#6B4A33'}"/></g>`;
}
/** A fish stall as at Hamnen's fish market: a counter under a blue-and-white awning, fish laid out on it. */
export function fishStall(p: Pal, x: number, base: number, w = 460): string {
  const x0 = x - w / 2, x1 = x + w / 2;
  return `<g ${line(p)}><rect x="${x0}" y="${base - 90}" width="${w}" height="90" fill="#C99A6B"/>` +
    `<path d="M${x0 - 20} ${base - 260} H${x1 + 20} L${x1} ${base - 200} H${x0}Z" fill="#5FA8D6"/>` +
    Array.from({ length: Math.round(w / 100) }, (_, k) => `<path d="M${x0 + 20 + k * 100} ${base - 260} l-6 60" stroke="#FFFFFF" stroke-width="14" stroke-opacity="0.85"/>`).join('') +
    `<path d="M${x0} ${base - 200} V${base - 90} M${x1} ${base - 200} V${base - 90}" stroke="#8A5A3B" stroke-width="10"/>` +
    Array.from({ length: Math.round(w / 100) }, (_, k) => `<path d="M${x0 + 60 + k * 100} ${base - 110} q30 -20 60 0 q-30 20 -60 0 l-16 -10 v20Z" fill="${['#9AA3B8', '#F4A6B8', '#9AA3B8', '#C9CDE0'][k % 4]}"/>`).join('') + `</g>`;
}
/** Through a shop window on Stortorget: the square's snowy cobbles and frozen fountain, the houses opposite and the clock tower. */
export function squareView(p: Pal, t: number, span: number): string {
  let o = sky(p, 'room-sky-sq', span) + (p.night ? stars(t, span, 300, 30) : '') + clouds(p, span, 5);
  for (let x = -100, i = 0; x < span + 100; x += 210, i++) if (Math.abs(x - 1180) > 150) o += townFar(p, x, 600, 0.55, i);
  o += clockTower(p, t, 1180, 610, 0.62);
  o += `<rect x="-200" y="600" width="${span + 400}" height="500" fill="${p.night ? '#9AA1C8' : '#E8E2D4'}" ${line(p)}/>` +
    `<ellipse cx="1180" cy="690" rx="560" ry="60" fill="${p.night ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/><rect x="1166" y="610" width="28" height="70" fill="${p.night ? '#AEB4D6' : '#F1EEE6'}" ${line(p, 2)}/>` +
    `<path d="M1180 610 q-40 -6 -54 40 M1180 610 q40 -6 54 40" fill="none" stroke="${p.night ? '#9FC3EE' : '#9BD9F7'}" stroke-width="10" stroke-linecap="round"/>`;
  return o + snowfall(t, span, 14, 0.8);
}
/** Along Kvarnån: the frozen river, the houses on the far bank. */
function riverView(p: Pal, t: number, span: number): string {
  let o = sky(p, 'room-sky-r', span) + (p.night ? stars(t, span, 300, 30) : '') + sunOrMoon(p, 1500, 260) + hills(p, span, 460, 20, p.far, 501) + pineRow(p, span, 480, 140, 0.3, 0.45, 502);
  for (let x = -100, i = 0; x < span + 100; x += 200, i++) o += townFar(p, x, 560 + (i % 2) * 10, 0.42, i + 1);
  return o + `<rect x="-200" y="590" width="${span + 400}" height="80" fill="${p.night ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/><rect x="-200" y="670" width="${span + 400}" height="400" fill="${p.snow}" ${line(p)}/>` + snowfall(t, span, 14, 0.8);
}
export const birch = (p: Pal, x: number, base: number, s: number) =>
  `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}><path d="M-16 0 L-10 -520 H10 L16 0Z" fill="#FFFFFF"/>` +
  [[-14, -80], [4, -170], [-10, -260], [6, -350], [-8, -440]].map(([dx, dy]) => `<path d="M${dx} ${dy} h12" stroke="#3E3A48" stroke-width="6" stroke-linecap="round"/>`).join('') +
  `<path d="M0 -300 q-80 -60 -140 -180 M0 -380 q70 -50 130 -170 M0 -460 q-40 -60 -40 -120 M2 -200 q90 -30 140 -110" fill="none" stroke="#5A4A52" stroke-width="5" stroke-linecap="round"/>` +
  `<path d="M-140 -480 q20 -6 40 6 M130 -550 q-20 0 -36 12" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/></g>`;
const lampPost = (p: Pal, t: number, x: number, y: number, s: number) =>
  (p.night ? softGlow(x, y - 150 * s, 120 * s, '#F6C945', 0.65) : '') +
  `<g ${line(p, 3)}><rect x="${f(x - 6 * s)}" y="${f(y - 130 * s)}" width="${f(12 * s)}" height="${f(130 * s)}" fill="#5A4A52"/>` +
  `<rect x="${f(x - 18 * s)}" y="${f(y - 178 * s)}" width="${f(36 * s)}" height="${f(46 * s)}" rx="${f(7 * s)}" fill="${p.night ? '#F6C945' : '#FFF4E0'}"/><path d="M${f(x - 24 * s)} ${f(y - 178 * s)} h${f(48 * s)} l${f(-10 * s)} ${f(-16 * s)} h${f(-28 * s)}Z" fill="#5A4A52"/></g>` +
  (p.night ? flame(t, x, y - 140 * s, 0.22 * s, x) : '');
const water = (p: Pal, t: number, span: number, y0: number, y1: number) => {
  let o = `<rect x="-200" y="${y0}" width="${span + 400}" height="${1300 - y0}" fill="${p.water[0]}" ${line(p)}/>`;
  for (let y = y0 + 30; y < y1; y += 44) for (let x = -160 + ((y / 44) % 2) * 120; x < span + 200; x += 240) o += `<path d="M${f(x + 18 * Math.sin(t * 0.6 + y))} ${y} q18 -10 36 0 q18 10 36 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
  return o;
};
const quay = (p: Pal, span: number, y0: number) => {
  let o = `<rect x="-200" y="${y0}" width="${span + 400}" height="${1300 - y0}" fill="${p.night ? '#8C7A8E' : '#C9A57A'}" ${line(p)}/>`;
  for (let y = y0 + 30; y < 1300; y += 50) o += `<path d="M-200 ${y} H${span + 200}" stroke="${p.night ? '#7A6A7E' : '#B08868'}" stroke-width="5"/>`;
  return o + `<path d="M-200 ${y0 + 6} H${span + 200}" stroke="${p.snow}" stroke-width="12"/>`;
};

// ---------------------------------------------------------------- the square's shops and the clock tower
const toySign = (k: Ctx) => `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#3FB0A8" ${k.L(2)}/><path d="M-14 16 v-26 h28 v26 M-20 -10 h40" stroke="#FFFFFF" stroke-width="5" fill="none"/>`;
const sweetSign = (k: Ctx) => `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#D9577A" ${k.L(2)}/><circle cx="0" cy="-2" r="16" fill="#FFFFFF" ${k.L(2)}/><path d="M-12 -12 L12 8 M-14 2 L4 -16" stroke="#D9577A" stroke-width="5"/>`;
const woodHorse = (k: Ctx, x: number, y: number, s: number, col: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})" ${k.L(3 / s)}><path d="M-50 0 V-40 Q-56 -70 -30 -76 H20 L40 -120 Q60 -126 62 -104 L48 -70 Q50 -40 46 0 H26 V-36 H-28 V0Z" fill="${col}"/>` +
  `<path d="M-20 -60 q10 -10 20 0 q10 10 20 0" fill="none" stroke="#FFFFFF" stroke-width="4"/><circle cx="48" cy="-104" r="4" fill="#3E3A48"/><path d="M36 -118 q-10 -10 -24 4" fill="none" stroke="#3E3A48" stroke-width="5"/></g>`;
const spinTop = (k: Ctx, t: number, x: number, y: number, s: number, col: string, spin = false) =>
  `<g transform="translate(${x} ${y}) scale(${s}) rotate(${spin ? f(8 * Math.sin(t * 6)) : 0})" ${k.L(3 / s)}><path d="M0 0 L-40 -40 Q0 -60 40 -40Z" fill="${col}"/><path d="M-40 -40 Q0 -20 40 -40" fill="none" stroke="#FFFFFF" stroke-width="5"/><rect x="-5" y="-74" width="10" height="24" rx="4" fill="#8A5A3B"/></g>`;
const musicBox = (k: Ctx, t: number, x: number, y: number, col: string) =>
  `<g ${k.L(2.5)}><rect x="${x - 50}" y="${y - 50}" width="100" height="50" rx="6" fill="${col}"/><path d="M${x - 50} ${y - 50} L${x - 40} ${y - 100} H${x + 60} L${x + 50} ${y - 50}" fill="${col}" opacity="0.8"/></g>` +
  `<g transform="translate(${x} ${y - 56}) scale(${f(Math.cos(t * 1.6))} 1)" ${k.L(2)}><path d="M0 -40 L-14 0 H14Z" fill="#F4A6B8"/><circle cx="0" cy="-46" r="8" fill="#F4C7A6"/></g>`;
// Leksaksboden: inside the toy shop (the teal house with the toy sign on Stortorget): shelves of carved wooden horses
// and spinning tops, the shop window full of music boxes with the square outside (the clock tower, the frozen
// fountain), a rocking horse, toys hanging from the beams, the counter.
function toyShop(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.2, square: true,
    wall: ['#CFEDE8', '#4C6A7E'], panel: { col: ['#3FB0A8', '#2E5A6E'], h: 200 }, beam: ['#8A5A3B', '#3E3452'],
    floor: ['#D9B48C', '#5E5274'], board: ['#C49A70', '#514666'],
    windows: [[1020, 1640]], winTop: 260, winBot: 620, view: squareView,
    wallDecor: (k, t) => {
      let o = '';
      for (const y of [380, 560]) { o += shelf(k, 120, 880, y); for (let i = 0; i < 4; i++) o += woodHorse(k, 190 + i * 180, y, 0.8, ['#D9453C', '#3F8F9A', '#F2C14E', '#5C6E95'][(i + y / 20) % 4]); }
      o += shelf(k, 120, 880, 740) + [0, 1, 2, 3, 4].map((i) => spinTop(k, t, 200 + i * 150, 740, 0.9, COLS[i], i === 2)).join('');
      // music boxes in the shop window
      o += `<rect x="1020" y="560" width="620" height="60" fill="${k.c(WOOD)}" ${k.L()}/>` + [1110, 1260, 1410, 1560].map((x, i) => musicBox(k, t + i, x, 600, ['#F4A6B8', '#96D4F4', '#F2C14E', '#B9A2D8'][i])).join('');
      // toys hanging from the beam: a wooden bird, a star, a little plane
      o += [[400, '#5FA8D6'], [700, '#F2C14E'], [1800, '#D9577A']].map(([x, c], i) => `<path d="M${x} 100 V${180 + i * 30}" stroke="#5A4A52" stroke-width="3"/><g transform="translate(${x} ${200 + i * 30}) rotate(${f(6 * Math.sin(t + i))})" ${k.L(2.5)}><path d="M-40 0 Q0 -30 40 0 Q0 20 -40 0Z M-10 -4 L0 -40 L10 -4Z" fill="${c}"/></g>`).join('');
      o += `<g transform="translate(1860 360)">${toySign(k)}</g>`;
      return o;
    },
    objects: (k) => [
      table(k, 1300, 1800, 790, 0.4, WOOD_DARK, () => `<rect x="1380" y="740" width="90" height="50" rx="8" fill="#C9A35A" ${k.L(2.5)}/>` + woodHorse(k, 1640, 790, 0.6, '#D9453C')),
    ],
    floorDecor: (k, t) => {
      const rock = 6 * Math.sin(t * 1.2);
      return `<g transform="rotate(${f(rock)} 500 ${k.wallBot + 120})" ${k.L()}><path d="M300 ${k.wallBot + 120} Q500 ${k.wallBot + 170} 700 ${k.wallBot + 120}" fill="none" stroke="#8A5A3B" stroke-width="16"/>` +
        `<path d="M380 ${k.wallBot + 130} L420 ${k.wallBot + 30} M620 ${k.wallBot + 130} L580 ${k.wallBot + 30}" stroke="#8A5A3B" stroke-width="12"/></g>` +
        `<g transform="rotate(${f(rock)} 500 ${k.wallBot + 120})">${woodHorse(k, 500, k.wallBot + 40, 1.4, '#F4EBC8')}</g>`;
    },
  });
}
// Godisbutiken: inside the sweet shop (the light blue house with the raspberry sweet sign): candy-striped walls,
// shelves of big glass jars (polkagrisar, liquorice wheels, lollipops, and the jar of carrot-shaped sweets that Olof
// is very interested in), the counter with its brass scale, a giant polkagris swirl over the door, the square outside.
function sweetShop(p: Pal, id: string, name: string): Background {
  const bigJar = (k: Ctx, x: number, y: number, fill: string) =>
    `<g ${k.L(2.5)}><rect x="${x - 44}" y="${y - 120}" width="88" height="120" rx="18" fill="${k.n ? '#C9D8FF' : '#EAF6FD'}" opacity="0.9"/><rect x="${x - 34}" y="${y - 134}" width="68" height="18" rx="6" fill="${k.c(WOOD_DARK)}"/></g>` + fill;
  const contents = (k: Ctx, x: number, y: number, kind: number) => {
    if (kind === 0) return [0, 1, 2, 3].map((i) => `<g transform="rotate(${-12 + i * 8} ${x} ${y - 10})"><rect x="${x - 30 + i * 18}" y="${y - 110}" width="10" height="100" rx="5" fill="#FFFFFF"/><path d="M${x - 30 + i * 18} ${y - 100} l10 10 M${x - 30 + i * 18} ${y - 70} l10 10 M${x - 30 + i * 18} ${y - 40} l10 10" stroke="#D9453C" stroke-width="4"/></g>`).join('');
    if (kind === 1) return [0, 1, 2].map((i) => `<circle cx="${x}" cy="${y - 24 - i * 34}" r="16" fill="none" stroke="#3E3A48" stroke-width="7"/>`).join('');
    if (kind === 2) return [-20, 0, 20].map((dx, i) => `<path d="M${x + dx} ${y - 10} V${y - 70}" stroke="#FFFFFF" stroke-width="4"/><circle cx="${x + dx}" cy="${y - 84}" r="16" fill="${COLS[i + 2]}" ${k.L(2)}/>`).join('');
    return [0, 1, 2, 3, 4].map((i) => `<g transform="translate(${x - 24 + (i % 3) * 22} ${y - 30 - Math.floor(i / 2) * 30}) rotate(${i * 30})"><path d="M-6 -12 L0 14 L6 -12Z" fill="#EE9B3A"/><path d="M0 -12 l-4 -8 M0 -12 l4 -8" stroke="#78C29A" stroke-width="3"/></g>`).join('');
  };
  return room(p, id, name, {
    width: 1.2, square: true,
    wall: ['#FBE3EC', '#6A4E78'], panel: { col: ['#F4A6B8', '#7A4058'], h: 220 }, beam: ['#D9577A', '#5A3A5E'],
    floor: ['#F4EBC8', '#5E5274'], board: ['#E0D2A8', '#514666'],
    windows: [[1060, 1600]], winTop: 260, winBot: 600, view: squareView,
    wallDecor: (k) => {
      let o = '';
      for (let x = -200; x < 2600; x += 80) o += `<rect x="${x}" y="100" width="40" height="${k.wallBot - 320}" fill="${k.n ? '#7A5A88' : '#FFFFFF'}" opacity="0.45"/>`;
      for (const y of [400, 620]) { o += shelf(k, 100, 940, y, WOOD_DARK); for (let i = 0; i < 6; i++) { const x = 170 + i * 140; const kind = y === 620 && i === 3 ? 3 : (i + y / 20) % 3; o += bigJar(k, x, y, contents(k, x, y, kind)); } }
      // the label on the carrot sweets
      o += `<g ${k.L(2)}><rect x="560" y="636" width="100" height="30" rx="6" fill="#FFF9EF"/></g><path d="M584 642 L590 662 L596 642Z" fill="#EE9B3A"/><path d="M610 650 h36" stroke="#5A4A52" stroke-width="4"/>`;
      // the giant polkagris swirl over the door on the right
      o += `<g transform="translate(1860 340)" ${k.L(3)}><circle r="90" fill="#FFFFFF"/><path d="M0 0 m-70 0 a70 70 0 1 1 140 0 a56 56 0 1 1 -112 0 a42 42 0 1 1 84 0 a28 28 0 1 1 -56 0" fill="none" stroke="#D9453C" stroke-width="14"/></g>`;
      o += `<g transform="translate(1680 260)">${sweetSign(k)}</g>`;
      return o;
    },
    objects: (k) => [
      table(k, 1100, 1720, 790, 0.4, ['#F4A6B8', '#7A4058'], () =>
        `<g ${k.L(2.5)}><path d="M1220 790 V740 M1170 740 H1270" stroke="#C9A35A" stroke-width="8"/><path d="M1160 740 q20 24 40 0Z M1240 740 q20 24 40 0Z" fill="#F2C14E"/></g>` + jar(k, 1450, 790, '#D9577A', 1.4) + jar(k, 1560, 790, '#3E3A48', 1.4)),
    ],
  });
}
// Klocktornet: inside the top of the clock tower: the back of the big clock face, lit through from outside, its
// numerals the wrong way round and its hands turning exactly as on the face outside (clockTower()); the great bell
// above; the clockwork's gears turning; a ladder; and through the louvred window, the castle on its rise.
function clockRoom(p: Pal, id: string, name: string): Background {
  const castle = (pp: Pal, t: number, span: number) => sky(pp, 'room-sky-ct', span) + (pp.night ? stars(t, span, 300, 30) : '') + sunOrMoon(pp, 1900, 260) +
    hills(pp, span, 520, 20, pp.far, 511) + `<path d="M1260 640 Q1400 440 1640 420 Q1880 420 2060 520 V700 H1260Z" fill="${pp.rock}" ${line(pp)}/>` + castleFar(pp, 1680, 440, 0.8) +
    [0, 1, 2, 3, 4, 5].map((i) => townFar(pp, 1100 + i * 190, 720, 0.4, i)).join('') + snowfall(t, span, 12, 0.8);
  const gear = (k: Ctx, t: number, x: number, y: number, r: number, teeth: number, dir: number, col: string) => {
    let d = '';
    for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2; d += `M${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)} L${f(x + Math.cos(a) * (r + 14))} ${f(y + Math.sin(a) * (r + 14))} `; }
    return `<g transform="rotate(${f(dir * t * 20)} ${x} ${y})"><path d="${d}" stroke="${col}" stroke-width="12"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}" ${k.L(2.5)}/><circle cx="${x}" cy="${y}" r="${f(r * 0.6)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="4"/><circle cx="${x}" cy="${y}" r="10" fill="#5A4A52"/></g>`;
  };
  return room(p, id, name, {
    width: 1.2, square: true,
    wall: ['#E6E0D6', '#5E5878'], stones: ['#D2CABC', '#4E4868'], beam: ['#8A5A3B', '#3E3452'],
    floor: ['#B08868', '#5E5274'], board: ['#9A7558', '#514666'],
    windows: [[1500, 1900]], winTop: 300, winBot: 640, view: castle,
    wallDecor: (k, t) => {
      // the back of the clock face: a big round window of frosted glass, light coming through
      const cx = 720, cy = 430, R = 280;
      let o = `<circle cx="${cx}" cy="${cy}" r="${R + 24}" fill="${k.c(WOOD_DARK)}" ${k.L()}/><circle cx="${cx}" cy="${cy}" r="${R}" fill="${k.n ? '#F6E7B0' : '#FFF8E8'}" ${k.L()}/>` + softGlow(cx, cy, R, '#FFFFFF', 0.4);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; o += `<text x="${f(cx - Math.sin(a) * (R - 50))}" y="${f(cy - Math.cos(a) * (R - 50) + 14)}" font-family="Georgia, serif" font-size="40" fill="#5A5E8C" opacity="0.55" text-anchor="middle" transform="scale(-1 1) translate(${f(-2 * (cx - Math.sin(a) * (R - 50)))} 0)">${['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>`; }
      // the hands, mirrored: the same time as clockTower() shows outside
      const hand = (t * 0.02) % (2 * Math.PI);
      o += `<path d="M${cx} ${cy} L${f(cx - 150 * Math.sin(hand))} ${f(cy - 150 * Math.cos(hand))} M${cx} ${cy} L${f(cx - 220 * Math.sin(hand * 12))} ${f(cy - 220 * Math.cos(hand * 12))}" stroke="#2B2D5C" stroke-width="16" stroke-linecap="round" opacity="0.8"/><circle cx="${cx}" cy="${cy}" r="20" fill="#5A4A52"/>`;
      // the shaft from the clockwork to the hands, and the gears
      o += `<path d="M${cx} ${cy} H1180" stroke="#5A5E7A" stroke-width="14"/>` + gear(k, t, 1180, 430, 70, 16, 1, '#C9A35A') + gear(k, t, 1300, 560, 46, 11, -1.5, '#9AA3B8') + gear(k, t, 1180, 680, 56, 13, 1.2, '#C9A35A');
      // the great bell hanging from the beam, swinging a little
      o += `<g transform="rotate(${f(3 * Math.sin(t * 0.7))} 1720 100)" ${k.L()}><path d="M1720 100 V140" stroke="#5A4A52" stroke-width="14"/><path d="M1620 260 Q1630 150 1720 140 Q1810 150 1820 260 Q1720 280 1620 260Z" fill="#E0B64E"/><circle cx="1720" cy="272" r="16" fill="#C9A35A"/></g>`;
      // the ladder down
      o += `<path d="M120 100 L180 ${k.wallBot} M260 100 L320 ${k.wallBot}" stroke="${k.c(WOOD)}" stroke-width="14"/>` + Array.from({ length: 10 }, (_, i) => `<path d="M${126 + i * 6} ${150 + i * 70} H${266 + i * 6}" stroke="${k.c(WOOD)}" stroke-width="10"/>`).join('');
      // the louvres over the window
      o += Array.from({ length: 4 }, (_, i) => `<path d="M1500 ${330 + i * 80} L1900 ${310 + i * 80}" stroke="${k.c(WOOD_DARK)}" stroke-width="10" opacity="0.8"/>`).join('');
      return o;
    },
  });
}
// Smedjan: the smithy by the river: the forge with its fire and hood, the bellows, the anvil, tongs and hammers on
// the wall, skate blades and sledge runners waiting, and Kristoffer's ice tongs (the same ones that hang in
// Iskällaren) brought in for mending; through the window the frozen river and the houses on the far bank.
function smithy(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.2, square: true,
    wall: ['#D8CFC2', '#5E5878'], stones: ['#C2B8A8', '#4E4868'], beam: ['#5A4A52', '#3E3452'],
    floor: ['#A0947E', '#4A4462'], board: ['#8E8270', '#3E3A58'], stoneFloor: true,
    windows: [[1560, 1940]], winTop: 300, winBot: 600, view: riverView, glow: [[720, 600, 520], [1750, 450, 300]],
    wallDecor: (k, t) => {
      // the forge: a stone hearth, the glowing fire, the hood and chimney
      let o = `<path d="M480 100 V260 L420 360 H1020 L960 260 V100Z" fill="${k.c(['#9A9284', '#4A4462'])}" ${k.L()}/>` +
        `<rect x="400" y="600" width="640" height="${k.wallBot - 600}" fill="${k.c(['#B8AC98', '#524A66'])}" ${k.L()}/><rect x="460" y="560" width="520" height="60" rx="10" fill="#5A4A52" ${k.L()}/>` +
        softGlow(720, 540, 300, '#F6A845', k.n ? 0.7 : 0.45) + `<path d="M500 570 Q720 520 940 570" fill="#E8603C"/>` + [560, 640, 720, 800, 880].map((x, i) => flame(t, x, 560, 0.5, i * 7)).join('');
      // sparks
      o += Array.from({ length: 8 }, (_, i) => { const u = (t * 0.7 + i / 8) % 1; return `<circle cx="${f(640 + i * 24 + Math.sin(i * 3 + t) * 30)}" cy="${f(540 - u * 200)}" r="4" fill="#F6C945" opacity="${f(1 - u)}"/>`; }).join('');
      // the bellows
      o += `<g ${k.L()}><path d="M1060 640 L1220 600 L1220 700Z" fill="#6B4A33"/><path d="M1060 640 L1020 640" stroke="#5A4A52" stroke-width="10"/><path d="M1220 600 Q1260 650 1220 700" fill="none" stroke="#5A4A52" stroke-width="8"/></g>`;
      // tools on the wall: tongs and hammers, skate blades, sledge runners, Kristoffer's ice tongs
      o += [140, 200, 260].map((x, i) => `<path d="M${x} 300 V${450 + i * 20}" stroke="#5A5E7A" stroke-width="8"/><rect x="${x - 20}" y="${450 + i * 20}" width="40" height="26" rx="4" fill="#5A5E7A" ${k.L(2)}/>`).join('');
      o += `<path d="M1260 200 H1480" stroke="${k.c(WOOD_DARK)}" stroke-width="10"/>` + [1290, 1350, 1410].map((x) => `<path d="M${x} 210 V320 q0 20 20 20 h20" fill="none" stroke="#C9CDE0" stroke-width="8"/>`).join('');
      o += `<circle cx="1360" cy="420" r="8" fill="#5A4A52"/><path d="M1360 420 L1340 580 q-40 30 -10 80 M1360 420 L1380 580 q40 30 10 80" fill="none" stroke="#5A5E7A" stroke-width="10" stroke-linecap="round"/>`;
      o += `<path d="M2000 ${k.wallBot} L2060 400 M2060 ${k.wallBot} L2120 420" stroke="#5A4A52" stroke-width="12" stroke-linecap="round"/>`;
      return o;
    },
    objects: (k) => [{
      z: 0.3, depth: 0.976,
      draw: () => `<g ${k.L()}><rect x="1290" y="820" width="80" height="140" fill="#5A4A52"/><path d="M1180 760 H1420 Q1500 760 1520 790 H1420 V820 H1240 Q1200 800 1180 760Z" fill="#5A5E7A"/><path d="M1160 960 H1500" stroke="#4A4462" stroke-width="20"/></g>`,
    }],
  });
}

// ---------------------------------------------------------------- the waterfront
// Fisktorget: the morning fish market on the quay: two stalls under blue-and-white awnings (as at Hamnen), crates of
// fish on ice, barrels, the fishmonger's hanging scale, gulls waiting on the posts. Behind, the harbour: fishing
// boats, the harbour light on its breakwater, the trading ship, and the castle on its headland to the right.
function fishMarket(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [600, 170]),
      { depth: 0.2, draw: (t, span) => hills(p, span, 560, 26, p.far, 521) + pineRow(p, span, 580, 170, 0.35, 0.5, 522) + `<path d="M1600 610 Q1760 440 2020 420 Q2280 416 2700 480 V640 H1600Z" fill="${p.rock}" ${line(p)}/>` + castleFar(p, 2060, 432, 0.9) + [0, 1, 2].map((k) => gull(500 + k * 600 + 40 * Math.sin(t * 0.3 + k), 260 + 30 * Math.sin(t * 0.5 + k * 2), 1)).join('') },
      {
        depth: 0.5,
        draw: (t, span) => {
          let o = water(p, t, span, 600, 820) + `<path d="M200 650 Q600 620 1000 660" fill="none" stroke="${p.rock}" stroke-width="34" stroke-linecap="round"/>` + harbourLight(p, 590, 640, 1) + tradingShip(p, 1500, 720, 0.8);
          for (const [bx, col] of [[300, '#3FB0A8'], [2300, '#F2C14E']] as const) { const by = 790 + 6 * Math.sin(t * 0.8 + bx); o += `<g ${line(p)}><path d="M${bx - 120} ${by - 30} H${bx + 120} Q${bx + 100} ${by + 20} ${bx} ${by + 20} Q${bx - 100} ${by + 20} ${bx - 120} ${by - 30}Z" fill="${col}"/><path d="M${bx} ${by - 30} V${by - 200}" stroke="#6B4A33" stroke-width="8"/><path d="M${bx + 6} ${by - 190} L${bx + 90} ${by - 50} H${bx + 6}Z" fill="#FFF9EF"/></g>`; }
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="846" width="${span + 400}" height="80" fill="${p.night ? '#8C7A8E' : '#C9A57A'}" ${line(p)}/><path d="M-200 852 H${span + 200}" stroke="${p.snow}" stroke-width="10"/>` + fishStall(p, 600, 860, 500) + fishStall(p, 1900, 860, 500);
          // the hanging scale between the stalls
          o += `<g ${line(p)}><path d="M1250 860 V560 H1330" stroke="#5A4A52" stroke-width="10" fill="none"/><path d="M1320 560 V620" stroke="#5A4A52" stroke-width="3"/><circle cx="1320" cy="640" r="24" fill="#F2C14E"/><path d="M1280 700 L1320 664 L1360 700Z" fill="none" stroke="#5A4A52" stroke-width="3"/><path d="M1270 700 H1370 q-10 20 -50 20 q-40 0 -50 -20Z" fill="#C9CDE0"/></g>`;
          // gulls on the mooring posts, waiting
          for (const x of [1060, 2400]) o += `<g ${line(p)}><rect x="${x - 22}" y="800" width="44" height="60" rx="14" fill="#5A4A52"/><path d="M${x - 24} 800 q20 -50 48 -30 q10 -6 18 2 l-10 6 q0 22 -22 22Z" fill="#FFFFFF"/><circle cx="${x + 30}" cy="772" r="3" fill="#3E3A48"/></g>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = quay(p, span, 880);
          o += crate(ctxOf(p), 300, 1000, 200, 80) + `<rect x="210" y="924" width="180" height="20" rx="6" fill="${p.night ? '#9FC3EE' : '#CFEFFC'}"/>` + [240, 290, 340].map((x) => `<path d="M${x} 924 q20 -14 40 0 q-20 14 -40 0 l-10 -6 v12Z" fill="#9AA3B8" stroke="${p.line}" stroke-width="2"/>`).join('');
          o += barrel(ctxOf(p), 2300, 1010, 1);
          return o + snowfall(t, span, n ? 16 : 24, 0.8);
        },
      },
      frontSnow(p),
    ],
  };
}
/** A minimal room context for using the rooms.ts props outdoors. */
function ctxOf(p: Pal): Ctx {
  return { p, n: p.night, c: (pair) => (p.night ? pair[1] : pair[0]), L: (w = 3) => line(p, w), wallBot: 840, floorY: 868 };
}
// Packhusen: in the lane between the tall gabled warehouses (the red and yellow ones from Hamnen and their
// neighbours), crates stacked high for hide and seek, a bale swinging on a hoist rope, a hand cart, barrels; at the
// end of the lane the quay and the trading ship's masts.
function warehouses(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1300, 150]),
      { depth: 0.3, draw: (t, span) => water(p, t, span, 680, 760) + tradingShip(p, 1240, 760, 0.7) },
      {
        depth: 0.7,
        draw: (t) => {
          const rope = 30 + 20 * Math.sin(t * 0.8);
          return warehouse(p, 940, 860, 300, 420, '#3FB0A8') + warehouse(p, 1580, 860, 300, 440, '#B9A2D8') + warehouse(p, 420, 860, 520, 640, '#C8453C', rope) + warehouse(p, 2020, 860, 520, 620, '#F2C14E');
        },
      },
      {
        depth: 0.85,
        draw: () => {
          const k = ctxOf(p);
          let o = crate(k, 200, 880, 200, 160) + crate(k, 380, 880, 180, 140) + crate(k, 280, 720, 180, 130) + crate(k, 1900, 880, 220, 180) + crate(k, 2100, 880, 160, 120);
          o += barrel(k, 700, 880, 1) + barrel(k, 800, 880, 0.9) + barrel(k, 2260, 880, 1.1);
          o += `<g ${line(p)}><rect x="1300" y="780" width="260" height="70" rx="8" fill="${k.c(WOOD)}"/><circle cx="1340" cy="860" r="28" fill="#5A4A52"/><circle cx="1520" cy="860" r="28" fill="#5A4A52"/><path d="M1300 800 L1180 740" stroke="${k.c(WOOD)}" stroke-width="10"/></g>` + crate(k, 1420, 780, 120, 80);
          return o;
        },
      },
      { depth: 1, draw: (t, span) => quay(p, span, 900) + snowfall(t, span, n ? 14 : 22, 0.8) },
      { depth: 1.3, front: true, draw: (_t, span) => crate(ctxOf(p), -80, 1200, 300, 260) + crate(ctxOf(p), span - 160, 1200, 260, 220, ['#E0C49A', '#7A6A80']) },
      frontSnow(p),
    ],
  };
}
// Hamnfyren: out on the breakwater at the harbour mouth, at the foot of the little lighthouse (harbourLight(), big),
// with its keeper's door and a lifebuoy; looking back north across the harbour to the town with the clock tower
// among the roofs and the castle on its headland to the left.
function harbourLighthouse(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1900, 160]),
      {
        depth: 0.2,
        draw: (t, span) => {
          let o = hills(p, span, 480, 26, p.far, 531) + pineRow(p, span, 500, 170, 0.35, 0.5, 532);
          o += `<path d="M-200 640 Q0 420 300 400 Q560 400 760 560 L800 640Z" fill="${p.rock}" ${line(p)}/>` + castleFar(p, 320, 412, 0.9);
          o += `<path d="M700 640 Q1400 560 ${span + 200} 600 V700 H700Z" fill="${p.snow}" ${line(p)}/>`;
          for (let i = 0; i < 12; i++) if (i !== 5) o += townFar(p, 860 + i * 140, 640 - (i % 3) * 16, 0.34, i);
          o += clockTower(p, t, 1560, 640, 0.42);
          return o;
        },
      },
      { depth: 0.5, draw: (t, span) => water(p, t, span, 660, 900) + tradingShip(p, 1300, 760, 0.5) + [0, 1].map((k) => gull(900 + k * 700 + 40 * Math.sin(t * 0.3 + k), 300 + 30 * Math.sin(t * 0.5 + k), 1)).join('') },
      {
        depth: 0.85,
        draw: () => {
          let o = harbourLight(p, 560, 880, 2.4);
          // the keeper's door and a lifebuoy on the lighthouse
          o += `<path d="M520 880 V780 Q560 740 600 780 V880Z" fill="${p.night ? '#4A3F5E' : '#6B4A33'}" ${line(p)}/>` +
            `<g ${line(p)}><circle cx="700" cy="720" r="44" fill="#FFFFFF"/><circle cx="700" cy="720" r="20" fill="${p.night ? '#AEB4D6' : '#F1EEE6'}"/></g><path d="M700 676 v24 M700 740 v24 M656 720 h24 M720 720 h24" stroke="#D9453C" stroke-width="12"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 900 Q${span / 2} 880 ${span + 200} 900 V1300 H-200Z" fill="${p.rock}" ${line(p)}/><path d="M-200 904 Q${span / 2} 884 ${span + 200} 904" fill="none" stroke="${p.snow}" stroke-width="14"/>`;
          for (let i = 0; i < 14; i++) o += `<path d="M${(i * 197) % (span + 200) - 100} ${960 + (i * 53) % 240} q40 -20 80 0" fill="none" stroke="${n ? '#7A85A8' : '#9FAEC6'}" stroke-width="5" stroke-linecap="round"/>`;
          return o + snowfall(t, span, n ? 14 : 22, 0.8);
        },
      },
      frontSnow(p),
    ],
  };
}
// Båtvarvet: the boatyard on the east shore of the harbour: a new boat on the slipway, its ribs still showing; a
// finished boat upside down on trestles under snow; the boatbuilder's open shed with planks and tools; a tar pot
// steaming; the harbour beyond with the trading ship, and the harbour light far off to the right.
function boatyard(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [700, 160]),
      { depth: 0.2, draw: (t, span) => hills(p, span, 560, 20, p.far, 541) + water(p, t, span, 610, 760) + harbourLight(p, 2200, 640, 0.4) + tradingShip(p, 1000, 690, 0.45) },
      {
        depth: 0.7,
        draw: (t) => {
          // the shed, open at the front, planks and tools inside
          let o = `<g ${line(p)}><rect x="-100" y="480" width="700" height="380" fill="${p.night ? '#4A3A48' : '#8A5A3B'}"/><path d="M-140 480 L250 300 L640 480Z" fill="${p.night ? '#5E4A58' : '#A0724E'}"/><path d="M-140 480 L250 300 L640 480" fill="none" stroke="${p.snow}" stroke-width="14"/>` +
            `<rect x="20" y="540" width="520" height="320" fill="${p.night ? '#2A2038' : '#4E3524'}"/></g>` + (n ? softGlow(280, 700, 260, '#F6C945', 0.5) : '') +
            [80, 120, 160, 200].map((x) => `<path d="M${x} 860 L${x + 40} 560" stroke="#C99A6B" stroke-width="16"/>`).join('') + `<path d="M300 600 H520" stroke="#C99A6B" stroke-width="6"/>` + [330, 390, 450].map((x) => `<path d="M${x} 600 v50" stroke="#9AA3B8" stroke-width="8"/>`).join('');
          // the snowy shore sloping into the water, the slipway down it and the new boat on it, ribs showing
          o += `<path d="M640 860 H1000 Q1700 900 2500 1060 V1300 H640Z" fill="${p.snow}" ${line(p)}/>` + `<path d="M900 860 L2400 980" stroke="#6B4A33" stroke-width="20"/><path d="M900 880 L2400 1000" stroke="#6B4A33" stroke-width="10"/>`;
          o += `<g transform="rotate(4 1500 780)" ${line(p)}><path d="M1100 760 H1900 Q1860 860 1700 880 H1260 Q1140 860 1100 760Z" fill="#C99A6B"/><path d="M1100 760 H1500 V820 Q1300 830 1200 800Z" fill="#E0C49A"/>` +
            Array.from({ length: 7 }, (_, i) => `<path d="M${1540 + i * 52} 870 Q${1520 + i * 52} 760 ${1540 + i * 52} 680" fill="none" stroke="#B08868" stroke-width="12"/>`).join('') + `<path d="M1900 760 q30 -40 20 -100" fill="none" stroke="#B08868" stroke-width="14"/></g>`;
          // the tar pot steaming
          o += `<g ${line(p)}><path d="M760 860 L740 760 H880 L860 860Z" fill="#3E3A48"/><path d="M730 860 L790 700 M890 860 L830 700" stroke="#5A4A52" stroke-width="8"/></g>` + smoke(p, t, 810, 740, 0.7);
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 900 Q${span / 2} 880 ${span + 200} 900 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // the finished boat upside down on trestles, snow on its keel
          o += `<g ${line(p)}><path d="M1980 1000 L2000 900 M2060 1000 L2040 900 M2380 1000 L2400 900 M2460 1000 L2440 900" stroke="#6B4A33" stroke-width="12"/><path d="M1920 900 Q2220 760 2520 900Z" fill="#3F8F9A"/><path d="M1920 900 H2520" stroke="#FFFFFF" stroke-width="10"/></g><path d="M1980 848 Q2220 770 2460 848" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>`;
          o += `<g ${line(p)}>` + [0, 1, 2, 3].map((i) => `<rect x="${200 + i * 10}" y="${1040 - i * 24}" width="520" height="24" rx="6" fill="#C99A6B"/>`).join('') + `</g>`;
          return o + snowfall(t, span, n ? 14 : 22, 0.8);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- uphill and along the river
// Skolan: the yellow wooden schoolhouse in Gamla stan, its bell in a little tower on the roof (swinging at the hour),
// paper snowflakes in the classroom windows; in the yard the children's sledging hill with sledges at the top and a
// snowman; behind it the old town's crooked roofs and the stave church.
function school(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const yellow = n ? '#C9A85A' : '#F2C14E';
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2000, 150]),
      { depth: 0.25, draw: (t, span) => hills(p, span, 520, 24, p.far, 551) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => townFar(p, 200 + i * 300, 680 + (i % 2) * 20, 0.45, i + 4)).join('') + staveChurch(p, t, 420, 640, 0.5) },
      {
        depth: 0.7,
        draw: (t) => {
          let o = `<g ${line(p)}><rect x="760" y="420" width="900" height="440" fill="${yellow}"/><path d="M720 420 L1210 220 L1700 420Z" fill="${n ? '#4E5B8C' : '#6E5A70'}"/><path d="M720 420 L1210 220 L1700 420" fill="none" stroke="${p.snow}" stroke-width="14"/></g>`;
          for (let x = 780; x < 1660; x += 40) o += `<path d="M${x} 420 V860" stroke="#000000" stroke-opacity="0.06" stroke-width="3"/>`;
          // the windows with paper snowflakes, the door up three steps
          for (const x of [860, 1040, 1380, 1560]) for (const y of [500, 670]) o += `<g ${line(p)}><rect x="${x - 50}" y="${y - 50}" width="100" height="110" rx="6" fill="${p.window}"/></g><path d="M${x} ${y - 50} V${y + 60} M${x - 50} ${y + 5} H${x + 50}" stroke="#FFFFFF" stroke-width="7"/><path d="M${x - 24} ${y - 24} l12 0 l-6 10Z M${x + 20} ${y + 24} l12 0 l-6 10Z" fill="#FFFFFF"/>`;
          o += `<g ${line(p)}><path d="M1150 860 V640 Q1210 600 1270 640 V860Z" fill="#3F8F9A"/>` + [0, 1, 2].map((k) => `<rect x="${1120 - k * 14}" y="${860 + k * 14}" width="${180 + k * 28}" height="14" fill="${p.night ? '#AEB4D6' : '#F1EEE6'}"/>`).join('') + `</g>`;
          o += `<path d="M760 420 V860 M1660 420 V860" stroke="#FFFFFF" stroke-width="12"/>`;
          // the bell tower on the roof and its bell
          o += `<g ${line(p)}><rect x="1160" y="150" width="100" height="120" fill="${yellow}"/><path d="M1140 150 L1210 80 L1280 150Z" fill="${n ? '#4E5B8C' : '#6E5A70'}"/><rect x="1180" y="170" width="60" height="80" fill="${n ? '#2A2050' : '#4E3524'}"/></g>` +
            `<g transform="rotate(${f(10 * Math.sin(t * 2))} 1210 176)" ${line(p, 2.5)}><path d="M1186 236 Q1190 186 1210 182 Q1230 186 1234 236Z" fill="#E0B64E"/><circle cx="1210" cy="240" r="7" fill="#C9A35A"/></g>`;
          // the school's own little sign: a slate with ABC
          o += `<g ${line(p, 2.5)}><rect x="1090" y="560" width="240" height="56" rx="8" fill="#3E3A48"/></g><text x="1210" y="600" font-family="Georgia, serif" font-size="34" fill="#FFFFFF" text-anchor="middle">A B C</text>`;
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (_t, span) => {
          // the sledging hill in the yard (right) with sledges at the top, and a snowman (left)
          let o = `<path d="M1700 900 Q2000 600 2260 600 Q2500 620 ${span + 200} 700 V1000 H1700Z" fill="${p.snow}" ${line(p)}/><path d="M1800 880 Q2000 650 2220 620" fill="none" stroke="${p.snowShade}" stroke-width="14" stroke-linecap="round"/>`;
          for (const [x, col] of [[2240, '#D9453C'], [2360, '#5C6E95']] as const) o += `<g ${line(p, 2.5)}><rect x="${x - 50}" y="${592}" width="100" height="16" rx="5" fill="${col}"/><path d="M${x - 60} 614 H${x + 50} q16 0 14 -18" fill="none" stroke="#5A4A52" stroke-width="5"/></g>`;
          o += `<g ${line(p)}><circle cx="420" cy="830" r="80" fill="${p.snow}"/><circle cx="420" cy="720" r="56" fill="${p.snow}"/><circle cx="420" cy="640" r="40" fill="${p.snow}"/></g><path d="M420 642 l40 8 l-40 6Z" fill="#EE9B3A"/><circle cx="406" cy="630" r="5" fill="#3E3A48"/><circle cx="432" cy="630" r="5" fill="#3E3A48"/>` +
            `<path d="M384 680 H456 V694 H384Z M440 692 l10 50 l14 -4 l-8 -46" fill="#D9577A" ${line(p, 2)}/><path d="M360 720 l-80 -50 M480 720 l80 -40" stroke="#8A5A3B" stroke-width="8" stroke-linecap="round"/>`;
          // the fence along the yard
          for (let x = -100; x < 700; x += 50) o += `<rect x="${x}" y="800" width="18" height="100" rx="6" fill="${p.night ? '#AEB4D6' : '#FFFFFF'}" ${line(p, 2)}/>`;
          o += `<path d="M-100 830 H700 M-100 870 H700" stroke="${p.night ? '#AEB4D6' : '#FFFFFF'}" stroke-width="10"/>`;
          return o;
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 900 Q${span / 2} 880 ${span + 200} 900 V1300 H-200Z" fill="${p.snow}" ${line(p)}/><path d="M900 900 Q1000 1100 940 1300 H1440 Q1380 1100 1400 900Z" fill="${p.snowShade}" opacity="0.5"/>` + lampPost(p, t, 760, 960, 1.1) + snowfall(t, span, n ? 16 : 24, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}
// Kvarnen: the water mill on Kvarnån in winter: the mill house (red timber, white corners) with its big wheel
// stopped and hung with icicles because the river has frozen; the millrace under ice and snow; a little footbridge;
// sacks of flour by the door; the wooded hills of the river valley behind.
function waterMill(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const red = n ? '#8E3F4E' : '#C8453C';
  return {
    id, name, ground: 0.9, width: 1.2, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1900, 150]),
      { depth: 0.25, draw: (_t, span) => hills(p, span, 480, 40, p.far, 561) + pineRow(p, span, 520, 120, 0.45, 0.7, 562) + hills(p, span, 600, 16, p.snow, 563, 700) + pineRow(p, span, 640, 220, 0.6, 0.85, 564) },
      {
        depth: 0.65,
        draw: (t) => {
          let o = `<g ${line(p)}><rect x="700" y="400" width="700" height="460" fill="${red}"/><path d="M660 400 L1050 200 L1440 400Z" fill="${red}"/><path d="M660 400 L1050 200 L1440 400" fill="none" stroke="${n ? '#4E5B8C' : '#6E5A70'}" stroke-width="26" stroke-linejoin="round"/><path d="M660 400 L1050 200 L1440 400" fill="none" stroke="${p.snow}" stroke-width="12" stroke-linejoin="round"/></g>`;
          for (let x = 720; x < 1400; x += 44) o += `<path d="M${x} 400 V860" stroke="#000000" stroke-opacity="0.1" stroke-width="4"/>`;
          o += `<path d="M700 400 V860 M1400 400 V860" stroke="#FFFFFF" stroke-width="14"/>` + `<g ${line(p)}><rect x="820" y="480" width="90" height="110" rx="6" fill="${p.window}"/><rect x="1190" y="480" width="90" height="110" rx="6" fill="${p.window}"/><path d="M1000 860 V680 H1120 V860Z" fill="${n ? '#4A3F5E' : '#6B4A33'}"/><circle cx="1050" cy="320" r="34" fill="${p.window}"/></g>`;
          o += smoke(p, t, 1300, 240, 0.8) + `<rect x="1270" y="240" width="60" height="100" fill="${n ? '#AEB4D6' : '#DCD6C8'}" ${line(p)}/>`;
          // the big wheel, stopped and frozen
          const wx = 520, wy = 700, R = 220;
          o += `<g ${line(p)}><circle cx="${wx}" cy="${wy}" r="${R}" fill="none" stroke="${n ? '#5A4A52' : '#6B4A33'}" stroke-width="22"/><circle cx="${wx}" cy="${wy}" r="${R - 60}" fill="none" stroke="${n ? '#5A4A52' : '#6B4A33'}" stroke-width="10"/></g>`;
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; o += `<path d="M${wx} ${wy} L${f(wx + Math.cos(a) * R)} ${f(wy + Math.sin(a) * R)}" stroke="${n ? '#5A4A52' : '#6B4A33'}" stroke-width="10"/><rect x="${f(wx + Math.cos(a) * R - 26)}" y="${f(wy + Math.sin(a) * R - 14)}" width="52" height="28" fill="${n ? '#6E5A70' : '#8A5A3B'}" ${line(p, 2)} transform="rotate(${f((a * 180) / Math.PI)} ${f(wx + Math.cos(a) * R)} ${f(wy + Math.sin(a) * R)})"/>`; }
          o += `<circle cx="${wx}" cy="${wy}" r="30" fill="#5A4A52"/>` + Array.from({ length: 9 }, (_, i) => { const x = wx - 180 + i * 45, y = wy + Math.sqrt(Math.max(0, R * R - (x - wx) ** 2)) - 10; return `<path d="M${x - 8} ${f(y)} L${x} ${f(y + 40 + (i % 3) * 24)} L${x + 8} ${f(y)}Z" fill="${n ? '#C9E4FF' : '#E8F6FF'}" ${line(p, 2)}/>`; }).join('');
          o += `<path d="M${wx - R - 30} ${wy - R + 20} Q${wx} ${wy - R - 50} ${wx + R + 30} ${wy - R + 20}" fill="none" stroke="${p.snow}" stroke-width="18" stroke-linecap="round"/>`;
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (_t, span) => {
          // the frozen millrace and river
          let o = `<path d="M-200 880 Q${span / 2} 860 ${span + 200} 880 V960 Q${span / 2} 940 -200 960Z" fill="${n ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/>` + `<path d="M300 910 q80 -10 160 0 M1200 900 q100 -12 200 0" stroke="#FFFFFF" stroke-width="5" fill="none"/>`;
          // the footbridge and the flour sacks
          o += `<g ${line(p)}><path d="M1600 920 Q1760 860 1920 920" fill="none" stroke="#8A5A3B" stroke-width="18"/><path d="M1600 860 Q1760 800 1920 860" fill="none" stroke="#8A5A3B" stroke-width="8"/>` + [1640, 1700, 1760, 1820, 1880].map((x) => `<path d="M${x} ${900 - (x === 1760 ? 40 : 20)} v-50" stroke="#8A5A3B" stroke-width="6"/>`).join('') + `</g>`;
          o += [1180, 1260].map((x) => `<g ${line(p)}><path d="M${x - 40} 870 Q${x - 50} 790 ${x} 780 Q${x + 50} 790 ${x + 40} 870Z" fill="#F4EBC8"/><path d="M${x - 14} 784 l14 -14 l14 14" fill="none" stroke="#A89A8E" stroke-width="4"/></g>`).join('');
          return o;
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 960 Q${span / 2} 940 ${span + 200} 960 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + snowfall(t, span, n ? 16 : 24, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}
// Parken: the park by Kvarnån: the pond frozen for skating, big old birches, the white round bandstand (with lights
// strung under its roof that come on in the evening), benches and lamps, the river and the town across it.
function park(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [700, 150]),
      { depth: 0.25, draw: (t, span) => riverView(p, t, span) },
      {
        depth: 0.65,
        draw: () => {
          // the bandstand
          const bx = 1500, by = 820;
          let o = `<g ${line(p)}><path d="M${bx - 300} ${by} H${bx + 300} V${by - 60} H${bx - 300}Z" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/>` +
            [-260, -130, 0, 130, 260].map((dx) => `<rect x="${bx + dx - 12}" y="${by - 340}" width="24" height="280" fill="#FFFFFF"/>`).join('') +
            `<path d="M${bx - 340} ${by - 340} L${bx} ${by - 520} L${bx + 340} ${by - 340} Q${bx} ${by - 300} ${bx - 340} ${by - 340}Z" fill="#3F8F9A"/><path d="M${bx} ${by - 520} v-40" /><circle cx="${bx}" cy="${by - 566}" r="12" fill="#F2C14E"/>` +
            `<path d="M${bx - 330} ${by - 342} Q${bx} ${by - 520} ${bx + 330} ${by - 342}" fill="none" stroke="${p.snow}" stroke-width="12"/><path d="M${bx - 300} ${by - 100} H${bx + 300}" stroke="#FFFFFF" stroke-width="10"/></g>`;
          o += Array.from({ length: 12 }, (_, i) => { const x = bx - 300 + i * (600 / 11), y = by - 330 + 30 * Math.sin((i / 11) * Math.PI); return (n ? `<circle cx="${f(x)}" cy="${f(y)}" r="20" fill="#F6C945" opacity="0.35"/>` : '') + `<circle cx="${f(x)}" cy="${f(y)}" r="8" fill="${['#F6C945', '#D9577A', '#5FA8D6'][i % 3]}" ${line(p, 1.5)}/>`; }).join('');
          o += birch(p, 300, 860, 1.1) + birch(p, 640, 860, 0.9) + birch(p, 2300, 860, 1.2);
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="880" width="${span + 400}" height="420" fill="${p.snow}" ${line(p)}/>`;
          o += `<ellipse cx="900" cy="1010" rx="620" ry="110" fill="${n ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/><path d="M500 1000 q140 -40 300 0 M900 1050 q160 -30 320 0" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round"/>`;
          o += `<g ${line(p)}><rect x="1860" y="940" width="320" height="24" rx="8" fill="#B08868"/><rect x="1860" y="880" width="320" height="22" rx="8" fill="#B08868"/><path d="M1890 964 V1020 M2150 964 V1020" stroke="#5A4A52" stroke-width="12"/></g><path d="M1860 940 H2180" stroke="${p.snow}" stroke-width="8" stroke-linecap="round"/>`;
          return o + lampPost(p, t, 1700, 960, 1.1) + lampPost(p, t, 140, 960, 1.1) + snowfall(t, span, n ? 16 : 24, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

export const TOWN: Background[] = [
  clockRoom(DAY, 'klocktornet', 'Klocktornet'), clockRoom(NIGHT, 'klocktornet-night', 'Klocktornet på kvällen'),
  fishMarket(DAY, 'fisktorget', 'Fisktorget'), fishMarket(NIGHT, 'fisktorget-night', 'Fisktorget på kvällen'),
  warehouses(DAY, 'packhusen', 'Packhusen'), warehouses(NIGHT, 'packhusen-night', 'Packhusen på kvällen'),
  harbourLighthouse(DAY, 'fyren', 'Hamnfyren'), harbourLighthouse(NIGHT, 'fyren-night', 'Hamnfyren på kvällen'),
  school(DAY, 'skolan', 'Skolan'), school(NIGHT, 'skolan-night', 'Skolan på kvällen'),
  toyShop(DAY, 'leksaksboden', 'Leksaksboden'), toyShop(NIGHT, 'leksaksboden-night', 'Leksaksboden på kvällen'),
  sweetShop(DAY, 'godisbutiken', 'Godisbutiken'), sweetShop(NIGHT, 'godisbutiken-night', 'Godisbutiken på kvällen'),
  waterMill(DAY, 'kvarnen', 'Kvarnen'), waterMill(NIGHT, 'kvarnen-night', 'Kvarnen på kvällen'),
  smithy(DAY, 'smedjan', 'Smedjan'), smithy(NIGHT, 'smedjan-night', 'Smedjan på kvällen'),
  park(DAY, 'parken', 'Parken'), park(NIGHT, 'parken-night', 'Parken på kvällen'),
  boatyard(DAY, 'batvarvet', 'Båtvarvet'), boatyard(NIGHT, 'batvarvet-night', 'Båtvarvet på kvällen'),
];
