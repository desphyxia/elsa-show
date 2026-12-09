// The castle's cellar (Källaren, docs/world-design.md §6): stone vaults with no windows, lit by lanterns, one room
// per store. All are built with the room template (rooms.ts); the cellar's own look comes from cellarRoom() below.
// Julförrådet keeps the same Advent star and straw goat as Familjerummet at Christmas (rule 8).
import type { Background } from './index';
import { BASE, adventStar, dimmed, softGlow, strawGoat } from './christmas';
import { DAY, NIGHT, f, type Pal } from './kit';
import { flame } from './places';
import { COLS, barrel, bottle, candle, chest, crate, door, hangLantern, jar, room, sack, shelf, type Ctx, type RoomSpec, type Two } from './rooms';

const WOOD: Two = ['#B08868', '#6E5A70'];
const WOOD_DARK: Two = ['#8A5A3B', '#4A3F5E'];

/** A cellar room: stone walls under a vault, a flagstone floor, lanterns hanging from the vault. */
function cellarRoom(p: Pal, id: string, name: string, s: Partial<RoomSpec> & { lanterns?: number[]; cold?: boolean }): Background {
  const cold = s.cold;
  const lanterns = s.lanterns ?? [560, 1360];
  return room(p, id, name, {
    width: 1.2, magic: 1,
    wall: cold ? ['#D6E8F2', '#5A6A9A'] : ['#D8CFC2', '#5E5878'], stones: cold ? ['#B8D0E2', '#4A5A8A'] : ['#C2B8A8', '#4E4868'],
    beam: cold ? ['#A8C0D6', '#3A4878'] : ['#A89E8E', '#3E3858'], vault: true,
    floor: cold ? ['#C8D8E6', '#56648E'] : ['#B8AC98', '#524A66'], board: cold ? ['#AEC2D6', '#46547E'] : ['#A0947E', '#443C58'], stoneFloor: true,
    glow: lanterns.map((x) => [x, 300, 380] as [number, number, number]),
    ...s,
    wallDecor: (k, t, span) => (s.wallDecor?.(k, t, span) ?? '') + lanterns.map((x) => hangLantern(k, x, 200, 40)).join('') + (k.n ? '' : lanterns.map((x) => softGlow(x, 230, 200, '#F6C945', 0.3)).join('')),
  });
}
const carrot = (x: number, y: number, a = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M-8 0 L0 60 L8 0Z" fill="#EE9B3A" stroke="#8FA8CF" stroke-width="2" stroke-linejoin="round"/><path d="M0 0 l-8 -18 M0 0 l0 -20 M0 0 l8 -18" stroke="#78C29A" stroke-width="5" stroke-linecap="round"/></g>`;
const apple = (k: Ctx, x: number, y: number, c = '#D9453C') => `<circle cx="${x}" cy="${y}" r="16" fill="${c}" ${k.L(2)}/><path d="M${x} ${y - 16} l4 -8" stroke="#6B4A33" stroke-width="3"/>`;
// Old things nobody uses any more (Gamla förrådet): a spinning wheel, a gilt frame turned to the wall, a rocking chair.
const spinningWheel = (k: Ctx, x: number, y: number) => {
  const cy = y - 200, spokes = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 6; return `M${f(x - 110 * Math.cos(a))} ${f(cy - 110 * Math.sin(a))} L${f(x + 110 * Math.cos(a))} ${f(cy + 110 * Math.sin(a))}`; }).join(' ');
  return `<g ${k.L(3)}><path d="M${x - 150} ${y} L${x - 100} ${y - 70} H${x + 140} L${x + 190} ${y} M${x - 60} ${y - 70} L${x} ${cy} L${x + 60} ${y - 70}" fill="none" stroke="${k.c(WOOD)}" stroke-width="12" stroke-linecap="round"/>` +
    `<circle cx="${x}" cy="${cy}" r="110" fill="none" stroke="${k.c(WOOD_DARK)}" stroke-width="14"/><path d="${spokes}" stroke="${k.c(WOOD)}" stroke-width="6"/><circle cx="${x}" cy="${cy}" r="16" fill="${k.c(WOOD_DARK)}"/>` +
    `<path d="M${x + 150} ${y - 70} V${y - 220}" stroke="${k.c(WOOD)}" stroke-width="10" stroke-linecap="round"/><ellipse cx="${x + 150}" cy="${y - 240}" rx="20" ry="30" fill="#E8D2A8"/></g>`;
};
const oldFrame = (k: Ctx, x: number, y: number) =>
  `<g transform="rotate(-8 ${x} ${y})" ${k.L(3)}><rect x="${x - 110}" y="${y - 330}" width="220" height="330" rx="8" fill="${k.n ? '#A88A3A' : '#E2B84A'}"/><rect x="${x - 84}" y="${y - 304}" width="168" height="278" fill="${k.c(WOOD_DARK)}"/>` +
  `<path d="M${x - 130} ${y - 350} Q${x - 10} ${y - 380} ${x + 120} ${y - 330} L${x + 70} ${y - 120} Q${x - 20} ${y - 150} ${x - 120} ${y - 90}Z" fill="${k.n ? '#8A86A8' : '#ECE6DA'}"/></g>`;
const rockingChair = (k: Ctx, x: number, y: number) =>
  `<g ${k.L(3)} fill="none"><path d="M${x - 120} ${y - 20} Q${x} ${y + 20} ${x + 120} ${y - 30}" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/>` +
  `<path d="M${x - 80} ${y - 10} V${y - 130} M${x + 60} ${y - 14} V${y - 130} M${x - 96} ${y - 130} H${x + 70}" stroke="${k.c(WOOD)}" stroke-width="12"/>` +
  `<path d="M${x - 80} ${y - 130} L${x - 110} ${y - 330} M${x - 30} ${y - 130} L${x - 56} ${y - 320} M${x + 20} ${y - 130} L${x - 4} ${y - 310}" stroke="${k.c(WOOD)}" stroke-width="10"/><path d="M${x - 124} ${y - 336} Q${x - 60} ${y - 356} ${x + 8} ${y - 312}" stroke="${k.c(WOOD_DARK)}" stroke-width="14"/>` +
  `<path d="M${x - 92} ${y - 140} q80 -24 150 0" stroke="#C8704F" stroke-width="18"/></g>`;
const kickSled = (k: Ctx, x: number, y: number, col: string) =>
  `<g ${k.L()}><path d="M${x - 140} ${y} H${x + 120} Q${x + 150} ${y} ${x + 146} ${y - 24}" fill="none" stroke="#5A4A52" stroke-width="8"/><rect x="${x - 120}" y="${y - 110}" width="120" height="20" rx="6" fill="${col}"/><path d="M${x - 110} ${y - 90} V${y} M${x - 10} ${y - 90} V${y}" stroke="${col}" stroke-width="12"/>` +
  `<path d="M${x + 20} ${y} L${x - 20} ${y - 250} H${x + 40}" fill="none" stroke="${col}" stroke-width="14" stroke-linecap="round"/></g>`;
const iceBlock = (k: Ctx, x: number, y: number, w: number, h: number) =>
  `<g ${k.L(3)}><rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="10" fill="${k.n ? '#9FC3EE' : '#CFEFFC'}" opacity="0.95"/><path d="M${x + 14} ${y - h + 20} l20 30 M${x + w - 40} ${y - 30} l16 16" stroke="#FFFFFF" stroke-width="6"/></g>`;

// Gamla förrådet: old things nobody uses any more (a spinning wheel, a gilt frame under a dust sheet, a rocking
// chair), costumes and boxes nobody has opened for years (the sledges live in Skidförrådet); the crates on the right stand in
// front of the little door to the secret passage (Hemliga gången), with a crack of lantern light round it.
function oldStore(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    lanterns: [500],
    wallDecor: (k) => {
      let o = spinningWheel(k, 260, k.wallBot) + oldFrame(k, 560, k.wallBot) + rockingChair(k, 770, k.wallBot);
      // an old costume rack: a long cape, a crown-ish hat, a plumed helmet
      o += `<path d="M880 360 H1180" stroke="#5A4A52" stroke-width="8"/><g ${k.L(2.5)}><path d="M900 370 Q880 540 870 ${k.wallBot - 40} H1000 Q990 540 970 370Z" fill="#7B4A8E"/><path d="M1060 370 l-30 240 h120 l-30 -240Z" fill="#C8704F"/>` +
        `<path d="M1180 360 q-20 -40 0 -60 q40 20 20 60Z" fill="#D9577A"/></g>`;
      o += chest(k, 1300, k.wallBot, 220, '#6B4A33') + crate(k, 1180, k.wallBot, 120, 100);
      // the little door behind the crates, its outline lit from the other side
      o += door(k, 1720, 220, 460, WOOD_DARK) + `<path d="M1720 ${k.wallBot} V570 Q1720 460 1830 460 Q1940 460 1940 570 V${k.wallBot}" fill="none" stroke="#F6C945" stroke-width="6" opacity="0.8"/>` + softGlow(1830, 640, 200, '#F6C945', 0.25);
      o += crate(k, 1620, k.wallBot, 200, 200) + crate(k, 1840, k.wallBot, 180, 150) + crate(k, 1680, k.wallBot - 200, 160, 120, ['#E0C49A', '#7A6A80']);
      // cobwebs in the vault
      o += `<path d="M-100 140 q80 30 160 120 M-60 140 q40 60 60 140 M20 160 q20 -10 40 -4" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.8"/>`;
      return o;
    },
    floorDecor: (k) => `<g ${k.L()}><rect x="760" y="${k.wallBot + 30}" width="380" height="60" rx="30" fill="#C2456E"/><circle cx="790" cy="${k.wallBot + 60}" r="30" fill="#A8385A"/></g>`,
  });
}
// Matkällaren: shelves of jam and cheeses, barrels of apples, and the carrot sacks with their tops poking out.
function foodCellar(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    wallDecor: (k) => {
      let o = '';
      for (const y of [420, 600]) { o += shelf(k, 80, 900, y); for (let x = 120, i = 0; x < 880; x += 64, i++) o += jar(k, x, y, ['#D9453C', '#7B4A8E', '#F2B630', '#E87A9A'][i % 4]); }
      o += shelf(k, 80, 900, 780);
      for (const x of [180, 340, 500, 660, 820]) o += `<g ${k.L(2.5)}><ellipse cx="${x}" cy="760" rx="64" ry="24" fill="#F2C14E"/><path d="M${x - 64} 760 v-20 q64 -30 128 0 v20" fill="#F2C14E"/></g>`;
      for (const x of [1100, 1300]) o += barrel(k, x, k.wallBot, 1.2) + [-40, -10, 22, 46].map((dx, i) => apple(k, x + dx, k.wallBot - 176 + (i % 2) * 6, i % 3 ? '#D9453C' : '#78C29A')).join('');
      for (const x of [1560, 1720, 1880]) o += sack(k, x, k.wallBot, 1, ['#E8D2A8', '#A89A8E'], [-24, 0, 24].map((dx, i) => `<path d="M${x + dx} ${k.wallBot - 150} l${(i - 1) * 8} -24 M${x + dx} ${k.wallBot - 150} l0 -28" stroke="#78C29A" stroke-width="6" stroke-linecap="round"/>`).join('') + carrot(x, k.wallBot - 70, 10, 1));
      return o;
    },
    floorDecor: (k) => carrot(1700, k.wallBot + 60, 70, 1.2) + carrot(1790, k.wallBot + 70, 110, 1.2),
  });
}
// Vedboden: firewood stacked to the ceiling for all the castle's fireplaces, a chopping block, a log basket.
function woodShed(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    lanterns: [960],
    wallDecor: (k, _t, span) => {
      let o = '';
      for (let y = k.wallBot - 30, r = 0; y > 220; y -= 56, r++) for (let x = -160 + (r % 2) * 30; x < span + 160; x += 60) {
        if (x > 760 && x < 1160 && y > 420) continue;
        o += `<circle cx="${x}" cy="${y}" r="28" fill="${k.c(['#C99A6B', '#6E5A70'])}" ${k.L(2.5)}/><circle cx="${x}" cy="${y}" r="12" fill="none" stroke="${k.c(['#A8774E', '#5A4A60'])}" stroke-width="3"/>`;
      }
      // an alcove left free in the middle, with the carrying basket and a lantern hook
      o += `<rect x="760" y="420" width="400" height="${k.wallBot - 420}" fill="${k.c(['#C2B8A8', '#4E4868'])}" ${k.L()}/>`;
      o += `<g ${k.L()}><path d="M820 ${k.wallBot} L840 ${k.wallBot - 140} H1080 L1100 ${k.wallBot}Z" fill="#C99A6B"/><path d="M840 ${k.wallBot - 140} Q960 ${k.wallBot - 260} 1080 ${k.wallBot - 140}" fill="none" stroke="#8A5A3B" stroke-width="10"/></g>` +
        [880, 950, 1020].map((x) => `<rect x="${x - 30}" y="${k.wallBot - 170}" width="60" height="30" rx="14" fill="${k.c(WOOD_DARK)}" ${k.L(2)}/>`).join('');
      return o;
    },
    floorDecor: (k) => `<g ${k.L()}><path d="M1400 ${k.wallBot + 70} V${k.wallBot - 10} Q1480 ${k.wallBot - 30} 1560 ${k.wallBot - 10} V${k.wallBot + 70}Z" fill="${k.c(['#C99A6B', '#6E5A70'])}"/><ellipse cx="1480" cy="${k.wallBot - 10}" rx="80" ry="20" fill="${k.c(['#E0C49A', '#7A6A80'])}"/></g>` +
      `<g ${k.L(2)}>` + [[400, 0], [470, 20], [520, -10]].map(([x, a]) => `<rect x="${x}" y="${k.wallBot + 70}" width="110" height="34" rx="16" fill="${k.c(WOOD)}" transform="rotate(${a} ${x + 55} ${k.wallBot + 87})"/>`).join('') + `</g>`,
  });
}
// Källargången: the long, cool passage under the main hall, lit by lanterns, every cellar room's door opening on
// to it with a sign: the ice cellar's snowflake, the food cellar's jar, the wood shed's log, the juice cellar's
// bottle, the Christmas store's star. 2.4 screens wide.
function cellarPassage(p: Pal, id: string, name: string): Background {
  const signs = [
    `<path d="M0 -16 v32 M-14 -8 l28 16 M-14 8 l28 -16" stroke="#5FA8D6" stroke-width="5" stroke-linecap="round"/>`,
    `<rect x="-12" y="-14" width="24" height="28" rx="6" fill="#D9453C"/><rect x="-14" y="-18" width="28" height="8" rx="3" fill="#F2C14E"/>`,
    `<circle cx="0" cy="0" r="14" fill="#C99A6B"/><circle cx="0" cy="0" r="6" fill="none" stroke="#8A5A3B" stroke-width="3"/>`,
    `<path d="M-8 16 V-2 Q-8 -8 -3 -10 V-18 H3 V-10 Q8 -8 8 -2 V16Z" fill="#F2C14E"/>`,
    `<path d="M0 -16 l5 10 l11 1 l-8 7 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -7 l11 -1Z" fill="#F2C14E"/>`,
  ];
  return cellarRoom(p, id, name, {
    width: 2.4, lanterns: [300, 1100, 1900, 2700, 3500, 4300],
    wallDecor: (k, _t, span) => {
      let o = '';
      for (let x = 600, i = 0; x < span - 200; x += 800, i++) o += door(k, x, 200, 420, WOOD) + `<g transform="translate(${x + 100} 380)" ${k.L(2)}><rect x="-30" y="-26" width="60" height="52" rx="10" fill="#FFF9EF"/>${signs[i % signs.length]}</g>`;
      return o;
    },
  });
}
// Saftkällaren: racks of bottles of elderflower and lingonberry juice, jars of jam, and on the right the short
// passage to the well chamber, cool blue light at its end.
function juiceCellar(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    lanterns: [700],
    wallDecor: (k) => {
      let o = '';
      for (const y of [400, 560, 720]) { o += shelf(k, 60, 1300, y); for (let x = 100, i = 0; x < 1280; x += 46, i++) o += bottle(k, x, y, (i + y / 40) % 2 ? '#F4EBC8' : '#C8304C', 0.9); }
      o += shelf(k, 60, 1300, k.wallBot - 30) + [140, 220, 300, 380, 460].map((x, i) => jar(k, x, k.wallBot - 30, ['#D9453C', '#7B4A8E'][i % 2])).join('');
      // the short passage to the well chamber
      o += `<path d="M1540 ${k.wallBot} V520 Q1540 400 1680 400 Q1820 400 1820 520 V${k.wallBot}Z" fill="${k.n ? '#1E2A50' : '#3A4A6E'}" ${k.L()}/>` + softGlow(1680, 600, 160, '#9FD3F2', 0.5) +
        `<path d="M1600 ${k.wallBot} L1640 560 H1720 L1760 ${k.wallBot}Z" fill="${k.n ? '#2A3A6A' : '#4A5A80'}" stroke="none"/>`;
      return o;
    },
    floorDecor: (k) => crate(k, 1200, k.wallBot + 70, 180, 90) + [1230, 1270, 1310, 1350].map((x, i) => bottle(k, x, k.wallBot - 20, i % 2 ? '#F4EBC8' : '#C8304C', 0.8)).join(''),
  });
}
// Iskällaren: right under the kitchen, cold all year: blocks of ice in sawdust (Kristoffer delivers them), frost on
// the walls, icicles, his ice tongs on a hook, the cellar stair coming down from the kitchen, and Olof's cool
// summer bedroom: a little cot with a snowflake blanket and his sunhat on the post.
function iceCellar(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    cold: true, lanterns: [900],
    wallDecor: (k) => {
      let o = '';
      for (let x = -100; x < 2400; x += 90) o += `<path d="M${x} 140 l12 ${30 + (x % 4) * 10} l12 -${30 + (x % 4) * 10}Z" fill="${k.n ? '#C9E4FF' : '#E8F6FF'}" ${k.L(2)}/>`;
      // the cellar stair coming down from the kitchen, on the left
      for (let i = 0; i < 9; i++) o += `<rect x="${60 + i * 60}" y="${140 + i * 70}" width="${300 - i * 10}" height="70" fill="${k.c(i % 2 ? WOOD : ['#C99A6B', '#6E5A70'])}" ${k.L(2.5)}/>`;
      o += `<path d="M80 100 L620 760" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/>`;
      // the stacked ice blocks in sawdust
      o += `<path d="M900 ${k.wallBot} Q1000 ${k.wallBot - 60} 1500 ${k.wallBot - 40} L1560 ${k.wallBot}Z" fill="#E8C977" ${k.L()}/>`;
      o += iceBlock(k, 920, k.wallBot - 20, 180, 140) + iceBlock(k, 1110, k.wallBot - 20, 180, 140) + iceBlock(k, 1300, k.wallBot - 20, 180, 140) + iceBlock(k, 1010, k.wallBot - 160, 180, 130) + iceBlock(k, 1200, k.wallBot - 160, 180, 130) + iceBlock(k, 1100, k.wallBot - 290, 180, 120);
      // Kristoffer's ice tongs on a hook
      o += `<circle cx="800" cy="400" r="8" fill="#5A4A52"/><path d="M800 400 L780 560 q-40 30 -10 80 M800 400 L820 560 q40 30 10 80" fill="none" stroke="#5A5E7A" stroke-width="10" stroke-linecap="round"/>`;
      // Olof's cool summer bedroom: a little cot, a snowflake blanket, his sunhat on the post
      o += `<g ${k.L()}><rect x="1740" y="${k.wallBot - 160}" width="20" height="160" fill="${k.c(WOOD)}"/><rect x="2140" y="${k.wallBot - 120}" width="20" height="120" fill="${k.c(WOOD)}"/><rect x="1740" y="${k.wallBot - 80}" width="420" height="40" rx="8" fill="${k.c(WOOD)}"/>` +
        `<rect x="1770" y="${k.wallBot - 110}" width="370" height="50" rx="20" fill="#96D4F4"/><rect x="1770" y="${k.wallBot - 130}" width="100" height="40" rx="18" fill="#FFFFFF"/></g>` +
        [1920, 2020, 2100].map((x) => `<path d="M${x} ${k.wallBot - 104} v36 M${x - 15} ${k.wallBot - 95} l30 18 M${x - 15} ${k.wallBot - 77} l30 -18" stroke="#FFFFFF" stroke-width="4"/>`).join('') +
        `<g ${k.L(2.5)}><ellipse cx="1750" cy="${k.wallBot - 168}" rx="60" ry="14" fill="#F2D27A"/><path d="M1720 ${k.wallBot - 170} q30 -50 60 0Z" fill="#F2D27A"/><circle cx="1770" cy="${k.wallBot - 186}" r="9" fill="#D9577A"/></g>`;
      return o;
    },
    floorDecor: (k) => `<path d="M1000 ${k.wallBot + 60} q60 -16 120 0 q60 16 120 0" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.7"/>`,
  });
}
// Potatiskällaren: bins of sand with potatoes, carrots and turnips, sacks, and a sign by the carrot bin (a carrot
// with a reindeer's antlers crossed out: Sven knows exactly where the carrots are).
function rootCellar(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    wallDecor: (k) => {
      let o = '';
      const bin = (x: number, w: number, fill: string) => `<g ${k.L()}><rect x="${x}" y="${k.wallBot - 220}" width="${w}" height="220" fill="${k.c(WOOD)}"/><path d="M${x} ${k.wallBot - 160} q${w / 2} -50 ${w} 0" fill="#E8C977"/></g>${fill}`;
      o += bin(120, 440, [180, 250, 320, 390, 460, 220, 300, 380, 500].map((x, i) => `<ellipse cx="${x}" cy="${k.wallBot - 186 - (i > 4 ? 22 : 0)}" rx="26" ry="18" fill="#C99A5A" ${k.L(2)}/>`).join(''));
      o += bin(640, 440, [700, 760, 820, 880, 940, 1000].map((x, i) => carrot(x, k.wallBot - 220 + (i % 2) * 14, (i % 3 - 1) * 20, 1.1)).join(''));
      o += bin(1160, 440, [1220, 1300, 1380, 1460, 1540].map((x, i) => `<g ${k.L(2)}><circle cx="${x}" cy="${k.wallBot - 186 - (i % 2) * 10}" r="26" fill="#F4EBC8"/><path d="M${x - 26} ${k.wallBot - 190 - (i % 2) * 10} a26 26 0 0 1 52 0Z" fill="#B9A2D8"/><path d="M${x} ${k.wallBot - 212 - (i % 2) * 10} l-6 -20 M${x} ${k.wallBot - 212 - (i % 2) * 10} l6 -20" stroke="#78C29A" stroke-width="5"/></g>`).join(''));
      // the sign by the carrot bin
      o += `<g ${k.L(2.5)}><rect x="760" y="460" width="200" height="150" rx="12" fill="#FFF9EF"/></g>` + carrot(810, 490, 0, 1.2) +
        `<path d="M880 520 q-10 -30 10 -40 M900 520 q14 -30 -4 -44 M880 520 q20 20 20 50" fill="none" stroke="#A8714A" stroke-width="6"/><path d="M780 480 L940 600 M940 480 L780 600" stroke="#D9453C" stroke-width="8" stroke-linecap="round" opacity="0.85"/>`;
      o += sack(k, 1800, k.wallBot, 1.1) + sack(k, 1960, k.wallBot, 1) + sack(k, 1880, k.wallBot - 120, 0.8);
      return o;
    },
    floorDecor: (k) => `<g ${k.L(2)}>` + [[300, 1000], [340, 1010]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="15" fill="#C99A5A"/>`).join('') + `</g>` + carrot(1100, 1000, 80, 1.1),
  });
}
// Julförrådet: boxes of Christmas decorations, the straw goats and the big Advent star (the same ones that come up
// to Familjerummet every December), garlands spilling out of a box, baubles, the candlesticks.
function christmasStore(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    lanterns: [400, 1500],
    wallDecor: (k) => {
      const c = k.n ? dimmed(0.4) : BASE;
      let o = adventStar(c, 960, 440) + strawGoat(c, 520, k.wallBot - 10) + `<g transform="translate(1500 ${k.wallBot - 10}) scale(0.7) translate(-1500 ${-(k.wallBot - 10)})">${strawGoat(c, 1500, k.wallBot - 10)}</g>`;
      o += crate(k, 1700, k.wallBot, 240, 160, ['#D9577A', '#7A4058']) + crate(k, 1960, k.wallBot, 200, 140, ['#3F8F9A', '#355A70']) + crate(k, 1760, k.wallBot - 160, 180, 120, ['#F2C14E', '#8A7A50']);
      o += `<path d="M1740 ${k.wallBot - 280} q60 -60 120 0 q60 60 120 0" fill="none" stroke="#5E9A6E" stroke-width="22" stroke-linecap="round"/>` + [1760, 1830, 1900, 1970].map((x, i) => `<circle cx="${x}" cy="${k.wallBot - 286 + (i % 2) * 26}" r="16" fill="${['#D9453C', '#F2C14E', '#5FA8D6', '#D9577A'][i]}" ${k.L(2)}/>`).join('');
      o += chest(k, 140, k.wallBot, 240, '#C8453C') + [200, 260, 320].map((x, i) => `<circle cx="${x}" cy="${k.wallBot - 150}" r="22" fill="${['#F2C14E', '#5FA8D6', '#D9577A'][i]}" ${k.L(2)}/><rect x="${x - 6}" y="${k.wallBot - 178}" width="12" height="10" fill="#C9A35A"/>`).join('');
      return o;
    },
    floorDecor: (k, t) => candle(k, t, 1200, k.wallBot + 40, 1.2) + `<path d="M700 ${k.wallBot + 80} q100 -30 200 0 q100 30 200 0" fill="none" stroke="#D9453C" stroke-width="10" stroke-linecap="round"/>`,
  });
}
// Sommarförrådet: everything for summer, waiting for it: rowing oars, parasols, kites on the wall, a beach ball,
// buckets and spades, a lifebuoy, and Olof's sunhat on its own hook.
function summerStore(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    wallDecor: (k) => {
      let o = '';
      for (const [x, c] of [[300, '#D9577A'], [520, '#5FA8D6']] as const) o += `<g ${k.L(2.5)}><path d="M${x} 280 l80 110 l-80 150 l-80 -150Z" fill="${c}"/><path d="M${x} 280 V540 M${x - 80} 390 H${x + 80}" stroke="#FFFFFF" stroke-width="4"/></g><path d="M${x} 540 q-30 40 0 80 q30 40 0 80" fill="none" stroke="${c}" stroke-width="4"/>` + [0, 1, 2].map((i) => `<path d="M${x - 10} ${580 + i * 40} l20 10 l-20 10Z" fill="#F2C14E"/>`).join('');
      // oars leaning, parasols, a lifebuoy
      o += `<g ${k.L()}><path d="M760 ${k.wallBot} L860 260 M840 ${k.wallBot} L900 260" stroke="${k.c(WOOD)}" stroke-width="14" stroke-linecap="round"/><path d="M845 300 q30 -70 30 -110 q-10 40 -60 100Z M893 300 q10 -70 0 -110 q20 40 10 110Z" fill="${k.c(WOOD)}"/></g>`;
      o += `<g ${k.L()}><path d="M1040 ${k.wallBot} L1100 340" stroke="#5A4A52" stroke-width="8"/><path d="M1100 340 L1050 560 L1090 560 L1130 380Z" fill="#F2C14E"/><path d="M1200 ${k.wallBot} V320" stroke="#5A4A52" stroke-width="8"/><path d="M1060 330 Q1200 200 1340 330Z" fill="#3FB0A8"/><path d="M1130 330 Q1200 230 1270 330" fill="#FFFFFF"/></g>`;
      o += `<g ${k.L()}><circle cx="1600" cy="420" r="90" fill="#F4F4F4"/><circle cx="1600" cy="420" r="44" fill="${k.c(['#D8CFC2', '#5E5878'])}"/><path d="M1600 330 v40 M1600 470 v40 M1510 420 h40 M1650 420 h40" stroke="#D9453C" stroke-width="26"/></g>`;
      // Olof's sunhat on its own hook, with a flower
      o += `<circle cx="1900" cy="380" r="8" fill="#5A4A52"/><g ${k.L(2.5)}><ellipse cx="1900" cy="430" rx="90" ry="22" fill="#F2D27A"/><path d="M1850 430 q50 -90 100 0Z" fill="#F2D27A"/><path d="M1856 420 q44 12 88 0" stroke="#D9577A" stroke-width="10" fill="none"/><circle cx="1940" cy="410" r="12" fill="#F4A6B8"/></g>`;
      return o;
    },
    floorDecor: (k) => `<g ${k.L()}><circle cx="1500" cy="${k.wallBot + 40}" r="60" fill="#FFFFFF"/><path d="M1440 ${k.wallBot + 40} a60 60 0 0 1 60 -60 v120 a60 60 0 0 1 -60 -60Z" fill="#D9577A"/><path d="M1500 ${k.wallBot - 20} a60 60 0 0 1 60 60 h-60Z" fill="#5FA8D6"/></g>` +
      `<g ${k.L()}><path d="M1720 ${k.wallBot + 70} L1700 ${k.wallBot - 10} H1820 L1800 ${k.wallBot + 70}Z" fill="#5FA8D6"/><path d="M1704 ${k.wallBot - 10} q56 -50 112 0" fill="none" stroke="#5A4A52" stroke-width="4"/><path d="M1840 ${k.wallBot + 70} L1880 ${k.wallBot - 60}" stroke="${k.c(WOOD)}" stroke-width="10"/><path d="M1866 ${k.wallBot - 60} h30 l-6 -40 h-18Z" fill="#F2C14E"/></g>`,
  });
}
// Skidförrådet: skis in a rack for the whole family, sledges, skates on pegs, kick-sledges, and the wax bench with
// a ski on it and pots of wax.
function skiStore(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    wallDecor: (k) => {
      let o = `<path d="M100 300 H1000" stroke="${k.c(WOOD_DARK)}" stroke-width="16"/><path d="M100 ${k.wallBot - 30} H1000" stroke="${k.c(WOOD_DARK)}" stroke-width="16"/>`;
      for (let i = 0; i < 6; i++) { const x = 160 + i * 140, c = ['#2F5A9E', '#3B5FA8', '#5FA8D6', '#7B4A8E', '#D9577A', '#78C29A'][i]; const h = [460, 440, 380, 380, 300, 260][i]; o += [0, 26].map((dx) => `<path d="M${x + dx} ${k.wallBot - 30} V${k.wallBot - 30 - h} q0 -30 14 -40" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/>`).join(''); }
      // skates on pegs
      o += `<path d="M1100 320 H1700" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/>` + [1160, 1300, 1440, 1580].map((x, i) => `<g ${k.L(2.5)}><path d="M${x} 330 v20" stroke="#5A4A52" stroke-width="4"/><path d="M${x - 30} 350 h40 v60 q30 0 34 30 h-74Z" fill="${['#FFFFFF', '#F4A6B8', '#96D4F4', '#6B4A33'][i]}"/><path d="M${x - 34} 452 h84" stroke="#9AA3B8" stroke-width="6"/></g>`).join('');
      o += kickSled(k, 1300, k.wallBot, '#C8453C') + kickSled(k, 1560, k.wallBot, '#3F8F9A');
      // the wax bench with a ski clamped on it and wax pots
      o += `<g ${k.L()}><rect x="1760" y="640" width="440" height="24" rx="6" fill="${k.c(WOOD)}"/><path d="M1790 664 V${k.wallBot} M2170 664 V${k.wallBot}" stroke="${k.c(WOOD)}" stroke-width="16"/><path d="M1770 630 H2190 q20 0 24 -20" fill="none" stroke="#D9577A" stroke-width="14" stroke-linecap="round"/></g>` +
        [1820, 1880].map((x, i) => `<rect x="${x - 18}" y="590" width="36" height="34" rx="6" fill="${['#5FA8D6', '#D9453C'][i]}" ${k.L(2)}/>`).join('');
      return o;
    },
    floorDecor: (k) => `<g transform="translate(600 ${k.wallBot + 70})"><rect x="-100" y="-50" width="200" height="24" rx="6" fill="#D9577A" stroke="#8FA8CF" stroke-width="3"/><path d="M-80 -26 V0 M70 -26 V0" stroke="#5A4A52" stroke-width="8"/><path d="M-110 0 H100 Q134 0 130 -36" fill="none" stroke="#5A4A52" stroke-width="9"/></g>`,
  });
}
// Brunnskammaren: the round stone chamber at the bottom of the courtyard well: the shaft overhead with daylight (or
// moonlight) far up, the rope and bucket coming down, the dark pool in the middle, and the low passage back to the
// juice cellar on the left. Shout up the shaft and the whole courtyard hears.
function wellChamber(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    width: 1, lanterns: [300],
    wallDecor: (k, t) => {
      let o = '';
      // the round wall: curved courses of stone
      for (let y = 200; y < k.wallBot; y += 60) o += `<path d="M-200 ${y + 30} Q960 ${y - 40} 2120 ${y + 30}" fill="none" stroke="${k.c(['#C2B8A8', '#4E4868'])}" stroke-width="4"/>`;
      // the shaft overhead and its light
      o += `<path d="M760 -200 V200 Q960 260 1160 200 V-200Z" fill="${k.c(['#C2B8A8', '#4E4868'])}" ${k.L()}/><ellipse cx="960" cy="-40" rx="90" ry="30" fill="${k.n ? '#3A4A8C' : '#EAF6FD'}" ${k.L()}/>` +
        `<path d="M870 -40 L700 ${k.wallBot + 100} H1220 L1050 -40Z" fill="${k.n ? '#C9D8FF' : '#FFF8D8'}" opacity="0.28" stroke="none"/>`;
      o += `<path d="M960 -200 V${520 + 8 * Math.sin(t * 0.8)}" stroke="#A88A5A" stroke-width="6"/><g ${k.L()}><path d="M920 ${520 + 8 * Math.sin(t * 0.8)} h80 l-10 80 h-60Z" fill="${k.c(WOOD)}"/><path d="M920 ${560 + 8 * Math.sin(t * 0.8)} h80" stroke="#5A4A52" stroke-width="6"/></g>`;
      // the low passage back to the juice cellar
      o += `<path d="M120 ${k.wallBot} V600 Q120 500 240 500 Q360 500 360 600 V${k.wallBot}Z" fill="${k.n ? '#1E1A30' : '#3E3448'}" ${k.L()}/>` + softGlow(240, 700, 120, '#F6C945', 0.35);
      return o;
    },
    floorDecor: (k, t) => `<ellipse cx="960" cy="${k.wallBot + 120}" rx="380" ry="70" fill="${k.c(['#B8AC98', '#524A66'])}" ${k.L()}/><ellipse cx="960" cy="${k.wallBot + 120}" rx="330" ry="56" fill="${k.n ? '#2A3A6A' : '#5A86B8'}" ${k.L()}/>` +
      [0, 1, 2].map((i) => { const r = ((t * 30 + i * 80) % 240); return `<ellipse cx="960" cy="${k.wallBot + 120}" rx="${f(r * 1.3)}" ry="${f(r * 0.22)}" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="${f(1 - r / 240)}"/>`; }).join(''),
  });
}
// Hemliga gången: the sisters' secret tunnel from behind the crates in the old store, through the rock and down to
// the jetty: rough rock walls, wooden props, lanterns on hooks, the girls' chalk arrows, snowflakes and hearts, and
// at the far end the blue light of the sea.
function secretPassage(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const rockC = n ? '#4E4A6A' : '#A8A296', rockD = n ? '#3E3A58' : '#8E887C';
  return {
    id, name, ground: 0.9, width: 1.6, magicLight: 1,
    floor: { back: 868 / 1080, scale: 0.7, parallax: 0.92 },
    layers: [
      {
        depth: 0.92,
        draw: (t, span) => {
          let o = `<rect x="-200" y="-200" width="${span + 400}" height="1500" fill="${rockC}"/>`;
          // rough rock: lumps and cracks
          for (let i = 0; i < 40; i++) { const x = ((i * 397) % (span + 200)) - 100, y = 120 + ((i * 211) % 640); o += `<path d="M${x} ${y} q40 -30 90 -6 q30 30 -10 46 q-50 16 -80 -40Z" fill="${rockD}" stroke="none"/>`; }
          // the tunnel's mouth far off, with the sea's light
          o += `<path d="M2300 840 V620 Q2300 520 2400 520 Q2500 520 2500 620 V840Z" fill="${n ? '#3A5A9C' : '#9FD3F2'}" stroke="#8A9BD0" stroke-width="3"/><path d="M2300 760 H2500" stroke="${p.water[1]}" stroke-width="16"/>` + softGlow(2400, 700, 260, '#9FD3F2', n ? 0.35 : 0.45);
          // wooden props along the tunnel
          for (let x = 200; x < span; x += 700) o += `<g stroke="#8A9BD0" stroke-width="3"><rect x="${x}" y="160" width="40" height="680" fill="${n ? '#5E4A58' : '#8A6A4E'}"/><rect x="${x + 400}" y="160" width="40" height="680" fill="${n ? '#5E4A58' : '#8A6A4E'}"/><rect x="${x - 20}" y="130" width="480" height="44" fill="${n ? '#5E4A58' : '#8A6A4E'}"/></g>`;
          // lanterns on hooks
          for (let x = 520; x < span; x += 700) o += softGlow(x, 400, 200, '#F6C945', n ? 0.6 : 0.4) + `<g stroke="#8A9BD0" stroke-width="2.5"><path d="M${x} 300 V350" stroke="#5A4A52" stroke-width="4"/><rect x="${x - 20}" y="350" width="40" height="52" rx="8" fill="#F6C945"/><path d="M${x - 24} 350 h48 l-10 -14 h-28Z" fill="#5A4A52"/></g>` + flame(t, x, 396, 0.2, x);
          // the girls' chalk marks: arrows towards the sea, a snowflake and a heart
          for (let x = 360; x < span - 400; x += 700) o += `<path d="M${x} 640 h110 m-30 -24 l30 24 l-30 24" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`;
          o += `<path d="M780 560 v60 M754 575 l52 30 M754 605 l52 -30" stroke="#BFE6FF" stroke-width="6" stroke-linecap="round"/><path d="M1500 560 c-12 -20 -40 -8 -24 12 l24 20 l24 -20 c16 -20 -12 -32 -24 -12Z" fill="none" stroke="#F4A6B8" stroke-width="6"/>`;
          return o;
        },
      },
      { depth: 1, draw: (_t, span) => `<path d="M-200 840 Q${span * 0.4} 830 ${span + 200} 870 V1300 H-200Z" fill="${n ? '#4A4462' : '#9A9284'}" stroke="#8A9BD0" stroke-width="3"/>` + Array.from({ length: 14 }, (_, i) => `<ellipse cx="${(i * 331) % (span + 200)}" cy="${900 + ((i * 97) % 300)}" rx="${30 + (i % 3) * 14}" ry="14" fill="${rockD}" stroke="none"/>`).join('') },
      { depth: 1.3, front: true, draw: (_t, span) => `<path d="M-200 -200 H${span + 200} V60 Q${span * 0.5} 160 -200 60Z" fill="${rockD}" stroke="#8A9BD0" stroke-width="4"/>` },
    ],
  };
}
// Verkstaden: Kristoffer's workshop: a workbench with a vice, tools on a board on the wall, a sledge upside down
// being mended, a new runner on trestles, shelves of paint pots, wood shavings on the floor.
function workshop(p: Pal, id: string, name: string): Background {
  return cellarRoom(p, id, name, {
    wallDecor: (k) => {
      let o = `<rect x="200" y="280" width="760" height="300" rx="10" fill="${k.c(['#C99A6B', '#6E5A70'])}" ${k.L()}/>`;
      // tools hung on the board: a saw, a hammer, pliers, a plane, chisels
      o += `<g ${k.L(2.5)}><path d="M240 320 h200 l-20 80 h-180Z" fill="#C9CDE0"/><rect x="420" y="310" width="50" height="40" rx="10" fill="${k.c(WOOD_DARK)}"/>` +
        `<rect x="520" y="310" width="14" height="160" fill="${k.c(WOOD_DARK)}"/><rect x="496" y="300" width="62" height="30" rx="6" fill="#9AA3B8"/>` +
        `<path d="M620 320 L640 460 M680 320 L660 460" stroke="#9AA3B8" stroke-width="10"/><rect x="740" y="340" width="140" height="50" rx="10" fill="${k.c(WOOD)}"/><path d="M800 340 v-30" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/></g>` +
        [260, 300, 340].map((x) => `<path d="M${x} 450 v80" stroke="${k.c(WOOD_DARK)}" stroke-width="12"/><path d="M${x} 530 v30" stroke="#9AA3B8" stroke-width="8"/>`).join('');
      // the workbench with the vice
      o += `<g ${k.L()}><rect x="160" y="640" width="840" height="34" rx="6" fill="${k.c(WOOD)}"/><path d="M200 674 V${k.wallBot} M960 674 V${k.wallBot}" stroke="${k.c(WOOD)}" stroke-width="22"/><rect x="880" y="600" width="70" height="40" fill="#5A5E7A"/><path d="M915 640 v40" stroke="#5A5E7A" stroke-width="8"/></g>`;
      // the sledge upside down being mended, and a new runner on trestles
      o += `<g ${k.L()}><path d="M1160 ${k.wallBot - 120} H1560 M1200 ${k.wallBot} L1240 ${k.wallBot - 120} M1520 ${k.wallBot} L1480 ${k.wallBot - 120}" stroke="${k.c(WOOD_DARK)}" stroke-width="16"/>` +
        `<rect x="1140" y="${k.wallBot - 180}" width="440" height="40" rx="10" fill="#C8453C"/><path d="M1160 ${k.wallBot - 180} V${k.wallBot - 240} H1540 Q1590 ${k.wallBot - 240} 1586 ${k.wallBot - 200}" fill="none" stroke="#5A4A52" stroke-width="10"/></g>`;
      // shelves of paint pots
      o += shelf(k, 1700, 2100, 460) + shelf(k, 1700, 2100, 640) + [1740, 1820, 1900, 1980, 2060].map((x, i) => `<rect x="${x - 26}" y="${400 - (i % 2) * 10}" width="52" height="${60 + (i % 2) * 10}" rx="6" fill="${COLS[i]}" ${k.L(2)}/>`).join('') + [1760, 1860, 1960].map((x, i) => jar(k, x, 640, ['#9AA3B8', '#C99A6B', '#5A4A52'][i])).join('');
      return o;
    },
    floorDecor: (k) => Array.from({ length: 12 }, (_, i) => `<path d="M${400 + ((i * 113) % 900)} ${k.wallBot + 40 + ((i * 37) % 120)} q14 -14 28 0 q-6 10 -16 8" fill="none" stroke="#E8C977" stroke-width="5" stroke-linecap="round"/>`).join(''),
  });
}

export const CELLAR: Background[] = [
  oldStore(DAY, 'gamla-forradet', 'Gamla förrådet'), oldStore(NIGHT, 'gamla-forradet-night', 'Gamla förrådet på kvällen'),
  foodCellar(DAY, 'matkallaren', 'Matkällaren'), foodCellar(NIGHT, 'matkallaren-night', 'Matkällaren på kvällen'),
  woodShed(DAY, 'vedboden', 'Vedboden'), woodShed(NIGHT, 'vedboden-night', 'Vedboden på kvällen'),
  cellarPassage(DAY, 'kallargangen', 'Källargången'), cellarPassage(NIGHT, 'kallargangen-night', 'Källargången på kvällen'),
  juiceCellar(DAY, 'saftkallaren', 'Saftkällaren'), juiceCellar(NIGHT, 'saftkallaren-night', 'Saftkällaren på kvällen'),
  iceCellar(DAY, 'iskallaren', 'Iskällaren'), iceCellar(NIGHT, 'iskallaren-night', 'Iskällaren på kvällen'),
  rootCellar(DAY, 'potatiskallaren', 'Potatiskällaren'), rootCellar(NIGHT, 'potatiskallaren-night', 'Potatiskällaren på kvällen'),
  christmasStore(DAY, 'julforradet', 'Julförrådet'), christmasStore(NIGHT, 'julforradet-night', 'Julförrådet på kvällen'),
  summerStore(DAY, 'sommarforradet', 'Sommarförrådet'), summerStore(NIGHT, 'sommarforradet-night', 'Sommarförrådet på kvällen'),
  skiStore(DAY, 'skidforradet', 'Skidförrådet'), skiStore(NIGHT, 'skidforradet-night', 'Skidförrådet på kvällen'),
  wellChamber(DAY, 'brunnskammaren', 'Brunnskammaren'), wellChamber(NIGHT, 'brunnskammaren-night', 'Brunnskammaren på kvällen'),
  secretPassage(DAY, 'hemliga-gangen', 'Hemliga gången'), secretPassage(NIGHT, 'hemliga-gangen-night', 'Hemliga gången på kvällen'),
  workshop(DAY, 'verkstaden', 'Verkstaden'), workshop(NIGHT, 'verkstaden-night', 'Verkstaden på kvällen'),
];
