// The castle's smaller rooms (docs/world-design.md §6), built with the room template in rooms.ts. Each faces one wall;
// the windows look out on the side of the castle the room is on (north: the hillside, west: the snowy land, east:
// the town and the clock tower, into the courtyard: the other wing), as on the level-5 floor plans.
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, castleFront, f, type Pal } from './kit';
import { flame } from './places';
import {
  COLS, barrel, bottle, candle, chest, courtyardView, crate, door, hangLantern, jar, portrait, ragRug, room, sack, shelf, stoneBlocks, table, wallLantern,
  type Ctx, type Two,
} from './rooms';

const CREAM: Two = ['#F4E6D0', '#7A6E96'];
const WOOD: Two = ['#B08868', '#6E5A70'];
const WOOD_DARK: Two = ['#8A5A3B', '#4A3F5E'];
const FLOOR: Two = ['#C99A6B', '#5E4E6A'];
const BOARD: Two = ['#B08868', '#4E405A'];

/** The kingdom's map in a frame, the same map as in Biblioteket (x, y = top left; w = its width). */
export function kingdomMap(k: Ctx, x: number, y: number, w: number): string {
  const s = w / 380, n = k.n;
  return `<g transform="translate(${x} ${y}) scale(${f(s)}) translate(-1220 -250)" ${k.L(3 / s)}><rect x="1220" y="250" width="380" height="270" rx="8" fill="${k.c(WOOD)}"/><rect x="1238" y="268" width="344" height="234" rx="4" fill="${n ? '#8C97C8' : '#A9DCF2'}"/>` +
    `<path d="M1300 290 Q1420 276 1560 292 L1570 480 L1270 480 Q1300 430 1268 380 Q1300 330 1300 290Z" fill="${n ? '#B9BFDC' : '#FCFEFF'}"/>` +
    `<path d="M1320 340 l22 -30 l22 30 M1380 330 l20 -28 l20 28 M1450 344 l20 -28 l20 28" fill="${n ? '#9AA1C8' : '#D9DBF0'}"/>` +
    `<path d="M1400 470 l10 -26 l10 26 M1396 452 h28" fill="#D9577A" stroke-width="2"/><path d="M1300 420 q60 20 110 -10 q50 -24 110 6" fill="none" stroke="#5FA8D6" stroke-width="6"/></g>`;
}
/** A globe on a stand (the king's big globe; the girls are allowed to spin it). (x, y) = the foot. */
export function globe(k: Ctx, t: number, x: number, y: number, s = 1, spin = 0): string {
  const g = k.n ? '#3F5C99' : '#5C7FC0', land = k.n ? '#5E9A7E' : '#9ED6B6', brass = k.n ? '#C9A35A' : '#F2C14E';
  const dx = 30 * Math.sin(t * spin);
  return `<g transform="translate(${x} ${y}) scale(${s})" ${k.L(3 / s)}><path d="M-60 0 l30 -60 h60 l30 60Z" fill="${k.c(WOOD_DARK)}"/><rect x="-8" y="-170" width="16" height="110" fill="${k.c(WOOD_DARK)}"/>` +
    `<circle cx="0" cy="-210" r="96" fill="${g}"/><path d="M${f(-60 + dx)} -260 q30 -20 50 10 q20 30 -10 50 q-30 10 -40 -20Z M${f(30 + dx)} -230 q30 -10 40 20 q0 30 -30 40 q-20 -20 -10 -60Z" fill="${land}" stroke-width="2"/>` +
    `<path d="M-96 -210 A96 96 0 0 0 96 -210" fill="none" stroke="${brass}" stroke-width="10"/><path d="M0 -310 A100 100 0 0 1 100 -210" fill="none" stroke="${brass}" stroke-width="8"/></g>`;
}
const coat = (k: Ctx, x: number, y: number, col: string, fur?: string) =>
  `<g ${k.L(3)}><circle cx="${x}" cy="${y}" r="8" fill="#5A4A52"/><path d="M${x - 40} ${y + 200} L${x - 30} ${y + 30} Q${x} ${y + 6} ${x + 30} ${y + 30} L${x + 40} ${y + 200}Z" fill="${col}"/>` +
  (fur ? `<path d="M${x - 32} ${y + 30} Q${x} ${y + 60} ${x + 32} ${y + 30} Q${x} ${y + 6} ${x - 32} ${y + 30}Z M${x - 42} ${y + 186} H${x + 42} V${y + 204} H${x - 42}Z" fill="${fur}"/>` : '') + `</g>`;
const boots = (k: Ctx, x: number, y: number, col: string, s = 1) =>
  `<g ${k.L(2.5)}>` + [0, 1].map((i) => { const bx = x + i * 44 * s; return `<path d="M${f(bx)} ${y} V${f(y - 70 * s)} H${f(bx + 30 * s)} V${f(y - 20 * s)} Q${f(bx + 56 * s)} ${f(y - 18 * s)} ${f(bx + 56 * s)} ${y}Z" fill="${col}"/>`; }).join('') + `</g>`;
const mitten = (k: Ctx, x: number, y: number, col: string) =>
  `<path d="M${x - 14} ${y} V${y + 40} Q${x - 14} ${y + 56} ${x} ${y + 56} Q${x + 16} ${y + 56} ${x + 16} ${y + 40} V${y}Z M${x - 14} ${y + 24} q-14 0 -12 14" fill="${col}" ${k.L(2)}/><path d="M${x - 16} ${y + 6} h34" stroke="#FFFFFF" stroke-width="5"/>`;
const loaf = (k: Ctx, x: number, y: number) =>
  `<g ${k.L(2)}><path d="M${x - 40} ${y} Q${x - 40} ${y - 44} ${x} ${y - 46} Q${x + 40} ${y - 44} ${x + 40} ${y}Z" fill="#C98A4A"/><path d="M${x - 20} ${y - 34} l10 14 M${x} ${y - 38} l10 14 M${x + 20} ${y - 34} l8 12" stroke="#A86A34" stroke-width="3"/></g>`;
const cheese = (k: Ctx, x: number, y: number, r = 44) =>
  `<g ${k.L(2.5)}><ellipse cx="${x}" cy="${y - r * 0.5}" rx="${r}" ry="${f(r * 0.5)}" fill="#F2C14E"/><path d="M${x} ${y - r * 0.5} L${x + r} ${y - r * 0.5} A${r} ${f(r * 0.5)} 0 0 1 ${f(x + r * 0.6)} ${f(y - r * 0.1)}Z" fill="#FFE08A"/><circle cx="${x - r * 0.4}" cy="${y - r * 0.5}" r="5" fill="#E0B44A" stroke="none"/></g>`;
const bun = (k: Ctx, x: number, y: number) => `<g ${k.L(2)}><ellipse cx="${x}" cy="${y}" rx="24" ry="15" fill="#E0A93A"/><path d="M${x - 12} ${y - 2} q12 -12 24 0" fill="none" stroke="#B07A2E" stroke-width="3"/></g>`;

// ---------------------------------------------------------------- Kapprummet (the boot room)
// On the ground floor's north side, facing the north wall: the back door out to the hillside (and Kälkbacken), the
// window, the little iron stove with mittens drying on a line, boots under the bench, the family's coats on pegs,
// and Olof's scarf on its own low hook with a carrot on the sign.
function bootRoom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.2, wall: ['#EAF2F4', '#6E7AA0'], panel: { col: WOOD, h: 260 }, floor: ['#B8A08A', '#5A4E66'], board: ['#A08870', '#4A405A'], stoneFloor: true,
    windows: [[180, 440]], square: true, winTop: 300, winBot: 560,
    glow: [[620, 420, 360], [1700, 360, 520]],
    wallDecor: (k, t) => {
      let o = '';
      // the back door, with a window in it and snow on the step outside
      o += `<g ${k.L()}><rect x="980" y="300" width="260" height="${k.wallBot - 300}" fill="${k.c(WOOD)}"/><rect x="1030" y="350" width="160" height="150" rx="10" fill="${k.n ? '#3A4A8C' : '#CDEBFA'}"/><path d="M1030 470 q80 -30 160 0 V500 H1030Z" fill="${k.p.snow}"/>` +
        `<path d="M1110 350 V500 M1030 425 H1190" stroke="${k.c(WOOD_DARK)}" stroke-width="8"/><rect x="1030" y="350" width="160" height="150" rx="10" fill="none"/><path d="M1000 560 H1220 M1000 700 H1220" stroke="${k.c(WOOD_DARK)}" stroke-width="6"/><circle cx="1210" cy="620" r="11" fill="#E0B44A"/></g>`;
      // the little iron stove with its pipe, and the mittens drying on a line above it
      o += `<g ${k.L()}><rect x="560" y="640" width="140" height="180" rx="20" fill="#5A4A52"/><rect x="590" y="700" width="80" height="60" rx="10" fill="${k.n ? '#2A2030' : '#3E3030'}"/><path d="M620 640 V140" stroke="#5A4A52" stroke-width="26"/><path d="M548 820 H712" stroke="#3A3440" stroke-width="10"/></g>` +
        flame(t, 630, 756, 0.4, 1) + softGlow(630, 730, 160, '#F6C945', k.n ? 0.5 : 0.25);
      o += `<path d="M480 330 Q640 370 860 330" fill="none" stroke="#8A7A6A" stroke-width="4"/>` + [[520, '#D9577A'], [570, '#D9577A'], [700, '#5FA8D6'], [750, '#5FA8D6'], [820, '#78C29A']].map(([x, c]) => mitten(k, x as number, 336 + 10 * Math.sin(((x as number) - 480) / 120), c as string)).join('');
      // the bench under the window, with boots beneath it
      o += `<g ${k.L()}><rect x="100" y="680" width="420" height="24" rx="6" fill="${k.c(WOOD_DARK)}"/><path d="M130 704 V${k.wallBot} M490 704 V${k.wallBot}" stroke="${k.c(WOOD_DARK)}" stroke-width="16"/></g>`;
      o += boots(k, 150, k.wallBot, '#5FA8D6', 0.9) + boots(k, 260, k.wallBot, '#B9A2D8', 0.9) + boots(k, 380, k.wallBot, '#6B4A33', 1);
      // the family's coats on their pegs, from the king's big one down to the girls' capes
      o += `<path d="M1320 380 H2180" stroke="${k.c(WOOD_DARK)}" stroke-width="16"/>` + coat(k, 1400, 380, '#2F5A9E', '#F4EBC8') + coat(k, 1580, 380, '#3B5FA8', '#FFFFFF') + coat(k, 1760, 380, '#5FA8D6', '#E8F6FF') + coat(k, 1940, 380, '#7B4A8E', '#F4A6B8') + coat(k, 2110, 380, '#6B4A33');
      // Olof's own low hook, with his yellow scarf and a little sign with a carrot
      o += `<g ${k.L(2.5)}><rect x="2250" y="520" width="90" height="50" rx="8" fill="${k.c(WOOD)}"/><path d="M2270 552 l44 -14 l-6 12Z" fill="#EE9B3A"/><path d="M2310 538 l10 -8 M2310 540 l12 0" stroke="#78C29A" stroke-width="4"/></g>` +
        `<circle cx="2295" cy="600" r="8" fill="#5A4A52" ${k.L(2)}/><path d="M2275 600 Q2295 620 2315 600 L2320 720 L2300 720 L2296 630 L2290 700 L2270 700Z" fill="#F6C945" ${k.L(2.5)}/><path d="M2275 660 h20 M2300 690 h20" stroke="#EE9B3A" stroke-width="5"/>`;
      return o;
    },
    floorDecor: (k) =>
      // the boot tray by the door with melting snow, and a row of boots
      `<g ${k.L()}><rect x="940" y="${k.wallBot + 20}" width="340" height="40" rx="8" fill="#5A4A52"/></g><ellipse cx="1110" cy="${k.wallBot + 40}" rx="120" ry="12" fill="${k.n ? '#8CA8D8' : '#CFEFFC'}" stroke="none"/>` +
      boots(k, 980, k.wallBot + 34, '#C8453C', 0.8) + boots(k, 1140, k.wallBot + 34, '#3F8F9A', 0.8),
    front: (k, _t, span) => `<g ${k.L(4)}><path d="M-40 1140 Q-50 1040 40 1030 Q140 1020 180 1140Z" fill="#C99A6B"/></g>` + [20, 70, 120].map((x, i) => mitten(k, x, 1000, COLS[i])).join('') +
      `<g ${k.L(4)}><rect x="${span - 220}" y="960" width="60" height="200" rx="20" fill="#5FA8D6" transform="rotate(14 ${span - 190} 1060)"/></g>`,
  });
}

// ---------------------------------------------------------------- Arbetsrummet (the king's study)
// In the north-east corner of the ground floor, facing the north wall: two windows to the hillside, the kingdom's
// map (the same as in Biblioteket), a bookcase, the queen's portrait, the big globe the girls may spin, and the
// king's desk (STUDY_DESK) with a quill, papers and a candle.
export const STUDY_DESK = { x0: 760, x1: 1360, top: 790, z: 0.4 };
function study(p: Pal, id: string, name: string): Background {
  const D = STUDY_DESK;
  return room(p, id, name, {
    width: 1.2, wall: ['#E6EEF6', '#6A7098'], panel: { col: ['#5C7FC0', '#3F4B78'], h: 240 }, floor: FLOOR, board: BOARD,
    windows: [[260, 520], [1560, 1820]],
    glow: [[1060, 500, 420]],
    objects: (k) => [
      table(k, D.x0, D.x1, D.top, D.z, WOOD_DARK, (t) =>
        `<g ${k.L(2)}><rect x="${D.x0 + 60}" y="${D.top - 10}" width="140" height="12" fill="#FFF9EF" transform="rotate(-4 ${D.x0 + 130} ${D.top})"/><rect x="${D.x0 + 220}" y="${D.top - 8}" width="120" height="10" fill="#FCEBC6"/>` +
        `<rect x="${D.x0 + 380}" y="${D.top - 30}" width="40" height="30" rx="6" fill="#3A3440"/><path d="M${D.x0 + 410} ${D.top - 30} q30 -60 70 -90 q-20 50 -60 92" fill="#FFFFFF"/></g>` + candle(k, t, D.x1 - 60, D.top, 1.1)),
    ],
    wallDecor: (k, t) => {
      let o = kingdomMap(k, 700, 190, 440);
      // the king's tall chair behind the desk
      o += `<g ${k.L()}><path d="M980 ${k.wallBot - 40} V620 Q1060 570 1140 620 V${k.wallBot - 40}Z" fill="#2F5A9E"/><path d="M1020 580 l20 -30 l20 20 l20 -20 l20 30" fill="#F2C14E"/></g>`;
      // the bookcase on the right
      o += `<g ${k.L()}><rect x="1960" y="200" width="380" height="${k.wallBot - 200}" fill="${k.c(WOOD_DARK)}"/></g>`;
      for (const y of [340, 480, 620, 760]) {
        o += shelf(k, 1960, 2340, y);
        for (let x = 1980, i = 0; x < 2320; x += 34, i++) if ((i + y) % 7 !== 3) o += `<rect x="${x}" y="${y - 90 + (i % 3) * 8}" width="28" height="${90 - (i % 3) * 8}" rx="3" fill="${COLS[(i + y) % COLS.length]}" ${k.L(2)}/>`;
      }
      // the queen's portrait between the windows
      o += portrait(k, 1300, 230, 150, '#E0B44A', '#2F5A9E', '#A8562E', `<path d="M-18 4 L-14 -10 L-6 -2 L0 -14 L6 -2 L14 -10 L18 4Z" fill="#F2C14E"/>`);
      return o;
    },
    floorDecor: (k, t) => ragRug(k, 1060, 1000, 560, 90, ['#3F6FB0', '#F2C14E', '#5FA8D6']) + globe(k, t, 1620, k.wallBot + 40, 0.95, 0.3) +
      `<g ${k.L()}><rect x="1720" y="${k.wallBot - 30}" width="90" height="16" rx="6" fill="#D9577A"/><path d="M1730 ${k.wallBot - 14} V${k.wallBot + 40} M1800 ${k.wallBot - 14} V${k.wallBot + 40}" stroke="${k.c(WOOD_DARK)}" stroke-width="8"/></g>`,
  });
}

// ---------------------------------------------------------------- Porträttgalleriet (the portrait gallery)
// The long corridor through the main hall, facing its north wall: portraits of kings and queens from long ago,
// several in very silly hats, candle sconces between them, the doors to the rooms on the north side, a long
// runner down the floor. 2.4 screens wide, so a scene can walk the length of it while Anna names them.
const HATS = [
  `<path d="M-22 0 L-22 -22 L-11 -10 L0 -26 L11 -10 L22 -22 L22 0Z" fill="#F2C14E"/>`,
  `<rect x="-18" y="-46" width="36" height="46" fill="#3A3440"/><rect x="-30" y="-4" width="60" height="8" rx="3" fill="#3A3440"/><path d="M14 -40 q30 -30 40 -64 q-6 34 -30 68Z" fill="#D9577A"/>`,
  `<path d="M0 -6 L-42 -32 L-42 16Z M0 -6 L42 -32 L42 16Z" fill="#D9577A"/><circle cx="0" cy="-6" r="9" fill="#F2C14E"/>`,
  `<ellipse cx="0" cy="-4" rx="36" ry="12" fill="#B08868"/><circle cx="8" cy="-26" r="13" fill="#5FA8D6"/><path d="M19 -28 l12 3 l-12 4Z" fill="#F2C14E"/><circle cx="12" cy="-29" r="2" fill="#3A3440" stroke="none"/>`,
  `<path d="M-24 6 Q-32 -64 0 -86 Q32 -64 24 6Z" fill="#F4EBC8"/><circle cx="10" cy="-62" r="7" fill="#D9577A"/><circle cx="-8" cy="-40" r="6" fill="#78C29A"/>`,
  `<rect x="-26" y="-30" width="52" height="30" rx="6" fill="#F4A6B8"/><path d="M-26 -30 h52" stroke="#FFFFFF" stroke-width="7"/><rect x="-3" y="-50" width="6" height="18" fill="#FFF4E0"/><circle cx="0" cy="-54" r="5" fill="#F6C945"/>`,
  `<path d="M-20 0 Q-26 -40 0 -44 Q26 -40 20 0Z" fill="#78C29A"/><path d="M0 -44 q20 -10 26 -34" fill="none" stroke="#78C29A" stroke-width="6"/><circle cx="26" cy="-80" r="8" fill="#F2C14E"/>`,
];
function portraitGallery(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 2.4, wall: ['#F2E2C8', '#76698E'], panel: { col: ['#9E5A4A', '#5A3E52'], h: 200 }, beam: ['#8A5A3B', '#3E3452'], floor: FLOOR, board: BOARD,
    glow: Array.from({ length: 8 }, (_, i) => [200 + i * 560, 380, 360] as [number, number, number]),
    wallDecor: (k, _t, span) => {
      let o = '';
      const people: [string, string, string][] = [
        ['#2F5A9E', '#6B4A33', '#E0B44A'], ['#7B4A8E', '#F4EBC8', '#C9A35A'], ['#C8453C', '#3A3440', '#E0B44A'], ['#3F8F9A', '#A8562E', '#C9A35A'],
        ['#5C6E95', '#8A8A8A', '#E0B44A'], ['#B9A2D8', '#F4EBC8', '#C9A35A'], ['#2F5A9E', '#C8704F', '#E0B44A'], ['#D9577A', '#6B4A33', '#C9A35A'],
      ];
      for (let i = 0, x = 120; x < span - 100; x += 420, i++) {
        if (i % 3 === 1) { o += door(k, x + 40, 200, 380, WOOD); continue; }
        const [coatCol, hair, frame] = people[i % people.length];
        o += portrait(k, x + 30, 240, 180, frame, coatCol, hair, HATS[i % HATS.length]);
        o += wallLantern(k, x + 370, 420);
      }
      return o;
    },
    floorDecor: (k, _t, span) =>
      `<g ${k.L()}><rect x="-200" y="${k.wallBot + 70}" width="${span + 400}" height="150" fill="#C8453C"/></g><path d="M-200 ${k.wallBot + 88} H${span + 200} M-200 ${k.wallBot + 202} H${span + 200}" stroke="#F2C14E" stroke-width="8"/>`,
  });
}

// ---------------------------------------------------------------- Skafferiet (the pantry)
// The little pantry next to the kitchen, facing its north wall with a small window: shelves of bread, cheese and
// buns, jars of jam and honey, sausages and herbs hanging from the beam, a flour barrel and a crate of apples.
function pantry(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1, wall: ['#F6EDDA', '#7A6E8E'], floor: ['#D8CFC0', '#6A6080'], board: ['#C0B6A6', '#5A5070'], stoneFloor: true,
    windows: [[840, 1080]], square: true, winTop: 250, winBot: 470,
    glow: [[960, 400, 520]],
    wallDecor: (k) => {
      let o = '';
      for (const [x0, x1] of [[60, 760], [1160, 1860]]) {
        o += `<rect x="${x0}" y="200" width="${x1 - x0}" height="${k.wallBot - 200}" fill="${k.c(['#E8D6B8', '#5E5274'])}" ${k.L()}/>`;
        for (const y of [380, 560, 740]) o += shelf(k, x0 - 10, x1 + 10, y);
      }
      o += [140, 240, 340].map((x) => loaf(k, x, 380)).join('') + [470, 560, 650].map((x) => cheese(k, x, 380, 40)).join('');
      o += [120, 190, 260, 330, 400, 470, 540, 610, 680].map((x, i) => jar(k, x, 560, ['#D9453C', '#7B4A8E', '#F2C14E'][i % 3])).join('');
      o += `<g ${k.L(2)}><path d="M110 740 q130 -10 260 0 l-20 -70 h-220Z" fill="#C99A6B"/></g>` + [160, 210, 260, 310].map((x) => bun(k, x, 690)).join('') + cheese(k, 540, 740, 70);
      o += [1220, 1320, 1420].map((x) => loaf(k, x, 380)).join('') + `<g ${k.L(2)}><rect x="1500" y="300" width="300" height="80" rx="12" fill="#C99A6B"/></g>` + [1550, 1610, 1670, 1730].map((x) => bun(k, x, 330)).join('');
      o += [1220, 1300, 1380].map((x, i) => jar(k, x, 560, '#F2B630', 1.1)).join('') + [1520, 1600, 1680, 1760].map((x, i) => bottle(k, x, 560, ['#D9453C', '#78C29A', '#5C3A6E', '#F2C14E'][i])).join('');
      o += cheese(k, 1260, 740, 60) + cheese(k, 1400, 740, 50) + [1540, 1620, 1700, 1780].map((x) => loaf(k, x, 740)).join('');
      // sausages and herbs hanging from the beam
      o += `<path d="M120 110 H1800" stroke="${k.c(WOOD_DARK)}" stroke-width="10"/>` + [200, 260, 320].map((x) => `<path d="M${x} 110 v20" stroke="#5A4A52" stroke-width="3"/><rect x="${x - 12}" y="128" width="24" height="70" rx="12" fill="#B8574A" ${k.L(2)}/>`).join('') +
        [1600, 1680, 1760].map((x) => `<path d="M${x} 110 v30" stroke="#5A4A52" stroke-width="3"/><path d="M${x} 140 l-24 60 h48Z" fill="#78C29A" ${k.L(2)}/>`).join('');
      return o;
    },
    floorDecor: (k) => barrel(k, 300, k.wallBot + 60, 1.1, ['#E8D2A8', '#A89A8E']) + `<path d="M250 ${k.wallBot - 80} h100" stroke="#FFFFFF" stroke-width="10"/>` +
      crate(k, 1500, k.wallBot + 60, 200, 110) + [1540, 1590, 1640].map((x, i) => `<circle cx="${x}" cy="${k.wallBot - 64}" r="22" fill="${i % 2 ? '#78C29A' : '#D9453C'}" ${k.L(2)}/>`).join('') +
      `<g ${k.L()}><rect x="900" y="${k.wallBot + 10}" width="120" height="20" rx="5" fill="${k.c(WOOD)}"/><path d="M915 ${k.wallBot + 30} V${k.wallBot + 90} M1005 ${k.wallBot + 30} V${k.wallBot + 90}" stroke="${k.c(WOOD)}" stroke-width="12"/></g>`,
  });
}

// ---------------------------------------------------------------- Vinden (the attic)
// Under the roof of the main hall: the sloping roof with its rafters, two round windows, dusty trunks, an old
// dappled rocking horse, a dressmaker's dummy, stacked boxes, an old mirror, a treasure map sticking out of a trunk
// (treasure hunts start here), friendly cobwebs, and the little low door to Hemliga trappan on the right.
function attic(p: Pal, id: string, name: string): Background {
  const roundWin = (k: Ctx, x: number, y: number, r: number) => {
    const g = 0.3, hw = f(r * Math.sqrt(1 - g * g));
    return (k.n ? '' : `<path d="M${x - 60} ${y + 20} L${x - 360} ${k.wallBot + 30} L${x + 140} ${k.wallBot + 30} L${x + 60} ${y + 20}Z" fill="#FFF4C8" opacity="0.22" stroke="none"/>`) +
      `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.n ? '#2A3A7C' : '#CDEBFA'}"/><path d="M${f(x - hw)} ${f(y + r * g)} A${r} ${r} 0 0 0 ${f(x + hw)} ${f(y + r * g)}Z" fill="${k.p.snow}"/>` +
      (k.n ? `<circle cx="${x + 30}" cy="${y - 34}" r="4" fill="#FFFFFF"/><circle cx="${x - 40}" cy="${y - 10}" r="3" fill="#FFFFFF"/>` : '') +
      `<path d="M${x - r} ${y} H${x + r} M${x} ${y - r} V${y + r}" stroke="${k.c(WOOD_DARK)}" stroke-width="10"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="14"/><circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" ${k.L()}/>`;
  };
  return room(p, id, name, {
    width: 1.6, wall: ['#D9B48A', '#5E5070'], beam: ['#D9B48A', '#5E5070'], floor: ['#B8875E', '#4E405A'], board: ['#A0764E', '#40364C'],
    glow: [[700, 500, 500], [2100, 500, 500]],
    wallDecor: (k, t, span) => {
      const right = span + 200;
      let o = '';
      for (let x = -180; x < right; x += 70) o += `<path d="M${x} 0 V${k.wallBot}" stroke="${k.c(['#C9A07A', '#544866'])}" stroke-width="4"/>`;
      // the sloping roof: two planes meeting high up, with rafters
      const roof = k.c(['#8A5A3B', '#3E3452']);
      o += `<path d="M-200 -200 H${right} V560 L${right - 300} 560 L${span / 2} -40 L300 560 L-200 560Z" fill="${roof}" ${k.L()}/>`;
      for (let i = 1; i < 6; i++) { const u = i / 6; o += `<path d="M${f(300 + (span / 2 - 300) * u)} ${f(560 - 600 * u)} L${f(300 + (span / 2 - 300) * u - 300)} ${f(560 - 600 * u)}" stroke="${k.c(WOOD_DARK)}" stroke-width="8"/><path d="M${f(right - 300 - (right - 300 - span / 2) * u)} ${f(560 - 600 * u)} h300" stroke="${k.c(WOOD_DARK)}" stroke-width="8"/>`; }
      o += `<path d="M300 560 L${span / 2} -40 L${right - 300} 560" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="22"/><path d="M${span / 2} -40 V${k.wallBot}" stroke="${k.c(WOOD_DARK)}" stroke-width="26"/>`;
      // cobwebs in the corners under the roof
      for (const [x, sx] of [[300, 1], [right - 300, -1]] as const) o += `<path d="M${x} 560 l${70 * sx} -110 M${x} 560 l${110 * sx} -40 M${x} 560 l${100 * sx} -90 M${x + 30 * sx} 512 q${20 * sx} 14 ${40 * sx} 26 M${x + 50 * sx} 480 q${30 * sx} 26 ${60 * sx} 46" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.8"/>`;
      o += roundWin(k, 700, 420, 110) + roundWin(k, 2100, 420, 110);
      // the old mirror, the dressmaker's dummy, stacked boxes, the trunks
      o += `<g ${k.L()}><rect x="380" y="500" width="150" height="${k.wallBot - 520}" rx="70" fill="${k.c(WOOD)}"/><rect x="398" y="520" width="114" height="${k.wallBot - 560}" rx="56" fill="${k.n ? '#9AB0DE' : '#DCEFFA'}"/><path d="M420 560 l40 60 M430 620 l20 30" stroke="#FFFFFF" stroke-width="6"/></g>`;
      o += `<g ${k.L()}><path d="M1080 ${k.wallBot} l40 -60 h20 l40 60 M1140 ${k.wallBot - 60} V${k.wallBot - 120}" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="8"/><path d="M1090 ${k.wallBot - 120} Q1080 ${k.wallBot - 260} 1110 ${k.wallBot - 300} H1170 Q1200 ${k.wallBot - 260} 1190 ${k.wallBot - 120}Z" fill="#F4A6B8"/><rect x="1124" y="${k.wallBot - 320}" width="32" height="22" rx="8" fill="${k.c(WOOD_DARK)}"/></g>`;
      o += crate(k, 1300, k.wallBot, 180, 140) + crate(k, 1330, k.wallBot - 140, 130, 100, ['#E0C49A', '#7A6A80']) + crate(k, 1500, k.wallBot, 150, 110);
      o += chest(k, 1720, k.wallBot, 240, '#8E3F37') + chest(k, 1960, k.wallBot, 200, '#3F5C99');
      // the treasure map sticking out of the red trunk
      o += `<path d="M1800 ${k.wallBot - 136} l30 -70 l60 10 l-14 66Z" fill="#FFF4E0" ${k.L(2)}/><path d="M1820 ${k.wallBot - 180} q14 -10 28 2 M1856 ${k.wallBot - 170} l8 8 m0 -8 l-8 8" stroke="#D9453C" stroke-width="4" fill="none"/>`;
      // the little low door to Hemliga trappan, with a big keyhole
      o += door(k, 2560, 170, 560, WOOD_DARK, `<circle cx="2645" cy="700" r="10" fill="#3A3440"/><path d="M2640 706 l-6 24 h22 l-6 -24Z" fill="#3A3440"/>`);
      return o;
    },
    floorDecor: (k) => {
      // the old rocking horse, dappled grey with a red saddle
      const rx = 760, ry = k.wallBot + 90;
      return `<g ${k.L()}><path d="M${rx - 190} ${ry} Q${rx} ${ry + 56} ${rx + 190} ${ry}" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="14" stroke-linecap="round"/><path d="M${rx - 100} ${ry + 18} L${rx - 70} ${ry - 90} M${rx + 100} ${ry + 18} L${rx + 70} ${ry - 90}" stroke="${k.c(WOOD_DARK)}" stroke-width="11"/>` +
        `<path d="M${rx - 120} ${ry - 90} Q${rx - 130} ${ry - 165} ${rx - 36} ${ry - 165} H${rx + 64} Q${rx + 110} ${ry - 165} ${rx + 120} ${ry - 110} Q${rx + 110} ${ry - 82} ${rx + 82} ${ry - 82} H${rx - 92}Z" fill="#C9CDE0"/>` +
        `<path d="M${rx + 64} ${ry - 156} Q${rx + 84} ${ry - 256} ${rx + 148} ${ry - 256} Q${rx + 184} ${ry - 238} ${rx + 176} ${ry - 210} L${rx + 120} ${ry - 192} Q${rx + 110} ${ry - 156} ${rx + 110} ${ry - 130}Z" fill="#C9CDE0"/><rect x="${rx - 36}" y="${ry - 180}" width="74" height="22" rx="8" fill="#C8453C"/>` +
        [[-60, -130], [0, -110], [40, -140], [130, -220]].map(([dx, dy]) => `<circle cx="${rx + dx}" cy="${ry + dy}" r="9" fill="#9AA1C0" stroke="none"/>`).join('') +
        `<circle cx="${rx + 146}" cy="${ry - 234}" r="5" fill="#3A3440" stroke="none"/><path d="M${rx + 80} ${ry - 226} Q${rx + 62} ${ry - 190} ${rx + 56} ${ry - 160}" stroke="#6B6B7A" stroke-width="10" fill="none"/></g>` +
        `<g ${k.L(2.5)}><rect x="1150" y="${k.wallBot + 40}" width="60" height="60" rx="6" fill="#F2C14E"/><path d="M1220 ${k.wallBot + 100} l30 -50 l30 50Z" fill="#5FA8D6"/></g>`;
    },
    front: (k, _t, span) => chest(k, -40, 1150, 260, '#6B4A33') + crate(k, span - 220, 1150, 240, 170),
  });
}

// ---------------------------------------------------------------- Hemliga trappan (the secret stair)
// The narrow stair inside the walls, seen from the side at its foot: stone walls close round, the steep wooden
// stair climbing to the left up to the attic's little door, a candle in a niche, a rope for a handrail, and on the
// right the back of the bookcase in Familjerummet, with warm light through its cracks and a latch to open it.
function secretStair(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1, wall: ['#C9C3B8', '#5E5A7A'], stones: ['#B0AA9E', '#4E4A6A'], beam: ['#8A8278', '#3A3650'], vault: true,
    floor: ['#A89A86', '#4E465E'], board: ['#948670', '#40384E'], stoneFloor: true, magic: 1,
    glow: [[1640, 500, 300], [520, 400, 200]],
    wallDecor: (k, t) => {
      let o = '';
      // the stair: steep steps climbing from the floor on the right of centre up to the little door at the top left
      const steps = 11, x0 = 1260, y0 = k.wallBot, dx = 80, dy = 56;
      let d = `M${x0 + 40} ${y0}`;
      for (let i = 0; i < steps; i++) d += ` V${y0 - (i + 1) * dy} H${x0 - (i + 1) * dx + 40}`;
      d += ` V${y0}Z`;
      o += `<path d="${d}" fill="${k.c(WOOD)}" ${k.L()}/>`;
      for (let i = 0; i < steps; i++) o += `<rect x="${x0 - (i + 1) * dx + 30}" y="${y0 - (i + 1) * dy - 8}" width="${dx + 20}" height="16" rx="4" fill="${k.c(WOOD_DARK)}" ${k.L(2)}/>`;
      o += `<path d="M${x0 + 80} ${y0 - 200} L${x0 - steps * dx + 80} ${y0 - steps * dy - 200}" stroke="#C9A06A" stroke-width="10" stroke-linecap="round"/>` +
        [0, 4, 8].map((i) => `<path d="M${x0 + 80 - i * dx} ${y0 - 200 - i * dy} v-24" stroke="#5A4A52" stroke-width="6"/>`).join('');
      // the attic's little door at the top of the stair
      o += `<g ${k.L()}><path d="M240 ${y0 - steps * dy} V130 Q240 70 300 70 Q360 70 360 130 V${y0 - steps * dy}Z" fill="${k.c(WOOD_DARK)}"/><circle cx="340" cy="180" r="7" fill="#E0B44A"/></g>`;
      // a candle in a niche in the wall
      o += `<path d="M480 500 V420 Q520 380 560 420 V500Z" fill="${k.n ? '#2A2030' : '#8A8278'}" ${k.L()}/>` + candle(k, t, 520, 496, 1);
      // the back of the bookcase: planks, warm light through the cracks, the latch
      o += `<g ${k.L()}><rect x="1480" y="260" width="360" height="${k.wallBot - 260}" fill="${k.c(['#8A6A4E', '#4A3A4E'])}"/></g>`;
      for (let x = 1540; x < 1840; x += 60) o += `<path d="M${x} 262 V${k.wallBot - 2}" stroke="#F6C945" stroke-width="5" opacity="${k.n ? 0.9 : 0.7}"/>`;
      o += softGlow(1660, 560, 320, '#F6C945', k.n ? 0.45 : 0.25) + `<g ${k.L(2.5)}><rect x="1500" y="560" width="50" height="16" rx="5" fill="#B8913A"/><circle cx="1500" cy="568" r="12" fill="#E0B44A"/></g>`;
      return o;
    },
    front: (k, _t, span) => `<rect x="-200" y="-100" width="260" height="1300" fill="${k.c(['#B0AA9E', '#4E4A6A'])}" ${k.L(4)}/><rect x="${span - 60}" y="-100" width="260" height="1300" fill="${k.c(['#B0AA9E', '#4E4A6A'])}" ${k.L(4)}/>`,
  });
}

export const CASTLE_ROOMS: Background[] = [
  bootRoom(DAY, 'kapprummet', 'Kapprummet'), bootRoom(NIGHT, 'kapprummet-night', 'Kapprummet på kvällen'),
  study(DAY, 'arbetsrummet', 'Arbetsrummet'), study(NIGHT, 'arbetsrummet-night', 'Arbetsrummet på kvällen'),
  portraitGallery(DAY, 'portrattgalleriet', 'Porträttgalleriet'), portraitGallery(NIGHT, 'portrattgalleriet-night', 'Porträttgalleriet på kvällen'),
  pantry(DAY, 'skafferiet', 'Skafferiet'), pantry(NIGHT, 'skafferiet-night', 'Skafferiet på kvällen'),
  attic(DAY, 'vinden', 'Vinden'), attic(NIGHT, 'vinden-night', 'Vinden på kvällen'),
  secretStair(DAY, 'hemliga-trappan', 'Hemliga trappan'), secretStair(NIGHT, 'hemliga-trappan-night', 'Hemliga trappan på kvällen'),
];

// keep imports that later batches use
void castleFront; void stoneBlocks; void courtyardView; void hangLantern; void sack;
