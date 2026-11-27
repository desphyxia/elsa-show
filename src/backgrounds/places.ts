// The places of Elsas Vinterland. Every place: sky (far, still), far land, middle,
// the characters' ground (depth 1) and a little foreground framing (in front).
import type { Background } from './index';
import { ROOMS } from './rooms';
import {
  DAY, NIGHT, aurora, bigTrunk, cabin, castle, clouds, cornerBranch, cottage, f, fence, hills, line, mound, pine, pineRow,
  rock, sky, smoke, snowfall, stars, sunOrMoon, woodpile, type Pal,
} from './kit';

const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** Sky layer shared by most places. */
const skyLayer = (p: Pal, id: string, sun: [number, number]) => ({
  depth: 0.02,
  draw: (t: number, span: number) => sky(p, id, span) + (p.night ? stars(t, span, 560) + aurora(t, span) : '') + sunOrMoon(p, sun[0], sun[1]) + clouds(p, span, 3),
});

/** Front snowfall (bigger, fewer flakes in front of the characters). */
const frontSnow = (p: Pal) => ({ depth: 1.25, front: true, draw: (t: number, span: number) => snowfall(t, span, p.night ? 6 : 9, 0.85, 1.9, 31) });

// ---------------------------------------------------------------- Snökullen
/** Snökullen's sledding slope (episode 2): a flat top on the left, then the slope down to the right. */
export const SLED_SLOPE = { top: 0.78, from: 0.45, to: 1.15 };
const slopeGround = (x: number) => SLED_SLOPE.top + (0.9 - SLED_SLOPE.top) * smooth((x - SLED_SLOPE.from) / (SLED_SLOPE.to - SLED_SLOPE.from));

function snowyHill(p: Pal, id: string, name: string, slope = false): Background {
  return {
    id,
    name,
    ground: 0.9,
    ...(slope ? { groundAt: slopeGround } : {}),
    width: slope ? 1.7 : 1.25,
    magicLight: p.night ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1580, 180]),
      {
        depth: 0.3,
        draw: () =>
          // the castle with Elsa's ice tower, far off across the valley (docs/world-design.md §8)
          castle(p, 1200, 572, 1.5) +
          `<path d="M-200 640 Q300 520 640 600 Q980 500 1300 590 Q1620 520 2400 600 V1300 H-200Z" fill="${p.far}" ${line(p)}/>` +
          cottage(p, 1610, 600, 0.9) + pine(p, 1470, 650, 0.75) + pine(p, 1790, 650, 0.95) + pine(p, 1880, 670, 0.7),
      },
      { depth: 0.6, draw: () => pine(p, 250, 700, 1.0) + pine(p, 110, 720, 0.8) + pine(p, 2080, 720, 0.9) + pine(p, 2330, 700, 1.05) },
      slope
        ? {
            depth: 1,
            draw: (t, span) => {
              const pts: string[] = [];
              for (let x = -200; x <= span + 200; x += 40) pts.push(`${x} ${f(slopeGround(x / 1920) * 1080)}`);
              return (
                `<path d="M${pts.join(' L')} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
                // a sled track down the slope and a couple of soft snow lines
                `<path d="M${f(0.55 * 1920)} ${f(slopeGround(0.55) * 1080 + 50)} Q${f(0.9 * 1920)} ${f(slopeGround(0.9) * 1080 + 70)} ${f(1.4 * 1920)} 1040" fill="none" stroke="${p.snowShade}" stroke-width="12" stroke-linecap="round"/>` +
                `<path d="M150 ${f(SLED_SLOPE.top * 1080 + 140)} Q500 ${f(SLED_SLOPE.top * 1080 + 110)} 800 ${f(SLED_SLOPE.top * 1080 + 150)}" fill="none" stroke="${p.snowShade}" stroke-width="8" stroke-linecap="round"/>` +
                snowfall(t, span, p.night ? 20 : 36, p.night ? 0.8 : 0.9)
              );
            },
          }
        : {
            depth: 1,
            draw: (t, span) =>
              `<path d="M-200 760 Q480 680 980 740 Q1460 690 2400 750 Q2700 720 2900 760 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
              `<path d="M200 860 Q600 830 900 870 M1150 900 Q1450 870 1750 905 M1950 880 Q2150 860 2350 885" fill="none" stroke="${p.snowShade}" stroke-width="8" stroke-linecap="round"/>` +
              snowfall(t, span, p.night ? 20 : 36, p.night ? 0.8 : 0.9),
          },
      { depth: 1.3, front: true, draw: () => mound(p, -60, 1110, 520, 110) + mound(p, slope ? 3300 : 2420, 1110, 460, 95) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Kristoffers stuga / Kvällsstugan
function cabinPlace(p: Pal, id: string, name: string): Background {
  return {
    id,
    name,
    ground: 0.9,
    width: 1.25,
    magicLight: p.night ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1700, 160]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 640, 30, p.far, 11) + pineRow(p, span, 660, 170, 0.45, 0.7, 12) },
      { depth: 0.6, draw: (_t, span) => pineRow(p, span, 790, 420, 1.1, 1.4, 13, (x) => x > 250 && x < 1050) },
      {
        depth: 0.9,
        draw: (t) =>
          cabin(p, t, 560, 860, 1.55) + woodpile(p, 1130, 866, 1.05) + fence(p, 1560, 2600, 876) +
          (p.night
            ? // a lantern by the door with a warm pool of light
              `<circle cx="720" cy="610" r="90" fill="${p.window}" opacity="0.25"/><g ${line(p, 3)}><rect x="704" y="590" width="32" height="44" rx="7" fill="${p.window}"/><path d="M704 590 h32 l-5 -12 h-22Z" fill="#6E5A50"/></g>`
            : ''),
      },
      {
        depth: 1,
        draw: (t, span) =>
          hills(p, span, 845, 10, p.snow, 14, 700) +
          `<path d="M560 870 Q620 940 680 1000 Q740 1060 800 1100" fill="none" stroke="${p.snowShade}" stroke-width="44" stroke-linecap="round" opacity="0.8"/>` +
          (p.night ? `<ellipse cx="390" cy="905" rx="200" ry="30" fill="${p.window}" opacity="0.14"/><ellipse cx="730" cy="905" rx="200" ry="30" fill="${p.window}" opacity="0.14"/>` : '') +
          snowfall(t, span, p.night ? 18 : 30, p.night ? 0.8 : 0.9),
      },
      { depth: 1.3, front: true, draw: () => mound(p, -40, 1110, 560, 120) + cornerBranch(p, -60, 1) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Granskogen
function forest(): Background {
  const p = DAY;
  const mist: Pal = { ...p, pine: '#CFE9E1', pineShade: '#BEDFD5', line: '#B9D3EA', trunk: '#C9B8A8' };
  const midPal: Pal = { ...p, pine: '#AEDCC3', pineShade: '#98CFB2' };
  return {
    id: 'forest',
    name: 'Granskogen',
    ground: 0.9,
    width: 1.7,
    magicLight: 0.6,
    layers: [
      { depth: 0.02, draw: (_t, span) => sky(p, 'forest-sky', span) },
      { depth: 0.2, draw: (_t, span) => hills(mist, span, 700, 20, '#EEF6FA', 21) + pineRow(mist, span, 720, 110, 0.8, 1.2, 22) },
      {
        depth: 0.5,
        draw: (t, span) => {
          // soft light shafts between the trees, swaying very slowly
          let shafts = '';
          for (let x = 200; x < span; x += 620) {
            const sw = 30 * Math.sin(t * 0.2 + x);
            shafts += `<path d="M${f(x + sw)} -50 L${f(x + 140 + sw)} -50 L${f(x + 420)} 900 L${f(x + 200)} 900Z" fill="#FFFFFF" opacity="0.28"/>`;
          }
          return pineRow(midPal, span, 790, 200, 1.4, 1.9, 23) + shafts;
        },
      },
      { depth: 0.8, draw: (_t, span) => pineRow(p, span, 860, 520, 2.0, 2.5, 24) },
      {
        depth: 1,
        draw: (t, span) =>
          hills(p, span, 850, 14, p.snow, 25, 640) +
          `<path d="M100 960 Q900 920 1700 970 Q2500 930 3300 975" fill="none" stroke="${p.snowShade}" stroke-width="10" stroke-linecap="round"/>` +
          snowfall(t, span, 40, 0.85),
      },
      {
        depth: 1.4,
        front: true,
        draw: (_t, span) => {
          let out = '';
          for (let x = 120; x < span; x += 1500) out += bigTrunk(p, x, 70);
          return out + mound(p, 700, 1120, 600, 110);
        },
      },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Bäcken
/** The stream runs between stage x 0.48 and 0.74 (screen widths). */
export const STREAM = { x0: 0.48, x1: 0.74 };
function stream(): Background {
  const p = DAY;
  const a = STREAM.x0 * 1920;
  const b = STREAM.x1 * 1920;
  return {
    id: 'stream',
    name: 'Bäcken',
    ground: 0.9,
    width: 1.25,
    magicLight: 0.55,
    layers: [
      skyLayer(p, 'stream-sky', [1450, 170]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 650, 26, p.far, 31) + pineRow(p, span, 670, 190, 0.5, 0.75, 32) },
      { depth: 0.65, draw: (_t, span) => pineRow(p, span, 800, 380, 1.0, 1.3, 33, (x) => x > a - 150 && x < b + 150) },
      {
        depth: 1,
        draw: (t, span) => {
          // the stream runs from the far bank toward us, widening in perspective; ripples drift down toward the viewer
          const mid = (a + b) / 2;
          const topW = (b - a) * 0.28;
          const yTop = 800;
          const edgeL = (y: number) => mid - topW / 2 - ((b - a) / 2 - topW / 2) * ((y - yTop) / (1080 - yTop)) + 25 * Math.sin(y / 60);
          const edgeR = (y: number) => mid + topW / 2 + ((b - a) / 2 - topW / 2) * ((y - yTop) / (1080 - yTop)) + 25 * Math.sin(y / 60 + 1);
          const left: string[] = [];
          const right: string[] = [];
          for (let y = yTop; y <= 1300; y += 25) {
            left.push(`${f(edgeL(Math.min(y, 1080)) - (y > 1080 ? (y - 1080) * 0.3 : 0))} ${y}`);
            right.push(`${f(edgeR(Math.min(y, 1080)) + (y > 1080 ? (y - 1080) * 0.3 : 0))} ${y}`);
          }
          const waterD = `M${left.join(' L')} L${right.reverse().join(' L')}Z`;
          let ripples = '';
          for (let i = 0; i < 16; i++) {
            const u = (i / 16 + t * 0.12) % 1;
            const y = yTop + 20 + u * 300;
            const w = edgeR(y) - edgeL(y);
            const x = edgeL(y) + w * (0.2 + 0.6 * ((i * 0.37) % 1));
            ripples += `<path d="M${f(x)} ${f(y)} q${f(8 + 14 * u)} ${f(-4 - 4 * u)} ${f(16 + 28 * u)} 0" fill="none" stroke="#FFFFFF" stroke-width="${f(3 + 3 * u)}" stroke-linecap="round" opacity="${(0.85 * Math.sin(Math.PI * u)).toFixed(2)}"/>`;
          }
          return (
            hills(p, span, 845, 10, p.snow, 34, 700) +
            `<defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.water[1]}"/><stop offset="1" stop-color="${p.water[0]}"/></linearGradient></defs>` +
            `<path d="${waterD}" fill="url(#water)" ${line(p)}/>` +
            ripples +
            rock(p, edgeL(1010) - 10, 1010, 0.8) + rock(p, edgeR(960) + 10, 965, 0.6) + rock(p, mid + 20, 930, 0.4) +
            snowfall(t, span, 30, 0.9)
          );
        },
      },
      { depth: 1.3, front: true, draw: () => mound(p, -40, 1110, 520, 110) + cornerBranch(p, 2560, -1) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Stora granen
function bigSpruce(): Background {
  const p = DAY;
  const giant = (x: number, base: number) => {
    let tiers = '';
    for (let i = 0; i < 6; i++) {
      const w = 520 - i * 70;
      const y = base - 40 - i * 125;
      tiers += `<path d="M${x - w / 2} ${y} Q${x - w / 4} ${y - 150} ${x} ${y - 230} Q${x + w / 4} ${y - 150} ${x + w / 2} ${y} Q${x} ${y + 40} ${x - w / 2} ${y}Z" fill="${p.pine}"/>`;
      tiers += `<path d="M${x - w / 2 + 30} ${y - 10} Q${x} ${y + 18} ${x + w / 2 - 30} ${y - 10} Q${x} ${y - 4} ${x - w / 2 + 30} ${y - 10}Z" fill="${p.snow}" stroke="none"/>`;
    }
    return (
      `<g ${line(p, 4)}>` +
      `<rect x="${x - 40}" y="${base - 200}" width="80" height="210" rx="20" fill="${p.trunk}"/>` +
      // the cozy hollow under the lowest branches: the hares' home
      `<ellipse cx="${x}" cy="${base - 30}" rx="230" ry="70" fill="#4E7F72" stroke="none" opacity="0.55"/>` +
      tiers +
      `</g>`
    );
  };
  return {
    id: 'big-spruce',
    name: 'Stora granen',
    ground: 0.9,
    width: 1.3,
    magicLight: 0.55,
    layers: [
      skyLayer(p, 'spruce-sky', [300, 170]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 660, 30, p.far, 41) + pineRow(p, span, 680, 180, 0.5, 0.8, 42) },
      { depth: 0.7, draw: () => giant(1480, 860) + pine(p, 260, 820, 1.2) + pine(p, 760, 840, 0.9) + pine(p, 2280, 830, 1.3) },
      {
        depth: 1,
        draw: (t, span) =>
          hills(p, span, 850, 10, p.snow, 43, 700) +
          `<ellipse cx="560" cy="905" rx="34" ry="12" fill="#6B8DA8" opacity="0.5"/><ellipse cx="1090" cy="915" rx="30" ry="11" fill="#6B8DA8" opacity="0.5"/><ellipse cx="2060" cy="910" rx="32" ry="11" fill="#6B8DA8" opacity="0.5"/>` +
          snowfall(t, span, 30, 0.9),
      },
      { depth: 1.3, front: true, draw: () => mound(p, -60, 1110, 540, 110) + mound(p, 2560, 1110, 500, 100) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Backen (hill with a plateau, for the slide home)
const hillGround = (x: number) => 0.56 + 0.34 * smooth((x - 0.42) / 0.68);
function hill(): Background {
  const p = DAY;
  return {
    id: 'hill',
    name: 'Backen',
    ground: 0.9,
    groundAt: hillGround,
    width: 1.5,
    magicLight: 0.55,
    layers: [
      skyLayer(p, 'hill-sky', [2300, 150]),
      {
        depth: 0.3,
        draw: (t, span) =>
          hills(p, span, 720, 20, p.far, 51) +
          // the village far below, with Kristoffer's cabin smoking
          cottage(p, 1500, 735, 0.45) + cottage(p, 1640, 740, 0.4) + cottage(p, 1790, 732, 0.5) + smoke(p, t, 1810, 670, 0.5) + pineRow(p, span, 745, 260, 0.35, 0.5, 52),
      },
      { depth: 0.6, draw: (_t, span) => pineRow(p, span, 820, 300, 0.9, 1.2, 53, (x) => x < 900) },
      {
        depth: 1,
        draw: (t, span) => {
          const pts: string[] = [];
          for (let x = -200; x <= span + 200; x += 40) pts.push(`${x} ${f(hillGround(x / 1920) * 1080)}`);
          return (
            `<path d="M${pts.join(' L')} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
            `<path d="M${f(0.5 * 1920)} ${f(hillGround(0.5) * 1080 + 40)} Q${f(0.75 * 1920)} ${f(hillGround(0.75) * 1080 + 60)} ${f(1.1 * 1920)} 1020" fill="none" stroke="${p.snowShade}" stroke-width="12" stroke-linecap="round"/>` +
            pine(p, 120, 600, 1.1) + pine(p, 560, 610, 0.9) +
            snowfall(t, span, 34, 0.9)
          );
        },
      },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Title
const title: Background = {
  id: 'title-night',
  name: 'Titelruta',
  ground: 0.9,
  magicLight: 1,
  layers: [
    {
      depth: 0,
      draw: (t) =>
        `<defs><radialGradient id="bg-title" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#3A4A8C"/><stop offset="1" stop-color="#1A2350"/></radialGradient></defs>` +
        `<rect x="-200" y="-200" width="2320" height="1480" fill="url(#bg-title)"/>` + stars(t, 1920, 1080, 80),
    },
    { depth: 1, draw: (t) => `<path d="M-200 980 Q480 930 980 960 Q1460 935 2120 970 V1300 H-200Z" fill="#C9D3EE" stroke="#8A9BD0" stroke-width="3"/>` + snowfall(t, 1920, 30, 0.85) },
  ],
};

export const PLACES: Background[] = [
  snowyHill(DAY, 'snowy-hill', 'Snökullen'),
  snowyHill(NIGHT, 'snowy-hill-night', 'Snökullen på kvällen'),
  snowyHill(DAY, 'snowy-hill-slope', 'Snökullen: pulkabacken', true),
  cabinPlace(DAY, 'cabin', 'Kristoffers stuga'),
  cabinPlace(NIGHT, 'cabin-night', 'Kvällsstugan'),
  forest(),
  stream(),
  bigSpruce(),
  hill(),
  ...ROOMS,
  title,
];
