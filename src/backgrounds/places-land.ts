// The kingdom beyond the home valley (docs/world-design.md §4): the mountains, the forest and lake, the coast and the
// farmland. Winter places use the show's DAY/NIGHT palettes; Sandviken, Fäboden and Midsommarängen are summer places
// (§7) and use SUMMER/SUMMER_NIGHT below, where `snow` is the grass. Rule 8: the windmill on the ridge is windmill(),
// as seen from Storgården; the cows are Storgården's cows.
import type { Background } from './index';
import { softGlow } from './christmas';
import { DAY, NIGHT, aurora, clouds, f, fence, hills, line, mound, pineRow, rock, sky, smoke, snowfall, stars, sunOrMoon, type Pal } from './kit';
import { flame, frontSnow, gull, peaks, skyLayer, windmill } from './places';
import { birch } from './places-town';

// ---------------------------------------------------------------- summer
export const SUMMER: Pal = {
  night: false, sky: ['#9FD8F5', '#CBEBFA', '#EAF7FD'], far: '#CFE6D8', line: '#8FA8CF', snow: '#A8D98A', snowShade: '#92C878',
  pine: '#6DBE8C', pineShade: '#58A877', trunk: '#B08868', wood: '#D0614F', woodDark: '#8E3F37', window: '#F6C945', water: ['#6EC3E8', '#A8DDF2'], rock: '#B7C3D6',
};
/** The light summer night: the sun just under the horizon, a rosy glow low in the sky. */
export const SUMMER_NIGHT: Pal = {
  night: true, sky: ['#3A3F7A', '#7A6EA8', '#E8A8B8'], far: '#8A8FC0', line: '#8A9BD0', snow: '#6E9A7A', snowShade: '#5E8A6E',
  pine: '#4F8C7E', pineShade: '#437A6E', trunk: '#7A6A70', wood: '#A84F48', woodDark: '#6E3532', window: '#F6C945', water: ['#5A79B8', '#8F9BD0'], rock: '#8C97B8',
};
export const summerSky = (p: Pal, id: string, sun: [number, number]) => ({
  depth: 0.02,
  draw: (t: number, span: number) => sky(p, id, span) + (p.night ? stars(t, span, 260, 20) + `<circle cx="${sun[0]}" cy="${sun[1] + 40}" r="56" fill="#FFF3C8"/><circle cx="${sun[0] + 24}" cy="${sun[1] + 26}" r="50" fill="${p.sky[0]}"/>` : sunOrMoon(p, sun[0], sun[1])) + clouds(p, span, 9),
});
export const flowers = (span: number, y0: number, y1: number, seed: number, n = 60) =>
  Array.from({ length: n }, (_, i) => {
    const x = ((i * 397 + seed * 131) % (span + 400)) - 200, y = y0 + ((i * 211 + seed * 17) % (y1 - y0));
    const c = ['#F4A6B8', '#FFFFFF', '#F2C14E', '#B9A2D8', '#D9577A'][i % 5];
    return `<g transform="translate(${x} ${y})"><circle cx="-5" cy="0" r="5" fill="${c}"/><circle cx="5" cy="0" r="5" fill="${c}"/><circle cx="0" cy="-5" r="5" fill="${c}"/><circle cx="0" cy="5" r="5" fill="${c}"/><circle r="3" fill="#F2C14E"/></g>`;
  }).join('');
const grass = (p: Pal, span: number, y: number) => `<path d="M-200 ${y} Q${span / 2} ${y - 20} ${span + 200} ${y} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;

/** Storgården's cow, as drawn there (white with dark patches, a bell). (x, y) = between the hooves. */
export function cow(p: Pal, x: number, y: number, s: number, flip: boolean): string {
  const white = p.night ? '#C9CDE6' : '#FFFFFF';
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" ${line(p, 3 / s)}>` +
    `<rect x="-90" y="-110" width="160" height="80" rx="34" fill="${white}"/><path d="M-60 -106 q20 30 50 10 q10 -10 -6 -18Z M20 -70 q30 -10 30 30 l-30 0Z" fill="#5A4A52" stroke="none"/>` +
    `<path d="M-80 -40 V0 M-40 -40 V0 M30 -40 V0 M56 -40 V0" stroke="${white}" stroke-width="18" stroke-linecap="round"/><path d="M-80 -40 V0 M-40 -40 V0 M30 -40 V0 M56 -40 V0" fill="none"/>` +
    `<path d="M60 -100 Q110 -150 130 -110 Q140 -70 110 -60 Q80 -60 70 -80Z" fill="${white}"/><ellipse cx="122" cy="-70" rx="22" ry="16" fill="#F4A6B8"/>` +
    `<path d="M80 -126 l-14 -18 M112 -134 l10 -20" stroke="#E0B44A" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="-104" r="5" fill="#3A3440" stroke="none"/>` +
    `<path d="M76 -82 q-6 26 10 36" fill="none" stroke="#5A4A52" stroke-width="4"/><circle cx="86" cy="-40" r="10" fill="#E0B44A"/>` +
    `<path d="M-90 -90 q-30 10 -24 50" fill="none" stroke="#5A4A52" stroke-width="5"/></g>`;
}
const lanternPost = (p: Pal, t: number, x: number, y: number, s: number) =>
  (p.night ? softGlow(x, y - 150 * s, 120 * s, '#F6C945', 0.65) : '') +
  `<g ${line(p, 3)}><rect x="${f(x - 6 * s)}" y="${f(y - 130 * s)}" width="${f(12 * s)}" height="${f(130 * s)}" fill="#5A4A52"/>` +
  `<rect x="${f(x - 18 * s)}" y="${f(y - 178 * s)}" width="${f(36 * s)}" height="${f(46 * s)}" rx="${f(7 * s)}" fill="${p.night ? '#F6C945' : '#FFF4E0'}"/><path d="M${f(x - 24 * s)} ${f(y - 178 * s)} h${f(48 * s)} l${f(-10 * s)} ${f(-16 * s)} h${f(-28 * s)}Z" fill="#5A4A52"/></g>` +
  (p.night ? flame(t, x, y - 140 * s, 0.22 * s, x) : '');
const sea = (p: Pal, t: number, span: number, y0: number, y1 = 1000) => {
  let o = `<rect x="-200" y="${y0}" width="${span + 400}" height="${1300 - y0}" fill="${p.water[0]}" ${line(p)}/>`;
  for (let y = y0 + 30; y < y1; y += 44) for (let x = -160 + ((y / 44) % 2) * 120; x < span + 200; x += 240) o += `<path d="M${f(x + 18 * Math.sin(t * 0.6 + y))} ${y} q18 -10 36 0 q18 10 36 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
  return o;
};
const redHouse = (p: Pal, x: number, base: number, w: number, h: number, col?: string) => {
  const red = col ?? (p.night ? '#8E3F4E' : '#C8453C');
  return `<g ${line(p)}><rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="${red}"/><path d="M${x - w / 2 - 16} ${base - h} L${x} ${base - h - w * 0.45} L${x + w / 2 + 16} ${base - h}Z" fill="${red}"/>` +
    `<path d="M${x - w / 2 - 16} ${base - h} L${x} ${base - h - w * 0.45} L${x + w / 2 + 16} ${base - h}" fill="none" stroke="${p.night ? '#4E5B8C' : '#6E5A70'}" stroke-width="20" stroke-linejoin="round"/><path d="M${x - w / 2 - 16} ${base - h} L${x} ${base - h - w * 0.45} L${x + w / 2 + 16} ${base - h}" fill="none" stroke="${p.snow}" stroke-width="8" stroke-linejoin="round"/>` +
    `<path d="M${x - w / 2} ${base - h} V${base} M${x + w / 2} ${base - h} V${base}" stroke="#FFFFFF" stroke-width="10"/>` +
    `<rect x="${x - w * 0.3 - 18}" y="${base - h * 0.7}" width="36" height="44" rx="5" fill="${p.window}"/><rect x="${x + w * 0.3 - 18}" y="${base - h * 0.7}" width="36" height="44" rx="5" fill="${p.window}"/><path d="M${x - 22} ${base} V${base - 70} H${x + 22} V${base}Z" fill="${p.night ? '#4A3F5E' : '#8A5A3B'}"/></g>`;
};

// ---------------------------------------------------------------- the mountains
// Norrskensfjället: the bare top of the highest fell, where the northern lights come closest: a stone cairn with a
// little pennant, the small red fell hut where sleepover trips spend the night (a lantern by its door), sledges and a
// woodpile, and all around below, the mountains. At night the aurora fills the whole sky.
function auroraFell(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: 1,
    layers: [
      { depth: 0.02, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 700, 110) + aurora(t, span) + `<g transform="translate(0 160)">${aurora(t + 7, span)}</g>` : sunOrMoon(p, 2200, 300)) + clouds(p, span, 12) },
      { depth: 0.1, draw: () => peaks(p, 760, [[200, 220, 520], [700, 300, 600], [1300, 240, 560], [1800, 320, 640], [2400, 260, 560], [2900, 220, 500]]) },
      {
        depth: 0.7,
        draw: (t, span) => {
          let o = `<path d="M-200 900 Q400 760 1200 750 Q2000 760 ${span + 200} 880 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // the cairn
          o += `<g ${line(p)}>` + [[1240, 800, 70], [1180, 790, 50], [1300, 790, 50], [1240, 730, 50], [1210, 690, 36], [1260, 680, 34], [1236, 640, 30]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}" fill="${p.rock}"/>`).join('') + `<path d="M1236 620 V520" stroke="#5A4A52" stroke-width="6"/><path d="M1236 520 l60 16 l-60 16Z" fill="#D9577A"/></g>`;
          // the fell hut
          o += `<g ${line(p)}><rect x="1600" y="640" width="360" height="200" fill="${n ? '#8E3F4E' : '#C8453C'}"/><path d="M1570 650 L1780 520 L1990 650Z" fill="${p.snow}"/><rect x="1750" y="720" width="60" height="120" fill="${n ? '#4A3F5E' : '#8A5A3B'}"/><rect x="1640" y="690" width="70" height="56" rx="6" fill="${p.window}"/><rect x="1860" y="690" width="70" height="56" rx="6" fill="${p.window}"/><rect x="1880" y="540" width="34" height="80" fill="${n ? '#8E3F4E' : '#C8453C'}"/></g>` + smoke(p, t, 1897, 530, 0.8) + lanternPost(p, t, 1700, 860, 0.9);
          o += `<g ${line(p, 2.5)}><path d="M2040 840 L2000 700 M2070 840 L2040 700" stroke="#C8453C" stroke-width="10"/></g>`;
          return o;
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 930 Q${span / 2} 900 ${span + 200} 930 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + rock(p, 400, 960, 1.2) + rock(p, 2300, 970, 1) + snowfall(t, span, n ? 10 : 16, 0.8) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
    ],
  };
}
// Fjällpasset: the only road east over the mountains: steep peaks either side, the road marked by tall snow poles
// with red tips, the stone shelter hut with its bell on a frame (rung for travellers lost in a snowstorm), a
// signpost east with a little orange-leafed tree painted on it for Trädlandet, and the wind blowing snow across.
function mountainPass(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.6,
    layers: [
      skyLayer(p, `${id}-sky`, [1250, 160]),
      { depth: 0.12, draw: () => peaks(p, 700, [[1250, 200, 400]]) },
      { depth: 0.35, draw: (_t, span) => `<path d="M-200 900 L-200 200 L300 120 L700 420 L1000 720 L1500 720 L1800 360 L2200 100 L${span + 200} 220 V900Z" fill="${p.rock}" ${line(p)}/>` + `<path d="M300 120 L380 200 L460 210 L520 300 M2200 100 L2120 190 L2060 200 L1980 300" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"/><path d="M-200 600 Q400 600 1000 760 H1500 Q2000 600 ${span + 200} 620 V900 H-200Z" fill="${p.snow}" ${line(p)}/>` },
      {
        depth: 0.75,
        draw: (t, span) => {
          let o = `<path d="M-200 860 Q${span / 2} 800 ${span + 200} 860 V1300 H-200Z" fill="${p.snow}" ${line(p)}/><path d="M800 860 Q1200 790 1600 860" fill="none" stroke="${p.snowShade}" stroke-width="40" stroke-linecap="round"/>`;
          for (const [x, y, s] of [[700, 860, 1], [1000, 820, 0.8], [1300, 810, 0.65], [1550, 830, 0.55], [1760, 850, 0.5]] as const) o += `<path d="M${x} ${y} V${y - 200 * s}" stroke="#5A4A52" stroke-width="${8 * s}"/><path d="M${x} ${y - 200 * s} V${y - 160 * s}" stroke="#D9453C" stroke-width="${10 * s}"/>`;
          // the stone shelter and its bell
          o += `<g ${line(p)}><path d="M100 860 V620 H520 V860Z" fill="${n ? '#8C97B8' : '#C9C3BA'}"/>` + [[120, 640], [260, 640], [400, 640], [180, 700], [330, 700], [120, 760], [260, 760], [400, 760]].map(([x, y]) => `<rect x="${x}" y="${y}" width="110" height="50" rx="12" fill="none" stroke="${n ? '#7A85A8' : '#ADA69B'}" stroke-width="4"/>`).join('') +
            `<path d="M70 630 L310 500 L550 630Z" fill="${p.snow}"/><path d="M270 860 V740 Q310 710 350 740 V860Z" fill="${n ? '#4A3F5E' : '#6B4A33'}"/><rect x="420" y="700" width="60" height="50" rx="6" fill="${p.window}"/></g>`;
          o += `<g ${line(p)}><path d="M580 860 V560 M720 860 V560 M560 560 H740" stroke="#6B4A33" stroke-width="14"/></g><g transform="rotate(${f(14 * Math.sin(t * 1.4))} 650 566)" ${line(p, 2.5)}><path d="M610 660 Q614 590 650 584 Q686 590 690 660Z" fill="#E0B64E"/><circle cx="650" cy="668" r="9" fill="#C9A35A"/><path d="M650 676 V720" stroke="#C9A57A" stroke-width="4"/></g>`;
          // the signpost east
          o += `<g ${line(p)}><path d="M2100 860 V600" stroke="#6B4A33" stroke-width="14"/><path d="M2000 620 H2260 L2300 660 L2260 700 H2000Z" fill="#E0C49A"/></g><path d="M2120 690 v-30" stroke="#8A5A3B" stroke-width="6"/><circle cx="2120" cy="650" r="22" fill="#EE9B3A"/><path d="M2170 660 h70 m-16 -12 l16 12 l-16 12" fill="none" stroke="#5A4A52" stroke-width="5"/>`;
          return o;
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 940 Q${span / 2} 920 ${span + 200} 940 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + Array.from({ length: 6 }, (_, i) => { const x = ((t * 400 + i * 500) % (span + 800)) - 400; return `<path d="M${f(x)} ${880 + i * 30} q120 -20 260 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.7"/>`; }).join('') + snowfall(t, span, 40, 0.9, 1, 13) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 100) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- forest and lake
// Storsjön: out on the wide frozen lake: the skating race track marked with little flags, a row of ice-fishing holes
// with stools and tip-up rods, a red warming hut on runners with smoke from its stove pipe, and the far shores of
// forest all round.
function bigLake(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const ice = n ? '#7F9BD0' : '#CFEFFC';
  return {
    id, name, ground: 0.9, width: 1.5, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [700, 170]),
      { depth: 0.15, draw: (_t, span) => hills(p, span, 600, 30, p.far, 601) + pineRow(p, span, 640, 90, 0.35, 0.55, 602) },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = `<rect x="-200" y="660" width="${span + 400}" height="700" fill="${ice}" ${line(p)}/>` + `<path d="M-200 700 Q600 680 1400 720 T${span + 200} 700" fill="none" stroke="#FFFFFF" stroke-width="6" opacity="0.8"/>`;
          // the race track's flags
          for (let i = 0; i < 12; i++) { const x = -100 + i * 260, y = 760; o += `<path d="M${x} ${y} V${y - 70}" stroke="#5A4A52" stroke-width="4"/><path d="M${x} ${y - 70} l34 10 l-34 10Z" fill="${['#D9453C', '#F2C14E', '#3F8F9A'][i % 3]}"/>`; }
          // the warming hut on runners
          o += `<g ${line(p)}><rect x="2200" y="600" width="300" height="180" fill="${n ? '#8E3F4E' : '#C8453C'}"/><path d="M2180 610 L2350 520 L2520 610Z" fill="${p.snow}"/><rect x="2320" y="680" width="56" height="100" fill="${n ? '#4A3F5E' : '#8A5A3B'}"/><rect x="2230" y="650" width="60" height="50" rx="6" fill="${p.window}"/><path d="M2190 790 H2510 q20 0 20 -14" fill="none" stroke="#5A4A52" stroke-width="8"/><rect x="2440" y="500" width="20" height="100" fill="#5A4A52"/></g>` + smoke(p, t, 2450, 500, 0.8);
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="860" width="${span + 400}" height="440" fill="${ice}" ${line(p)}/>` + `<path d="M200 1000 q300 -40 600 0 M1400 960 q300 -30 600 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
          // ice-fishing holes with stools and tip-up rods
          for (const x of [500, 1500, 2500]) o += `<ellipse cx="${x}" cy="960" rx="50" ry="16" fill="${n ? '#2A3A6A' : '#3A6A9A'}" ${line(p, 2.5)}/><g ${line(p, 2.5)}><path d="M${x + 60} 960 L${x - 10} 880" stroke="#8A5A3B" stroke-width="6"/><path d="M${x - 10} 880 V950" stroke="#5A4A52" stroke-width="2"/><rect x="${x - 120}" y="920" width="60" height="16" rx="5" fill="#C99A6B"/><path d="M${x - 110} 936 V970 M${x - 70} 936 V970" stroke="#8A5A3B" stroke-width="6"/></g><circle cx="${x - 10}" cy="${f(878 + 6 * Math.sin(t * 2 + x))}" r="6" fill="#D9453C"/>`;
          return o + mound(p, 1100, 900, 300, 40) + snowfall(t, span, n ? 14 : 20, 0.8);
        },
      },
      frontSnow(p),
    ],
  };
}
// Urskogen: deep in the old forest: huge mossy trunks, giant boulders furred with moss, ferns poking through the
// thin snow, moss that glows softly (brighter at night), and in the biggest stone a tiny round door with a lantern:
// maybe the tomtar live here.
function oldForest(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const moss = n ? '#4E8C70' : '#7CBF7A', trunk = n ? '#5E4A58' : '#7A5A44';
  const glowMoss = (t: number, pts: [number, number][]) => pts.map(([x, y], i) => softGlow(x, y, 40, '#9BF0C0', (n ? 0.55 : 0.25) * (0.7 + 0.3 * Math.sin(t + i))) + `<circle cx="${x}" cy="${y}" r="6" fill="#C8FFD8"/>`).join('');
  const bigTree = (x: number, w: number) => `<g ${line(p)}><path d="M${x - w / 2} 1300 L${x - w / 2 + 20} -200 H${x + w / 2 - 20} L${x + w / 2} 1300Z" fill="${trunk}"/><path d="M${x - w / 2 + 10} 300 q${w / 2} 40 ${w - 20} 0 V500 q-${w / 2} 40 -${w - 20} 0Z" fill="${moss}"/></g><path d="M${x - w / 2 - 20} 860 q${w / 2} -60 ${w + 40} 0" fill="none" stroke="${p.snow}" stroke-width="20" stroke-linecap="round"/>`;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: 1,
    layers: [
      { depth: 0.02, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 300, 30) : '') },
      { depth: 0.3, draw: (_t, span) => `<rect x="-200" y="-200" width="${span + 400}" height="1500" fill="${n ? '#3A4A6E' : '#BFD8D0'}" opacity="0.6"/>` + pineRow(p, span, 760, 90, 1.4, 2, 611) },
      {
        depth: 0.65,
        draw: (t, span) => {
          let o = `<path d="M-200 840 Q${span / 2} 820 ${span + 200} 840 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + bigTree(200, 180) + bigTree(1050, 140) + bigTree(2000, 200);
          // the giant stone with the tiny door
          o += `<path d="M1300 860 Q1280 640 1480 600 Q1700 580 1760 720 Q1800 820 1780 860Z" fill="${p.rock}" ${line(p)}/><path d="M1300 760 Q1400 620 1560 610 Q1700 620 1740 700 Q1600 660 1460 700 Q1360 730 1300 760Z" fill="${moss}"/>`;
          o += `<path d="M1500 860 V800 Q1530 770 1560 800 V860Z" fill="#8A5A3B" ${line(p, 2.5)}/><circle cx="1550" cy="830" r="4" fill="#F2C14E"/>` + softGlow(1590, 800, 60, '#F6C945', n ? 0.7 : 0.35) + `<rect x="1580" y="790" width="16" height="22" rx="4" fill="#F6C945" ${line(p, 2)}/>`;
          o += glowMoss(t, [[260, 420], [1080, 360], [1440, 660], [1620, 640], [2040, 460], [600, 840], [2400, 830]]);
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 920 Q${span / 2} 900 ${span + 200} 920 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          for (const x of [300, 900, 1900, 2300]) o += `<g transform="translate(${x} 950)">` + [-40, -15, 15, 40].map((a) => `<path d="M0 0 Q${a} -60 ${a * 2} -100" fill="none" stroke="${moss}" stroke-width="12" stroke-linecap="round"/>`).join('') + `</g>`;
          return o + `<path d="M600 1000 Q700 940 820 990 Q900 1030 820 1050 H620Z" fill="${moss}" ${line(p)}/>` + glowMoss(t, [[700, 990], [780, 1010]]) + snowfall(t, span, 8, 0.6);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => `<path d="M-200 -200 H140 L180 1300 H-200Z" fill="${trunk}" ${line(p, 4)}/><path d="M${span - 120} -200 H${span + 200} V1300 H${span - 160}Z" fill="${trunk}" ${line(p, 4)}/>` },
    ],
  };
}

// ---------------------------------------------------------------- the coast
/** A red boathouse on stilts over the water, as at Fiskeläget. */
const stiltHouse = (p: Pal, x: number, base: number, s: number) =>
  `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}>` + [-150, -50, 50, 150].map((dx) => `<rect x="${dx - 10}" y="-30" width="20" height="130" fill="#5A4A52"/>`).join('') +
  `</g>` + `<g transform="translate(${x} ${base - 30 * s}) scale(${s})">${redHouse(p, 0, 0, 340, 220)}</g>`;
// Fiskeläget: the fishing village: red boathouses on stilts along the shore, racks of nets drying, a rack of fish
// hanging to dry, the smokehouse smoking, rowing boats pulled up on the snowy shingle, and the skerries out at sea.
function fishingVillage(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2300, 170]),
      { depth: 0.15, draw: (t, span) => sea(p, t, span, 620, 760) + [300, 900, 2400].map((x, i) => `<path d="M${x - 80} 660 Q${x} 610 ${x + 80} 660Z" fill="${p.rock}" ${line(p)}/><path d="M${x - 50} 636 Q${x} 616 ${x + 50} 636" stroke="${p.snow}" stroke-width="8" fill="none"/>`).join('') + gull(1500 + 30 * Math.sin(t * 0.4), 300, 1) },
      {
        depth: 0.6,
        draw: (t) => stiltHouse(p, 400, 820, 0.9) + stiltHouse(p, 900, 820, 0.8) + `<g transform="translate(1400 800)">${redHouse(p, 0, 0, 260, 200, p.night ? '#6E5A70' : '#9AA3B8')}</g>` + smoke(p, t, 1400, 560, 1) + stiltHouse(p, 2200, 820, 0.85),
      },
      {
        depth: 0.85,
        draw: (_t, span) => {
          let o = `<path d="M-200 860 Q${span / 2} 830 ${span + 200} 860 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // net racks and the fish-drying rack
          o += `<g ${line(p)}><path d="M1700 860 V640 M1980 860 V640 M1680 650 H2000" stroke="#6B4A33" stroke-width="12"/></g><path d="M1700 660 Q1840 760 1980 660 L1980 760 Q1840 820 1700 760Z" fill="none" stroke="#5FA8D6" stroke-width="3"/>` + Array.from({ length: 8 }, (_, i) => `<path d="M${1720 + i * 34} 670 V${760 + Math.sin(i) * 20}" stroke="#5FA8D6" stroke-width="3"/>`).join('');
          o += `<g ${line(p)}><path d="M2200 860 V680 M2560 860 V680 M2180 690 H2580" stroke="#6B4A33" stroke-width="12"/></g>` + Array.from({ length: 8 }, (_, i) => `<path d="M${2230 + i * 44} 690 v24 q-14 30 0 70 q14 -40 0 -70Z" fill="#C9CDE0" ${line(p, 2)}/>`).join('');
          // rowing boats pulled up on the shore
          for (const [x, c] of [[600, '#3FB0A8'], [1180, '#F2C14E']] as const) o += `<g ${line(p)} transform="rotate(-6 ${x} 900)"><path d="M${x - 160} 870 H${x + 160} Q${x + 130} 930 ${x} 930 Q${x - 130} 930 ${x - 160} 870Z" fill="${c}"/><path d="M${x - 150} 870 Q${x} 830 ${x + 150} 870" fill="none" stroke="${p.snow}" stroke-width="10"/></g>`;
          return o;
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 940 Q${span / 2} 920 ${span + 200} 940 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + rock(p, 1600, 1000, 1.2) + snowfall(t, span, n ? 14 : 22, 0.8) },
      frontSnow(p),
    ],
  };
}
/** The striped lighthouse on Fyrudden: tall, white with red bands, a lantern room, its beam sweeping at night. */
export function stripedLighthouse(p: Pal, t: number, x: number, base: number, s: number): string {
  const a = t * 0.6;
  let o = '';
  if (p.night) o += `<g transform="translate(${x} ${base - 760 * s})" opacity="0.35"><path d="M0 0 L${f(1400 * Math.cos(a))} ${f(-120 + 160 * Math.sin(a))} L${f(1400 * Math.cos(a))} ${f(120 + 160 * Math.sin(a))}Z" fill="#FFF3C8"/></g>` + softGlow(x, base - 760 * s, 160 * s, '#F6C945', 0.8);
  o += `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}><path d="M-110 0 L-70 -680 H70 L110 0Z" fill="#FFFFFF"/>` +
    [[-60, -160], [-280, -380], [-500, -600]].map(([y0, y1]) => { const w0 = 110 - (-y0 / 680) * 40, w1 = 110 - (-y1 / 680) * 40; return `<path d="M${f(-w0)} ${y0} L${f(-w1)} ${y1} H${f(w1)} L${f(w0)} ${y0}Z" fill="#D9453C" stroke="none"/>`; }).join('') +
    `<path d="M-110 0 L-70 -680 H70 L110 0Z" fill="none"/><rect x="-100" y="-700" width="200" height="24" rx="6" fill="#5A4A52"/><rect x="-60" y="-800" width="120" height="100" rx="8" fill="${p.night ? '#F6C945' : '#FFF4C8'}"/><path d="M-80 -800 L0 -880 L80 -800Z" fill="#D9453C"/><path d="M0 -880 v-30" stroke="#5A4A52" stroke-width="6"/>` +
    `<path d="M-30 0 V-110 Q0 -140 30 -110 V0Z" fill="#6B4A33"/></g>`;
  return o;
}
// Fyrudden: the rocky point at the mouth of the fjord with the tall striped lighthouse, the keeper's little white
// house with blue trim, his bench where he tells stories of (friendly) sea creatures, and the open sea; at night
// the beam sweeps out across the water.
function lighthousePoint(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [600, 170]),
      { depth: 0.15, draw: (t, span) => sea(p, t, span, 640, 860) + [0, 1].map((k) => gull(600 + k * 900 + 40 * Math.sin(t * 0.3 + k), 340 + 30 * Math.sin(t * 0.5 + k), 1)).join('') + `<path d="M1900 700 q20 -30 40 0" fill="none" stroke="${n ? '#5A79B8' : '#5FA8D6'}" stroke-width="10" stroke-linecap="round"/><path d="M1960 690 q10 -30 30 -40" fill="none" stroke="${n ? '#5A79B8' : '#5FA8D6'}" stroke-width="10" stroke-linecap="round"/>` },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = `<path d="M-200 900 Q200 700 700 680 Q1100 680 1400 760 Q1700 840 ${span + 200} 860 V1300 H-200Z" fill="${p.rock}" ${line(p)}/><path d="M-100 820 Q300 690 700 684 Q1100 684 1400 764" fill="none" stroke="${p.snow}" stroke-width="22" stroke-linecap="round"/>`;
          o += stripedLighthouse(p, t, 700, 720, 0.72);
          o += redHouse(p, 1220, 780, 260, 170, n ? '#AEB4D6' : '#FFFFFF') + `<path d="M1090 610 H1350" stroke="#3F6FA8" stroke-width="8"/>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M-200 920 Q${span / 2} 890 ${span + 200} 920 V1300 H-200Z" fill="${p.rock}" ${line(p)}/><path d="M-200 924 Q${span / 2} 894 ${span + 200} 924" fill="none" stroke="${p.snow}" stroke-width="16"/>`;
          o += `<g ${line(p)}><rect x="1600" y="880" width="320" height="24" rx="8" fill="#B08868"/><rect x="1600" y="820" width="320" height="22" rx="8" fill="#B08868"/><path d="M1630 904 V960 M1890 904 V960" stroke="#5A4A52" stroke-width="12"/></g>`;
          return o + lanternPost(p, t, 1500, 960, 1) + snowfall(t, span, n ? 14 : 20, 0.8);
        },
      },
      frontSnow(p),
    ],
  };
}
const seal = (p: Pal, t: number, x: number, y: number, s: number, flip = false, i = 0) => {
  const lift = 4 * Math.sin(t * 1.2 + i);
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" ${line(p, 3 / s)}><path d="M-110 0 Q-120 -50 -40 -60 Q20 -70 50 ${f(-90 + lift)} Q90 ${f(-110 + lift)} 110 ${f(-80 + lift)} Q120 -40 80 -20 Q40 0 -110 0Z" fill="${p.night ? '#7A85A8' : '#9AA3B8'}"/>` +
    `<path d="M-110 0 q-30 -10 -40 10 q20 0 40 -10" fill="${p.night ? '#7A85A8' : '#9AA3B8'}"/><circle cx="94" cy="${f(-88 + lift)}" r="5" fill="#3A3440"/><circle cx="112" cy="${f(-78 + lift)}" r="5" fill="#3A3440"/><path d="M104 ${f(-72 + lift)} l14 -4 M104 ${f(-70 + lift)} l14 4" stroke="#5A4A52" stroke-width="2"/></g>`;
};
// Sälskären: smooth, rounded rocks out at sea with seals lying on them in the low winter sun (one lifts its head to
// bark at a passing boat), ice floes drifting, skerries beyond.
function sealRocks(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1600, 260]),
      { depth: 0.15, draw: (t, span) => sea(p, t, span, 640, 800) + [500, 1300, 2300].map((x) => `<path d="M${x - 70} 670 Q${x} 630 ${x + 70} 670Z" fill="${p.rock}" ${line(p)}/>`).join('') },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = '';
          for (const [x, w, h] of [[400, 600, 160], [1500, 700, 190], [2400, 500, 140]] as const) o += `<path d="M${x - w / 2} 860 Q${x - w / 3} ${860 - h} ${x} ${860 - h} Q${x + w / 3} ${860 - h} ${x + w / 2} 860Z" fill="${p.rock}" ${line(p)}/><path d="M${x - w / 4} ${870 - h} Q${x} ${856 - h} ${x + w / 5} ${866 - h}" stroke="${p.snow}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
          o += seal(p, t, 420, 730, 1, false, 0) + seal(p, t, 1420, 700, 1.1, true, 1) + seal(p, t, 1700, 720, 0.9, false, 2) + seal(p, t, 2400, 740, 0.8, true, 3);
          o += Array.from({ length: 5 }, (_, i) => { const x = ((i * 600 + t * 8) % (span + 400)) - 200; return `<path d="M${f(x)} ${900 + (i % 2) * 40} l60 -16 l90 6 l30 20 l-120 10Z" fill="${p.night ? '#C9D8FF' : '#FFFFFF'}" ${line(p, 2)}/>`; }).join('');
          return o;
        },
      },
      { depth: 1, draw: (t, span) => sea(p, t, span, 900, 1300) + `<path d="M-200 1300 Q300 980 900 1000 Q1300 1010 1500 1300Z" fill="${p.rock}" ${line(p)}/><path d="M100 1060 Q500 990 900 1004" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>` + snowfall(t, span, n ? 10 : 16, 0.8) },
      frontSnow(p),
    ],
  };
}
// Havsgrottan: inside the sea cave you can row into at low tide: in winter Elsa's frost has made it a glittering
// hall: frosted walls that sparkle, icicles from the roof, the water inside reflecting the light, a rowing boat
// pulled onto a rock shelf, and the cave mouth framing the sea and the sky.
function seaCave(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const wall = n ? '#3E4A78' : '#7A90B8', frost = n ? '#9FC3EE' : '#CFEFFC';
  const sparkle = (t: number, pts: [number, number][]) => pts.map(([x, y], i) => { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.3); const r = 6 + 8 * a; return `<path d="M${x} ${f(y - r)} L${f(x + r * 0.25)} ${f(y - r * 0.25)} L${f(x + r)} ${y} L${f(x + r * 0.25)} ${f(y + r * 0.25)} L${x} ${f(y + r)} L${f(x - r * 0.25)} ${f(y + r * 0.25)} L${f(x - r)} ${y} L${f(x - r * 0.25)} ${f(y - r * 0.25)}Z" fill="#FFFFFF" opacity="${f(0.4 + 0.6 * a)}"/>`; }).join('');
  return {
    id, name, ground: 0.9, width: 1.2, magicLight: 1,
    layers: [
      { depth: 0.1, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 500, 40) : sunOrMoon(p, 1200, 380)) + sea(p, t, span, 640, 900) },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${span + 200} V1300 H-200Z M760 860 V560 Q780 300 1100 280 Q1420 300 1460 560 V860Z" fill="${wall}" ${line(p)}/>`;
          for (let i = 0; i < 30; i++) { const x = ((i * 271) % (span + 200)) - 100, y = 60 + ((i * 173) % 760); if (x > 700 && x < 1520 && y > 260) continue; o += `<path d="M${x} ${y} q30 -20 70 -4 q20 20 -10 34 q-40 10 -60 -30Z" fill="${frost}" opacity="0.6" stroke="none"/>`; }
          for (let x = -100; x < span + 100; x += 70) o += `<path d="M${x} -200 V${40 + (x % 5) * 16} L${x + 14} ${110 + (x % 7) * 14} L${x + 28} ${40 + (x % 5) * 16} V-200Z" fill="${frost}" ${line(p, 2)}/>`;
          return o + sparkle(t, [[200, 300], [480, 180], [600, 520], [1620, 260], [1800, 460], [2000, 220], [340, 640], [1700, 700]]);
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="860" width="${span + 400}" height="440" fill="${n ? '#2A3A6A' : '#4A7AA8'}" ${line(p)}/>`;
          for (let y = 900; y < 1100; y += 40) o += `<path d="M${f(200 + 30 * Math.sin(t + y))} ${y} q40 -10 80 0 M${f(1400 + 30 * Math.sin(t * 0.8 + y))} ${y} q40 -10 80 0" stroke="${frost}" stroke-width="4" fill="none" opacity="0.7"/>`;
          o += `<path d="M-200 900 H700 Q760 960 700 1040 H-200Z" fill="${n ? '#4E5A86' : '#8EA2C8'}" ${line(p)}/><path d="M-200 904 H700" stroke="${frost}" stroke-width="10"/>`;
          o += `<g ${line(p)} transform="rotate(-4 380 900)"><path d="M200 880 H560 Q530 940 380 940 Q230 940 200 880Z" fill="#3FB0A8"/><path d="M300 870 L240 820 M460 870 L520 820" stroke="#B08868" stroke-width="8"/></g>`;
          return o + softGlow(1100, 700, 400, frost, n ? 0.3 : 0.2);
        },
      },
    ],
  };
}
// Sandviken: the kingdom's only sand beach, in summer: warm sand, the calm blue sea, a striped bathing hut, a
// sandcastle with a little flag, a bucket and spade, a parasol, and a little jetty to jump from.
function sandBeach(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const sand = n ? '#C9A88E' : '#F4DFA8';
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.4,
    layers: [
      summerSky(p, `${id}-sky`, [1900, 200]),
      { depth: 0.15, draw: (t, span) => hills(p, span, 620, 20, p.far, 621) + sea(p, t, span, 650, 860) },
      {
        depth: 0.6,
        draw: (t, span) => {
          let o = `<path d="M-200 860 Q${span / 2} 820 ${span + 200} 860 V1300 H-200Z" fill="${sand}" ${line(p)}/>` + `<path d="M-200 860 Q${span / 2} 820 ${span + 200} 860" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-dasharray="40 30" opacity="${f(0.6 + 0.3 * Math.sin(t))}"/>`;
          o += `<g ${line(p)}><rect x="200" y="620" width="200" height="220" fill="#FFFFFF"/>` + [220, 280, 340].map((x) => `<rect x="${x}" y="620" width="30" height="220" fill="#5FA8D6" stroke="none"/>`).join('') + `<path d="M180 620 L300 540 L420 620Z" fill="#D9453C"/><path d="M270 840 V720 H330 V840Z" fill="#8A5A3B"/></g>`;
          o += `<g ${line(p)}><rect x="1800" y="800" width="600" height="24" fill="#B08868"/>` + [1840, 1980, 2120, 2260, 2380].map((x) => `<path d="M${x} 824 V900" stroke="#5A4A52" stroke-width="10"/>`).join('') + `</g>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<path d="M-200 900 Q${span / 2} 880 ${span + 200} 900 V1300 H-200Z" fill="${sand}" ${line(p)}/>`;
          // the sandcastle
          o += `<g ${line(p)}><rect x="900" y="880" width="260" height="90" fill="#E8C977"/>` + [900, 1000, 1100].map((x) => `<rect x="${x}" y="830" width="60" height="60" fill="#E8C977"/><path d="M${x} 830 h12 v-14 h12 v14 h12 v-14 h12 v14 h12" fill="none"/>`).join('') + `<path d="M1030 830 V770" stroke="#5A4A52" stroke-width="4"/><path d="M1030 770 l30 10 l-30 10Z" fill="#D9577A"/></g>`;
          o += `<g ${line(p)}><path d="M1240 980 L1230 920 H1310 L1300 980Z" fill="#D9577A"/><path d="M1234 920 q36 -40 72 0" fill="none" stroke="#5A4A52" stroke-width="4"/><path d="M1340 980 L1380 880" stroke="#B08868" stroke-width="8"/><path d="M1368 880 h28 l-4 -34 h-20Z" fill="#F2C14E"/></g>`;
          o += `<g ${line(p)}><path d="M600 1000 V700" stroke="#5A4A52" stroke-width="8"/><path d="M420 720 Q600 560 780 720Z" fill="#F2C14E"/><path d="M510 720 Q600 600 690 720" fill="#FFFFFF"/></g>`;
          o += Array.from({ length: 6 }, (_, i) => `<path d="M${200 + i * 380} ${1100 + (i % 2) * 60} q10 -10 20 0" stroke="${n ? '#A8887E' : '#D8C088'}" stroke-width="4" fill="none"/>`).join('');
          return o;
        },
      },
    ],
  };
}

// ---------------------------------------------------------------- farmland
// Väderkvarnen: the old windmill on its ridge, close up: windmill() as Storgården sees it far off, its sails turning;
// sacks of flour by the door, a cart, and the farmland below with Storgården's red barn and the fjord far away.
function windmillRidge(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.2, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [400, 180]),
      { depth: 0.15, draw: (_t, span) => hills(p, span, 620, 20, p.far, 631) + `<rect x="-200" y="640" width="${span + 400}" height="30" fill="${p.water[1]}"/>` + hills(p, span, 700, 30, p.snow, 632, 800) + redHouse(p, 600, 720, 160, 90) + redHouse(p, 760, 724, 100, 60, n ? '#C9A85A' : '#F2C14E') + fence(p, 400, 900, 760) },
      {
        depth: 0.65,
        draw: (t, span) => `<path d="M-200 880 Q800 700 1400 720 Q2000 740 ${span + 200} 860 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + windmill(p, t, 1300, 790, 1.1) +
          [1480, 1560].map((x) => `<g ${line(p)}><path d="M${x - 40} 770 Q${x - 50} 690 ${x} 680 Q${x + 50} 690 ${x + 40} 770Z" fill="#F4EBC8"/><path d="M${x - 14} 684 l14 -14 l14 14" fill="none" stroke="#A89A8E" stroke-width="4"/></g>`).join('') +
          `<g ${line(p)}><rect x="800" y="720" width="220" height="60" rx="8" fill="#B08868"/><circle cx="840" cy="790" r="30" fill="#5A4A52"/><circle cx="990" cy="790" r="30" fill="#5A4A52"/><path d="M800 740 L700 700" stroke="#B08868" stroke-width="10"/></g>`,
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 940 Q${span / 2} 910 ${span + 200} 940 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + snowfall(t, span, n ? 14 : 22, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}
// Fäboden: the summer pasture: little grey timber huts on the hillside, the cows grazing with their bells, a fence of
// leaning poles, milk churns on a stand, flowers everywhere, and the mountains across the valley.
function summerPasture(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const grey = n ? '#7A7488' : '#A89E94';
  const hut = (x: number, base: number, s: number) => `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 3 / s)}><rect x="-120" y="-150" width="240" height="150" fill="${grey}"/>` + [0, 1, 2, 3, 4].map((i) => `<path d="M-120 ${-20 - i * 28} H120" stroke="#000000" stroke-opacity="0.12" stroke-width="5"/>`).join('') +
    `<path d="M-150 -150 L0 -250 L150 -150Z" fill="${n ? '#4E6A5A' : '#7CBF7A'}"/><path d="M-20 0 V-90 H20 V0Z" fill="${n ? '#4A3F5E' : '#6B4A33'}"/><rect x="50" y="-110" width="40" height="36" rx="4" fill="${p.window}"/></g>`;
  return {
    id, name, ground: 0.9, width: 1.3, magicLight: n ? 1 : 0.4,
    layers: [
      summerSky(p, `${id}-sky`, [2100, 200]),
      { depth: 0.12, draw: () => peaks({ ...p, snow: n ? '#C9D3EE' : '#FFFFFF' }, 640, [[300, 280, 600], [900, 340, 640], [1600, 300, 600], [2300, 360, 680]]) },
      { depth: 0.3, draw: (_t, span) => hills(p, span, 640, 40, n ? '#5E8A6E' : '#BFE3A8', 641) + pineRow(p, span, 680, 120, 0.4, 0.6, 642) },
      {
        depth: 0.65,
        draw: (t, span) => `<path d="M-200 900 Q400 640 1200 660 Q2000 680 ${span + 200} 820 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + flowers(span, 700, 880, 3, 40) + hut(500, 720, 0.9) + hut(860, 700, 0.75) + hut(1900, 720, 0.8) + smoke(p, t, 500, 560, 0.7) +
          cow(p, 1300, 800, 0.8, false) + cow(p, 2200, 820, 0.7, true),
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = grass(p, span, 920) + flowers(span, 950, 1250, 7, 50);
          for (let x = 1500; x < span + 100; x += 90) o += `<path d="M${x} 940 L${x + 60} 800" stroke="#A88A6A" stroke-width="8" stroke-linecap="round"/>`;
          o += `<path d="M1480 880 H${span + 200} M1480 840 H${span + 200}" stroke="#A88A6A" stroke-width="8"/>`;
          o += `<g ${line(p)}><rect x="300" y="880" width="220" height="20" fill="#B08868"/><path d="M320 900 V960 M500 900 V960" stroke="#5A4A52" stroke-width="10"/>` + [350, 420, 480].map((x) => `<path d="M${x - 24} 880 V820 Q${x} 806 ${x + 24} 820 V880Z" fill="#C9CDE0"/>`).join('') + `</g>`;
          return o + cow(p, 1000, 1010, 1, false);
        },
      },
    ],
  };
}
// Älvby: the little village by the river: the ferry on its rope across the dark winter water, edged with ice; the
// general store with its sign and goods on the porch; the red village hall with lanterns strung for the dance; small
// red houses and a birch.
function riverVillage(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id, name, ground: 0.9, width: 1.5, magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2400, 170]),
      { depth: 0.15, draw: (_t, span) => hills(p, span, 600, 30, p.far, 651) + pineRow(p, span, 620, 120, 0.4, 0.6, 652) + [300, 600, 1700, 2100].map((x, i) => redHouse(p, x, 700, 120 + (i % 2) * 30, 80)).join('') },
      {
        depth: 0.45,
        draw: (t, span) => {
          let o = sea(p, t, span, 720, 820) + `<path d="M-200 720 H${span + 200} M-200 820 H${span + 200}" stroke="${p.snow}" stroke-width="20"/>`;
          o += `<path d="M-200 760 H${span + 200}" stroke="#5A4A52" stroke-width="3"/>`;
          const fx = 1200 + 200 * Math.sin(t * 0.05);
          o += `<g ${line(p)}><rect x="${f(fx - 160)}" y="750" width="320" height="34" fill="#B08868"/><path d="M${f(fx - 160)} 750 V720 M${f(fx + 160)} 750 V720 M${f(fx - 160)} 724 H${f(fx + 160)}" stroke="#6B4A33" stroke-width="6" fill="none"/><path d="M${f(fx - 60)} 750 V700 Q${f(fx)} 690 ${f(fx + 60)} 700 V750Z" fill="${n ? '#8E3F4E' : '#C8453C'}"/></g>`;
          return o;
        },
      },
      {
        depth: 0.7,
        draw: (t, span) => {
          let o = `<path d="M-200 860 Q${span / 2} 830 ${span + 200} 860 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // the general store: a yellow house with a porch and a sign
          o += redHouse(p, 600, 860, 380, 260, n ? '#C9A85A' : '#F2C14E') + `<g ${line(p)}><rect x="440" y="560" width="320" height="56" rx="8" fill="#FFF9EF"/><rect x="380" y="800" width="440" height="20" fill="#B08868"/></g><text x="600" y="600" font-family="Georgia, serif" font-size="34" fill="#5A4A52" text-anchor="middle">Lanthandel</text>` +
            `<g ${line(p)}><rect x="420" y="760" width="60" height="40" fill="#C99A6B"/><rect x="720" y="760" width="50" height="40" rx="10" fill="#C9CDE0"/></g>`;
          // the village hall with lanterns strung for the dance
          o += redHouse(p, 1700, 860, 560, 300) + `<path d="M1420 560 Q1700 620 1980 560" fill="none" stroke="#5A4A52" stroke-width="3"/>` + Array.from({ length: 9 }, (_, i) => { const x = 1420 + i * 70, y = 560 + 60 * Math.sin((i / 8) * Math.PI) * 0.5; return (n ? `<circle cx="${x}" cy="${f(y + 14)}" r="18" fill="#F6C945" opacity="0.35"/>` : '') + `<circle cx="${x}" cy="${f(y + 14)}" r="9" fill="${['#F6C945', '#D9577A', '#3FB0A8'][i % 3]}" ${line(p, 1.5)}/>`; }).join('');
          o += birch(p, 1100, 860, 0.9) + birch(p, 2300, 860, 1);
          return o + smoke(p, t, 600, 520, 0.8);
        },
      },
      { depth: 1, draw: (t, span) => `<path d="M-200 940 Q${span / 2} 920 ${span + 200} 940 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` + lanternPost(p, t, 1200, 980, 1.1) + snowfall(t, span, n ? 14 : 22, 0.85) },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -40, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}
// Midsommarängen: the big meadow at midsummer: the maypole dressed in leaves and flowers with its two rings, ribbons
// fluttering; long tables with flower wreaths; birches at the edges, flowers everywhere, a kite in the sky; in the
// light summer night, lanterns along the tables.
function midsummerMeadow(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const leaf = n ? '#4E8C70' : '#6DBE8C';
  return {
    id, name, ground: 0.9, width: 1.4, magicLight: n ? 1 : 0.4,
    layers: [
      summerSky(p, `${id}-sky`, [2400, 220]),
      { depth: 0.15, draw: (t, span) => hills(p, span, 640, 30, n ? '#5E8A6E' : '#BFE3A8', 661) + pineRow(p, span, 660, 140, 0.4, 0.6, 662) + `<path d="M1700 ${f(240 + 20 * Math.sin(t))} l40 -50 l40 50 l-40 50Z" fill="#D9577A" ${line(p, 2)}/><path d="M1740 ${f(340 + 20 * Math.sin(t))} q-40 100 -200 320" fill="none" stroke="#5A4A52" stroke-width="2"/>` },
      {
        depth: 0.65,
        draw: (t, span) => {
          let o = grass(p, span, 860) + flowers(span, 870, 960, 11, 40) + birch(p, 200, 880, 1) + birch(p, 2400, 880, 1.1);
          // the maypole
          const mx = 1300;
          o += `<g ${line(p)}><rect x="${mx - 16}" y="220" width="32" height="660" fill="${leaf}"/><rect x="${mx - 260}" y="340" width="520" height="28" rx="12" fill="${leaf}"/></g>`;
          for (const sd of [-1, 1]) o += `<circle cx="${mx + sd * 200}" cy="470" r="100" fill="none" stroke="${leaf}" stroke-width="22"/><circle cx="${mx + sd * 200}" cy="470" r="100" fill="none" ${line(p, 2)}/>` + [0, 1, 2, 3].map((i) => `<circle cx="${f(mx + sd * 200 + 100 * Math.cos(i * 1.6))}" cy="${f(470 + 100 * Math.sin(i * 1.6))}" r="12" fill="${['#F4A6B8', '#FFFFFF', '#F2C14E', '#B9A2D8'][i]}"/>`).join('');
          o += Array.from({ length: 10 }, (_, i) => `<circle cx="${mx + (i % 2 ? 10 : -10)}" cy="${260 + i * 60}" r="12" fill="${['#F4A6B8', '#FFFFFF', '#F2C14E'][i % 3]}"/>`).join('');
          o += [-1, 1].map((sd) => `<path d="M${mx + sd * 20} 240 q${sd * 40} ${f(60 + 10 * Math.sin(t * 2))} ${sd * 20} ${f(160 + 10 * Math.sin(t * 2))}" fill="none" stroke="${sd < 0 ? '#5FA8D6' : '#F2C14E'}" stroke-width="10" stroke-linecap="round"/>`).join('');
          // long tables with wreaths
          for (const x of [400, 2000]) o += `<g ${line(p)}><rect x="${x - 240}" y="800" width="480" height="20" fill="#FFFFFF"/><path d="M${x - 220} 820 V880 M${x + 220} 820 V880" stroke="#B08868" stroke-width="10"/></g>` + [-150, 0, 150].map((dx) => `<ellipse cx="${x + dx}" cy="796" rx="36" ry="10" fill="none" stroke="${leaf}" stroke-width="8"/><circle cx="${x + dx - 20}" cy="792" r="6" fill="#F4A6B8"/><circle cx="${x + dx + 18}" cy="794" r="6" fill="#F2C14E"/>`).join('') + (n ? softGlow(x, 760, 120, '#F6C945', 0.5) + `<rect x="${x - 10}" y="760" width="20" height="30" rx="5" fill="#F6C945"/>` : '');
          return o;
        },
      },
      { depth: 1, draw: (_t, span) => grass(p, span, 940) + flowers(span, 960, 1260, 19, 60) },
    ],
  };
}

export const LAND: Background[] = [
  auroraFell(DAY, 'norrskensfjallet', 'Norrskensfjället'), auroraFell(NIGHT, 'norrskensfjallet-night', 'Norrskensfjället på kvällen'),
  mountainPass(DAY, 'fjallpasset', 'Fjällpasset'), mountainPass(NIGHT, 'fjallpasset-night', 'Fjällpasset på kvällen'),
  bigLake(DAY, 'storsjon', 'Storsjön'), bigLake(NIGHT, 'storsjon-night', 'Storsjön på kvällen'),
  oldForest(DAY, 'urskogen', 'Urskogen'), oldForest(NIGHT, 'urskogen-night', 'Urskogen på kvällen'),
  fishingVillage(DAY, 'fiskelaget', 'Fiskeläget'), fishingVillage(NIGHT, 'fiskelaget-night', 'Fiskeläget på kvällen'),
  lighthousePoint(DAY, 'fyrudden', 'Fyrudden'), lighthousePoint(NIGHT, 'fyrudden-night', 'Fyrudden på kvällen'),
  sealRocks(DAY, 'salskaren', 'Sälskären'), sealRocks(NIGHT, 'salskaren-night', 'Sälskären på kvällen'),
  seaCave(DAY, 'havsgrottan', 'Havsgrottan'), seaCave(NIGHT, 'havsgrottan-night', 'Havsgrottan på kvällen'),
  sandBeach(SUMMER, 'sandviken', 'Sandviken'), sandBeach(SUMMER_NIGHT, 'sandviken-night', 'Sandviken på kvällen'),
  windmillRidge(DAY, 'vaderkvarnen', 'Väderkvarnen'), windmillRidge(NIGHT, 'vaderkvarnen-night', 'Väderkvarnen på kvällen'),
  summerPasture(SUMMER, 'faboden', 'Fäboden'), summerPasture(SUMMER_NIGHT, 'faboden-night', 'Fäboden på kvällen'),
  riverVillage(DAY, 'alvby', 'Älvby'), riverVillage(NIGHT, 'alvby-night', 'Älvby på kvällen'),
  midsummerMeadow(SUMMER, 'midsommarangen', 'Midsommarängen'), midsummerMeadow(SUMMER_NIGHT, 'midsommarangen-night', 'Midsommarängen på kvällen'),
];
