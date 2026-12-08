// The castle grounds (docs/world-design.md §6, "Runt slottet"): the gate, the kitchen garden, the lookout, the cliff
// stairs, the jetty, and the two corner towers seen from outside. Rule 8: the castle is always drawn by the same
// parts (castleFront, roundTower, hallBlock from kit.ts); the castle's little boat and its boathouse are drawn by
// castleBoat() and boathouse() below wherever they show (on the jetty and far down from the cliff stairs).
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, castleFront, castlePal, f, gableBlock, hallBlock, hills, line, mound, pineRow, roundTower, smoke, snowfall, type Pal } from './kit';
import { clockTower, flame, frontSnow, gull, harbourLight, peaks, skyLayer, townFar, tradingShip } from './places';

/** The castle's little boat: white with a raspberry stripe, a gilt crown on the prow, one mast with a pennant. (x, y) = middle of the waterline. */
export function castleBoat(p: Pal, t: number, x: number, y: number, s: number): string {
  const bob = 4 * Math.sin(t * 0.9);
  return `<g transform="translate(${f(x)} ${f(y + bob * s)}) scale(${s})" ${line(p, 3 / s)}>` +
    `<path d="M-170 -50 H170 Q160 10 90 24 H-110 Q-160 10 -170 -50Z" fill="#FFF9EF"/><path d="M-166 -30 H166" stroke="#D9577A" stroke-width="12"/>` +
    `<path d="M170 -50 q24 -20 30 -50" fill="none" stroke="#C9A35A" stroke-width="8"/><path d="M188 -108 l6 -14 l6 10 l6 -10 l6 14Z" fill="#F2C14E"/>` +
    `<path d="M0 -50 V-260" stroke="#8A5A3B" stroke-width="9"/><path d="M0 -260 l60 14 l-60 14Z" fill="#D9577A"/>` +
    `<path d="M-120 -50 V-74 H-40 V-50" fill="#3F8F9A"/>` +
    `</g>`;
}
/** The boathouse at the foot of the cliff: red boards, white trim, a big boat door to the water. (x, base) = middle of its foot. */
export function boathouse(p: Pal, x: number, base: number, s: number): string {
  const red = p.night ? '#8E3F4E' : '#C8453C';
  return `<g transform="translate(${f(x)} ${f(base)}) scale(${s})" ${line(p, 3 / s)}>` +
    `<rect x="-220" y="-300" width="440" height="300" fill="${red}"/>` + Array.from({ length: 10 }, (_, i) => `<path d="M${-200 + i * 44} -300 V0" stroke="#000000" stroke-opacity="0.1" stroke-width="4"/>`).join('') +
    `<path d="M-250 -300 L0 -470 L250 -300Z" fill="${red}"/><path d="M-250 -300 L0 -470 L250 -300" fill="none" stroke="${p.night ? '#4E5B8C' : '#6E5A70'}" stroke-width="26" stroke-linejoin="round"/><path d="M-250 -300 L0 -470 L250 -300" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linejoin="round"/>` +
    `<path d="M-130 0 V-170 Q0 -250 130 -170 V0Z" fill="${p.night ? '#3A2E48' : '#5A3A3A'}"/><path d="M-130 -170 Q0 -250 130 -170" fill="none" stroke="#FFFFFF" stroke-width="12"/>` +
    `<circle cx="0" cy="-370" r="30" fill="${p.window}"/><path d="M-220 -300 V0 M220 -300 V0" stroke="#FFFFFF" stroke-width="12"/>` +
    `</g>`;
}
const lantern = (p: Pal, t: number, x: number, y: number, s: number) =>
  (p.night ? softGlow(x, y - 150 * s, 120 * s, '#F6C945', 0.65) : '') +
  `<g ${line(p, 3)}><rect x="${f(x - 6 * s)}" y="${f(y - 130 * s)}" width="${f(12 * s)}" height="${f(130 * s)}" fill="#5A4A52"/>` +
  `<rect x="${f(x - 18 * s)}" y="${f(y - 178 * s)}" width="${f(36 * s)}" height="${f(46 * s)}" rx="${f(7 * s)}" fill="${p.night ? '#F6C945' : '#FFF4E0'}"/><path d="M${f(x - 24 * s)} ${f(y - 178 * s)} h${f(48 * s)} l${f(-10 * s)} ${f(-16 * s)} h${f(-28 * s)}Z" fill="#5A4A52"/></g>` +
  (p.night ? flame(t, x, y - 140 * s, 0.22 * s, x) : '');
const cobbles = (p: Pal, span: number, y0: number) => {
  const street = p.night ? '#9AA1C8' : '#E8E2D4', cobble = p.night ? '#8C94C0' : '#DCD4C2';
  let o = `<rect x="-200" y="${y0}" width="${span + 400}" height="${1300 - y0}" fill="${street}" ${line(p)}/>`;
  for (let y = y0 + 20; y < 1300; y += 40) for (let x = -200 + ((y / 40) % 2) * 36; x < span + 200; x += 72) o += `<rect x="${x}" y="${y}" width="62" height="28" rx="11" fill="${cobble}" stroke="none"/>`;
  return o + `<path d="M-200 ${y0 + 6} H${span + 200}" stroke="${p.snow}" stroke-width="14"/>`;
};
const sparkles = (t: number, pts: [number, number][], col = '#FFFFFF') =>
  pts.map(([x, y], i) => { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); const r = 6 + 6 * a; return `<path d="M${x} ${f(y - r)} L${f(x + r * 0.25)} ${f(y - r * 0.25)} L${f(x + r)} ${y} L${f(x + r * 0.25)} ${f(y + r * 0.25)} L${x} ${f(y + r)} L${f(x - r * 0.25)} ${f(y + r * 0.25)} L${f(x - r)} ${y} L${f(x - r * 0.25)} ${f(y - r * 0.25)}Z" fill="${col}" opacity="${f(0.4 + 0.6 * a)}"/>`; }).join('');
/** A Sven sign: a carrot with antlers, crossed out (the same one as in Potatiskällaren). */
const svenSign = (p: Pal, x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g ${line(p, 2.5 / s)}><rect x="-100" y="-75" width="200" height="150" rx="12" fill="#FFF9EF"/></g>` +
  `<path d="M-58 -50 L-50 10 L-42 -50Z" fill="#EE9B3A"/><path d="M-50 -50 l-8 -18 M-50 -50 l8 -18" stroke="#78C29A" stroke-width="5"/>` +
  `<path d="M-30 -30 q-10 -30 10 -40 M-10 -30 q14 -30 -4 -44" fill="none" stroke="#A8714A" stroke-width="6"/><path d="M-80 -55 L80 55 M80 -55 L-80 55" stroke="#D9453C" stroke-width="8" stroke-linecap="round" opacity="0.85"/></g>`;

// Porten: at the top of Slottsbacken, in front of the gatehouse in the courtyard wall: the castle exactly as
// castleFront() draws it from the garden, close up, the gate standing open with the courtyard and the main hall's
// doors glimpsed through it, the guards' little window beside the arch with a friendly guard looking out, lanterns,
// raspberry banners. To the right, where the street goes down, the town's roofs and the clock tower.
function gate(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  const GX = 1000, B = 860, S = 3;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1900, 160]),
      {
        depth: 0.3,
        draw: (t, span) => hills(p, span, 500, 24, p.far, 401) + pineRow(p, span, 520, 160, 0.4, 0.6, 402) +
          [1560, 1760, 1960, 2140].map((x, i) => townFar(p, x, 720 + (i % 2) * 20, 0.34, i + 2)).join('') + clockTower(p, t, 1860, 700, 0.42),
      },
      {
        depth: 0.7,
        draw: (t) => {
          // the castle's rock under it, dropping away to the right where Slottsbacken goes down to town
          let o = `<path d="M-200 ${B} H2060 Q2200 ${B + 20} 2500 ${B + 160} V1300 H-200Z" fill="${p.rock}" ${line(p)}/><path d="M-200 ${B + 4} H2060 Q2200 ${B + 24} 2500 ${B + 164}" fill="none" stroke="${p.snow}" stroke-width="18"/>`;
          o += `<g transform="translate(${GX} ${B}) scale(${S})">${castleFront(p, 120 - 580, 1, 0)}`;
          // the gate stands open: through it, the courtyard's snow, the well, and the main hall's doors far off
          o += `<clipPath id="${id}-arch"><path d="M-46 0 V-110 Q0 -170 46 -110 V0Z"/></clipPath><g clip-path="url(#${id}-arch)">` +
            `<rect x="-60" y="-180" width="120" height="180" fill="${c.stone}"/>` + [-30, 0, 30].map((x) => `<rect x="${x - 5}" y="-120" width="10" height="16" rx="4" fill="${p.window}"/>`).join('') +
            `<path d="M-10 -52 V-74 Q0 -84 10 -74 V-52Z" fill="${c.band}"/><rect x="-60" y="-52" width="120" height="60" fill="${p.snow}"/>` +
            `<path d="M-38 -40 v-22 h10 v22 M-46 -62 L-33 -74 L-20 -62Z" fill="${c.roof}" stroke="${p.line}" stroke-width="1"/><path d="M-6 0 L-2 -52 H2 L6 0Z" fill="${n ? '#8C94C0' : '#DCD4C2'}"/></g>` +
            `<path d="M-46 0 V-110 Q0 -170 46 -110 V0" fill="none" ${line(p, 3 / S)}/>`;
          // the two door leaves swung open against the inside of the arch
          o += `<g ${line(p, 2.5 / S)}><path d="M-46 0 V-108 L-36 -118 V-4Z" fill="${c.band}"/><path d="M46 0 V-108 L36 -118 V-4Z" fill="${c.band}"/></g>`;
          // the guards' little window beside the arch, with a friendly guard looking out
          o += `<g ${line(p, 2.2 / S)}><rect x="52" y="-110" width="22" height="34" rx="9" fill="${p.window}"/></g><circle cx="63" cy="-88" r="6" fill="#F4C7A6"/><path d="M57 -93 h12 v-8 q-6 -5 -12 0Z" fill="#D9577A"/><path d="M69 -101 q4 -6 2 -10" stroke="#FFFFFF" stroke-width="2" fill="none"/>`;
          // raspberry banners from the gatehouse and lanterns either side of the arch
          for (const x of [-66, 66]) o += `<g ${line(p, 2 / S)}><path d="M${x - 9} -222 h18 v60 l-9 -8 l-9 8Z" fill="#D9577A"/></g><circle cx="${x}" cy="-200" r="4" fill="#F2C14E"/>`;
          o += `</g>`;
          for (const x of [GX - 190, GX + 190]) o += (n ? softGlow(x, B - 280, 90, '#F6C945', 0.6) : '') + `<g ${line(p, 2.5)}><rect x="${x - 16}" y="${B - 300}" width="32" height="40" rx="7" fill="${n ? '#F6C945' : '#FFF4E0'}"/><path d="M${x - 22} ${B - 300} h44 l-10 -14 h-24Z" fill="#5A4A52"/></g>` + (n ? flame(t, x, B - 272, 0.2, x) : '');
          return o;
        },
      },
      { depth: 1, draw: (t, span) => cobbles(p, span, 880) + lantern(p, t, 360, 980, 1.1) + lantern(p, t, 2120, 980, 1.1) + snowfall(t, span, n ? 16 : 24, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

// Köksträdgården: the kitchen garden in the north-west corner, under snow: Istornet towering on the left (the castle's
// north-west corner tower, glowing), the main hall's north wall with the kitchen door and its big steamy window,
// the kitchen chimney smoking. In the garden: snowy raised beds with picture labels, the carrot bed fenced off with a
// Sven sign, a glass cold frame with herbs still green inside, berry bushes, a scarecrow in a scarf, and a trail of
// reindeer hoofprints going right up to the carrot fence.
function kitchenGarden(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  return {
    id, name, ground: 0.9, width: 1.2, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1800, 150]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 470, 28, p.far, 411) + pineRow(p, span, 500, 140, 0.4, 0.65, 412) },
      {
        depth: 0.65,
        draw: (t) => {
          let o = hallBlock(p, 420, 2500, 820, 380, 250, [470]);
          // the kitchen chimney and its smoke
          o += `<rect x="1500" y="200" width="80" height="110" fill="${c.stone}" ${line(p)}/><path d="M1490 200 H1590" stroke="${p.snow}" stroke-width="12" stroke-linecap="round"/>` + smoke(p, t, 1540, 190, 1);
          // the kitchen door and its big steamy window with herb pots on the sill
          o += `<g ${line(p)}><path d="M1080 820 V640 Q1140 590 1200 640 V820Z" fill="${c.band}"/><rect x="1300" y="560" width="300" height="200" rx="16" fill="${p.window}"/><path d="M1450 560 V760 M1300 660 H1600" stroke="#FFFFFF" stroke-width="8"/>` +
            `<rect x="1290" y="756" width="320" height="16" rx="5" fill="${c.shade}"/></g>` +
            [1340, 1420, 1500, 1570].map((x, i) => `<g ${line(p, 2.5)}><path d="M${x - 18} 756 l4 -30 h28 l4 30Z" fill="#C8704F"/><circle cx="${x}" cy="${716 - (i % 2) * 6}" r="18" fill="#78C29A"/></g>`).join('') +
            `<ellipse cx="1380" cy="600" rx="40" ry="18" fill="#FFFFFF" opacity="0.5"/><ellipse cx="1530" cy="620" rx="34" ry="14" fill="#FFFFFF" opacity="0.5"/>`;
          if (n) o += `<ellipse cx="1450" cy="840" rx="300" ry="40" fill="${p.window}" opacity="0.15"/>`;
          o += roundTower(p, 300, 150, 840, 180, -40, true);
          o += `<path d="M-200 820 H2500 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          return o;
        },
      },
      {
        depth: 0.85,
        draw: () => {
          let o = '';
          const bed = (x0: number, x1: number, y: number) => `<g ${line(p)}><rect x="${x0}" y="${y - 50}" width="${x1 - x0}" height="50" fill="${p.night ? '#6E5A70' : '#B08868'}"/><path d="M${x0 - 6} ${y - 50} Q${(x0 + x1) / 2} ${y - 90} ${x1 + 6} ${y - 50}Z" fill="${p.snow}"/></g>`;
          const label = (x: number, y: number, pic: string) => `<path d="M${x} ${y} v-60" stroke="#8A5A3B" stroke-width="6"/><g ${line(p, 2)}><rect x="${x - 28}" y="${y - 100}" width="56" height="44" rx="6" fill="#FFF9EF"/></g><g transform="translate(${x} ${y - 78})">${pic}</g>`;
          // the herb bed and the berry bed on the left
          o += bed(160, 620, 900) + label(240, 870, `<path d="M0 12 V-10 M0 0 l-10 -8 M0 -4 l10 -8" stroke="#3E8F5E" stroke-width="4"/>`) + label(540, 870, `<circle cx="-6" cy="2" r="6" fill="#D9453C"/><circle cx="6" cy="0" r="6" fill="#D9453C"/><circle cx="0" cy="-8" r="6" fill="#D9453C"/>`);
          // berry bushes along the wall, bare, with snow on top and a few frozen berries
          for (const x of [700, 820]) o += `<g ${line(p, 2.5)}><path d="M${x - 70} 860 Q${x - 70} 760 ${x} 750 Q${x + 70} 760 ${x + 70} 860Z" fill="${n ? '#5E6A8E' : '#8FA88A'}"/><path d="M${x - 66} 790 Q${x} 730 ${x + 66} 790 Q${x} 770 ${x - 66} 790Z" fill="${p.snow}"/></g>` + [-30, 10, 40].map((dx, i) => `<circle cx="${x + dx}" cy="${820 - (i % 2) * 20}" r="7" fill="#D9453C"/>`).join('');
          // the glass cold frame, herbs still green inside, steam on the glass
          o += `<g ${line(p)}><path d="M920 900 V830 L1180 790 V900Z" fill="${p.night ? '#6E5A70' : '#B08868'}"/><path d="M928 830 L1172 794 V830 H928Z" fill="${n ? '#7FA8D8' : '#CFEFFC'}" opacity="0.9"/></g>` +
            [960, 1010, 1060, 1110, 1150].map((x) => `<circle cx="${x}" cy="${826 - (x - 920) * 0.1}" r="14" fill="#78C29A" stroke="${p.line}" stroke-width="2"/>`).join('') + `<path d="M928 830 L1172 794" stroke="#FFFFFF" stroke-width="5"/>`;
          // the carrot bed, fenced off, with the Sven sign
          o += bed(1300, 1800, 900) + label(1380, 870, `<path d="M-6 -10 L0 12 L6 -10Z" fill="#EE9B3A"/><path d="M0 -10 l-5 -8 M0 -10 l5 -8" stroke="#78C29A" stroke-width="3"/>`);
          for (let x = 1280; x <= 1820; x += 45) o += `<path d="M${x} 910 V820 l8 -12 l8 12 V910Z" fill="${c.stone}" ${line(p, 2)}/>`;
          o += `<path d="M1270 850 H1830 M1270 890 H1830" stroke="${c.shade}" stroke-width="8"/>` + `<path d="M1760 820 V720" stroke="#8A5A3B" stroke-width="8"/>` + svenSign(p, 1760, 690, 0.6);
          // the scarecrow in a scarf and an old hat
          const sx = 2000;
          o += `<g ${line(p)}><path d="M${sx} 900 V640 M${sx - 110} 700 H${sx + 110}" stroke="#8A5A3B" stroke-width="12"/><path d="M${sx - 70} 690 H${sx + 70} L${sx + 50} 820 H${sx - 50}Z" fill="#5C6E95"/>` +
            `<circle cx="${sx}" cy="630" r="44" fill="#E8D2A8"/><path d="M${sx - 70} 600 H${sx + 70} M${sx - 40} 600 V550 H${sx + 40} V600" fill="#6B4A33" stroke-width="3"/><rect x="${sx - 40}" y="550" width="80" height="50" fill="#6B4A33"/><path d="M${sx - 70} 600 H${sx + 70}" stroke="#6B4A33" stroke-width="10"/>` +
            `<path d="M${sx - 50} 672 H${sx + 50} V692 H${sx - 50}Z M${sx + 20} 690 l10 70 l20 -4 l-10 -66" fill="#D9453C"/></g>` +
            `<circle cx="${sx - 14}" cy="626" r="5" fill="#5A4A52"/><circle cx="${sx + 14}" cy="626" r="5" fill="#5A4A52"/><path d="M${sx - 14} 648 q14 10 28 0" fill="none" stroke="#5A4A52" stroke-width="4"/>` +
            `<path d="M${sx - 116} 696 l-16 -16 M${sx + 116} 696 l16 -16" stroke="#E8C977" stroke-width="6"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 930 Q${span / 2} 910 ${span + 200} 930 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // a swept path to the kitchen door, and Sven's hoofprints going straight to the carrot fence
          o += `<path d="M900 940 Q1000 1100 940 1300 H1260 Q1240 1100 1100 940Z" fill="${p.snowShade}" opacity="0.6"/>`;
          for (let i = 0; i < 8; i++) { const x = 2300 - i * 90, y = 1180 - i * 30 + (i % 2) * 20; o += `<path d="M${x - 10} ${y} q-6 -16 2 -20 M${x + 4} ${y} q6 -16 -2 -20" fill="none" stroke="${p.snowShade}" stroke-width="10" stroke-linecap="round"/>`; }
          return o + snowfall(t, span, n ? 16 : 24, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 100) + mound(p, span + 20, 1110, 400, 90) },
      frontSnow(p),
    ],
  };
}

// Utsikten: the terrace on the cliff edge south-east of the castle, looking out over the town's roofs (the clock
// tower among them), the harbour with its light and the trading ship, and the fjord to the mountains. A stone
// balustrade with snow on it, a brass viewing telescope on a pedestal, a bench, lanterns.
function lookout(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2200, 180]),
      { depth: 0.12, draw: (_t, span) => peaks(p, 600, [[300, 260, 520], [760, 340, 600], [1500, 300, 560], [2100, 380, 640], [2600, 280, 520]]) + hills(p, span, 590, 14, p.far, 421) },
      {
        depth: 0.35,
        draw: (t, span) => {
          let o = `<rect x="-200" y="610" width="${span + 400}" height="700" fill="${p.water[0]}" ${line(p)}/>`;
          for (let y = 640; y < 800; y += 40) for (let x = -160 + ((y / 40) % 2) * 120; x < span + 200; x += 260) o += `<path d="M${x + 16 * Math.sin(t * 0.6 + y)} ${y} q16 -10 32 0 q16 10 32 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
          // the harbour: the breakwater, the light, the trading ship at anchor
          o += `<path d="M1300 700 Q1600 670 1900 700" fill="none" stroke="${p.rock}" stroke-width="20" stroke-linecap="round"/>` + harbourLight(p, 1640, 690, 0.45) + tradingShip(p, 2040, 740, 0.32);
          // the town on the shore below: rows of roofs, the clock tower among them
          o += `<path d="M-200 700 Q500 660 1300 720 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          for (let i = 0; i < 10; i++) o += townFar(p, -60 + i * 140, 740 + (i % 3) * 18, 0.3, i);
          o += clockTower(p, t, 640, 760, 0.38);
          for (let i = 0; i < 8; i++) o += townFar(p, i * 170, 840 + (i % 2) * 20, 0.38, i + 3);
          o += [0, 1, 2].map((k) => gull(1200 + k * 400 + 40 * Math.sin(t * 0.3 + k), 380 + 30 * Math.sin(t * 0.5 + k * 2), 1)).join('');
          return o;
        },
      },
      {
        depth: 0.9,
        draw: (t, span) => {
          // the balustrade on the cliff edge
          let o = `<rect x="-200" y="760" width="${span + 400}" height="40" rx="8" fill="${c.stone}" ${line(p)}/><path d="M-200 762 H${span + 200}" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>`;
          for (let x = -180; x < span + 200; x += 60) o += `<path d="M${x - 14} 800 Q${x - 22} 830 ${x} 840 Q${x + 22} 830 ${x + 14} 800Z M${x - 14} 880 Q${x - 22} 850 ${x} 840 Q${x + 22} 850 ${x + 14} 880Z" fill="${c.stone}" ${line(p, 2.5)}/>`;
          o += `<rect x="-200" y="880" width="${span + 400}" height="30" fill="${c.shade}" ${line(p)}/>`;
          // the brass viewing telescope on its pedestal
          o += `<g ${line(p)}><path d="M1820 900 L1840 760 H1880 L1900 900Z" fill="${c.stone}"/><rect x="1800" y="740" width="120" height="24" rx="6" fill="${c.shade}"/><path d="M1860 740 V700" stroke="#5A4A52" stroke-width="10"/>` +
            `<g transform="rotate(-14 1860 690)"><rect x="1780" y="670" width="170" height="40" rx="14" fill="#F2C14E"/><rect x="1930" y="664" width="40" height="52" rx="10" fill="#C9A35A"/></g></g>`;
          // the bench
          o += `<g ${line(p)}><rect x="500" y="820" width="360" height="24" rx="8" fill="#B08868"/><rect x="500" y="760" width="360" height="22" rx="8" fill="#B08868"/><path d="M530 844 V900 M830 844 V900" stroke="#5A4A52" stroke-width="12"/></g><path d="M500 820 H860" stroke="${p.snow}" stroke-width="8" stroke-linecap="round"/>`;
          return o + lantern(p, t, 1240, 900, 1) + lantern(p, t, 2440, 900, 1);
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="910" width="${span + 400}" height="400" fill="${n ? '#9AA1C8' : '#E8E2D4'}" ${line(p)}/>`;
          for (let y = 930; y < 1300; y += 70) for (let x = -200 + ((y / 70) % 2) * 80; x < span + 200; x += 160) o += `<rect x="${x}" y="${y}" width="150" height="62" rx="10" fill="none" stroke="${n ? '#8C94C0' : '#D4CCBC'}" stroke-width="4"/>`;
          return o + `<path d="M-200 914 H${span + 200}" stroke="${p.snow}" stroke-width="10"/>` + snowfall(t, span, n ? 16 : 24, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 380, 80) + mound(p, span + 20, 1110, 400, 80) },
      frontSnow(p),
    ],
  };
}

// Klipptrappan: on a landing halfway down the zigzag stairs cut into the cliff. Up to the left the stairs climb to
// the castle (the west wing's gable and Istornet over the cliff top); down to the right the jetty with the boathouse
// and the castle's boat, drawn by boathouse() and castleBoat() as on Slottsbryggan; the fjord beyond. Rope railing,
// a lantern on a post.
function cliffStairs(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  const rockD = n ? '#8E98BC' : '#A3B0C6';
  return {
    id, name, ground: 0.9, width: 1.2, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1700, 160]),
      { depth: 0.12, draw: (_t, span) => peaks(p, 560, [[800, 260, 520], [1300, 320, 560], [1900, 280, 520], [2400, 340, 600]]) + hills(p, span, 550, 12, p.far, 431) },
      {
        depth: 0.4,
        draw: (t, span) => {
          let o = `<rect x="-200" y="560" width="${span + 400}" height="740" fill="${p.water[0]}" ${line(p)}/>`;
          for (let y = 600; y < 900; y += 44) for (let x = 400 + ((y / 44) % 2) * 120; x < span + 200; x += 260) o += `<path d="M${x + 16 * Math.sin(t * 0.6 + y)} ${y} q16 -10 32 0 q16 10 32 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
          // far below: the jetty, the boathouse and the boat
          o += `<path d="M1380 780 H1980" stroke="${n ? '#6E5A70' : '#B08868'}" stroke-width="18"/>` + [1420, 1560, 1700, 1840, 1960].map((x) => `<path d="M${x} 780 V820" stroke="#5A4A52" stroke-width="8"/>`).join('');
          o += boathouse(p, 1240, 790, 0.42) + castleBoat(p, t, 1760, 810, 0.42);
          return o;
        },
      },
      {
        depth: 0.75,
        draw: () => {
          // the cliff face on the left, the castle on top of it, the stairs climbing up it in zigzags
          let o = roundTower(p, 220, 90, 260, -120, -260, true);
          o += `<g transform="translate(560 320) scale(0.9)">${westGable(p)}</g>`;
          o += `<path d="M-200 320 Q200 290 700 320 Q900 360 1000 560 Q1080 760 1120 1300 H-200Z" fill="${p.rock}" ${line(p)}/><path d="M-200 322 Q200 292 700 322" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>`;
          const zz = 'M640 330 L200 470 L820 600 L300 740 L1000 860';
          o += `<path d="${zz}" fill="none" stroke="${p.line}" stroke-width="46" stroke-linejoin="round"/><path d="${zz}" fill="none" stroke="${rockD}" stroke-width="40" stroke-linejoin="round"/><path d="${zz}" fill="none" stroke="${p.snow}" stroke-width="30" stroke-dasharray="6 10" stroke-linejoin="round"/>`;
          for (const [x, y] of [[420, 400], [520, 535], [560, 670]]) o += `<path d="M${x} ${y} l18 -6" stroke="${c.band}" stroke-width="5"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          // the landing, cut into the rock, and the next flight going down to the right
          let o = `<path d="M-200 900 H1500 L1640 960 L1780 1020 L1920 1080 L2060 1140 L2200 1200 L2340 1260 V1300 H-200Z" fill="${rockD}" ${line(p)}/>`;
          o += `<path d="M-200 904 H1500 M1500 900 L1500 960 H1640 V1020 H1780 V1080 H1920 V1140 H2060 V1200 H2200 V1260" fill="none" stroke="${p.snow}" stroke-width="10"/>`;
          o += `<path d="M-200 900 Q300 860 700 880 V900 H-200Z" fill="${p.rock}" ${line(p)}/>`;
          return o + lantern(p, t, 1420, 920, 1.1) + snowfall(t, span, n ? 14 : 22, 0.85);
        },
      },
      {
        depth: 1.3,
        front: true,
        draw: () => {
          let o = '';
          for (const x of [1700, 2040, 2380]) o += `<g ${line(p, 4)}><rect x="${x - 14}" y="${1000 + (x - 1700) * 0.4}" width="28" height="300" rx="8" fill="#8A5A3B"/><circle cx="${x}" cy="${1000 + (x - 1700) * 0.4}" r="18" fill="#6B4A33"/></g>`;
          o += `<path d="M1700 1010 Q1870 1140 2040 1146 Q2210 1280 2380 1282" fill="none" stroke="#C9A57A" stroke-width="10"/>`;
          return o + mound(p, -40, 1110, 380, 80)
        },
      },
      frontSnow(p),
    ],
  };
}
/** The west wing's gable end seen from the south, exactly as castleFront() draws it (centred on 0, base 0). */
const westGable = (p: Pal) => gableBlock(p, -120, 120, 0, -330, -520, [-250, -120]);

// Slottsbryggan: the castle's jetty at the foot of the cliff: the boathouse on the left, the castle's little boat
// moored at the end of the jetty, the cliff rising behind with Klipptrappan zigzagging up it and the castle on top
// (castleFront, from the south); at the cliff foot, half hidden behind a juniper and rocks, the mouth of Hemliga
// gången with one of the girls' chalk arrows. The fjord opens to the right.
function castleJetty(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2300, 170]),
      { depth: 0.12, draw: (_t, span) => peaks(p, 600, [[1500, 280, 540], [2000, 360, 600], [2500, 300, 560]]) + hills(p, span, 590, 12, p.far, 441) + `<rect x="-200" y="606" width="${span + 400}" height="700" fill="${p.water[0]}" ${line(p)}/>` },
      {
        depth: 0.4,
        draw: () => {
          let o = `<path d="M-200 1300 V300 Q300 250 900 300 Q1200 340 1300 560 Q1380 760 1500 1300Z" fill="${p.rock}" ${line(p)}/>`;
          o += `<g transform="translate(560 312) scale(0.42) translate(-560 -0)">${castleFront(p, 560 - 380, 1, 0)}</g>`;
          o += `<path d="M-200 306 Q300 256 900 306" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>`;
          const zz = 'M820 330 L300 470 L1000 600 L420 740 L1160 880';
          o += `<path d="${zz}" fill="none" stroke="${p.line}" stroke-width="36" stroke-linejoin="round"/><path d="${zz}" fill="none" stroke="${n ? '#8E98BC' : '#A3B0C6'}" stroke-width="30" stroke-linejoin="round"/><path d="${zz}" fill="none" stroke="${p.snow}" stroke-width="22" stroke-dasharray="5 8" stroke-linejoin="round"/>`;
          return o;
        },
      },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = `<path d="M1100 820 Q1300 800 ${span + 200} 810 V1300 H1100Z" fill="${p.water[0]}" ${line(p)}/>`;
          for (let y = 840; y < 1000; y += 40) for (let x = 1200 + ((y / 40) % 2) * 120; x < span + 200; x += 260) o += `<path d="M${x + 16 * Math.sin(t * 0.6 + y)} ${y} q16 -10 32 0 q16 10 32 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
          return o;
        },
      },
      {
        depth: 0.85,
        draw: (t, span) => {
          // the tunnel's mouth at the cliff foot, behind a juniper and rocks
          let o = `<path d="M60 860 V720 Q60 640 150 640 Q240 640 240 720 V860Z" fill="${n ? '#1E1A30' : '#3E3448'}" ${line(p)}/>` + softGlow(150, 760, 100, '#F6C945', n ? 0.4 : 0.2) +
            `<path d="M200 860 Q180 720 260 700 Q340 720 330 860Z" fill="${n ? '#4E6A7E' : '#6FA58A'}" ${line(p)}/><path d="M220 760 Q260 730 300 760" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/>` +
            `<path d="M20 870 Q40 820 100 830 Q140 850 130 870Z" fill="${p.rock}" ${line(p)}/><path d="M300 800 h60 m-18 -14 l18 14 l-18 14" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`;
          o += boathouse(p, 760, 870, 0.9);
          // the jetty out into the water, and the boat moored at the end
          o += `<rect x="1080" y="850" width="760" height="30" fill="${n ? '#6E5A70' : '#B08868'}" ${line(p)}/>` + Array.from({ length: 5 }, (_, i) => `<path d="M${1120 + i * 170} 880 V960" stroke="#5A4A52" stroke-width="12"/>`).join('');
          o += castleBoat(p, t, 2080, 872, 0.85);
          o += `<path d="M1820 860 Q1880 900 1940 846" fill="none" stroke="#C9A57A" stroke-width="5"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="900" width="${span + 400}" height="400" fill="${n ? '#6E5A70' : '#B08868'}" ${line(p)}/>`;
          for (let x = -200; x < span + 200; x += 90) o += `<path d="M${x} 900 V1300" stroke="${n ? '#5A4A60' : '#9A7458'}" stroke-width="4"/>`;
          o += `<path d="M-200 904 H${span + 200}" stroke="${p.snow}" stroke-width="10"/>`;
          return o + lantern(p, t, 1200, 940, 1.1) + snowfall(t, span, n ? 14 : 22, 0.85);
        },
      },
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) => [-20, span + 20].map((x) => `<g ${line(p, 4)}><rect x="${x - 30}" y="1000" width="60" height="300" rx="12" fill="#8A5A3B"/><ellipse cx="${x}" cy="1000" rx="30" ry="12" fill="${p.snow}"/></g>`).join('') +
          `<g ${line(p, 3)}><ellipse cx="220" cy="1150" rx="110" ry="40" fill="#C9A57A"/><ellipse cx="220" cy="1150" rx="70" ry="24" fill="none" stroke="#A88A5A" stroke-width="6"/></g>`,
      },
      frontSnow(p),
    ],
  };
}

// Istornet from outside: standing in the snow at its foot, outside the castle's north-west corner, looking up at the
// tower Elsa grew from ice: roundTower() at its biggest, with the three tall arched workshop windows high up, the
// small stair window lower down, the snowflake at the tip; the main hall going off to the left and the west wing to
// the right. Frost sparkles twinkle round it, and ice crystals grow out of the snow at its foot. At night it glows.
function iceTowerOutside(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1, magicLight: 1,
    layers: [
      skyLayer(p, `${id}-sky`, [1600, 150]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 620, 24, p.far, 451) + pineRow(p, span, 640, 150, 0.4, 0.6, 452) },
      {
        depth: 0.75,
        draw: (t) => {
          let o = hallBlock(p, -300, 760, 860, 440, 330, [560, 720]) + hallBlock(p, 1160, 2300, 860, 440, 330, [560, 720]);
          o += `<path d="M-300 436 H760 M1160 436 H2300" stroke="${p.snow}" stroke-width="12" stroke-linecap="round"/>`;
          o += (n ? softGlow(960, 440, 520, '#CFEFFC', 0.45) : '') + roundTower(p, 960, 230, 880, 60, -300, true);
          o += sparkles(t, [[640, 200], [1300, 160], [700, 520], [1240, 640], [820, 820], [1120, 360], [560, 760], [1400, 820]]);
          o += `<path d="M-300 860 H2300 V1300 H-300Z" fill="${p.snow}" ${line(p)}/>`;
          // ice crystals growing out of the snow at the tower's foot
          for (const [x, h, a] of [[700, 120, -20], [760, 180, -8], [820, 100, 12], [1100, 140, -10], [1170, 200, 6], [1240, 110, 22]]) o += `<path d="M${x - 20} 880 L${x} ${880 - h} L${x + 20} 880Z" fill="${n ? '#9FC3EE' : '#CFEFFC'}" ${line(p, 2.5)} transform="rotate(${a} ${x} 880)"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 920 Q${span / 2} 900 ${span + 200} 920 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // a frozen, glittering patch: Elsa's frost spreading over the snow
          o += `<ellipse cx="960" cy="1010" rx="520" ry="70" fill="${n ? '#9FC3EE' : '#CFEFFC'}" opacity="0.7"/>` + [[700, 1000], [900, 980], [1100, 1020], [1260, 990], [820, 1040]].map(([x, y]) => `<path d="M${x} ${y} l40 -10 M${x} ${y} l30 20 M${x} ${y} l-30 14" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`).join('');
          return o + sparkles(t, [[640, 1000], [1000, 1040], [1300, 1010]]) + snowfall(t, span, n ? 16 : 24, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 100) },
      frontSnow(p),
    ],
  };
}

// Stjärntornet from outside: at the foot of the slim, tallest tower at the castle's north-east corner, looking up:
// roundTower() as everywhere else, with the observatory's hatch on the roof (shut by day; open at night, lamp-lit,
// with the tip of Anna's planet telescope looking out), the east wing to the left and the main hall to the right, a
// little arched door at the tower's foot with a path trodden to it, a bench for star-watching.
function starTowerOutside(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  return {
    id, name, ground: 0.9, width: 1, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1600, 150]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 620, 24, p.far, 461) + pineRow(p, span, 640, 150, 0.4, 0.6, 462) },
      {
        depth: 0.75,
        draw: () => {
          let o = hallBlock(p, -300, 800, 860, 460, 350, [580, 730]) + hallBlock(p, 1120, 2300, 860, 460, 350, [580, 730]);
          o += `<path d="M-300 456 H800 M1120 456 H2300" stroke="${p.snow}" stroke-width="12" stroke-linecap="round"/>`;
          o += roundTower(p, 960, 160, 880, 220, -160, false);
          // the observatory's hatch on the roof
          if (n) o += softGlow(1010, 120, 120, '#F6C945', 0.6) + `<path d="M990 200 L1000 40 H1030 L1044 196Z" fill="#2A2050" ${line(p, 2.5)}/><path d="M996 150 L1040 140" stroke="#F6C945" stroke-width="6"/>` +
            `<g transform="rotate(-50 1016 90)"><rect x="996" y="40" width="24" height="90" rx="8" fill="#5FA8D6" ${line(p, 2.5)}/><rect x="992" y="30" width="32" height="16" rx="5" fill="#F2C14E" ${line(p, 2)}/></g>`;
          else o += `<path d="M990 200 L1000 40 H1030 L1044 196Z" fill="${c.band}" ${line(p, 2.5)}/><path d="M1016 40 V198" stroke="${c.roofShade}" stroke-width="3"/>`;
          // the little arched door at the tower's foot
          o += `<path d="M920 880 V790 Q960 750 1000 790 V880Z" fill="${c.band}" ${line(p)}/><circle cx="986" cy="836" r="5" fill="#F2C14E"/>`;
          if (n) o += `<ellipse cx="960" cy="900" rx="200" ry="26" fill="${p.window}" opacity="0.15"/>`;
          o += `<path d="M-300 860 H2300 V1300 H-300Z" fill="${p.snow}" ${line(p)}/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 920 Q${span / 2} 900 ${span + 200} 920 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          o += `<path d="M900 920 Q800 1100 860 1300 H1060 Q1020 1100 1000 920Z" fill="${p.snowShade}" opacity="0.6"/>`;
          o += `<g ${line(p)}><rect x="1300" y="960" width="320" height="24" rx="8" fill="#B08868"/><rect x="1300" y="900" width="320" height="22" rx="8" fill="#B08868"/><path d="M1330 984 V1040 M1590 984 V1040" stroke="#5A4A52" stroke-width="12"/></g><path d="M1300 960 H1620" stroke="${p.snow}" stroke-width="8" stroke-linecap="round"/>`;
          return o + lantern(p, t, 560, 980, 1.1) + snowfall(t, span, n ? 16 : 24, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 100) },
      frontSnow(p),
    ],
  };
}

export const GROUNDS: Background[] = [
  gate(DAY, 'porten', 'Porten'), gate(NIGHT, 'porten-night', 'Porten på kvällen'),
  kitchenGarden(DAY, 'kokstradgarden', 'Köksträdgården'), kitchenGarden(NIGHT, 'kokstradgarden-night', 'Köksträdgården på kvällen'),
  lookout(DAY, 'utsikten', 'Utsikten'), lookout(NIGHT, 'utsikten-night', 'Utsikten på kvällen'),
  cliffStairs(DAY, 'klipptrappan', 'Klipptrappan'), cliffStairs(NIGHT, 'klipptrappan-night', 'Klipptrappan på kvällen'),
  castleJetty(DAY, 'slottsbryggan', 'Slottsbryggan'), castleJetty(NIGHT, 'slottsbryggan-night', 'Slottsbryggan på kvällen'),
  iceTowerOutside(DAY, 'istornet-ext', 'Istornet utifrån'), iceTowerOutside(NIGHT, 'istornet-ext-night', 'Istornet utifrån på kvällen'),
  starTowerOutside(DAY, 'stjarntornet-ext', 'Stjärntornet utifrån'), starTowerOutside(NIGHT, 'stjarntornet-ext-night', 'Stjärntornet utifrån på kvällen'),
];
