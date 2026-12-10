// The castle's smaller rooms (docs/world-design.md §6), built with the room template in rooms.ts. Each faces one wall;
// the windows look out on the side of the castle the room is on (north: the hillside, west: the snowy land, east:
// the town and the clock tower, into the courtyard: the other wing), as on the level-5 floor plans.
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, castleFront, f, line, snowfall, type Pal } from './kit';
import { flame, townFar } from './places';
import {
  COLS, barrel, bottle, candle, chest, courtyardView, crate, door, hangLantern, hillView, jar, portrait, ragRug, room, sack, shelf, southView, stoneBlocks, table, townView, wallLantern, westView,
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

// ---------------------------------------------------------------- the upper floor (Övervåningen)
const bed = (k: Ctx, x0: number, x1: number, quilt: string, pillow = '#FFFFFF', head: string = k.c(WOOD_DARK), headH = 220) =>
  `<g ${k.L()}><path d="M${x0} ${k.wallBot} V${k.wallBot - headH} Q${(x0 + x1) / 2} ${k.wallBot - headH - 60} ${x1} ${k.wallBot - headH} V${k.wallBot}Z" fill="${head}"/>` +
  `<rect x="${x0 - 20}" y="${k.wallBot - 120}" width="${x1 - x0 + 40}" height="110" rx="16" fill="${quilt}"/><rect x="${x0 + 20}" y="${k.wallBot - 160}" width="${(x1 - x0) / 2 - 40}" height="50" rx="22" fill="${pillow}"/><rect x="${(x0 + x1) / 2 + 20}" y="${k.wallBot - 160}" width="${(x1 - x0) / 2 - 40}" height="50" rx="22" fill="${pillow}"/></g>`;
const flowerRow = (k: Ctx, x0: number, x1: number, y: number, step = 140) => {
  let o = '';
  for (let x = x0, i = 0; x < x1; x += step, i++) o += `<g stroke="none"><circle cx="${x}" cy="${y}" r="14" fill="${COLS[i % 3]}"/>${[0, 1, 2, 3, 4].map((a) => `<circle cx="${f(x + 26 * Math.cos(a * 1.257))}" cy="${f(y + 26 * Math.sin(a * 1.257))}" r="11" fill="${k.n ? '#C9CDE6' : '#FFF4E0'}"/>`).join('')}<path d="M${x + 40} ${y} q30 -20 60 0 q-30 20 -60 0Z" fill="#78C29A"/></g>`;
  return o;
};
const windowSeat = (k: Ctx, a: number, b: number, winBot: number, cols = ['#D9577A', '#96D4F4', '#F2C14E']) =>
  `<g ${k.L()}><rect x="${a - 20}" y="${winBot}" width="${b - a + 40}" height="${k.wallBot - winBot}" fill="${k.c(WOOD)}"/><rect x="${a - 30}" y="${winBot - 8}" width="${b - a + 60}" height="30" rx="8" fill="${k.c(WOOD_DARK)}"/>` +
  cols.map((c, i) => `<rect x="${a + i * ((b - a) / cols.length)}" y="${winBot - 58}" width="${(b - a) / cols.length - 10}" height="54" rx="22" fill="${c}"/>`).join('') + `</g>`;

// Kungens och drottningens rum: on the north side next to the girls' room; the big bed with an embroidered canopy,
// the window seat facing the hill, the queen's dressing table and the king's chest.
function parentsRoom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.2, wall: ['#E8EEF8', '#6A7098'], panel: { col: ['#C9D6EE', '#57608A'], h: 220 }, floor: FLOOR, board: BOARD,
    windows: [[1660, 1940]], winTop: 260, winBot: 580, view: hillView, glow: [[960, 420, 560]],
    wallDecor: (k, t) => {
      let o = flowerRow(k, -100, 2600, 150, 180);
      // the big bed with its embroidered canopy, the queen's blue and the king's gold
      o += `<g ${k.L()}><path d="M600 200 H1320 L1300 300 Q960 340 620 300Z" fill="#3B5FA8"/><path d="M600 200 Q560 500 620 ${k.wallBot - 60} M1320 200 Q1360 500 1300 ${k.wallBot - 60}" fill="none" stroke="#3B5FA8" stroke-width="40" stroke-linecap="round"/></g>` + flowerRow(k, 680, 1260, 262, 120);
      o += bed(k, 660, 1260, '#F4EBC8', '#FFFFFF', k.c(WOOD_DARK), 300) + `<path d="M660 ${k.wallBot - 110} H1260" stroke="#5FA8D6" stroke-width="10"/><path d="M920 ${k.wallBot - 480} l20 -30 l20 20 l20 -20 l20 30" fill="#F2C14E" ${k.L(2)}/>`;
      o += windowSeat(k, 1660, 1940, 580);
      // the queen's dressing table with a round mirror, the king's chest at the foot of the wall
      o += `<g ${k.L()}><rect x="200" y="640" width="300" height="20" rx="6" fill="${k.c(WOOD)}"/><path d="M220 660 V${k.wallBot} M480 660 V${k.wallBot}" stroke="${k.c(WOOD)}" stroke-width="14"/><ellipse cx="350" cy="520" rx="90" ry="110" fill="${k.c(WOOD)}"/><ellipse cx="350" cy="520" rx="72" ry="92" fill="${k.n ? '#9AB0DE' : '#DCEFFA'}"/><path d="M310 480 l30 50" stroke="#FFFFFF" stroke-width="6"/></g>` +
        bottle(k, 260, 640, '#F4A6B8', 0.6) + `<circle cx="440" cy="628" r="12" fill="#F2C14E" ${k.L(2)}/>` + chest(k, 2140, k.wallBot, 240, '#2F5A9E');
      o += candle(k, t, 560, 700, 1) + `<g ${k.L()}><rect x="520" y="700" width="80" height="${k.wallBot - 700}" fill="${k.c(WOOD)}"/></g>`;
      return o;
    },
    floorDecor: (k) => ragRug(k, 960, 980, 520, 80, ['#5FA8D6', '#F4EBC8', '#F2C14E']),
  });
}
// Gästrummet: on the north side; where Kristoffer sleeps on stormy nights: a simple bed with a patchwork quilt, his
// hat and scarf on a hook, his ice tongs by the door, a drawing of Sven pinned to the wall. The bed stands against the
// back wall with its head to the left, like the girls' beds: the headboard, mattress and pillow are on the wall, and
// the patchwork quilt and the footboard are furniture (objects) drawn over whoever lies in it (episode 4: Kristoffer
// in bed with a cold). The quilt reaches the floor, so someone standing behind it at depth 1 (a move off the bed,
// without `on`) looks like sitting up in bed. In the script: { "character": "kristoffer", "x": 0.3, "depth": 1, "on": "gastsangen" } with a
// held lieDown toward left.
export const GUEST_BED = { x0: 300, x1: 900 };
function guestRoom(p: Pal, id: string, name: string): Background {
  const { x0, x1 } = GUEST_BED;
  return room(p, id, name, {
    width: 1.1, wall: ['#F2E8D6', '#746A8E'], panel: { col: WOOD, h: 200 }, floor: FLOOR, board: BOARD,
    windows: [[1260, 1520]], winTop: 260, winBot: 580, view: hillView, glow: [[900, 400, 500]],
    wallDecor: (k, t) => {
      const top = k.floorY - 180;
      // the bed's back half: headboard, mattress, side rail and pillow
      let o = `<g ${k.L()}><rect x="${x0}" y="${top - 70}" width="34" height="${k.floorY - top + 70}" rx="14" fill="${k.c(WOOD_DARK)}"/>` +
        `<rect x="${x0 + 20}" y="${top + 20}" width="${x1 - x0 - 40}" height="44" rx="10" fill="#FFF9EF"/>` +
        `<rect x="${x0 + 26}" y="${top + 58}" width="${x1 - x0 - 50}" height="50" rx="8" fill="${k.c(WOOD)}"/>` +
        `<ellipse cx="${x0 + 92}" cy="${top + 4}" rx="56" ry="22" fill="#FFFFFF"/></g>`;
      // a drawing of Sven, pinned up
      o += `<g ${k.L(2.5)}><rect x="500" y="330" width="200" height="160" fill="#FFF9EF" transform="rotate(-3 600 410)"/><path d="M550 460 q10 -60 70 -60 q40 0 40 40 q0 20 -30 20 l-40 0" fill="none" stroke="#A8714A" stroke-width="8"/><path d="M590 400 l-14 -30 M620 398 l10 -32" stroke="#A8714A" stroke-width="6"/><circle cx="636" cy="430" r="5" fill="#3A3440"/></g><circle cx="600" cy="334" r="7" fill="#D9453C" ${k.L(2)}/>`;
      // Kristoffer's hat and scarf on a hook, his ice tongs leaning by the door
      o += `<circle cx="1760" cy="420" r="8" fill="#5A4A52" ${k.L(2)}/><path d="M1710 450 Q1760 380 1810 450Z" fill="#5A6E3E" ${k.L(2.5)}/><path d="M1736 450 v160 h24 v-150 M1770 450 v120 h24 v-120" fill="#3F8F9A" ${k.L(2.5)}/>` +
        door(k, 1900, 220, 380, WOOD) + `<path d="M1860 ${k.wallBot} L1820 560 M1820 560 q-40 30 -20 80 M1820 560 q40 30 20 80" fill="none" stroke="#5A5E7A" stroke-width="10" stroke-linecap="round"/>`;
      o += `<g ${k.L()}><rect x="980" y="640" width="160" height="${k.wallBot - 640}" fill="${k.c(WOOD)}"/></g>` + candle(k, t, 1060, 640, 1);
      return o;
    },
    floorDecor: (k) => ragRug(k, 600, 990, 360, 60, ['#C8704F', '#F2C14E', '#78C29A']) + `<path d="M1240 ${k.wallBot + 60} q30 -40 60 0 M1310 ${k.wallBot + 70} q30 -40 60 0" fill="#6B4A33" ${k.L(2.5)}/>`,
    objects: (k) => {
      const top = k.floorY - 180;
      const patches = ['#C8704F', '#F2C14E', '#78C29A', '#5FA8D6', '#D9577A'];
      return [{
        z: 0.97,
        depth: 0.92,
        draw: () => {
          // the puffy patchwork quilt (room underneath for someone lying in bed) and the footboard
          let b = `<defs><clipPath id="gastsang-quilt"><path d="M${x0 + 150} ${top + 14} C${x0 + 150} ${top - 60} ${x0 + 260} ${top - 80} ${x0 + 340} ${top - 70} C${x1 - 200} ${top - 84} ${x1 - 80} ${top - 50} ${x1 - 34} ${top + 10} L${x1 - 30} ${k.floorY + 8} Q${(x0 + x1) / 2 + 60} ${k.floorY + 14} ${x0 + 150} ${k.floorY + 8}Z"/></clipPath></defs>`;
          b += `<g clip-path="url(#gastsang-quilt)" stroke="none">`;
          for (let i = 0; i < 8; i++) for (let r = 0; r < 4; r++) b += `<rect x="${x0 + 150 + i * 60}" y="${top - 90 + r * 60}" width="60" height="60" fill="${patches[(i + r * 2) % patches.length]}"/>`;
          b += `</g><path d="M${x0 + 150} ${top + 14} C${x0 + 150} ${top - 60} ${x0 + 260} ${top - 80} ${x0 + 340} ${top - 70} C${x1 - 200} ${top - 84} ${x1 - 80} ${top - 50} ${x1 - 34} ${top + 10} L${x1 - 30} ${k.floorY + 8} Q${(x0 + x1) / 2 + 60} ${k.floorY + 14} ${x0 + 150} ${k.floorY + 8}Z" fill="none" ${k.L()}/>`;
          b += `<path d="M${x0 + 150} ${top + 14} Q${x0 + 140} ${top - 30} ${x0 + 170} ${top - 56}" fill="none" stroke="#FFF9EF" stroke-width="10" stroke-linecap="round"/>`;
          b += `<rect x="${x1 - 30}" y="${top - 10}" width="30" height="${k.floorY - top + 10}" rx="12" fill="${k.c(WOOD_DARK)}" ${k.L()}/>`;
          return b;
        },
      }];
    },
    surfaces: { gastsangen: { x0: x0 + 40, x1: x1 - 40, y: 868 - 180 + 22 } },
  });
}
// Långa korridoren: the upper corridor facing its north wall: every bedroom's door with its own sign (the girls'
// snowflake and heart, the king and queen's crown, the guest room's star, Biblioteket's book), and the long
// striped rug for sliding in socks. 2.4 screens wide.
function longCorridor(p: Pal, id: string, name: string): Background {
  const signs = [
    `<path d="M-14 0 h28 M-7 -12 l14 24 M-7 12 l14 -24" stroke="#5FA8D6" stroke-width="5" stroke-linecap="round"/><path d="M24 4 c-6 -10 -20 -4 -12 6 l12 10 l12 -10 c8 -10 -6 -16 -12 -6Z" fill="#D9577A"/>`,
    `<path d="M-22 10 L-22 -10 L-11 0 L0 -16 L11 0 L22 -10 L22 10Z" fill="#F2C14E"/>`,
    `<path d="M0 -18 l6 12 l13 2 l-9 9 l2 13 l-12 -6 l-12 6 l2 -13 l-9 -9 l13 -2Z" fill="#F2C14E"/>`,
    `<rect x="-22" y="-14" width="20" height="28" rx="2" fill="#5FA8D6"/><rect x="2" y="-14" width="20" height="28" rx="2" fill="#D9577A"/>`,
  ];
  return room(p, id, name, {
    width: 2.4, wall: ['#EAF0F6', '#6E7398'], panel: { col: ['#B9C8E2', '#57608A'], h: 220 }, floor: FLOOR, board: BOARD,
    glow: Array.from({ length: 6 }, (_, i) => [300 + i * 800, 400, 420] as [number, number, number]),
    wallDecor: (k, _t, span) => {
      let o = flowerRow(k, -100, span + 100, 150, 220);
      for (let i = 0, x = 200; x < span - 100; x += 760, i++) {
        o += door(k, x, 220, 380, WOOD) + `<g transform="translate(${x + 110} 340)" ${k.L(2)}><rect x="-40" y="-26" width="80" height="52" rx="10" fill="#FFF9EF"/>${signs[i % signs.length]}</g>`;
        o += wallLantern(k, x + 480, 420) + `<path d="M${x + 560} ${k.wallBot - 220} v-180 h140 v180" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="0"/>`;
      }
      return o;
    },
    floorDecor: (k, _t, span) => {
      let o = `<rect x="-200" y="${k.wallBot + 60}" width="${span + 400}" height="170" fill="#FFF4E0" ${k.L()}/>`;
      for (let y = k.wallBot + 74, i = 0; y < k.wallBot + 220; y += 30, i++) o += `<rect x="-200" y="${y}" width="${span + 400}" height="16" fill="${['#D9577A', '#5FA8D6', '#F2C14E', '#78C29A', '#B9A2D8'][i % 5]}" stroke="none"/>`;
      return o + `<g ${k.L(2.5)}><path d="M800 ${k.wallBot + 120} q20 -20 50 -6 l30 14 q10 10 -6 16 h-70Z" fill="#F4A6B8"/></g>`;
    },
  });
}
// Trapphallen: the landing at the top of the grand staircase (the gallery seen from Entréhallen below), facing its
// north wall: the same two banners as seen from the hall (the crown and the snowflake), the raspberry runner coming
// up from the stair behind the camera, and the narrower stair on up to the attic on the right.
function stairLanding(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.1, wall: CREAM, floor: FLOOR, board: BOARD, glow: [[960, 420, 600]],
    wallDecor: (k, t) => {
      let o = '';
      // the two banners
      o += `<g ${k.L()}><path d="M640 220 h160 v300 l-80 -40 l-80 40Z" fill="#C2456E"/><path d="M1120 220 h160 v300 l-80 -40 l-80 40Z" fill="#7FB8E8"/><path d="M620 214 H820 M1100 214 H1300" stroke="#C9A35A" stroke-width="12" stroke-linecap="round"/>` +
        `<path d="M680 360 L680 320 L700 340 L720 300 L740 340 L760 320 L760 360Z" fill="#F2C14E"/></g><path d="M1200 300 v120 M1150 330 l100 60 M1150 390 l100 -60" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>`;
      // the narrower stair up to the attic, on the right wall
      for (let i = 0; i < 8; i++) o += `<rect x="${1560 + i * 50}" y="${k.wallBot - (i + 1) * 60}" width="${300 - i * 50}" height="60" fill="${k.c(i % 2 ? WOOD : ['#C99A6B', '#6E5A70'])}" ${k.L(2.5)}/>`;
      o += `<path d="M1560 ${k.wallBot - 160} L1960 ${k.wallBot - 640}" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/><rect x="1920" y="80" width="120" height="${k.wallBot - 560}" fill="${k.n ? '#2A2030' : '#5A4A52'}" ${k.L()}/>`;
      return o;
    },
    floorDecor: (k) => `<path d="M820 ${k.wallBot} H1100 L1180 1300 H740Z" fill="#C2456E" ${k.L()}/><path d="M840 ${k.wallBot + 10} L770 1300 M1080 ${k.wallBot + 10} L1150 1300" stroke="#F2C14E" stroke-width="8"/>` + ragRug(k, 400, 1000, 200, 40, ['#5FA8D6', '#FFF4E0']),
  });
}
// Balsalen: in the middle block upstairs, facing south: the tall windows and the doors out to the balcony over the
// courtyard, the great chandelier, the polished floor, painted Nordic patterns, and a little musicians' corner.
function ballroom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.6, wall: ['#F6EEE0', '#7A709A'], panel: { col: ['#D9E6F2', '#5E6690'], h: 200 }, floor: ['#D8A878', '#6A5878'], board: ['#C8986A', '#5A4A6A'],
    windows: [[300, 560], [900, 1160], [1940, 2200], [2540, 2800]], winTop: 200, winBot: 640, view: southView,
    glow: [[1550, 300, 800]],
    wallDecor: (k, t) => {
      let o = flowerRow(k, -100, 3300, 130, 160);
      for (const x of [730, 2370]) o += `<g transform="translate(${x} 520)">${flowerRow(k, -60, 80, 0, 120)}</g><path d="M${x} 380 q-60 80 0 160 q60 -80 0 -160Z" fill="#78C29A" ${k.L(2)}/>`;
      // the balcony doors in the middle: glass doors standing open onto the balcony
      o += `<g ${k.L()}><rect x="1360" y="260" width="380" height="${k.wallBot - 260}" fill="${k.n ? '#2A3A7C' : '#CDEBFA'}"/><rect x="1360" y="${k.wallBot - 320}" width="380" height="60" fill="${k.p.water[0]}"/>` + [1400, 1480, 1560, 1640, 1710].map((x, i) => townFar(k.p, x, k.wallBot - 240, 0.3, i)).join('') + `<rect x="1360" y="${k.wallBot - 240}" width="380" height="240" fill="${k.p.snow}"/><path d="M1360 ${k.wallBot - 200} H1740" stroke="${k.c(['#E8E2D4', '#9AA1C8'])}" stroke-width="12"/>` +
        Array.from({ length: 7 }, (_, i) => `<path d="M${1380 + i * 56} ${k.wallBot - 200} v80" stroke="${k.c(['#E8E2D4', '#9AA1C8'])}" stroke-width="8"/>`).join('') +
        `<path d="M1360 260 L1280 300 V${k.wallBot} L1360 ${k.wallBot}Z M1740 260 L1820 300 V${k.wallBot} L1740 ${k.wallBot}Z" fill="${k.c(['#E8F6FF', '#8C97C8'])}"/><rect x="1360" y="260" width="380" height="${k.wallBot - 260}" fill="none"/></g>`;
      // the great chandelier
      o += `<g ${k.L()}><path d="M1550 -100 V180" stroke="#C9A35A" stroke-width="6"/><ellipse cx="1550" cy="200" rx="300" ry="44" fill="#E0B44A"/><ellipse cx="1550" cy="250" rx="180" ry="30" fill="#E0B44A"/></g>` +
        [-260, -150, -50, 50, 150, 260].map((dx) => candle(k, t, 1550 + dx, 196, 1)).join('') + [-90, 0, 90].map((dx) => candle(k, t, 1550 + dx, 246, 0.9)).join('');
      // the musicians' corner: a harp and a stool
      o += `<g ${k.L()}><path d="M2980 ${k.wallBot} L2980 420 Q3080 400 3120 520 L3080 ${k.wallBot}Z" fill="none" stroke="#C9A35A" stroke-width="14"/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${2996 + i * 18} ${440 + i * 10} V${k.wallBot - 10}" stroke="#FFF4E0" stroke-width="3"/>`).join('') + `</g>`;
      return o;
    },
    floorDecor: (k, _t, span) => `<path d="M-200 ${k.wallBot + 90} H${span + 200} M-200 ${k.wallBot + 220} H${span + 200}" stroke="#FFFFFF" stroke-width="10" opacity="0.35"/>` + `<ellipse cx="1550" cy="${k.wallBot + 160}" rx="420" ry="60" fill="#FFF4C8" opacity="${k.n ? 0.25 : 0.2}" stroke="none"/>`,
  });
}
// Balkongen: the royal balcony over the courtyard, looking south: the courtyard below with townspeople waving and
// bunting, the courtyard wall and the gatehouse, the town's roofs and the fjord; the stone balustrade behind the
// characters, and the open glass doors of Balsalen framing the picture.
function balcony(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.5,
    layers: [
      { depth: 0.2, draw: (t, span) => southView(p, t, span) },
      // the courtyard below: people waving, bunting from the wall
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = '';
          for (let x = 160, i = 0; x < span; x += 110, i++) {
            const y = 690 + (i % 3) * 14, c = COLS[i % COLS.length], wave = 14 * Math.sin(t * 2 + i);
            o += `<g ${line(p, 2.5)}><path d="M${x - 22} ${y + 60} Q${x} ${y} ${x + 22} ${y + 60}Z" fill="${c}"/><circle cx="${x}" cy="${y - 6}" r="16" fill="#FDE7D6"/><path d="M${x + 14} ${y + 20} l${f(18 + wave * 0.3)} ${f(-30 - wave)}" stroke="#FDE7D6" stroke-width="7" stroke-linecap="round"/></g>`;
          }
          o += `<path d="M-200 560 Q${span * 0.25} 640 ${span * 0.5} 560 Q${span * 0.75} 640 ${span + 200} 560" fill="none" stroke="#5A4A52" stroke-width="3"/>`;
          for (let i = 0; i < 24; i++) { const u = i / 23, x = -200 + u * (span + 400), y = 560 + 60 * Math.abs(Math.sin(u * 2 * Math.PI)); o += `<path d="M${f(x - 16)} ${f(y)} l16 30 l16 -30Z" fill="${COLS[i % 4]}" ${line(p, 2)}/>`; }
          return o;
        },
      },
      // the balustrade behind the characters
      {
        depth: 0.95,
        draw: (_t, span) => {
          const c = n ? '#AEB4D6' : '#F1EEE6';
          let o = `<rect x="-200" y="760" width="${span + 400}" height="40" rx="10" fill="${c}" ${line(p)}/><path d="M-200 764 H${span + 200}" stroke="${p.snow}" stroke-width="12"/>`;
          for (let x = -180; x < span + 200; x += 70) o += `<path d="M${x} 800 Q${x - 18} 840 ${x} 880 Q${x + 18} 840 ${x} 800Z" fill="${c}" ${line(p, 2.5)}/>`;
          return o + `<rect x="-200" y="880" width="${span + 400}" height="30" fill="${c}" ${line(p)}/><path d="M-200 884 H${span + 200}" stroke="#C2456E" stroke-width="0"/>` +
            `<g ${line(p)}><path d="M1140 760 h80 v-120 l-40 -40 l-40 40Z" fill="#C2456E"/><path d="M1180 600 v-40" stroke="#C9A35A" stroke-width="6"/></g>`;
        },
      },
      { depth: 1, draw: (t, span) => `<rect x="-200" y="900" width="${span + 400}" height="400" fill="${n ? '#9AA1C8' : '#E8E2D4'}" ${line(p)}/>` + snowfall(t, span, n ? 14 : 22, 0.8) },
      // the open glass doors of Balsalen framing the picture
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) => {
          const fr = n ? '#6E7398' : '#F1EEE6';
          return `<path d="M-200 -200 H180 L120 1300 H-200Z M${span + 200} -200 H${span - 180} L${span - 120} 1300 H${span + 200}Z" fill="${fr}" ${line(p, 4)}/><path d="M-200 -200 H${span + 200} V40 H-200Z" fill="${fr}" ${line(p, 4)}/>` +
            `<path d="M60 40 Q${span / 2} 140 ${span - 60} 40" fill="#C2456E" ${line(p, 4)}/>`;
        },
      },
    ],
  };
}
// Badrummet: on the west side: the big tub on lion feet with bubbles and rubber ducks, the tiled stove with towels
// warming on its rail, a washstand with a jug, the window to the west.
function bathroom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.1, wall: ['#E2F2F4', '#647AA0'], panel: { col: ['#FFFFFF', '#8C97C8'], h: 300 }, floor: ['#D8E2EC', '#5E6A8E'], board: ['#B9C8DA', '#4E5A7E'], stoneFloor: true,
    windows: [[1360, 1620]], winTop: 240, winBot: 540, view: westView, glow: [[700, 500, 520]],
    wallDecor: (k, t) => {
      let o = '';
      for (let x = -180; x < 2400; x += 50) o += `<path d="M${x} ${k.wallBot - 300} V${k.wallBot}" stroke="${k.c(['#D8EAF0', '#7A86AA'])}" stroke-width="3"/>`;
      for (let y = k.wallBot - 250; y < k.wallBot; y += 50) o += `<path d="M-200 ${y} H2400" stroke="${k.c(['#D8EAF0', '#7A86AA'])}" stroke-width="3"/>`;
      // the tiled stove with towels warming on its rail
      o += `<g ${k.L()}><rect x="160" y="280" width="260" height="${k.wallBot - 280}" rx="20" fill="${k.c(['#FFFFFF', '#B9BFDC'])}"/><rect x="140" y="250" width="300" height="40" rx="10" fill="${k.c(['#FFFFFF', '#B9BFDC'])}"/></g>`;
      for (let y = 320; y < k.wallBot - 30; y += 60) for (let x = 180; x < 400; x += 60) o += `<rect x="${x}" y="${y}" width="50" height="50" rx="6" fill="none" stroke="#5FA8D6" stroke-width="3"/><circle cx="${x + 25}" cy="${y + 25}" r="8" fill="none" stroke="#5FA8D6" stroke-width="3"/>`;
      o += `<path d="M140 520 H440" stroke="#C9A35A" stroke-width="8"/><g ${k.L(2.5)}><path d="M170 520 h90 v130 h-90Z" fill="#F4A6B8"/><path d="M300 520 h100 v110 h-100Z" fill="#96D4F4"/></g>`;
      // the washstand with a jug and the mirror
      o += `<g ${k.L()}><rect x="1880" y="620" width="260" height="${k.wallBot - 620}" fill="${k.c(WOOD)}"/><ellipse cx="2010" cy="620" rx="110" ry="24" fill="#FFFFFF"/><path d="M1980 610 q-30 -80 20 -90 q40 0 30 90Z" fill="#96D4F4"/>` +
        `<ellipse cx="2010" cy="420" rx="80" ry="100" fill="${k.c(WOOD)}"/><ellipse cx="2010" cy="420" rx="62" ry="82" fill="${k.n ? '#9AB0DE' : '#DCEFFA'}"/></g>`;
      return o;
    },
    floorDecor: (k) => {
      // the big tub on lion feet, bubbles and rubber ducks
      const x = 900, y = k.wallBot + 60;
      let o = `<g ${k.L()}><path d="M${x - 360} ${y - 200} H${x + 360} Q${x + 340} ${y - 10} ${x + 200} ${y} H${x - 200} Q${x - 340} ${y - 10} ${x - 360} ${y - 200}Z" fill="#FFFFFF"/><rect x="${x - 380}" y="${y - 220}" width="760" height="30" rx="14" fill="#FFFFFF"/>` +
        [-220, 220].map((dx) => `<path d="M${x + dx - 30} ${y} q0 40 -20 50 h60 q-20 -10 -20 -50Z" fill="#E0B44A"/>`).join('') + `<path d="M${x + 340} ${y - 220} V${y - 330} q0 -30 -40 -30" fill="none" stroke="#C9A35A" stroke-width="12"/></g>`;
      for (let i = 0; i < 9; i++) o += `<circle cx="${x - 300 + i * 75}" cy="${y - 230 - (i % 3) * 20}" r="${26 + (i % 2) * 10}" fill="#FFFFFF" ${k.L(2)}/>`;
      for (const [dx, c] of [[-120, '#F6C945'], [60, '#F6C945'], [200, '#F4A6B8']] as const) o += `<g ${k.L(2.5)}><path d="M${x + dx - 30} ${y - 250} q0 -24 26 -24 q4 -26 24 -26 q20 0 20 22 q0 10 -8 14 l-4 14Z" fill="${c}"/><path d="M${x + dx + 40} ${y - 290} l16 4 l-16 6Z" fill="#EE9B3A"/></g>`;
      return o + ragRug(k, 1660, y + 40, 200, 50, ['#96D4F4', '#FFFFFF']);
    },
  });
}
// Pysselrummet: on the courtyard side of the west wing, facing east: a long craft table with paper, glue, paint and
// glitter, paper snowflakes in the windows, a garland of paper crowns, a drying line of paintings, jars of brushes.
export const CRAFT_TABLE = { x0: 560, x1: 1500, top: 800, z: 0.4 };
const paperFlake = (x: number, y: number, r: number) => `<path d="M${x} ${y - r} V${y + r} M${f(x - r * 0.87)} ${y - r / 2} L${f(x + r * 0.87)} ${y + r / 2} M${f(x - r * 0.87)} ${y + r / 2} L${f(x + r * 0.87)} ${y - r / 2}" stroke="#FFFFFF" stroke-width="${f(r / 5)}" stroke-linecap="round"/>`;
function craftRoom(p: Pal, id: string, name: string): Background {
  const T = CRAFT_TABLE;
  return room(p, id, name, {
    width: 1.2, wall: ['#FFF0E0', '#7A6E96'], panel: { col: ['#F4C6D4', '#6E5A80'], h: 200 }, floor: FLOOR, board: BOARD,
    windows: [[200, 460], [1700, 1960]], view: courtyardView('left', false), glow: [[1000, 420, 560]],
    objects: (k) => [
      table(k, T.x0, T.x1, T.top, T.z, ['#F2C14E', '#9A8450'], () =>
        `<g ${k.L(2)}><rect x="${T.x0 + 60}" y="${T.top - 6}" width="180" height="10" fill="#FFFFFF" transform="rotate(-6 ${T.x0 + 150} ${T.top})"/><path d="M${T.x0 + 300} ${T.top} l30 -40 l30 40Z" fill="#F2C14E"/>` +
        `<path d="M${T.x0 + 430} ${T.top - 2} L${T.x0 + 440} ${T.top - 30} L${T.x0 + 460} ${T.top - 14} L${T.x0 + 480} ${T.top - 36} L${T.x0 + 500} ${T.top - 14} L${T.x0 + 520} ${T.top - 30} L${T.x0 + 530} ${T.top - 2}Z" fill="#F6C945"/>` +
        [0, 1, 2, 3].map((i) => `<circle cx="${T.x0 + 640 + i * 40}" cy="${T.top - 10}" r="14" fill="${COLS[i]}"/>`).join('') + `<rect x="${T.x1 - 130}" y="${T.top - 50}" width="40" height="50" rx="8" fill="#FFFFFF"/><path d="M${T.x1 - 116} ${T.top - 50} l-10 -40 M${T.x1 - 104} ${T.top - 50} l6 -44" stroke="${k.c(WOOD_DARK)}" stroke-width="5"/></g>` +
        Array.from({ length: 14 }, (_, i) => `<circle cx="${T.x0 + 200 + ((i * 53) % 500)}" cy="${T.top - 4 - (i % 3) * 3}" r="3" fill="${COLS[i % 5]}" stroke="none"/>`).join('')),
    ],
    wallDecor: (k) => {
      let o = paperFlake(300, 360, 40) + paperFlake(380, 480, 28) + paperFlake(1800, 380, 44) + paperFlake(1880, 500, 30);
      // a garland of paper crowns, and a line of drying paintings with pegs
      o += `<path d="M520 200 Q1000 280 1560 200" fill="none" stroke="#5A4A52" stroke-width="3"/>` + [600, 760, 920, 1080, 1240, 1400].map((x, i) => `<path d="M${x - 30} ${232 + 20 * Math.sin(((x - 520) / 1040) * Math.PI)} l0 -40 l15 15 l15 -22 l15 22 l15 -15 l0 40Z" fill="${COLS[i % 5]}" ${k.L(2)}/>`).join('');
      o += `<path d="M560 420 H1520" stroke="#8A7A6A" stroke-width="3"/>` + [[640, '#5FA8D6'], [880, '#78C29A'], [1120, '#F4A6B8'], [1360, '#F2C14E']].map(([x, c]) =>
        `<g ${k.L(2.5)}><rect x="${(x as number) - 80}" y="430" width="160" height="120" fill="#FFF9EF"/><circle cx="${(x as number) - 20}" cy="480" r="24" fill="${c}"/><path d="M${(x as number) - 60} 530 q40 -40 80 0 q20 -20 40 0" fill="none" stroke="${c}" stroke-width="6"/><rect x="${(x as number) - 6}" y="414" width="12" height="26" fill="${k.c(WOOD)}"/></g>`).join('');
      // shelves of paper, paint pots and jars of brushes
      o += shelf(k, 2080, 2340, 480) + shelf(k, 2080, 2340, 660) + [2120, 2180, 2240, 2300].map((x, i) => `<rect x="${x - 24}" y="412" width="48" height="68" rx="4" fill="${COLS[i + 1]}" ${k.L(2)}/>`).join('') + [2130, 2210, 2290].map((x, i) => jar(k, x, 660, COLS[i + 2])).join('');
      return o;
    },
    floorDecor: (k) => `<g ${k.L(2)}>` + [[300, 1000], [1700, 960], [1900, 1060]].map(([x, y]) => `<path d="M${x} ${y} l20 -6 l6 20 l-22 4Z" fill="#FFFFFF"/>`).join('') + `</g>`,
  });
}
// Musikrummet: on the courtyard side of the east wing, facing west: the piano with music on its stand, the harp,
// the fiddle on the wall, a drum and a little triangle for Olof, and a music stand.
function musicRoom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.2, wall: ['#F2EAF8', '#70689A'], panel: { col: ['#B9A2D8', '#5A4E80'], h: 220 }, floor: FLOOR, board: BOARD,
    windows: [[1500, 1760]], view: courtyardView('right', true), glow: [[900, 420, 600]],
    wallDecor: (k, t) => {
      let o = '';
      // the piano against the wall
      o += `<g ${k.L()}><rect x="300" y="460" width="560" height="${k.wallBot - 460}" rx="10" fill="#3A3440"/><rect x="280" y="440" width="600" height="30" rx="8" fill="#4A4250"/><rect x="320" y="620" width="520" height="50" fill="#FFFFFF"/>` +
        Array.from({ length: 13 }, (_, i) => `<path d="M${340 + i * 40} 620 V670" stroke="#9AA3B8" stroke-width="2"/>`).join('') + Array.from({ length: 12 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? '' : `<rect x="${352 + i * 40}" y="620" width="18" height="30" fill="#3A3440" stroke="none"/>`)).join('') +
        `<rect x="460" y="500" width="240" height="110" fill="#FFF9EF"/></g><path d="M480 540 h200 M480 570 h200" stroke="#9AA3B8" stroke-width="3"/>` + [520, 580, 640].map((x) => `<circle cx="${x}" cy="${548 + (x % 3) * 6}" r="7" fill="#3A3440"/>`).join('') + candle(k, t, 330, 440, 1) + candle(k, t, 830, 440, 1);
      // the harp, the fiddle on the wall
      o += `<g ${k.L()}><path d="M1040 ${k.wallBot} L1040 380 Q1180 340 1240 520 L1180 ${k.wallBot}Z" fill="none" stroke="#C9A35A" stroke-width="16"/>` + Array.from({ length: 6 }, (_, i) => `<path d="M${1060 + i * 22} ${400 + i * 14} V${k.wallBot - 10}" stroke="#FFF4E0" stroke-width="3"/>`).join('') + `</g>`;
      o += `<g ${k.L()} transform="rotate(-20 1960 420)"><path d="M1960 330 q-40 0 -40 50 q0 20 14 30 q-14 10 -14 30 q0 50 40 50 q40 0 40 -50 q0 -20 -14 -30 q14 -10 14 -30 q0 -50 -40 -50Z" fill="#C8704F"/><rect x="1952" y="230" width="16" height="110" fill="#5A3A28"/><path d="M1940 520 L2090 300" stroke="#8A7A6A" stroke-width="5"/></g>`;
      // music stand, a drum and Olof's triangle
      o += `<g ${k.L()}><path d="M1380 ${k.wallBot} l40 -30 l40 30 M1420 ${k.wallBot - 30} V560" fill="none" stroke="#5A4A52" stroke-width="6"/><rect x="1350" y="490" width="140" height="80" rx="6" fill="#5A4A52"/><rect x="1362" y="500" width="116" height="60" fill="#FFF9EF"/></g>` +
        `<g ${k.L()}><rect x="2080" y="${k.wallBot - 120}" width="180" height="120" rx="10" fill="#D9577A"/><ellipse cx="2170" cy="${k.wallBot - 120}" rx="90" ry="22" fill="#FFF4E0"/><path d="M2080 ${k.wallBot - 100} l60 80 l60 -80 l60 80" fill="none" stroke="#F2C14E" stroke-width="6"/></g>` +
        `<path d="M2300 600 l40 -70 l40 70Z" fill="none" stroke="#C9A35A" stroke-width="8" stroke-linejoin="round"/><path d="M2340 530 v-60" stroke="#5A4A52" stroke-width="3"/>`;
      return o;
    },
    floorDecor: (k) => ragRug(k, 960, 1000, 500, 80, ['#B9A2D8', '#F4A6B8', '#FFF4E0']) + `<g ${k.L()}><rect x="480" y="${k.wallBot + 20}" width="200" height="30" rx="10" fill="#7B4A8E"/><path d="M500 ${k.wallBot + 50} V${k.wallBot + 110} M660 ${k.wallBot + 50} V${k.wallBot + 110}" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/></g>`,
  });
}
// Sagorummet: on the outer side of the east wing, facing east over the town (the clock tower through its window):
// the reading tent full of cushions, a shelf of fairy-tale books, a lamp, and stars hanging from the ceiling.
function storyRoom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.1, wall: ['#E8E4F6', '#5E5A8A'], panel: { col: ['#B9C8E2', '#4E5A80'], h: 200 }, floor: FLOOR, board: BOARD,
    windows: [[1360, 1640]], view: townView, glow: [[700, 520, 520]],
    wallDecor: (k, t) => {
      let o = '';
      for (const [x, y] of [[300, 200], [600, 160], [900, 220], [1200, 170], [1800, 200]]) o += `<path d="M${x} 100 V${y}" stroke="#8A7A6A" stroke-width="2"/><path d="M${x} ${y} l8 16 l18 2 l-13 12 l4 18 l-17 -9 l-17 9 l4 -18 l-13 -12 l18 -2Z" fill="#F2C14E" ${k.L(2)}/>`;
      // the reading tent: striped fabric, the front tied back, cushions and a lantern inside
      o += `<g ${k.L()}><path d="M300 ${k.wallBot} L700 260 L1100 ${k.wallBot}Z" fill="#F4A6B8"/>` + [0, 1, 2].map((i) => `<path d="M700 260 L${420 + i * 160} ${k.wallBot}" stroke="#FFFFFF" stroke-width="22" stroke-opacity="0.6"/>`).join('') +
        `<path d="M700 330 L520 ${k.wallBot} H880Z" fill="${k.n ? '#3A2E4E' : '#7A5A8A'}"/><path d="M700 330 Q600 520 520 ${k.wallBot} M700 330 Q800 520 880 ${k.wallBot}" fill="none" stroke="#D9577A" stroke-width="16"/>` +
        `<rect x="560" y="${k.wallBot - 70}" width="120" height="70" rx="28" fill="#F2C14E"/><rect x="700" y="${k.wallBot - 60}" width="130" height="60" rx="26" fill="#96D4F4"/><path d="M700 260 l0 -40" stroke="#5A4A52" stroke-width="4"/><path d="M700 220 l40 14 l-40 14Z" fill="#78C29A"/></g>` +
        (k.n ? softGlow(700, k.wallBot - 160, 200, '#F6C945', 0.55) : '') + `<rect x="680" y="${k.wallBot - 180}" width="40" height="50" rx="8" fill="${k.n ? '#F6C945' : '#FFF4E0'}" ${k.L(2.5)}/>`;
      // the shelf of fairy-tale books
      o += `<g ${k.L()}><rect x="1760" y="360" width="400" height="${k.wallBot - 360}" fill="${k.c(WOOD)}"/></g>`;
      for (const y of [500, 660, 820]) { o += shelf(k, 1750, 2170, y); for (let x = 1780, i = 0; x < 2140; x += 40, i++) o += `<rect x="${x}" y="${y - 110 + (i % 2) * 14}" width="34" height="${110 - (i % 2) * 14}" rx="4" fill="${COLS[(i + y) % COLS.length]}" ${k.L(2)}/>`; }
      o += `<g ${k.L()}><path d="M1240 ${k.wallBot} V560" stroke="#5A4A52" stroke-width="8"/><path d="M1180 560 L1210 480 H1270 L1300 560Z" fill="#F4A6B8"/></g>` + (k.n ? softGlow(1240, 540, 140, '#F6C945', 0.6) : '');
      return o;
    },
    floorDecor: (k) => ragRug(k, 700, 990, 480, 80, ['#B9A2D8', '#FFF4E0', '#F4A6B8']) + `<g ${k.L(2.5)}><rect x="1000" y="1000" width="150" height="20" rx="4" fill="#5FA8D6" transform="rotate(-8 1075 1010)"/><path d="M1005 990 h140" stroke="#FFFFFF" stroke-width="6"/></g>`,
  });
}
// Klädkammaren: on the outer side of the east wing, facing east: rails of dresses, capes and costumes, a tall mirror,
// hat boxes and a shelf of hats (a pirate hat, a crown, a witch's hat), and the dressing-up chest.
function dressingRoom(p: Pal, id: string, name: string): Background {
  const dress = (k: Ctx, x: number, col: string, trim: string) =>
    `<g ${k.L(2.5)}><path d="M${x} 330 v16" stroke="#5A4A52" stroke-width="4"/><path d="M${x - 24} 350 Q${x} 340 ${x + 24} 350 L${x + 18} 420 L${x + 60} 640 H${x - 60} L${x - 18} 420Z" fill="${col}"/><path d="M${x - 60} 640 h120" stroke="${trim}" stroke-width="10"/><path d="M${x - 18} 420 h36" stroke="${trim}" stroke-width="6"/></g>`;
  return room(p, id, name, {
    width: 1.2, wall: ['#F8EDF2', '#76668E'], panel: { col: ['#E8C9D6', '#5E4E78'], h: 200 }, floor: FLOOR, board: BOARD,
    windows: [[1060, 1300]], view: townView, glow: [[700, 420, 520], [1900, 420, 520]],
    wallDecor: (k) => {
      let o = `<path d="M120 330 H900 M1460 330 H2240" stroke="#C9A35A" stroke-width="10" stroke-linecap="round"/>`;
      o += [[200, '#5FA8D6', '#FFFFFF'], [340, '#D9577A', '#F2C14E'], [480, '#78C29A', '#FFFFFF'], [620, '#F2C14E', '#D9577A'], [760, '#B9A2D8', '#F4A6B8']].map(([x, c, t]) => dress(k, x as number, c as string, t as string)).join('');
      // capes and costumes on the right rail: a starry cape, a bee costume, a knight's tabard
      o += `<g ${k.L(2.5)}><path d="M1540 346 Q1500 500 1490 680 H1700 Q1690 500 1650 346Z" fill="#3B5FA8"/>` + [[1560, 460], [1620, 540], [1580, 620], [1650, 420]].map(([x, y]) => `<path d="M${x} ${y} l5 10 l11 1 l-8 7 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -7 l11 -1Z" fill="#F2C14E"/>`).join('') + `</g>` +
        `<g ${k.L(2.5)}><ellipse cx="1820" cy="480" rx="70" ry="110" fill="#F2C14E"/><path d="M1760 440 h120 M1754 500 h132 M1764 560 h112" stroke="#3A3440" stroke-width="18"/><path d="M1780 380 q-30 -40 -10 -60 M1860 380 q30 -40 10 -60" fill="none" stroke="#3A3440" stroke-width="4"/></g>` +
        `<g ${k.L(2.5)}><path d="M1960 350 h140 v300 h-140Z" fill="#C8453C"/><path d="M2030 400 v200 M1980 470 h100" stroke="#F2C14E" stroke-width="16"/></g>`;
      // the tall mirror, hat boxes and the shelf of hats
      o += `<g ${k.L()}><rect x="980" y="${k.wallBot - 160}" width="60" height="160" fill="${k.c(WOOD)}"/></g>`;
      o += `<g ${k.L(2.5)}><path d="M200 ${k.wallBot - 20} q60 -60 120 0Z" fill="#3A3440"/><path d="M240 ${k.wallBot - 50} l10 -10 l10 10 l-10 10Z" fill="#FFFFFF"/>` +
        `<path d="M380 ${k.wallBot - 20} L400 ${k.wallBot - 60} L420 ${k.wallBot - 40} L440 ${k.wallBot - 70} L460 ${k.wallBot - 40} L480 ${k.wallBot - 60} L500 ${k.wallBot - 20}Z" fill="#F2C14E"/><path d="M560 ${k.wallBot - 20} h120 l-60 -110Z" fill="#7B4A8E"/>` +
        `<rect x="740" y="${k.wallBot - 90}" width="120" height="90" rx="12" fill="#F4A6B8"/><ellipse cx="800" cy="${k.wallBot - 90}" rx="60" ry="14" fill="#D9577A"/></g>`;
      return o + chest(k, 2160, k.wallBot, 200, '#3F8F9A', true) + `<path d="M2200 ${k.wallBot - 120} q30 -60 60 -40 q20 30 -20 40" fill="#D9577A" ${k.L(2)}/>`;
    },
    floorDecor: (k) => `<g ${k.L()}><rect x="1340" y="${k.wallBot - 360}" width="200" height="420" rx="90" fill="${k.c(WOOD)}"/><rect x="1360" y="${k.wallBot - 340}" width="160" height="380" rx="78" fill="${k.n ? '#9AB0DE' : '#DCEFFA'}"/><path d="M1390 ${k.wallBot - 260} l50 80 M1400 ${k.wallBot - 160} l30 40" stroke="#FFFFFF" stroke-width="8"/></g>` + ragRug(k, 700, 1000, 380, 70, ['#F4A6B8', '#FFF4E0']),
  });
}
// Syrummet: on the courtyard side of the east wing, facing west: the queen's loom with a half-woven flower band,
// baskets of yarn, the flower patterns for the girls' dresses pinned up, and an embroidery hoop by the window.
function sewingRoom(p: Pal, id: string, name: string): Background {
  return room(p, id, name, {
    width: 1.1, wall: ['#F6F0E2', '#727094'], panel: { col: ['#CFE6D6', '#566E80'], h: 220 }, floor: FLOOR, board: BOARD,
    windows: [[1400, 1660]], view: courtyardView('right', true), glow: [[800, 420, 560]],
    wallDecor: (k) => {
      let o = flowerRow(k, -100, 2300, 150, 200);
      // the loom
      o += `<g ${k.L()}><path d="M300 ${k.wallBot} V300 M900 ${k.wallBot} V300 M280 310 H920 M280 ${k.wallBot - 200} H920" stroke="${k.c(WOOD)}" stroke-width="22" stroke-linecap="round"/></g>`;
      for (let x = 340; x < 880; x += 20) o += `<path d="M${x} 320 V${k.wallBot - 210}" stroke="#FFF4E0" stroke-width="3"/>`;
      o += `<rect x="330" y="${k.wallBot - 380}" width="540" height="160" fill="#F4A6B8" ${k.L(2)}/><g transform="translate(0 ${k.wallBot - 300})">${flowerRow(k, 380, 860, 0, 120)}</g>`;
      // the patterns pinned up: dress shapes with flowers
      for (const [x, c] of [[1060, '#5FA8D6'], [1200, '#7B4A8E']] as const) o += `<g ${k.L(2.5)}><rect x="${x - 60}" y="300" width="120" height="160" fill="#FFF9EF"/><path d="M${x - 20} 330 h40 l20 110 h-80Z" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="10 6"/><circle cx="${x}" cy="400" r="10" fill="${c}"/></g><circle cx="${x}" cy="304" r="6" fill="#D9453C"/>`;
      // the embroidery hoop on its stand by the window
      o += `<g ${k.L()}><path d="M1780 ${k.wallBot} V620" stroke="${k.c(WOOD_DARK)}" stroke-width="10"/><circle cx="1780" cy="560" r="70" fill="#FFF9EF" stroke="#C9A35A" stroke-width="12"/></g><g transform="translate(1780 560) scale(0.7)">${flowerRow(k, 0, 10, 0)}</g>`;
      return o;
    },
    floorDecor: (k) => [[1060, '#D9577A'], [1220, '#5FA8D6'], [2020, '#F2C14E']].map(([x, c]) =>
      `<g ${k.L()}><path d="M${(x as number) - 70} ${k.wallBot + 40} L${(x as number) - 60} ${k.wallBot - 30} H${(x as number) + 60} L${(x as number) + 70} ${k.wallBot + 40}Z" fill="#C99A6B"/>${[-30, 10, 40].map((dx, i) => `<circle cx="${(x as number) + dx}" cy="${k.wallBot - 40 - (i % 2) * 10}" r="26" fill="${i === 1 ? COLS[(x as number) % 5] : c}"/>`).join('')}</g>`).join('') +
      ragRug(k, 600, 1000, 360, 70, ['#78C29A', '#FFF4E0', '#F4A6B8']),
  });
}

export const CASTLE_ROOMS: Background[] = [
  bootRoom(DAY, 'kapprummet', 'Kapprummet'), bootRoom(NIGHT, 'kapprummet-night', 'Kapprummet på kvällen'),
  study(DAY, 'arbetsrummet', 'Arbetsrummet'), study(NIGHT, 'arbetsrummet-night', 'Arbetsrummet på kvällen'),
  portraitGallery(DAY, 'portrattgalleriet', 'Porträttgalleriet'), portraitGallery(NIGHT, 'portrattgalleriet-night', 'Porträttgalleriet på kvällen'),
  pantry(DAY, 'skafferiet', 'Skafferiet'), pantry(NIGHT, 'skafferiet-night', 'Skafferiet på kvällen'),
  attic(DAY, 'vinden', 'Vinden'), attic(NIGHT, 'vinden-night', 'Vinden på kvällen'),
  secretStair(DAY, 'hemliga-trappan', 'Hemliga trappan'), secretStair(NIGHT, 'hemliga-trappan-night', 'Hemliga trappan på kvällen'),
  parentsRoom(DAY, 'foraldrarnas-rum', 'Kungens och drottningens rum'), parentsRoom(NIGHT, 'foraldrarnas-rum-night', 'Kungens och drottningens rum på kvällen'),
  guestRoom(DAY, 'gastrummet', 'Gästrummet'), guestRoom(NIGHT, 'gastrummet-night', 'Gästrummet på kvällen'),
  longCorridor(DAY, 'langa-korridoren', 'Långa korridoren'), longCorridor(NIGHT, 'langa-korridoren-night', 'Långa korridoren på kvällen'),
  stairLanding(DAY, 'trapphallen', 'Trapphallen'), stairLanding(NIGHT, 'trapphallen-night', 'Trapphallen på kvällen'),
  ballroom(DAY, 'balsalen', 'Balsalen'), ballroom(NIGHT, 'balsalen-night', 'Balsalen på kvällen'),
  balcony(DAY, 'balkongen', 'Balkongen'), balcony(NIGHT, 'balkongen-night', 'Balkongen på kvällen'),
  bathroom(DAY, 'badrummet', 'Badrummet'), bathroom(NIGHT, 'badrummet-night', 'Badrummet på kvällen'),
  craftRoom(DAY, 'pysselrummet', 'Pysselrummet'), craftRoom(NIGHT, 'pysselrummet-night', 'Pysselrummet på kvällen'),
  musicRoom(DAY, 'musikrummet', 'Musikrummet'), musicRoom(NIGHT, 'musikrummet-night', 'Musikrummet på kvällen'),
  storyRoom(DAY, 'sagorummet', 'Sagorummet'), storyRoom(NIGHT, 'sagorummet-night', 'Sagorummet på kvällen'),
  dressingRoom(DAY, 'kladkammaren', 'Klädkammaren'), dressingRoom(NIGHT, 'kladkammaren-night', 'Klädkammaren på kvällen'),
  sewingRoom(DAY, 'syrummet', 'Syrummet'), sewingRoom(NIGHT, 'syrummet-night', 'Syrummet på kvällen'),
];

// keep imports that later batches use
void castleFront; void stoneBlocks; void courtyardView; void hangLantern; void sack;
