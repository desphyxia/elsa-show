// The places of Elsas Vinterland. Every place: sky (far, still), far land, middle,
// the characters' ground (depth 1) and a little foreground framing (in front).
import type { Background } from './index';
import { BASE, adventStar, softGlow, candlestick, christmasTable, christmasTree, moraClock, plateShelf, presents, strawGoat } from './christmas';
import {
  DAY, NIGHT, aurora, bigTrunk, courtyardView, cabin, castleFar, castleFront, castlePal, hallBlock, roundTower, clouds, cornerBranch, f, fence, hills, line, mound, pine, pineRow,
  rock, sky, smoke, snowfall, stars, sunOrMoon, woodpile, type Pal,
} from './kit';

export const smooth = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** Sky layer shared by most places. */
export const skyLayer = (p: Pal, id: string, sun: [number, number]) => ({
  depth: 0.02,
  draw: (t: number, span: number) => sky(p, id, span) + (p.night ? stars(t, span, 560) + aurora(t, span) : '') + sunOrMoon(p, sun[0], sun[1]) + clouds(p, span, 3),
});

/** Front snowfall (bigger, fewer flakes in front of the characters). */
export const frontSnow = (p: Pal) => ({ depth: 1.25, front: true, draw: (t: number, span: number) => snowfall(t, span, p.night ? 6 : 9, 0.85, 1.9, 31) });

// ---------------------------------------------------------------- Snökullen
/**
 * Snökullen is a round hill: the characters stand highest on the rounded top in the middle of the stage and lower
 * towards both sides (unlike Backen, which slopes one way down to the town). Ground height as a fraction of the
 * screen from the top, at stage x in screen widths. blender/lib/places3d.py mirrors it for the 3D hill.
 */
export const SNOWY_HILL_TOP = { x: 0.625, halfWidth: 0.85, height: 0.16 };
export const snowyHillGround = (x: number) => {
  const d = Math.abs(x - SNOWY_HILL_TOP.x) / SNOWY_HILL_TOP.halfWidth;
  return 0.9 - SNOWY_HILL_TOP.height * (d >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * d)));
};
function snowyHill(p: Pal, id: string, name: string): Background {
  return {
    id,
    name,
    ground: 0.9,
    groundAt: snowyHillGround,
    width: 1.25,
    magicLight: p.night ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1580, 180]),
      {
        depth: 0.3,
        draw: (t) =>
          // the far hills, with the castle's rise under it (it stands on its rock, not in the air)
          `<path d="M-200 640 Q300 520 570 590 Q620 570 680 569 L930 568 Q1000 566 1060 550 Q1180 524 1300 590 Q1620 520 2400 600 V1300 H-200Z" fill="${p.far}" ${line(p)}/>` +
          // the castle on the horizon to the south-west, above the town (docs/world-design.md §8)
          castleFar(p, 800, 566, 0.5) + townFar(p, 975, 588, 0.16, 0) + townFar(p, 1025, 584, 0.15, 3) + townFar(p, 1072, 588, 0.16, 1) +
          // Kristoffer's cabin, drawn as in its own place
          cabin(p, t, 1610, 600, 0.26) + pine(p, 1470, 650, 0.75) + pine(p, 1790, 650, 0.95) + pine(p, 1880, 670, 0.7),
      },
      { depth: 0.6, draw: () => pine(p, 250, 700, 1.0) + pine(p, 110, 720, 0.8) + pine(p, 2080, 720, 0.9) + pine(p, 2330, 700, 1.05) },
      {
        depth: 1,
        draw: (t, span) => {
          // the round top of the hill: its crest a little behind where the characters' feet are
          const crest = (px: number) => snowyHillGround(px / 1920) * 1080 - 46;
          const pts: string[] = [];
          for (let x = -200; x <= span + 200; x += 40) pts.push(`${x} ${f(crest(x))}`);
          const shade: string[] = [];
          for (let x = 1100; x <= span + 200; x += 40) shade.push(`${x} ${f(crest(x) + 4)}`);
          return (
            `<path d="M${pts.join(' L')} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
            // the shaded side of the hill, away from the sun
            `<defs><linearGradient id="${id}-shade" x1="1100" y1="0" x2="1900" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.snowShade}" stop-opacity="0"/><stop offset="1" stop-color="${p.snowShade}" stop-opacity="0.55"/></linearGradient></defs>` +
            `<path d="M${shade.join(' L')} V1300 H1100Z" fill="url(#${id}-shade)"/>` +
            `<path d="M200 ${f(crest(200) + 120)} Q600 ${f(crest(600) + 90)} 900 ${f(crest(900) + 120)} M1350 ${f(crest(1350) + 110)} Q1650 ${f(crest(1650) + 90)} 1950 ${f(crest(1950) + 120)}" fill="none" stroke="${p.snowShade}" stroke-width="8" stroke-linecap="round"/>` +
            // the hill's landmark: a big snow-capped stone on the top, and spruces down the sides
            rock(p, 1960, crest(1960) + 8, 1.3) + pine(p, 150, crest(150) + 30, 0.9) + pine(p, 2300, crest(2300) + 30, 1.0) +
            snowfall(t, span, p.night ? 20 : 36, p.night ? 0.8 : 0.9)
          );
        },
      },
      { depth: 1.3, front: true, draw: () => mound(p, -60, 1110, 520, 110) + mound(p, 2420, 1110, 460, 95) },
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
      // on clear days, Frusna forsen far off on the mountain to the north-east (frozenFalls(), as in its own place)
      { depth: 0.12, draw: () => peaks(p, 660, [[1480, 260, 600]]) + frozenFalls(p, 1480, 652, 0.16) },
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
/** Stora granen, the oldest and biggest spruce: drawn by this one function wherever it shows (Stora granen, Harängen). (x, base) = the foot of the trunk. */
export function bigSpruceTree(p: Pal, x: number, base: number, s = 1): string {
  let tiers = '';
  for (let i = 0; i < 6; i++) {
    const w = 520 - i * 70;
    const y = -40 - i * 125;
    tiers += `<path d="M${-w / 2} ${y} Q${-w / 4} ${y - 150} 0 ${y - 230} Q${w / 4} ${y - 150} ${w / 2} ${y} Q0 ${y + 40} ${-w / 2} ${y}Z" fill="${p.pine}"/>`;
    tiers += `<path d="M${-w / 2 + 30} ${y - 10} Q0 ${y + 18} ${w / 2 - 30} ${y - 10} Q0 ${y - 4} ${-w / 2 + 30} ${y - 10}Z" fill="${p.snow}" stroke="none"/>`;
  }
  return (
    `<g transform="translate(${f(x)} ${f(base)}) scale(${s})" ${line(p, s === 1 ? 4 : 3 / s)}>` +
    `<rect x="-40" y="-200" width="80" height="210" rx="20" fill="${p.trunk}"/>` +
    // the cozy hollow under the lowest branches: the hares' home
    `<ellipse cx="0" cy="-30" rx="230" ry="70" fill="${p.night ? '#3E6A60' : '#4E7F72'}" stroke="none" opacity="0.55"/>` +
    tiers +
    `</g>`
  );
}

function bigSpruce(): Background {
  const p = DAY;
  return {
    id: 'big-spruce',
    name: 'Stora granen',
    ground: 0.9,
    width: 1.3,
    magicLight: 0.55,
    layers: [
      skyLayer(p, 'spruce-sky', [300, 170]),
      { depth: 0.3, draw: (_t, span) => hills(p, span, 660, 30, p.far, 41) + pineRow(p, span, 680, 180, 0.5, 0.8, 42) },
      { depth: 0.7, draw: () => bigSpruceTree(p, 1480, 860) + pine(p, 260, 820, 1.2) + pine(p, 760, 840, 0.9) + pine(p, 2280, 830, 1.3) },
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
          // the town far below, with the castle on its rise beside it
          castleFar(p, 1400, 730, 0.46) +
          townFar(p, 1570, 738, 0.24, 0) + townFar(p, 1635, 742, 0.22, 3) + townFar(p, 1700, 738, 0.25, 2) + townFar(p, 1770, 742, 0.23, 4) + townFar(p, 1840, 738, 0.24, 1) + smoke(p, t, 1840, 650, 0.4) +
          pineRow(p, span, 745, 260, 0.35, 0.5, 52, (x) => x > 1230 && x < 1530),
      },
      { depth: 0.6, draw: (_t, span) => pineRow(p, span, 820, 300, 0.9, 1.2, 53, (x) => x < 900 || (x > 1150 && x < 1600)) },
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

// ---------------------------------------------------------------- Backen: the long sledging slope
/**
 * The long sledging slope from the hill country down towards the town (Backen on the map). It starts on a
 * flat top high above the screen, drops steeply and runs out on a long flat at the bottom: the camera rises
 * and sinks with the riders. Ground heights are fractions of the screen height (negative = above the screen).
 * The slope is straight in the middle with long, gentle bends at both ends, so a long sled lies flat on it.
 */
export const BACKEN = { top: -0.15, bottom: 0.9, x0: 0.62, x3: 2.5, bend: 0.8, width: 3.6 };
export const backenGround = (x: number) => {
  const { top, bottom, x0, x3, bend } = BACKEN;
  const s = (bottom - top) / (x3 - x0 - bend); // drop per stage width on the straight part
  if (x <= x0) return top;
  if (x >= x3) return bottom;
  if (x < x0 + bend) return top + (s * (x - x0) ** 2) / (2 * bend);
  if (x > x3 - bend) return bottom - (s * (x3 - x) ** 2) / (2 * bend);
  return top + (s * bend) / 2 + s * (x - x0 - bend);
};
function sledHill(): Background {
  const p = DAY;
  const gy = (x: number) => backenGround(x / 1920) * 1080; // design px
  const profile = (dy: number, x0 = -200, x1 = BACKEN.width * 1920 + 200) => {
    const pts: string[] = [];
    for (let x = x0; x <= x1; x += 30) pts.push(`${x} ${f(gy(x) + dy)}`);
    return pts.join(' L');
  };
  return {
    id: 'backen',
    name: 'Backen',
    ground: 0.9,
    groundAt: backenGround,
    width: BACKEN.width,
    top: 0.9 - BACKEN.top,
    magicLight: 0.55,
    layers: [
      skyLayer(p, 'backen-sky', [2300, 150]),
      // far away and far below: the bay, the town and the castle across it, the hill country behind
      {
        depth: 0.12,
        draw: (t, span) =>
          hills(p, span, 560, 40, '#E4F0FA', 61, 700) +
          `<path d="M-200 700 Q600 660 1400 690 Q2000 670 ${span + 200} 690 V1300 H-200Z" fill="#BFE3F7" ${line(p)}/>` +
          `<path d="M200 712 h260 M900 724 h340 M1700 716 h220" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.8"/>` +
          castleFar(p, 1500, 690, 0.5) +
          townFar(p, 1180, 698, 0.2, 0) + townFar(p, 1240, 701, 0.18, 3) + townFar(p, 1300, 698, 0.2, 2) + townFar(p, 1360, 701, 0.19, 4) + smoke(p, t, 1360, 640, 0.4) +
          hills(p, span, 760, 26, p.far, 62) +
          pineRow(p, span, 780, 220, 0.3, 0.45, 63),
      },
      // the slope: snow, a shaded back edge, pines along the top and down the side, the sled tracks
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<path d="M${profile(-70)} V1300 H-200Z" fill="${p.snowShade}" ${line(p)}/>`;
          // pines standing a little further back on the hill, rooted just above the slope's edge
          for (const [x, sc] of [[60, 1.3], [330, 1.0], [700, 1.15], [1180, 1.0], [1700, 0.95], [2300, 1.1], [2900, 0.9], [3500, 1.05], [4200, 0.95], [5000, 1.1], [5600, 0.9], [6400, 1.0]] as const)
            o += pine(p, x, f(gy(x) - 50), sc);
          o += `<path d="M${profile(0)} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          // sled tracks down the slope, and soft lines in the snow
          o += `<path d="M${profile(46, 900, 6400)}" fill="none" stroke="${p.snowShade}" stroke-width="12" stroke-linecap="round"/>`;
          o += `<path d="M${profile(74, 1400, 6000)}" fill="none" stroke="${p.snowShade}" stroke-width="8" stroke-linecap="round" opacity="0.7"/>`;
          // a wooden sign at the top: Backen
          o += `<g ${line(p)}><rect x="1272" y="${f(gy(1280) - 190)}" width="16" height="190" rx="5" fill="#A9774E"/>` +
            `<path d="M1180 ${f(gy(1280) - 250)} h200 l26 34 l-26 34 h-200Z" fill="#C99A6B"/></g>` +
            `<text x="1270" y="${f(gy(1280) - 205)}" text-anchor="middle" font-family="'Baloo 2','Trebuchet MS','DejaVu Sans',sans-serif" font-size="40" font-weight="800" fill="#5A3A2A">BACKEN</text>`;
          // at the bottom: a little fence where the flat begins, and a snowman someone built
          o += fence(p, 5200, 6300, f(gy(5200) + 20));
          o += `<g ${line(p)}><circle cx="5050" cy="${f(gy(5050) - 50)}" r="56" fill="#FFFFFF"/><circle cx="5050" cy="${f(gy(5050) - 140)}" r="40" fill="#FFFFFF"/><path d="M5050 ${f(gy(5050) - 140)} l40 8 l-40 6Z" fill="#F08A3C"/><circle cx="5038" cy="${f(gy(5050) - 152)}" r="5" fill="${p.line}"/></g>`;
          return o + snowfall(t, span, 40, 0.9);
        },
      },
      { depth: 1.3, front: true, draw: () => mound(p, 5600, 1110, 520, 100) + mound(p, 7000, 1110, 600, 110) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Slottet (seen from the south, in front of the gate)
function castlePlace(p: Pal, id: string, name: string): Background {
  // plan x 120-880 -> screen x0..x0+1520, then shrunk to 80 % around the centre tower so the whole castle fits
  const k = 2.0, base = 800, cx = 1240, s = 0.8, x0 = cx - (500 - 120) * k;
  const gate = cx + (x0 + (580 - 120) * k - cx) * s; // where the gate ends up on screen
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: p.night ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2240, 150]),
      // the wooded hillside behind the castle (north)
      { depth: 0.25, draw: (_t, span) => hills(p, span, 560, 26, p.far, 61) + pineRow(p, span, 590, 120, 0.5, 0.75, 62) },
      {
        depth: 0.55,
        draw: (_t, span) =>
          `<path d="M-200 ${base - 4} Q${span * 0.3} ${base - 14} ${span * 0.55} ${base - 4} Q${span * 0.8} ${base + 4} ${span + 200} ${base - 6} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
          `<g transform="translate(${cx} ${base}) scale(${s}) translate(${-cx} ${-base})">${castleFront(p, x0, k, base)}</g>`,
      },
      {
        depth: 0.8,
        draw: () => {
          // the garden in front of the courtyard wall: snowy hedges, apple trees, lanterns by the path
          const lantern = (x: number) =>
            (p.night ? `<circle cx="${x}" cy="${742}" r="70" fill="${p.window}" opacity="0.22"/>` : '') +
            `<g ${line(p, 3)}><rect x="${x - 5}" y="760" width="10" height="110" fill="#5A4A52"/><rect x="${x - 16}" y="722" width="32" height="40" rx="7" fill="${p.window}"/><path d="M${x - 20} 722 h40 l-8 -14 h-24Z" fill="#5A4A52"/></g>`;
          return (
            `<g ${line(p)}><rect x="120" y="800" width="420" height="70" rx="34" fill="${p.pine}"/><rect x="1830" y="800" width="520" height="70" rx="34" fill="${p.pine}"/></g>` +
            `<path d="M130 806 Q330 784 530 806 M1840 806 Q2090 784 2340 806" stroke="${p.snow}" stroke-width="16" stroke-linecap="round" fill="none"/>` +
            pine(p, 2480, 860, 1.05) + pine(p, -20, 860, 1.0) + lantern(gate - 110) + lantern(gate + 110)
          );
        },
      },
      {
        depth: 1,
        draw: (t, span) =>
          hills(p, span, 860, 10, p.snow, 63, 700) +
          // the gravel path from the gate, and Slottsbacken leading away east towards town
          `<path d="M${gate - 40} 862 Q${gate - 60} 930 ${gate - 130} 1010 L${gate + 150} 1010 Q${gate + 80} 930 ${gate + 40} 862Z" fill="${p.snowShade}" opacity="0.75"/>` +
          `<path d="M${gate + 60} 990 Q${gate + 400} 930 2700 930" fill="none" stroke="${p.snowShade}" stroke-width="60" stroke-linecap="round" opacity="0.75"/>` +
          snowfall(t, span, p.night ? 18 : 30, p.night ? 0.8 : 0.9),
      },
      { depth: 1.3, front: true, draw: () => mound(p, -60, 1110, 520, 110) + mound(p, 2380, 1110, 520, 100) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Elsas och Annas rum (indoors)
// The sisters' shared room on the upper floor, at the north-west corner by Istornet (docs/world-design.md §6).
// Seen facing the north wall: Elsa's side on the left (by the little door to the ice tower stair), Anna's on
// the right. The windows look out on the hillside behind the castle.
function sistersRoom(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const R = {
    elsaWall: n ? '#56629C' : '#DCEFFB',
    annaWall: n ? '#6C5F95' : '#FCE6D4',
    stencil: n ? '#6C79B4' : '#FFFFFF',
    wainscot: n ? '#5E4F6E' : '#C9A57A',
    beam: n ? '#4A3F5E' : '#B08868',
    floor: n ? '#5E5274' : '#E3C29A',
    board: n ? '#514666' : '#CFA97E',
    wood: n ? '#6E5A70' : '#B08868',
    elsaQuilt: n ? '#5C7FC0' : '#96D4F4',
    annaQuilt: n ? '#9A4A78' : '#D9577A',
    linen: n ? '#AEB4D6' : '#FFFFFF',
    elsaCurtain: n ? '#7F9BD0' : '#BFE3F7',
    annaCurtain: n ? '#9A4A78' : '#E7849F',
    lamp: p.window,
    ice: n ? '#9FC3EE' : '#CFEFFC',
  };
  const W1 = [470, 650], W2 = [1770, 1950]; // the two windows (x from-to), arched tops
  const winTop = 250, winBot = 620, wallBot = 830, floorY = 870;
  const winHole = ([a, b]: number[]) => { const r = (b - a) / 2; return `M${a} ${winBot} V${winTop + r} A${r} ${r} 0 0 1 ${b} ${winTop + r} V${winBot}Z`; };
  const L = (w = 3) => line(p, w);
  // the beds stand against the back wall: headboard, mattress and pillow are part of the wall layer;
  // the quilt and the footboard are furniture in the room (objects), drawn over whoever lies in the bed
  const bedTop = floorY - 180;
  const bedBack = (x0: number, x1: number, messy: boolean) => {
    const top = bedTop;
    let b = `<g ${L()}>`;
    b += `<rect x="${x0}" y="${top - 70}" width="34" height="${floorY - top + 70}" rx="14" fill="${R.wood}"/>`; // headboard
    b += `<rect x="${x0 + 20}" y="${top + 20}" width="${x1 - x0 - 40}" height="44" rx="10" fill="${R.linen}"/>`; // mattress
    b += `<rect x="${x0 + 26}" y="${top + 58}" width="${x1 - x0 - 50}" height="50" rx="8" fill="${R.wood}"/>`; // side rail
    b += messy
      ? `<ellipse cx="${x0 + 96}" cy="${top - 2}" rx="56" ry="24" fill="${R.linen}" transform="rotate(-14 ${x0 + 96} ${top - 2})"/>`
      : `<ellipse cx="${x0 + 92}" cy="${top + 4}" rx="56" ry="22" fill="${R.linen}"/>`;
    return b + `</g>`;
  };
  const bedFront = (x0: number, x1: number, quilt: string, messy: boolean) => {
    const top = bedTop;
    let b = `<g ${L()}>`;
    // a big, puffy duvet: room underneath for someone asleep
    b += messy
      ? `<path d="M${x0 + 196} ${top + 20} C${x0 + 190} ${top - 70} ${x0 + 260} ${top - 112} ${x0 + 330} ${top - 96} C${x0 + 390} ${top - 118} ${x1 - 150} ${top - 96} ${x1 - 90} ${top - 50} C${x1 - 60} ${top - 30} ${x1 - 40} ${top - 6} ${x1 - 36} ${top + 18} L${x1 - 26} ${floorY - 50} Q${(x0 + x1) / 2} ${floorY - 30} ${x0 + 200} ${floorY - 46} Q${x0 + 180} ${top + 80} ${x0 + 196} ${top + 20}Z" fill="${quilt}"/>` +
        `<path d="M${x0 + 200} ${floorY - 50} Q${x0 + 182} ${top + 80} ${x0 + 194} ${top + 20} C${x0 + 190} ${top - 60} ${x0 + 240} ${top - 100} ${x0 + 300} ${top - 100}" fill="none" stroke="${R.linen}" stroke-width="8" stroke-linecap="round"/>` +
        `<path d="M${x0 + 270} ${top - 40} q40 30 90 10 M${x1 - 220} ${top - 50} q30 26 70 6" fill="none" stroke="${R.linen}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`
      : `<path d="M${x0 + 150} ${top + 14} H${x1 - 34} L${x1 - 30} ${floorY - 44} Q${(x0 + x1) / 2 + 60} ${floorY - 34} ${x0 + 150} ${floorY - 44}Z" fill="${quilt}"/>` +
        `<path d="M${x0 + 150} ${top + 14} H${x1 - 34}" stroke="${R.linen}" stroke-width="12"/>`;
    b += `<rect x="${x1 - 30}" y="${top - 10}" width="30" height="${floorY - top + 10}" rx="12" fill="${R.wood}"/>`; // footboard
    return b + `</g>`;
  };
  const ELSA_BED = [260, 860], ANNA_BED = [1540, 2140];
  const curtains = ([a, b]: number[], col: string, dots: string) => {
    let c = `<g ${L()}>`;
    for (const side of [-1, 1]) {
      const x = side < 0 ? a - 18 : b + 18;
      c += `<path d="M${x - 34 * side} ${winTop - 20} Q${x + 20 * side} ${winTop + 120} ${x - 6 * side} ${winBot - 120} Q${x + 30 * side} ${winBot - 40} ${x + 6 * side} ${winBot + 60} L${x - 40 * side} ${winBot + 60} Q${x - 30 * side} ${winBot - 60} ${x - 50 * side} ${winBot - 140} Q${x - 60 * side} ${winTop + 120} ${x - 34 * side} ${winTop - 20}Z" fill="${col}"/>`;
      for (let k = 0; k < 4; k++) c += `<circle cx="${x - 22 * side}" cy="${winTop + 40 + k * 90}" r="6" fill="${dots}" stroke="none"/>`;
    }
    return c + `<path d="M${a - 70} ${winTop - 22} H${b + 70}" stroke="${R.wood}" stroke-width="10" stroke-linecap="round"/></g>`;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.7,
    // one can walk all the way in to the beds at the back wall
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      { z: 0.97, depth: 0.92, draw: () => bedFront(ELSA_BED[0], ELSA_BED[1], R.elsaQuilt, false) },
      { z: 0.97, depth: 0.92, draw: () => bedFront(ANNA_BED[0], ANNA_BED[1], R.annaQuilt, true) },
    ],
    // in bed: on the mattress (stand, sit or lie down there)
    surfaces: {
      'elsas-sang': { x0: ELSA_BED[0] + 40, x1: ELSA_BED[1] - 40, y: bedTop + 22 },
      'annas-sang': { x0: ANNA_BED[0] + 40, x1: ANNA_BED[1] - 40, y: bedTop + 22 },
    },
    layers: [
      // outside the windows: the hillside behind the castle
      {
        depth: 0.3,
        draw: (t, span) =>
          sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 1880, 330) +
          hills(p, span, 560, 30, p.snow, 71) + pineRow(p, span, 590, 140, 0.55, 0.8, 72),
      },
      // the room: walls with the windows cut out, curtains, door, pictures, beds
      {
        depth: 0.92,
        draw: (_t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H980 V${wallBot} H-200Z ${winHole(W1)}" fill="${R.elsaWall}" ${L()}/>`;
          o += `<path fill-rule="evenodd" d="M980 -200 H${right} V${wallBot} H980Z ${winHole(W2)}" fill="${R.annaWall}" ${L()}/>`;
          // stencils: snowflakes on Elsa's side, little flowers on Anna's
          for (let y = 120; y < 700; y += 140) for (let x = -120 + ((y / 140) % 2) * 70; x < 960; x += 140) {
            if (x > W1[0] - 80 && x < W1[1] + 80 && y > winTop - 40) continue;
            o += `<path d="M${x} ${y - 12} V${y + 12} M${x - 10} ${y - 6} L${x + 10} ${y + 6} M${x - 10} ${y + 6} L${x + 10} ${y - 6}" stroke="${R.stencil}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`;
          }
          for (let y = 120; y < 700; y += 140) for (let x = 1060 + ((y / 140) % 2) * 70; x < right; x += 140) {
            if ((x > W2[0] - 80 && x < W2[1] + 80 && y > winTop - 40) || (x > 2040 && x < 2390 && y > 200 && y < 600)) continue;
            o += `<g stroke="none" opacity="0.7"><circle cx="${x}" cy="${y}" r="5" fill="${n ? '#8E7FB8' : '#F2C14E'}"/>${[0, 1, 2, 3].map((k) => `<circle cx="${x + 9 * Math.cos(k * 1.57)}" cy="${y + 9 * Math.sin(k * 1.57)}" r="5" fill="${n ? '#8E7FB8' : '#F4A6B8'}"/>`).join('')}</g>`;
          }
          // window frames and frost on Elsa's panes
          for (const w of [W1, W2]) o += `<path d="${winHole(w)} M${(w[0] + w[1]) / 2} ${winTop} V${winBot} M${w[0]} ${winTop + 230} H${w[1]}" fill="none" stroke="${R.wood}" stroke-width="12" stroke-linejoin="round"/><path d="${winHole(w)}" fill="none" ${L()}/>`;
          o += `<path d="M${W1[0] + 14} ${winBot - 10} q20 -40 50 -30 M${W1[1] - 14} ${winBot - 10} q-20 -40 -50 -30 M${W1[0] + 14} ${winTop + 130} q24 10 30 40" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`;
          o += curtains(W1, R.elsaCurtain, '#FFFFFF') + curtains(W2, R.annaCurtain, n ? '#C9A3D0' : '#F2C14E');
          // the little door to the ice tower stair, with a soft frosty glow
          o += `<ellipse cx="90" cy="640" rx="170" ry="230" fill="#CFEFFC" opacity="${n ? 0.3 : 0.45}"/>` +
            `<path d="M20 ${wallBot} V560 Q20 470 90 470 Q160 470 160 560 V${wallBot}Z" fill="${R.ice}" ${L()}/>` +
            `<path d="M48 ${wallBot - 20} V570 Q48 506 90 506 Q132 506 132 570 V${wallBot - 20}" fill="none" stroke="#FFFFFF" stroke-width="5" opacity="0.8"/>` +
            `<circle cx="140" cy="690" r="8" fill="#5FA8D6" ${L(2)}/>`;
          // Elsa's shelf with books and a snow globe; a little family picture
          o += `<g ${L()}><rect x="760" y="380" width="170" height="14" rx="4" fill="${R.wood}"/>` +
            [0, 1, 2, 3].map((k) => `<rect x="${772 + k * 20}" y="${322 + (k % 2) * 6}" width="16" height="${58 - (k % 2) * 6}" rx="3" fill="${['#96D4F4', '#5FA8D6', '#FFFFFF', '#BFE3F7'][k]}"/>`).join('') +
            `<circle cx="890" cy="352" r="24" fill="#E8F6FF" opacity="0.9"/><rect x="872" y="372" width="36" height="10" rx="3" fill="${R.wood}"/>` +
            `<rect x="270" y="300" width="120" height="96" rx="8" fill="${R.wood}"/><rect x="282" y="312" width="96" height="72" rx="4" fill="${n ? '#8C97C8' : '#FFF9EF'}"/>` +
            [300, 324, 346, 364].map((x, k) => `<circle cx="${x}" cy="${350 - (k < 2 ? 6 : 0)}" r="${k < 2 ? 9 : 7}" fill="${['#5A3A2A', '#A9552F', '#F8F0DC', '#D2703F'][k]}"/>`).join('') + `</g>`;
          // Anna's side: a picture-book map of the kingdom, a drawing, and bunting
          o += `<g ${L()} transform="translate(-70 0)"><rect x="2140" y="220" width="320" height="230" rx="8" fill="${R.wood}"/><rect x="2156" y="236" width="288" height="198" rx="4" fill="${n ? '#8C97C8' : '#A9DCF2'}"/>` +
            `<path d="M2230 260 Q2330 248 2420 262 L2430 420 L2200 420 Q2220 380 2196 340 Q2230 300 2230 260Z" fill="${n ? '#B9BFDC' : '#FCFEFF'}"/>` +
            `<path d="M2250 300 l20 -26 l20 26 M2300 290 l18 -24 l18 24 M2350 300 l18 -24 l18 24" fill="${n ? '#9AA1C8' : '#D9DBF0'}"/>` +
            `<circle cx="2290" cy="370" r="8" fill="#D9577A"/><path d="M2330 400 q20 -10 40 0" fill="none" stroke="#5FA8D6" stroke-width="5"/>` +
            `<rect x="2180" y="500" width="110" height="80" rx="4" fill="${n ? '#B9BFDC' : '#FFFFFF'}" transform="rotate(-6 2235 540)"/>` +
            `<path d="M2200 560 l20 -26 l20 18 l26 -30 l24 38" fill="none" stroke="#3FB0A8" stroke-width="5" transform="rotate(-6 2235 540)"/></g>`;
          o += `<path d="M1080 150 Q1400 210 1700 150" fill="none" ${L(2)}/>` +
            Array.from({ length: 9 }, (_, k) => { const x = 1100 + k * 66, y = 150 + 60 * Math.sin((k / 8) * Math.PI) - 4; return `<path d="M${x} ${y} l26 0 l-13 34Z" fill="${['#D9577A', '#F2C14E', '#3FB0A8'][k % 3]}" ${L(2)}/>`; }).join('');
          // ceiling beam and wainscot
          o += `<rect x="-200" y="-200" width="${right + 200}" height="250" fill="${R.beam}" ${L()}/>` +
            `<rect x="-200" y="${wallBot - 130}" width="${right + 200}" height="130" fill="${R.wainscot}" ${L()}/>` +
            `<path d="M-200 ${wallBot - 110} H${right}" stroke="${n ? '#4A3F5E' : '#B08868'}" stroke-width="6"/>`;
          // the beds against the wall, and the nightstand with its lamp between them
          o += bedBack(ELSA_BED[0], ELSA_BED[1], false) + bedBack(ANNA_BED[0], ANNA_BED[1], true);
          o += `<g ${L()}><rect x="1110" y="${floorY - 130}" width="150" height="130" rx="10" fill="${R.wood}"/><rect x="1130" y="${floorY - 96}" width="110" height="36" rx="6" fill="${n ? '#5E4F6E' : '#C99A6B'}"/>` +
            `<rect x="1170" y="${floorY - 190}" width="30" height="60" rx="8" fill="${R.lamp}"/><path d="M1150 ${floorY - 190} h70 l-14 -44 h-42Z" fill="${n ? '#F6C945' : '#FFF4E0'}"/></g>` +
            (n ? `<circle cx="1185" cy="${floorY - 210}" r="140" fill="${R.lamp}" opacity="0.22"/><circle cx="1185" cy="${floorY - 210}" r="60" fill="${R.lamp}" opacity="0.3"/>` : '');
          // Anna's boots kicked off by her bed; Elsa's slippers neatly paired
          o += `<g ${L(2)}><path d="M2160 ${floorY} l0 -40 q20 0 20 18 l18 6 l0 16Z" fill="#8A5A3B"/><path d="M2220 ${floorY} l12 -36 q20 4 16 22 l18 10 l-6 12Z" fill="#8A5A3B"/>` +
            `<ellipse cx="900" cy="${floorY - 6}" rx="26" ry="10" fill="#96D4F4"/><ellipse cx="950" cy="${floorY - 6}" rx="26" ry="10" fill="#96D4F4"/></g>`;
          return o;
        },
      },
      // the floor: boards and a striped rag rug
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${R.floor}" ${line(p)}/>`;
          for (let y = wallBot + 34; y < 1300; y += 40 + (y - wallBot) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${R.board}" stroke-width="4"/>`;
          o += `<ellipse cx="1190" cy="980" rx="560" ry="70" fill="${n ? '#7A6A9E' : '#FFF4E0'}" ${line(p)}/>` +
            [0.85, 0.65, 0.45].map((k, i) => `<ellipse cx="1190" cy="980" rx="${f(560 * k)}" ry="${f(70 * k)}" fill="none" stroke="${['#D9577A', '#F2C14E', '#3FB0A8'][i]}" stroke-width="10" opacity="${n ? 0.6 : 0.9}"/>`).join('');
          if (n) o += `<path d="M${W1[0]} ${wallBot} L${W1[0] - 120} 1100 L${W1[1] + 60} 1100 L${W1[1]} ${wallBot}Z M${W2[0]} ${wallBot} L${W2[0] - 120} 1100 L${W2[1] + 60} 1100 L${W2[1]} ${wallBot}Z" fill="#CFEFFC" opacity="0.08"/>`;
          return o;
        },
      },
      // in front: the corner of the toy chest and a pile of books
      {
        depth: 1.3,
        front: true,
        draw: () =>
          `<g ${line(p, 4)}><rect x="-80" y="960" width="300" height="180" rx="14" fill="${R.wood}"/><path d="M-80 1000 H220" stroke="${n ? '#4A3F5E' : '#8E6A4E'}" stroke-width="6"/>` +
          `<rect x="2380" y="1030" width="170" height="34" rx="6" fill="#5FA8D6"/><rect x="2396" y="996" width="150" height="34" rx="6" fill="#D9577A"/><rect x="2370" y="962" width="160" height="34" rx="6" fill="#F2C14E"/></g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- shared bits for rooms
export const archHole = (a: number, b: number, top: number, bot: number) => { const r = (b - a) / 2; return `M${a} ${bot} V${top + r} A${r} ${r} 0 0 1 ${b} ${top + r} V${bot}Z`; };
export function windowFrame(p: Pal, a: number, b: number, top: number, bot: number, wood: string): string {
  const r = (b - a) / 2;
  return `<path d="${archHole(a, b, top, bot)} M${(a + b) / 2} ${top} V${bot} M${a} ${top + r + (bot - top - r) * 0.45} H${b}" fill="none" stroke="${wood}" stroke-width="12" stroke-linejoin="round"/><path d="${archHole(a, b, top, bot)}" fill="none" ${line(p)}/>` +
    `<rect x="${a - 24}" y="${bot}" width="${b - a + 48}" height="18" rx="6" fill="${wood}" ${line(p)}/>`;
}
export function boardFloor(p: Pal, span: number, top: number, fill: string, board: string): string {
  let o = `<rect x="-200" y="${top}" width="${span + 400}" height="${1300 - top}" fill="${fill}" ${line(p)}/>`;
  for (let y = top + 34; y < 1300; y += 40 + (y - top) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${board}" stroke-width="4"/>`;
  return o;
}
/** A slowly swaying flame (no flicker): style guide §12. */
export function flame(t: number, x: number, y: number, s: number, seed: number): string {
  const sw = 6 * Math.sin(t * 1.3 + seed) * s, h = (70 + 8 * Math.sin(t * 0.9 + seed * 2)) * s;
  return `<path d="M${f(x - 26 * s)} ${f(y)} Q${f(x - 30 * s)} ${f(y - h * 0.5)} ${f(x + sw)} ${f(y - h)} Q${f(x + 30 * s)} ${f(y - h * 0.5)} ${f(x + 26 * s)} ${f(y)}Z" fill="#F6C945" stroke="#EE9B3A" stroke-width="${f(4 * s)}" stroke-linejoin="round"/>` +
    `<path d="M${f(x - 12 * s)} ${f(y)} Q${f(x - 12 * s)} ${f(y - h * 0.3)} ${f(x + sw * 0.6)} ${f(y - h * 0.55)} Q${f(x + 12 * s)} ${f(y - h * 0.3)} ${f(x + 12 * s)} ${f(y)}Z" fill="#FFF4E0" stroke="none"/>`;
}

// ---------------------------------------------------------------- Köket (indoors)
// The kitchen in the north-west corner of the ground floor, facing the north wall: the kitchen-garden door on the
// left (west), the big stove in the middle, the cellar door and the pantry on the right (east).
function kitchen(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const K = {
    wall: n ? '#6B5E8A' : '#F8E7C0', tile: n ? '#8A8FC0' : '#FFFFFF', tileBlue: n ? '#5C7FC0' : '#5FA8D6',
    beam: n ? '#4A3F5E' : '#B08868', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    stove: n ? '#3F4B78' : '#5C6F8F', copper: n ? '#B0704A' : '#D9822E', floor: n ? '#6A5876' : '#E8B48F', tileLine: n ? '#5A4A66' : '#D09A78',
    curtain: n ? '#9A4A78' : '#D9577A', plate: n ? '#B9BFDC' : '#FFFFFF',
  };
  const wallBot = 830, floorY = 870, W1 = [430, 610], W2 = [1830, 2010], winTop = 260, winBot = 600;
  const L = (w = 3) => line(p, w);
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.7,
    layers: [
      {
        depth: 0.3,
        draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 1900, 330) + hills(p, span, 560, 30, p.snow, 81) + pineRow(p, span, 590, 140, 0.55, 0.8, 82),
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${archHole(W1[0], W1[1], winTop, winBot)} ${archHole(W2[0], W2[1], winTop, winBot)}" fill="${K.wall}" ${L()}/>`;
          // a band of blue-and-white tiles round the room
          for (let x = -180; x < right; x += 44) o += `<rect x="${x}" y="${wallBot - 150}" width="40" height="40" rx="4" fill="${K.tile}" ${L(2)}/><circle cx="${x + 20}" cy="${wallBot - 130}" r="8" fill="none" stroke="${K.tileBlue}" stroke-width="4"/>`;
          for (const [a, b] of [W1, W2]) o += windowFrame(p, a, b, winTop, winBot, K.wood);
          // checked curtains (short ones, as in a kitchen)
          for (const [a, b] of [W1, W2]) o += `<g ${L()}><path d="M${a - 40} ${winTop + 40} H${b + 40} V${winTop + 110} Q${(a + b) / 2} ${winTop + 150} ${a - 40} ${winTop + 110}Z" fill="${K.curtain}"/>` +
            Array.from({ length: 5 }, (_, i) => `<rect x="${a - 30 + i * ((b - a + 60) / 5)}" y="${winTop + 50}" width="16" height="16" fill="#FFFFFF" stroke="none" opacity="0.8"/>`).join('') + `</g>`;
          // the kitchen-garden door, with a basket of carrots
          o += `<g ${L()}><path d="M40 ${wallBot} V420 Q40 380 80 380 H200 Q240 380 240 420 V${wallBot}Z" fill="${K.woodDark}"/><rect x="90" y="430" width="100" height="90" rx="10" fill="${n ? '#2E3A6E' : '#CFEBFA'}"/>` +
            `<path d="M140 430 V520 M90 475 H190" stroke="${K.wood}" stroke-width="6"/><circle cx="210" cy="640" r="9" fill="#F2C14E"/>` +
            `<path d="M260 ${wallBot} l10 -70 h110 l10 70Z" fill="#C99A6B"/>` + [290, 320, 350].map((x) => `<path d="M${x} ${wallBot - 70} l8 -40 l8 40Z" fill="#EE9B3A"/>`).join('') + `</g>`;
          // herbs drying from the beam
          o += Array.from({ length: 6 }, (_, i) => `<path d="M${700 + i * 40} 60 V${130 + (i % 2) * 20}" stroke="${K.woodDark}" stroke-width="3"/><path d="M${700 + i * 40} ${130 + (i % 2) * 20} l-12 30 l12 -8 l12 8Z" fill="${n ? '#4F8C7E' : '#78C29A'}" ${L(2)}/>`).join('');
          // the stove: hood and chimney to the ceiling, the iron range, copper pots
          o += `<g ${L()}><path d="M940 ${wallBot - 320} L1000 160 H1360 L1420 ${wallBot - 320}Z" fill="${K.tile}"/>` +
            Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<circle cx="${1010 + c * 62 + (r % 2) * 20}" cy="${210 + r * 80}" r="10" fill="none" stroke="${K.tileBlue}" stroke-width="4"/>`).join('')).join('') +
            `<rect x="960" y="${wallBot - 330}" width="440" height="20" rx="6" fill="${K.woodDark}"/>` +
            `<rect x="940" y="${wallBot - 220}" width="480" height="${floorY - wallBot + 220}" rx="14" fill="${K.stove}"/>` +
            `<rect x="980" y="${wallBot - 150}" width="160" height="110" rx="10" fill="${n ? '#2E3A6E' : '#4A5A78'}"/><rect x="1220" y="${wallBot - 150}" width="160" height="110" rx="10" fill="${n ? '#2E3A6E' : '#4A5A78'}"/>` +
            `<rect x="1000" y="${wallBot - 120}" width="120" height="56" rx="8" fill="#EE9B3A" opacity="${n ? 0.95 : 0.7}"/>` +
            `<path d="M960 ${wallBot - 232} H1400" stroke="#9AA3B8" stroke-width="10" stroke-linecap="round"/></g>` +
            (n ? `<ellipse cx="1060" cy="${wallBot - 90}" rx="170" ry="80" fill="#F6C945" opacity="0.25"/>` : '');
          // a pot on the stove with slow steam, and copper pans on the rail
          o += `<g ${L()}><path d="M1220 ${wallBot - 232} v-50 h120 v50Z" fill="${K.copper}"/><path d="M1206 ${wallBot - 282} h148" stroke="${K.woodDark}" stroke-width="8" stroke-linecap="round"/></g>` + smoke(p, t, 1270, wallBot - 300, 0.5);
          o += `<path d="M760 ${wallBot - 380} H920" stroke="${K.woodDark}" stroke-width="8" stroke-linecap="round"/>` +
            [780, 830, 880].map((x, i) => `<g ${L()}><path d="M${x} ${wallBot - 380} v14" stroke="${K.woodDark}" stroke-width="3"/><circle cx="${x}" cy="${wallBot - 336 + i * 6}" r="${22 + i * 4}" fill="${K.copper}"/></g>`).join('');
          // plate rack with folk plates
          o += `<g ${L()}><rect x="1480" y="330" width="300" height="16" rx="4" fill="${K.wood}"/><rect x="1480" y="470" width="300" height="16" rx="4" fill="${K.wood}"/>` +
            [0, 1, 2, 3].map((i) => `<circle cx="${1520 + i * 74}" cy="296" r="32" fill="${K.plate}"/><circle cx="${1520 + i * 74}" cy="296" r="16" fill="none" stroke="${['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6'][i]}" stroke-width="6"/>`).join('') +
            [0, 1, 2, 3, 4].map((i) => `<rect x="${1500 + i * 56}" y="${404 + (i % 2) * 8}" width="36" height="${62 - (i % 2) * 8}" rx="8" fill="${['#FFF4E0', '#96D4F4', '#FFF4E0', '#F4A6B8', '#FFF4E0'][i]}"/>`).join('') + `</g>`;
          // the baking table with buns and the cook's bun tin
          o += `<g ${L()}><rect x="1460" y="${floorY - 120}" width="420" height="26" rx="8" fill="${K.wood}"/><rect x="1480" y="${floorY - 96}" width="22" height="96" fill="${K.woodDark}"/><rect x="1838" y="${floorY - 96}" width="22" height="96" fill="${K.woodDark}"/>` +
            `<rect x="1520" y="${floorY - 150}" width="180" height="30" rx="8" fill="#9AA3B8"/>` + [1550, 1600, 1650].map((x) => `<circle cx="${x}" cy="${floorY - 156}" r="20" fill="#E0A93A"/><path d="M${x - 10} ${floorY - 158} q10 -8 20 0" fill="none" stroke="#B07A2E" stroke-width="3"/>`).join('') +
            `<rect x="1740" y="${floorY - 190}" width="100" height="70" rx="12" fill="#5FA8D6"/><path d="M1740 ${floorY - 170} h100" stroke="#FFFFFF" stroke-width="5"/></g>`;
          // the cellar door and the open pantry on the right
          o += `<g ${L()}><path d="M2090 ${wallBot} V560 Q2090 520 2140 520 Q2190 520 2190 560 V${wallBot}Z" fill="${K.woodDark}"/><circle cx="2172" cy="680" r="7" fill="#F2C14E"/>` +
            `<path d="M2250 ${wallBot} V400 H2440 V${wallBot}Z" fill="${n ? '#3E3554' : '#E9D3A8'}"/>` +
            [460, 560, 660].map((y) => `<path d="M2260 ${y} H2430" stroke="${K.wood}" stroke-width="8"/>`).join('') +
            [2280, 2320, 2370, 2410].map((x, i) => `<rect x="${x - 12}" y="${440 - (i % 2) * 8}" width="24" height="${20 + (i % 2) * 8}" rx="4" fill="${['#D9577A', '#F2C14E', '#E0A93A', '#FFF4E0'][i]}"/>`).join('') +
            `<circle cx="2300" cy="536" r="18" fill="#F6E7B0"/><circle cx="2370" cy="640" r="16" fill="#E0A93A"/></g>`;
          // the ceiling beam and a hanging lamp
          o += `<rect x="-200" y="-200" width="${right + 200}" height="260" fill="${K.beam}" ${L()}/>` +
            `<path d="M640 60 V150" stroke="${K.woodDark}" stroke-width="4"/><path d="M600 190 Q640 140 680 190Z" fill="${n ? '#F6C945' : '#FFF4E0'}" ${L()}/>` +
            (n ? `<circle cx="640" cy="200" r="130" fill="#F6C945" opacity="0.18"/>` : '');
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${K.floor}" ${line(p)}/>`;
          for (let y = wallBot + 40; y < 1300; y += 60) o += `<path d="M-200 ${y} H${span + 200}" stroke="${K.tileLine}" stroke-width="4"/>`;
          for (let x = -200; x < span + 200; x += 160) o += `<path d="M${x} ${wallBot} L${x - 60} 1300" stroke="${K.tileLine}" stroke-width="4"/>`;
          if (n) o += `<ellipse cx="1080" cy="960" rx="420" ry="60" fill="#F6C945" opacity="0.1"/>`;
          return o;
        },
      },
      {
        depth: 1.3,
        front: true,
        draw: () =>
          `<g ${line(p, 4)}><path d="M-60 1140 Q-70 1000 60 990 Q190 1000 190 1140Z" fill="#FFF4E0"/><path d="M10 1010 q50 -30 100 0" fill="none"/>` +
          `<rect x="2340" y="1010" width="240" height="120" rx="20" fill="#C99A6B"/>` + [2380, 2430, 2480, 2530].map((x) => `<circle cx="${x}" cy="1000" r="22" fill="#C99A6B"/><circle cx="${x}" cy="1000" r="8" fill="none" stroke="#9C7148" stroke-width="3"/>`).join('') + `</g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Familjerummet (indoors)
// The family's sitting room in the west wing of the upper floor, facing the west wall: the windows look out over
// the slope and the fjord. The fireplace in the middle, Pappa's armchair and Mamma's rocking chair either side,
// and the bookcase that hides the secret stair (it stands slightly open).
/**
 * Christmas in the family room (episode 2): `tree` decorates the room (the tree where Pappa's armchair stands, at
 * stage x 0.33, presents under it, the advent star in the left window, a candlestick in the right one, a garland on
 * the mantel, the straw goat by the fire, the plate shelf and the mora clock further along the wall); `table` adds
 * the long Christmas table in front of the family. Christmas Eve: dark outside, the room warm and lit. The room is
 * then 1.6 screens wide, so the whole family fits at the table.
 */
type FamilyXmas = 'tree' | 'table';
function familyRoom(p: Pal, id: string, name: string, xmas?: FamilyXmas): Background {
  const n = p.night;
  const out = xmas ? NIGHT : p; // the view out of the windows
  const xc = BASE; // the Christmas pieces' palette (christmas.ts)
  const F = {
    wall: n ? '#6A5A8E' : '#F3D9C4', panel: n ? '#5A4A70' : '#E2BFA6', border: n ? '#7A6A9E' : '#FFF4E0',
    beam: n ? '#4A3F5E' : '#B08868', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    stone: n ? '#9AA1C8' : '#F1EEE6', stoneShade: n ? '#8088B4' : '#DCD6C8', floor: n ? '#5E5274' : '#D9B48C', board: n ? '#514666' : '#C49A70',
    chairPappa: n ? '#3F5C99' : '#5C7FC0', chairMamma: n ? '#7558A0' : '#B9A2D8', cushion: n ? '#9A4A78' : '#D9577A',
  };
  const wallBot = 830, floorY = 870, W1 = [380, 560], W2 = [1760, 1940], winTop = 250, winBot = 610;
  const L = (w = 3) => line(p, w);
  return {
    id,
    name,
    ground: 0.9,
    width: xmas ? 1.6 : 1.3,
    magicLight: n || xmas ? 1 : 0.7,
    layers: [
      // west, out of the windows: the slope down to the fjord and the far shore
      {
        depth: 0.3,
        draw: (t, span) =>
          sky(out, `${id}-sky`, span) + (out.night ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(out, 1840, 330) +
          hills(out, span, 520, 20, out.far, 91) +
          `<rect x="-200" y="540" width="${span + 400}" height="60" fill="${out.water[0]}" ${line(out)}/><path d="M-200 562 H${span + 200}" stroke="${out.water[1]}" stroke-width="6" stroke-dasharray="40 60"/>` +
          hills(out, span, 600, 16, out.snow, 92) + pineRow(out, span, 640, 260, 0.5, 0.7, 93),
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${archHole(W1[0], W1[1], winTop, winBot)} ${archHole(W2[0], W2[1], winTop, winBot)}" fill="${F.wall}" ${L()}/>`;
          // painted folk border under the ceiling: little flowers and leaves
          o += `<rect x="-200" y="60" width="${right + 200}" height="70" fill="${F.border}" ${L()}/>`;
          for (let x = -160; x < right; x += 90) o += `<g stroke="none"><circle cx="${x}" cy="95" r="12" fill="${['#D9577A', '#F2C14E', '#3FB0A8'][Math.abs(Math.round(x / 90)) % 3]}"/><circle cx="${x}" cy="95" r="4" fill="#FFF4E0"/><ellipse cx="${x + 30}" cy="100" rx="14" ry="6" fill="#78C29A"/><ellipse cx="${x - 30}" cy="90" rx="14" ry="6" fill="#78C29A"/></g>`;
          // panelled lower wall
          o += `<rect x="-200" y="${wallBot - 160}" width="${right + 200}" height="160" fill="${F.panel}" ${L()}/>`;
          for (let x = -160; x < right; x += 180) o += `<rect x="${x}" y="${wallBot - 136}" width="140" height="110" rx="10" fill="none" stroke="${F.woodDark}" stroke-width="3" opacity="0.5"/>`;
          for (const [a, b] of [W1, W2]) o += windowFrame(p, a, b, winTop, winBot, F.wood);
          for (const [a, b] of [W1, W2]) for (const side of [-1, 1]) {
            const x = side < 0 ? a - 30 : b + 30;
            o += `<path d="M${x - 30 * side} ${winTop - 20} Q${x + 10 * side} ${winTop + 200} ${x - 4 * side} ${winBot + 40} L${x - 40 * side} ${winBot + 40} Q${x - 40 * side} ${winTop + 200} ${x - 30 * side} ${winTop - 20}Z" fill="${F.cushion}" ${L()}/>`;
          }
          // the fireplace, the family portrait above it, candlesticks on the mantel
          o += `<g ${L()}><rect x="1000" y="${wallBot - 340}" width="380" height="${floorY - wallBot + 340}" rx="16" fill="${F.stone}"/>` +
            `<rect x="1220" y="${wallBot - 340}" width="160" height="${floorY - wallBot + 340}" rx="0" fill="${F.stoneShade}" stroke="none"/>` +
            `<rect x="1000" y="${wallBot - 340}" width="380" height="${floorY - wallBot + 340}" rx="16" fill="none"/>` +
            `<rect x="970" y="${wallBot - 360}" width="440" height="30" rx="8" fill="${F.wood}"/>` +
            `<path d="M1070 ${floorY} V${wallBot - 200} Q1190 ${wallBot - 290} 1310 ${wallBot - 200} V${floorY}Z" fill="#3E3238"/></g>` +
            `<ellipse cx="1190" cy="${floorY - 50}" rx="105" ry="62" fill="#EE9B3A" opacity="${n ? 0.55 : 0.35}"/>` +
            `<g ${L(3)}><path d="M1110 ${floorY - 20} H1270" stroke="#8A5A3B" stroke-width="16" stroke-linecap="round"/></g>` +
            flame(t, 1150, floorY - 26, 1, 1) + flame(t, 1200, floorY - 26, 1.25, 2) + flame(t, 1245, floorY - 26, 0.9, 3) +
            `<g ${L()}><rect x="1060" y="${wallBot - 610}" width="260" height="200" rx="10" fill="${F.wood}"/><rect x="1078" y="${wallBot - 592}" width="224" height="164" rx="6" fill="${n ? '#8C97C8' : '#FFF9EF'}"/>` +
            [[1130, 8, '#5A3A2A'], [1180, 6, '#A9552F'], [1222, -2, '#F8F0DC'], [1260, -2, '#D2703F']].map(([x, dy, col]) => `<circle cx="${x}" cy="${wallBot - 520 - (dy as number)}" r="${(dy as number) > 0 ? 22 : 17}" fill="${col}"/><path d="M${(x as number) - 22} ${wallBot - 436} Q${x} ${wallBot - 500} ${(x as number) + 22} ${wallBot - 436}Z" fill="${['#3F5C99', '#4F6FB0', '#96D4F4', '#6B4A8E'][[1130, 1180, 1222, 1260].indexOf(x as number)]}"/>`).join('') +
            `<path d="M1112 ${wallBot - 560} l10 -16 l10 10 l10 -16 l10 16 l10 -10 l10 16Z" fill="#F2C14E"/>` +
            [1010, 1370].map((x) => `<rect x="${x - 8}" y="${wallBot - 420}" width="16" height="60" rx="4" fill="#FFF4E0"/>` + flame(0, x, wallBot - 420, 0.25, x)).join('') + `</g>`;
          // Pappa's armchair (left; moved aside for the tree at Christmas) and Mamma's rocking chair with the knitting basket (right)
          if (!xmas) o += `<g ${L()}><path d="M690 ${floorY - 20} V${floorY - 260} Q690 ${floorY - 320} 760 ${floorY - 320} H880 Q950 ${floorY - 320} 950 ${floorY - 260} V${floorY - 20}Z" fill="${F.chairPappa}"/>` +
            `<rect x="660" y="${floorY - 170}" width="60" height="150" rx="24" fill="${F.chairPappa}"/><rect x="920" y="${floorY - 170}" width="60" height="150" rx="24" fill="${F.chairPappa}"/>` +
            `<rect x="720" y="${floorY - 150}" width="200" height="60" rx="18" fill="${F.cushion}"/><rect x="700" y="${floorY - 24}" width="16" height="24" fill="${F.woodDark}"/><rect x="924" y="${floorY - 24}" width="16" height="24" fill="${F.woodDark}"/></g>`;
          o += `<g ${L()}><path d="M1480 ${floorY - 180} V${floorY - 380} Q1480 ${floorY - 420} 1520 ${floorY - 420} H1600 Q1640 ${floorY - 420} 1640 ${floorY - 380} V${floorY - 180}" fill="${F.wood}"/>` +
            [1510, 1545, 1580, 1612].map((x) => `<path d="M${x} ${floorY - 400} V${floorY - 200}" stroke="${F.woodDark}" stroke-width="5"/>`).join('') +
            `<rect x="1460" y="${floorY - 190}" width="210" height="40" rx="14" fill="${F.chairMamma}"/><path d="M1470 ${floorY - 150} V${floorY - 30} M1660 ${floorY - 150} V${floorY - 30}" stroke="${F.woodDark}" stroke-width="10"/>` +
            `<path d="M1420 ${floorY - 30} Q1565 ${floorY + 10} 1710 ${floorY - 30}" fill="none" stroke="${F.woodDark}" stroke-width="12" stroke-linecap="round"/>` +
            `<path d="M1700 ${floorY} l10 -50 h80 l10 50Z" fill="#C99A6B"/><circle cx="1730" cy="${floorY - 56}" r="14" fill="#D9577A"/><circle cx="1762" cy="${floorY - 52}" r="12" fill="#3FB0A8"/><path d="M1730 ${floorY - 70} l24 -40 M1762 ${floorY - 64} l-6 -44" stroke="#C9A57A" stroke-width="4"/></g>`;
          // the bookcase, standing slightly open: a dark gap at its edge and one book pulled out
          o += `<g ${L()}><path d="M2380 ${wallBot} V300 H2400 V${wallBot}Z" fill="#2E2838"/>` +
            `<rect x="2120" y="290" width="260" height="${floorY - 290}" rx="8" fill="${F.wood}" transform="rotate(-1.2 2120 ${floorY})"/>` +
            [380, 500, 620, 740].map((y) => `<path d="M2136 ${y} H2364" stroke="${F.woodDark}" stroke-width="8" transform="rotate(-1.2 2120 ${floorY})"/>`).join('') +
            [330, 450, 570, 690].map((y, r) => Array.from({ length: 8 }, (_, i) => `<rect x="${2142 + i * 27}" y="${y + (i % 3) * 4}" width="22" height="${46 - (i % 3) * 4}" rx="3" fill="${['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6', '#EE9B3A', '#B9A2D8'][(i + r) % 6]}" transform="rotate(-1.2 2120 ${floorY})"/>`).join('')).join('') +
            `<rect x="2290" y="450" width="22" height="46" rx="3" fill="#C8453C" transform="rotate(-14 2290 496)"/></g>`;
          // Christmas on the walls: the advent star in the left window, a candlestick in the right one, a garland on
          // the mantel, the plate shelf and the mora clock further along the wall
          if (xmas) {
            o += adventStar(xc, (W1[0] + W1[1]) / 2, 400) + candlestick(xc, (W2[0] + W2[1]) / 2, winBot + 22);
            o += `<path d="M970 ${wallBot - 360} Q1080 ${wallBot - 320} 1190 ${wallBot - 350} Q1300 ${wallBot - 320} 1410 ${wallBot - 360}" fill="none" stroke="#64A883" stroke-width="18" stroke-linecap="round"/>` +
              [1030, 1110, 1190, 1270, 1350].map((x, i) => `<circle cx="${x}" cy="${wallBot - 338 + (i % 2) * 8}" r="8" fill="#C8453C" ${L(2)}/>`).join('');
            o += plateShelf(xc, 2560, 330) + moraClock(xc, t, 2860);
          }
          // ceiling beam and a lamp hanging from it (at Christmas the candles light the room instead)
          o += `<rect x="-200" y="-200" width="${right + 200}" height="260" fill="${F.beam}" ${L()}/>` + (xmas ? '' :
            `<path d="M560 60 V170" stroke="${F.woodDark}" stroke-width="4"/><path d="M510 220 Q560 160 610 220Z" fill="${n ? '#F6C945' : '#FFF4E0'}" ${L()}/>` +
            (n ? `<circle cx="560" cy="230" r="140" fill="#F6C945" opacity="0.18"/>` : ''));
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) =>
          boardFloor(p, span, wallBot, F.floor, F.board) +
          `<rect x="760" y="930" width="880" height="110" rx="20" fill="${n ? '#7A6A9E' : '#FFF4E0'}" ${line(p)}/>` +
          ['#D9577A', '#F2C14E', '#3FB0A8', '#5FA8D6'].map((c, i) => `<path d="M790 ${952 + i * 22} H1610" stroke="${c}" stroke-width="10" opacity="${n ? 0.6 : 0.9}"/>`).join('') +
          (n ? `<ellipse cx="1190" cy="960" rx="520" ry="80" fill="#F6C945" opacity="0.12"/>` : '') +
          // the Christmas tree with its presents, and the straw goat by the fire
          (xmas ? strawGoat(xc, 1450, 990) + christmasTree(xc, 0.33 * 1920, 990, 150) + presents(xc, 0.33 * 1920, 990) : ''),
      },
      // the long Christmas table in front of the family; the episode's dishes stand on it at TABLE_TOP
      ...(xmas === 'table' ? [{ depth: 1, front: true, draw: (t: number) => christmasTable(xc, t, 180, 1.6 * 1920 - 120) }] : []),
      // in front: the corner of the low table with the board game and two cups of cocoa
      {
        depth: 1.3,
        front: true,
        draw: () => xmas ? '' :
          `<g ${line(p, 4)}><rect x="-120" y="990" width="420" height="40" rx="12" fill="${F.wood}"/><rect x="-80" y="1030" width="30" height="120" fill="${F.woodDark}"/><rect x="250" y="1030" width="30" height="120" fill="${F.woodDark}"/>` +
          `<rect x="-40" y="960" width="160" height="34" rx="6" fill="#FFF4E0"/>` + [0, 1, 2, 3].map((i) => `<rect x="${-30 + i * 36}" y="${966}" width="18" height="18" fill="${['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6'][i]}" stroke="none"/>`).join('') +
          `<rect x="170" y="940" width="46" height="50" rx="10" fill="#D9577A"/><path d="M216 950 q20 0 20 16 q0 16 -20 16" fill="none"/><rect x="236" y="944" width="40" height="46" rx="10" fill="#5FA8D6"/></g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Istornet (indoors, top of the ice tower)
// Elsa's magic workshop: a round room of ice at the top of Istornet (docs/world-design.md §6). We see the back of
// the round wall with three tall ice windows looking out to the mountains, the cone of the roof with its ribs meeting
// under an icicle chandelier, the spiral ice stair coming up through the floor on the left, little ice sculptures in
// niches, Elsa's table with her book of snowflakes, and Mamma's window seat on the right.
function iceTower(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const I = {
    // lilac-white ice by day, so Elsa's ice-blue dress stands out against it
    wall: n ? '#5F7FC4' : '#E4E4F8', wallShade: n ? '#4E6AB0' : '#CFD0F0', rib: n ? '#7FA8E0' : '#AEB8EC', frost: '#FFFFFF',
    floor: n ? '#6F8FCC' : '#EEEEFB', floorShade: n ? '#5C7AB8' : '#D8D9F5', hole: n ? '#2E3A6E' : '#7F8FD0',
    glow: n ? '#CFEFFC' : '#FFFFFF', cushion: n ? '#9A7FC0' : '#B9A2D8', cushion2: n ? '#9A4A78' : '#FF9FB3',
  };
  const wallBot = 820, cx = 1056; // the room's centre (stage width 1.1)
  const wins = [[420, 560], [986, 1126], [1552, 1692]];
  const winTop = 280, winBot = 640;
  const L = (w = 3) => line(p, w);
  const snowflakeAt = (x: number, y: number, r: number, op = 1) => {
    let d = '';
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; d += `M${f(x - Math.cos(a) * r)} ${f(y - Math.sin(a) * r)} L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)} `; }
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, bx = x + Math.cos(a) * r * 0.6, by = y + Math.sin(a) * r * 0.6; d += `M${f(bx)} ${f(by)} l${f(Math.cos(a + 0.7) * r * 0.25)} ${f(Math.sin(a + 0.7) * r * 0.25)} M${f(bx)} ${f(by)} l${f(Math.cos(a - 0.7) * r * 0.25)} ${f(Math.sin(a - 0.7) * r * 0.25)} `; }
    return `<g opacity="${op}"><path d="${d}" stroke="#5FA8D6" stroke-width="${f(r * 0.16)}" stroke-linecap="round"/><path d="${d}" stroke="#FFFFFF" stroke-width="${f(r * 0.07)}" stroke-linecap="round"/></g>`;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1.1,
    magicLight: n ? 1 : 0.85,
    layers: [
      // out of the windows, high up: the mountains to the north-west
      {
        depth: 0.2,
        draw: (t, span) => {
          let o = sky(p, `${id}-sky`, span) + (n ? stars(t, span, 600, 70) + aurora(t, span) : '') + sunOrMoon(p, 1640, 380) + clouds(p, span, 5);
          const base = 580;
          for (const [x, h, w] of [[200, 230, 420], [520, 300, 480], [880, 250, 440], [1220, 320, 520], [1580, 260, 460], [1940, 300, 500], [2260, 240, 440]] as const)
            o += `<path d="M${x - w / 2} ${base} L${x} ${base - h} L${x + w / 2} ${base}Z" fill="${p.far}" ${L()}/><path d="M${x - w * 0.14} ${base - h * 0.72} L${x} ${base - h} L${x + w * 0.14} ${base - h * 0.72} Q${x} ${base - h * 0.64} ${x - w * 0.14} ${base - h * 0.72}Z" fill="${p.snow}" ${L(2)}/>`;
          return o + hills(p, span, base - 10, 14, p.snow, 101) + pineRow(p, span, base + 20, 160, 0.4, 0.6, 102);
        },
      },
      {
        depth: 0.9,
        draw: (t, span) => {
          const right = span + 200;
          const holes = wins.map(([a, b]) => archHole(a, b, winTop, winBot)).join(' ');
          // the round wall of ice, a little darker towards the sides
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${holes}" fill="${I.wall}" ${L()}/>`;
          o += `<path fill-rule="evenodd" d="M-200 -200 H260 Q120 400 160 ${wallBot} H-200Z M${right} -200 H${span - 260} Q${span - 120} 400 ${span - 160} ${wallBot} H${right}Z" fill="${I.wallShade}" opacity="0.8"/>`;
          // ice pillars between the windows, with frost ferns
          for (const x of [200, 773, 1339, 1905]) {
            o += `<path d="M${x - 40} ${wallBot} V200 Q${x} 170 ${x + 40} 200 V${wallBot}" fill="${I.wallShade}" ${L()}/>`;
            o += `<path d="M${x} ${wallBot - 30} V240 M${x} 600 l-22 -26 M${x} 600 l22 -26 M${x} 480 l-22 -26 M${x} 480 l22 -26 M${x} 360 l-22 -26 M${x} 360 l22 -26" stroke="${I.frost}" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.85"/>`;
          }
          // the windows: clear ice frames and a frost corner on each
          for (const [a, b] of wins) {
            o += `<path d="${archHole(a, b, winTop, winBot)}" fill="#CFEFFC" opacity="${n ? 0.15 : 0.3}"/>`;
            o += `<path d="${archHole(a, b, winTop, winBot)}" fill="none" stroke="${I.rib}" stroke-width="14"/><path d="${archHole(a, b, winTop, winBot)}" fill="none" ${L()}/>`;
            o += `<path d="M${a + 10} ${winBot - 10} q20 -40 50 -30 M${b - 10} ${winBot - 10} q-20 -40 -50 -30" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`;
          }
          // niches with little ice sculptures: a hare, a tiny castle, a star
          const niche = (x: number, y: number, art: string) => `<path d="M${x - 60} ${y} V${y - 90} Q${x} ${y - 150} ${x + 60} ${y - 90} V${y}Z" fill="${I.wallShade}" ${L()}/><rect x="${x - 70}" y="${y}" width="140" height="16" rx="6" fill="${I.rib}" ${L()}/>` + art;
          o += niche(660, 470, `<g ${L(2)}><path d="M630 470 q-4 -30 22 -34 q26 -4 30 22 q2 12 -6 12Z" fill="${I.frost}"/><path d="M650 440 q-6 -36 6 -40 q8 4 2 40 M660 440 q4 -34 16 -36 q6 6 -6 38" fill="${I.frost}"/></g>`);
          o += niche(1452, 470, `<g ${L(2)}><rect x="1420" y="430" width="64" height="40" fill="${I.frost}"/><path d="M1414 430 l14 -26 l14 26 M1462 430 l14 -26 l14 26" fill="${I.frost}"/><rect x="1446" y="446" width="12" height="24" rx="6" fill="${I.rib}"/></g>`);
          o += niche(880, 360, snowflakeAt(880, 320, 30));
          // the cone of the roof: ribs meeting under the icicle chandelier
          o += `<path d="M-200 -200 H${right} V230 Q${cx} 120 -200 230Z" fill="${I.wallShade}" ${L()}/>`;
          for (let i = -6; i <= 6; i++) o += `<path d="M${cx} -60 L${cx + i * 260} ${230 - Math.abs(i) * 8}" stroke="${I.rib}" stroke-width="10" stroke-linecap="round"/>`;
          o += `<path d="M-200 230 Q${cx} 120 ${right} 230" fill="none" stroke="${I.rib}" stroke-width="16"/><path d="M-200 230 Q${cx} 120 ${right} 230" fill="none" ${L()}/>`;
          // the icicle chandelier, breathing slowly
          const breathe = 0.5 + 0.15 * Math.sin(t * 0.8);
          o += `<circle cx="${cx}" cy="150" r="140" fill="${I.glow}" opacity="${f(breathe * (n ? 0.5 : 0.4))}"/>`;
          o += `<g ${L(2)}><path d="M${cx} -60 V90" stroke="${I.rib}" stroke-width="6"/><ellipse cx="${cx}" cy="100" rx="90" ry="20" fill="${I.rib}"/>` +
            [-70, -40, -12, 16, 44, 72].map((dx, i) => `<path d="M${cx + dx - 10} 104 L${cx + dx} ${150 + (i % 3) * 22} L${cx + dx + 10} 104Z" fill="${I.frost}"/>`).join('') + `</g>`;
          // Elsa's table with her book of snowflakes, and a candle of ice-light
          o += `<g ${L()}><path d="M640 ${wallBot + 30} L670 ${wallBot - 100} H860 L890 ${wallBot + 30}" fill="none" stroke="${I.rib}" stroke-width="16"/><rect x="620" y="${wallBot - 120}" width="290" height="26" rx="10" fill="${I.rib}"/>` +
            `<path d="M680 ${wallBot - 120} q50 -30 90 0 q40 -30 90 0 v-40 q-50 -26 -90 0 q-40 -26 -90 0Z" fill="#FFFFFF"/>` + `</g>` + snowflakeAt(725, wallBot - 145, 14, 0.9) + snowflakeAt(815, wallBot - 145, 14, 0.9);
          // Mamma's window seat with cushions and a folded blanket
          o += `<g ${L()}><rect x="1520" y="${wallBot - 70}" width="300" height="70" rx="16" fill="${I.rib}"/><rect x="1530" y="${wallBot - 104}" width="280" height="40" rx="18" fill="${I.cushion}"/>` +
            `<ellipse cx="1580" cy="${wallBot - 118}" rx="44" ry="28" fill="${I.cushion2}"/><ellipse cx="1770" cy="${wallBot - 118}" rx="40" ry="26" fill="#FFF4E0"/>` +
            `<rect x="1640" y="${wallBot - 124}" width="80" height="22" rx="6" fill="#3FB0A8"/></g>`;
          // a few snowflakes floating slowly in the air
          for (const [x, y, r, k] of [[380, 420, 22, 0], [1240, 300, 18, 1], [1840, 420, 20, 2], [560, 230, 14, 3]] as const) o += snowflakeAt(x, y + 12 * Math.sin(t * 0.6 + k * 1.7), r, 0.85);
          return o;
        },
      },
      // the floor: ice with a big snowflake mosaic, and the stair coming up through it on the left
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${I.floor}" ${line(p)}/>`;
          o += `<ellipse cx="${cx}" cy="980" rx="520" ry="90" fill="${I.floorShade}" ${line(p)}/>`;
          for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; o += `<path d="M${cx} 980 L${f(cx + Math.cos(a) * 480)} ${f(980 + Math.sin(a) * 82)}" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" opacity="0.9"/>`; }
          o += `<ellipse cx="${cx}" cy="980" rx="90" ry="18" fill="#FFFFFF" opacity="0.8"/>`;
          // the stair hole and the top steps of the spiral stair of ice
          o += `<ellipse cx="200" cy="900" rx="210" ry="50" fill="${I.hole}" ${line(p)}/>` +
            [0, 1, 2, 3].map((i) => `<path d="M${60 + i * 64} ${890 + i * 6} l60 0 l-8 18 l-60 0Z" fill="${I.rib}" ${line(p, 2)}/>`).join('') +
            `<path d="M10 880 Q200 820 400 880" fill="none" stroke="${I.rib}" stroke-width="10" stroke-linecap="round"/><path d="M10 880 Q200 820 400 880" fill="none" ${line(p, 2)}/>`;
          if (n) o += `<ellipse cx="${cx}" cy="960" rx="600" ry="90" fill="#CFEFFC" opacity="0.15"/>`;
          return o;
        },
      },
      // in front: frost crystals growing in the corners
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          [[-20, 1100, 1], [span + 20, 1100, -1]].map(([x, y, sx]) => `<g ${line(p, 3)} transform="translate(${x} ${y}) scale(${sx} 1)"><path d="M0 0 L40 -150 L80 0Z M60 0 L120 -100 L160 0Z M120 0 L190 -200 L230 0Z" fill="${I.rib}"/><path d="M40 -150 L50 -40 M120 -100 L125 -30 M190 -200 L195 -60" stroke="#FFFFFF" stroke-width="5"/></g>`).join(''),
      },
    ],
  };
}

// ---------------------------------------------------------------- Tronsalen (indoors, the whole east wing)
// The throne room fills the east wing of the ground floor (docs/world-design.md §6). We face its long east wall:
// tall windows look out over the town (its roofs and the clock tower). The great doors are at the left (north) end,
// the carpet runs along the floor to the dais at the right (south) end, where the two thrones stand under a canopy.
// Wide (1.6 screens), so a scene can walk the whole way from the doors to the thrones.
function throneRoom(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const T = {
    wall: n ? '#6A6A9E' : '#F6EEDC', panel: n ? '#5A5A8C' : '#EADCC0', stone: n ? '#9AA1C8' : '#F1EEE6', stoneShade: n ? '#8088B4' : '#DCD6C8',
    beam: n ? '#4A3F5E' : '#B08868', border: n ? '#7A6A9E' : '#FFF4E0', gold: '#F2C14E', goldDark: n ? '#B8913A' : '#D9A632',
    carpet: n ? '#9A4A78' : '#D9577A', canopy: n ? '#7A3E68' : '#C24C6E', ice: n ? '#7FB0E6' : '#9BD9F7', iceLight: n ? '#9FC3EE' : '#CFEFFC',
    floor: n ? '#7A7AA8' : '#EFE7D8', floorLine: n ? '#6A6A96' : '#DCD0BA', door: n ? '#4A3F5E' : '#8A5A3B',
  };
  const wallBot = 840, wins = [[430, 600], [950, 1120], [1470, 1640]], winTop = 200, winBot = 660;
  // centre of the dais at the south end: far enough from the stage's end that characters fit in front of every chair
  // (stage x ≈ 1.19 Anna's chair, 1.27 the king's, 1.39 the queen's, 1.47 Elsa's)
  const dais = 2460;
  const L = (w = 3) => line(p, w);
  const banner = (x: number, y: number, col: string, emblem: 'crown' | 'flake') =>
    `<g ${L()}><path d="M${x - 50} ${y} H${x + 50} V${y + 240} L${x} ${y + 200} L${x - 50} ${y + 240}Z" fill="${col}"/>` +
    (emblem === 'crown'
      ? `<path d="M${x - 28} ${y + 120} l-4 -40 l18 18 l14 -30 l14 30 l18 -18 l-4 40Z" fill="${T.gold}"/>`
      : `<path d="M${x} ${y + 70} V${y + 150} M${x - 34} ${y + 90} L${x + 34} ${y + 130} M${x - 34} ${y + 130} L${x + 34} ${y + 90}" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>`) +
    `<path d="M${x - 60} ${y} H${x + 60}" stroke="${T.goldDark}" stroke-width="10" stroke-linecap="round"/></g>`;
  const chandelier = (t: number, x: number) => {
    let c = `<path d="M${x} -60 V120" stroke="${T.goldDark}" stroke-width="5"/><g ${L(2)}><ellipse cx="${x}" cy="140" rx="120" ry="22" fill="${T.gold}"/>`;
    for (const dx of [-100, -50, 0, 50, 100]) c += `<rect x="${x + dx - 7}" y="104" width="14" height="30" rx="4" fill="#FFF4E0"/>`;
    c += `</g>`;
    for (const dx of [-100, -50, 0, 50, 100]) c += flame(t, x + dx, 104, 0.22, dx);
    if (n) c += `<circle cx="${x}" cy="130" r="180" fill="#F6C945" opacity="0.16"/>`;
    return c;
  };
  const throne = (x: number, tall: number) =>
    `<g ${L()}><path d="M${x - 62} 760 V${760 - tall} Q${x} ${760 - tall - 70} ${x + 62} ${760 - tall} V760Z" fill="${T.ice}"/>` +
    `<path d="M${x - 62} 760 V${760 - tall} Q${x} ${760 - tall - 70} ${x + 62} ${760 - tall} V760" fill="none" stroke="${T.gold}" stroke-width="12"/>` +
    `<path d="M${x - 62} 760 V${760 - tall} Q${x} ${760 - tall - 70} ${x + 62} ${760 - tall} V760" fill="none"/>` +
    `<path d="M${x} ${760 - tall + 20} V${760 - tall + 110} M${x - 40} ${760 - tall + 40} L${x + 40} ${760 - tall + 90} M${x - 40} ${760 - tall + 90} L${x + 40} ${760 - tall + 40}" stroke="#FFFFFF" stroke-width="9" stroke-linecap="round"/>` +
    `<rect x="${x - 80}" y="740" width="160" height="40" rx="12" fill="${T.carpet}"/><rect x="${x - 86}" y="700" width="26" height="80" rx="10" fill="${T.gold}"/><rect x="${x + 60}" y="700" width="26" height="80" rx="10" fill="${T.gold}"/>` +
    `<rect x="${x - 70}" y="780" width="20" height="44" fill="${T.goldDark}"/><rect x="${x + 50}" y="780" width="20" height="44" fill="${T.goldDark}"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.6,
    magicLight: n ? 1 : 0.6,
    layers: [
      // east, out of the windows: the town's roofs and the clock tower on the square
      {
        depth: 0.3,
        draw: (t, span) => {
          let o = sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 70) + aurora(t, span) : '') + sunOrMoon(p, 2100, 300) + clouds(p, span, 7) + hills(p, span, 560, 24, p.far, 111);
          // the clock tower and the houses of Stortorget, drawn as on the square itself
          o += clockTower(p, t, 1035, 660, 0.42); // seen through the middle window from the doors' end
          for (let x = 120, i = 0; x < span; x += 130, i++) if (Math.abs(x - 1035) > 70) o += townFar(p, x, 660 + (i % 3) * 8, 0.36 + (i % 2) * 0.05, i);
          return o;
        },
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          const holes = wins.map(([a, b]) => archHole(a, b, winTop, winBot)).join(' ');
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${holes}" fill="${T.wall}" ${L()}/>`;
          // painted border under the ceiling, the ceiling beams, and the panelled lower wall
          o += `<rect x="-200" y="-200" width="${right + 200}" height="250" fill="${T.beam}" ${L()}/>`;
          for (let x = -100; x < right; x += 300) o += `<rect x="${x}" y="-200" width="40" height="250" fill="${n ? '#3E3452' : '#9A7558'}"/>`;
          o += `<rect x="-200" y="50" width="${right + 200}" height="60" fill="${T.border}" ${L()}/>`;
          for (let x = -160; x < right; x += 80) o += `<g stroke="none"><circle cx="${x}" cy="80" r="11" fill="${['#D9577A', '#F2C14E', '#3FB0A8'][Math.abs(Math.round(x / 80)) % 3]}"/><circle cx="${x}" cy="80" r="4" fill="#FFF4E0"/><ellipse cx="${x + 28}" cy="84" rx="12" ry="5" fill="#78C29A"/></g>`;
          o += `<rect x="-200" y="${wallBot - 140}" width="${right + 200}" height="140" fill="${T.panel}" ${L()}/>`;
          for (let x = -160; x < right; x += 200) o += `<rect x="${x}" y="${wallBot - 118}" width="160" height="96" rx="10" fill="none" stroke="${T.beam}" stroke-width="3" opacity="0.5"/>`;
          for (const [a, b] of wins) o += windowFrame(p, a, b, winTop, winBot, T.goldDark);
          // columns between the windows, each with a banner
          [170, 775, 1295, 1815].forEach((x, i) => {
            o += `<g ${L()}><rect x="${x - 46}" y="110" width="92" height="${wallBot - 110}" fill="${T.stone}"/><rect x="${x + 6}" y="110" width="40" height="${wallBot - 110}" fill="${T.stoneShade}" stroke="none"/>` +
              `<rect x="${x - 46}" y="110" width="92" height="${wallBot - 110}" fill="none"/><rect x="${x - 60}" y="110" width="120" height="30" rx="8" fill="${T.stone}"/><rect x="${x - 60}" y="${wallBot - 30}" width="120" height="30" rx="8" fill="${T.stone}"/></g>`;
            if (i > 0) o += banner(x, 200, i % 2 ? T.carpet : T.ice, i % 2 ? 'crown' : 'flake');
          });
          // the great doors at the north end
          o += `<g ${L()}><path d="M-10 ${wallBot} V360 Q-10 240 120 240 Q250 240 250 360 V${wallBot}Z" fill="${T.door}"/><path d="M120 250 V${wallBot}" stroke="${n ? '#3E3238' : '#6B4A33'}" stroke-width="6"/>` +
            `<path d="M-10 360 Q-10 240 120 240 Q250 240 250 360" fill="none" stroke="${T.gold}" stroke-width="12"/><circle cx="96" cy="560" r="12" fill="${T.gold}"/><circle cx="144" cy="560" r="12" fill="${T.gold}"/></g>`;
          // the dais at the south end: canopy, two thrones, and steps for the princesses
          o += `<g ${L()}><path d="M${dais - 340} 760 V260 Q${dais} 110 ${dais + 340} 260 V760Z" fill="${T.canopy}"/>` +
            `<path d="M${dais - 340} 260 Q${dais} 110 ${dais + 340} 260" fill="none" stroke="${T.gold}" stroke-width="14"/>` +
            [-250, -125, 0, 125, 250].map((dx) => `<path d="M${dais + dx - 40} ${252 - (Math.abs(dx) < 200 ? 50 - Math.abs(dx) * 0.2 : 0)} q40 40 80 0" fill="none" stroke="${T.gold}" stroke-width="6"/>`).join('') +
            `<path d="M${dais - 40} 230 l-8 -54 l26 22 l22 -40 l22 40 l26 -22 l-8 54Z" fill="${T.gold}"/></g>`;
          o += throne(dais - 120, 300) + throne(dais + 120, 280);
          // the princesses' own smaller chairs: Anna's (her purple, a little crown) beside the king's throne,
          // Elsa's (ice blue, a snowflake) beside the queen's
          const smallChair = (x: number, back: string, emblem: string) =>
            `<g ${L()}><path d="M${x - 40} 770 V600 Q${x} 556 ${x + 40} 600 V770Z" fill="${back}"/>` +
            `<path d="M${x - 40} 770 V600 Q${x} 556 ${x + 40} 600 V770" fill="none" stroke="${T.gold}" stroke-width="8"/><path d="M${x - 40} 770 V600 Q${x} 556 ${x + 40} 600 V770" fill="none"/>` +
            emblem + `<rect x="${x - 52}" y="744" width="104" height="30" rx="10" fill="${T.iceLight}"/>` +
            `<rect x="${x - 46}" y="774" width="14" height="40" fill="${T.goldDark}"/><rect x="${x + 32}" y="774" width="14" height="40" fill="${T.goldDark}"/></g>`;
          o += smallChair(dais - 270, n ? '#583A78' : '#6B4A8E', `<path d="M${dais - 290} 650 l-3 -26 l12 12 l11 -20 l11 20 l12 -12 l-3 26Z" fill="${T.gold}"/>`);
          o += smallChair(dais + 270, T.ice, `<path d="M${dais + 270} 612 V676 M${dais + 244} 628 L${dais + 296} 660 M${dais + 244} 660 L${dais + 296} 628" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`);
          o += `<g ${L()}>` + [0, 1, 2].map((k) => `<rect x="${dais - 380 + k * 24}" y="${760 + k * 28}" width="${760 - k * 48}" height="28" rx="6" fill="${k === 0 ? T.stone : T.stoneShade}"/>`).join('') +
            `<rect x="${dais - 300}" y="760" width="600" height="84" fill="${T.carpet}" opacity="0.9"/></g>`;
          // two chandeliers
          o += chandelier(t, 1035) + chandelier(t, 1815);
          return o;
        },
      },
      // the floor: pale stone, and the long carpet from the doors to the dais
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${T.floor}" ${line(p)}/>`;
          for (let y = wallBot + 50; y < 1300; y += 70) o += `<path d="M-200 ${y} H${span + 200}" stroke="${T.floorLine}" stroke-width="4"/>`;
          for (let x = -200; x < span + 200; x += 180) o += `<path d="M${x} ${wallBot} L${x - 70} 1300" stroke="${T.floorLine}" stroke-width="4"/>`;
          o += `<path d="M-200 900 H${span - 300} L${span - 200} 1000 H-200Z" fill="${T.carpet}" ${line(p)}/>` +
            `<path d="M-200 914 H${span - 302} M-200 986 H${span - 214}" stroke="${T.gold}" stroke-width="8"/>`;
          if (n) o += `<ellipse cx="1035" cy="940" rx="300" ry="60" fill="#F6C945" opacity="0.1"/><ellipse cx="1815" cy="940" rx="300" ry="60" fill="#F6C945" opacity="0.1"/>`;
          return o;
        },
      },
    ],
  };
}

// ---------------------------------------------------------------- the town: shared pieces
/** A tall Nordic wooden town house, gable to the street: coloured boards, white trim, two rows of windows. */
export function townHouse(p: Pal, x: number, base: number, w: number, h: number, col: string, o: { roof?: string; door?: string; sign?: string; signCol?: string; awning?: string } = {}): string {
  const L = line(p);
  const roof = o.roof ?? (p.night ? '#4E5B8C' : '#6E5A70');
  let s = `<g ${L}><rect x="${f(x - w / 2)}" y="${f(base - h)}" width="${f(w)}" height="${f(h)}" fill="${col}"/>`;
  for (let k = 1; k < 6; k++) s += `<path d="M${f(x - w / 2 + (k * w) / 6)} ${f(base - h)} V${f(base)}" stroke="#000000" stroke-opacity="0.07" stroke-width="3"/>`;
  s += `<path d="M${f(x - w / 2 - 16)} ${f(base - h)} L${f(x)} ${f(base - h - w * 0.55)} L${f(x + w / 2 + 16)} ${f(base - h)}Z" fill="${col}"/>`;
  s += `<path d="M${f(x - w / 2 - 16)} ${f(base - h)} L${f(x)} ${f(base - h - w * 0.55)} L${f(x + w / 2 + 16)} ${f(base - h)}" fill="none" stroke="${roof}" stroke-width="22" stroke-linejoin="round"/>`;
  s += `<path d="M${f(x - w / 2 - 16)} ${f(base - h)} L${f(x)} ${f(base - h - w * 0.55)} L${f(x + w / 2 + 16)} ${f(base - h)}" fill="none" stroke="${p.snow}" stroke-width="8" stroke-linejoin="round"/>`;
  s += `<circle cx="${f(x)}" cy="${f(base - h - w * 0.22)}" r="${f(w * 0.07)}" fill="${p.window}"/>`;
  const cols = w > 170 ? 3 : 2;
  for (const ry of [base - h * 0.78, base - h * 0.5]) for (let i = 0; i < cols; i++) {
    const wx = x - w / 2 + ((i + 0.5) * w) / cols;
    s += `<rect x="${f(wx - 17)}" y="${f(ry - 24)}" width="34" height="48" rx="6" fill="${p.window}"/><path d="M${f(wx)} ${f(ry - 24)} V${f(ry + 24)} M${f(wx - 17)} ${f(ry)} H${f(wx + 17)}" stroke="#FFFFFF" stroke-width="4"/>`;
  }
  if (o.awning) s += `<path d="M${f(x - w / 2 - 6)} ${f(base - h * 0.28)} H${f(x + w / 2 + 6)} L${f(x + w / 2 - 6)} ${f(base - h * 0.18)} H${f(x - w / 2 + 6)}Z" fill="${o.awning}"/>` +
    Array.from({ length: 5 }, (_, i) => `<path d="M${f(x - w / 2 + ((i + 0.5) * w) / 5)} ${f(base - h * 0.28)} v${f(h * 0.1)}" stroke="#FFFFFF" stroke-width="10" stroke-opacity="0.8"/>`).join('');
  s += `<path d="M${f(x - 22)} ${f(base)} V${f(base - 70)} Q${f(x)} ${f(base - 92)} ${f(x + 22)} ${f(base - 70)} V${f(base)}Z" fill="${o.door ?? (p.night ? '#4A3F5E' : '#8A5A3B')}"/>`;
  if (o.sign) s += `<path d="M${f(x + w / 2)} ${f(base - h * 0.4)} h40" stroke="#5A4A52" stroke-width="5"/><g transform="translate(${f(x + w / 2 + 40)} ${f(base - h * 0.4)})">${o.sign}</g>`;
  return s + `</g>`;
}
/** The town's houses far away: the same gabled houses as on Stortorget, scaled down (s = 1 is full size). */
export const TOWN_COLS = ['#F2C14E', '#3FB0A8', '#C8453C', '#96D4F4', '#B9A2D8', '#EE9B3A', '#9ED6B6'];
export function townFar(p: Pal, x: number, base: number, s: number, i: number): string {
  return `<g transform="translate(${f(x)} ${f(base)}) scale(${s}) translate(${f(-x)} ${f(-base)})">${townHouse(p, x, base, 220, 300, TOWN_COLS[i % TOWN_COLS.length])}</g>`;
}
/** The clock tower on Stortorget: stone, a clock face, a copper spire with a weather vane. */
export function clockTower(p: Pal, t: number, x: number, base: number, s: number): string {
  const stone = p.night ? '#AEB4D6' : '#F1EEE6', shade = p.night ? '#9AA1C8' : '#DCD6C8', copper = p.night ? '#4F8C7E' : '#7FBFAE';
  const L = line(p, 3 / s);
  const hand = (t * 0.02) % (2 * Math.PI);
  return `<g transform="translate(${f(x)} ${f(base)}) scale(${s})" ${L}>` +
    `<rect x="-70" y="-620" width="140" height="620" fill="${stone}"/><rect x="10" y="-620" width="60" height="620" fill="${shade}" stroke="none"/><rect x="-70" y="-620" width="140" height="620" fill="none"/>` +
    `<rect x="-84" y="-640" width="168" height="30" rx="6" fill="${stone}"/>` +
    `<path d="M-84 -640 L0 -860 L84 -640Z" fill="${copper}"/><path d="M0 -860 v-40" /><path d="M0 -900 l30 10 l-30 10Z" fill="#F2C14E"/>` +
    `<circle cx="0" cy="-520" r="52" fill="#FFFFFF"/><circle cx="0" cy="-520" r="5" fill="#2B2D5C"/>` +
    `<path d="M0 -520 L${f(26 * Math.sin(hand))} ${f(-520 - 26 * Math.cos(hand))} M0 -520 L${f(38 * Math.sin(hand * 12))} ${f(-520 - 38 * Math.cos(hand * 12))}" stroke="#2B2D5C" stroke-width="6" stroke-linecap="round"/>` +
    [-44, 0, 44].map((dx) => `<rect x="${dx - 12}" y="-400" width="24" height="44" rx="12" fill="${p.window}"/>`).join('') +
    `<path d="M-30 0 V-110 Q0 -140 30 -110 V0Z" fill="${p.night ? '#4A3F5E' : '#8A5A3B'}"/></g>`;
}
export const gull = (x: number, y: number, s: number) => `<path d="M${f(x - 26 * s)} ${f(y)} q${f(13 * s)} ${f(-14 * s)} ${f(26 * s)} 0 q${f(13 * s)} ${f(-14 * s)} ${f(26 * s)} 0" fill="none" stroke="#5A5E8C" stroke-width="${f(4 * s)}" stroke-linecap="round"/>`;

// ---------------------------------------------------------------- Stortorget (the main square)
// From the south side of the square looking north (docs/world-design.md §5): the castle up on its rise to the west
// (left; from town, as from the hills, the ice tower is on its right), the clock tower right of centre, the bakery
// and the toy shop on the left, the sweet shop and the inn on the right. In winter the fountain is frozen into
// Elsa's ice rink, and the characters stand on the ice.
function mainSquare(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.55,
    layers: [
      skyLayer(p, `${id}-sky`, [2300, 150]),
      // the castle on its rocky rise above the roofs, and the hillside behind it
      {
        depth: 0.25,
        draw: (_t, span) =>
          hills(p, span, 520, 30, p.far, 121) + pineRow(p, span, 540, 150, 0.45, 0.7, 122, (x) => x < 900) +
          `<path d="M-200 600 Q120 380 420 360 Q700 350 900 470 Q1000 560 1100 600Z" fill="${p.rock}" ${line(p)}/>` +
          castleFar(p, 470, 400, 0.95),
      },
      // houses round the square, the clock tower
      {
        depth: 0.75,
        draw: (t, span) => {
          const base = 800;
          const bunSign = `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#F2C14E" ${line(p, 2)}/><circle cx="-10" cy="-2" r="12" fill="#E0A93A" ${line(p, 2)}/><circle cx="12" cy="-2" r="12" fill="#E0A93A" ${line(p, 2)}/>`;
          const toySign = `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#3FB0A8" ${line(p, 2)}/><path d="M-14 16 v-26 h28 v26 M-20 -10 h40" stroke="#FFFFFF" stroke-width="5" fill="none"/>`;
          const sweetSign = `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#D9577A" ${line(p, 2)}/><circle cx="0" cy="-2" r="16" fill="#FFFFFF" ${line(p, 2)}/><path d="M-12 -12 L12 8 M-14 2 L4 -16" stroke="#D9577A" stroke-width="5"/>`;
          const innSign = `<rect x="-36" y="-30" width="72" height="56" rx="10" fill="#EE9B3A" ${line(p, 2)}/><path d="M-12 14 v-30 h24 v30 M12 -6 q14 0 14 10 q0 10 -14 10" stroke="#FFFFFF" stroke-width="5" fill="none"/>`;
          let o = townHouse(p, 230, base, 230, 330, '#F2C14E', { sign: bunSign, awning: '#D9577A' }) +
            townHouse(p, 520, base, 200, 290, '#3FB0A8', { sign: toySign }) +
            townHouse(p, 790, base, 220, 340, '#C8453C') +
            clockTower(p, t, 1180, base, 0.92) +
            townHouse(p, 1560, base, 220, 320, '#96D4F4', { sign: sweetSign, awning: '#F2C14E' }) +
            townHouse(p, 1850, base, 230, 360, '#B9A2D8') +
            townHouse(p, 2150, base, 240, 330, '#EE9B3A', { sign: innSign }) +
            townHouse(p, 2440, base, 220, 300, '#9ED6B6');
          // market stalls in front of the houses
          const stall = (x: number, col: string, goods: string) =>
            `<g ${line(p)}><rect x="${x - 80}" y="${base - 70}" width="160" height="70" fill="#C99A6B"/><path d="M${x - 76} ${base - 70} v-110 M${x + 76} ${base - 70} v-110" stroke="#8A5A3B" stroke-width="8"/>` +
            `<path d="M${x - 96} ${base - 180} H${x + 96} L${x + 84} ${base - 140} H${x - 84}Z" fill="${col}"/>` +
            [0, 1, 2, 3].map((k) => `<path d="M${x - 72 + k * 48} ${base - 180} l-4 40" stroke="#FFFFFF" stroke-width="12" stroke-opacity="0.8"/>`).join('') + goods + `</g>`;
          o += stall(640, '#D9577A', [0, 1, 2].map((k) => `<circle cx="${600 + k * 40}" cy="${base - 82}" r="16" fill="${['#C8453C', '#F2C14E', '#78C29A'][k]}"/>`).join(''));
          o += stall(1760, '#3FB0A8', [0, 1, 2].map((k) => `<rect x="${1712 + k * 36}" y="${base - 102}" width="28" height="32" rx="6" fill="${['#FFF4E0', '#96D4F4', '#F4A6B8'][k]}"/>`).join(''));
          // string lights across the square (lit in the evening)
          o += `<path d="M120 300 Q700 420 1180 300 Q1700 420 2500 300" fill="none" stroke="#5A4A52" stroke-width="3"/>`;
          for (let k = 0; k < 24; k++) {
            const u = k / 23, x = 120 + u * 2380, y = u < 0.448 ? 300 + 120 * Math.sin((u / 0.448) * Math.PI) * 0.75 : 300 + 120 * Math.sin(((u - 0.448) / 0.552) * Math.PI) * 0.75;
            o += (n ? `<circle cx="${f(x)}" cy="${f(y + 12)}" r="22" fill="#F6C945" opacity="0.3"/>` : '') + `<circle cx="${f(x)}" cy="${f(y + 12)}" r="9" fill="${['#F6C945', '#D9577A', '#3FB0A8'][k % 3]}" ${line(p, 2)}/>`;
          }
          return o;
        },
      },
      // the square: cobbles, and the frozen fountain as an ice rink where the characters stand
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="800" width="${span + 400}" height="500" fill="${n ? '#9AA1C8' : '#E8E2D4'}" ${line(p)}/>`;
          for (let y = 830; y < 1300; y += 44) for (let x = -200 + ((y / 44) % 2) * 40; x < span + 200; x += 80) o += `<rect x="${x}" y="${y}" width="70" height="34" rx="12" fill="${n ? '#8C94C0' : '#DCD4C2'}" stroke="none"/>`;
          o += `<ellipse cx="1180" cy="1000" rx="920" ry="150" fill="${n ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/>` +
            `<ellipse cx="1180" cy="1000" rx="920" ry="150" fill="none" stroke="${p.snow}" stroke-width="16"/>` +
            `<path d="M500 980 q200 -40 420 0 M1400 1030 q220 -36 440 0 M800 1060 q160 -24 320 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.9"/>` +
            // the fountain, frozen, in the middle of the rink
            `<g ${line(p)}><ellipse cx="1180" cy="900" rx="120" ry="26" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/><rect x="1162" y="790" width="36" height="110" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/>` +
            `<path d="M1180 790 q-60 -10 -80 60 M1180 790 q60 -10 80 60 M1180 790 v-60" fill="none" stroke="${n ? '#9FC3EE' : '#9BD9F7'}" stroke-width="14" stroke-linecap="round"/></g>` +
            snowfall(t, span, n ? 18 : 28, 0.85);
          return o;
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 420, 90) + mound(p, span + 40, 1110, 420, 90) },
      frontSnow(p),
    ],
  };
}

/** The harbour light on its breakwater: white with red bands and a yellow lamp. (x, base) = its foot. */
export function harbourLight(p: Pal, x: number, base: number, s: number): string {
  return (p.night ? softGlow(x, base - 188 * s, 110 * s, '#F6C945', 0.6) : '') +
    `<g transform="translate(${f(x)} ${f(base)}) scale(${s}) translate(-690 -640)" ${line(p, 3 / s)}><path d="M640 640 L660 470 L720 470 L740 640Z" fill="#FFFFFF"/><path d="M646 590 L734 590 L728 548 L652 548Z M656 512 L724 512 L721 488 L659 488Z" fill="#C8453C" stroke="none"/><path d="M640 640 L660 470 L720 470 L740 640Z" fill="none"/>` +
    `<rect x="664" y="432" width="52" height="40" rx="6" fill="#F6C945"/><path d="M656 432 L690 398 L724 432Z" fill="#C8453C"/></g>`;
}
/** The tall trading ship with its two masts and the raspberry pennant. (sx, sy) = the middle of its waterline. */
export function tradingShip(p: Pal, sx0: number, sy0: number, s: number): string {
  const sx = 1120, sy = 720;
  return `<g transform="translate(${f(sx0)} ${f(sy0)}) scale(${s}) translate(${-sx} ${-sy})">` +
    `<g ${line(p, 3 / s)}><path d="M${sx - 300} ${sy - 60} H${sx + 320} Q${sx + 280} ${sy + 30} ${sx + 200} ${sy + 40} H${sx - 220} Q${sx - 290} ${sy + 20} ${sx - 300} ${sy - 60}Z" fill="#8A5A3B"/>` +
    `<path d="M${sx - 290} ${sy - 40} H${sx + 310}" stroke="#F2C14E" stroke-width="10"/>` +
    [sx - 120, sx + 120].map((mx, k) => `<path d="M${mx} ${sy - 60} V${sy - 470 + k * 40}" stroke="#6B4A33" stroke-width="12"/>` +
      `<path d="M${mx - 110} ${sy - 400 + k * 40} Q${mx} ${sy - 380 + k * 40} ${mx + 110} ${sy - 400 + k * 40} L${mx + 100} ${sy - 250 + k * 20} Q${mx} ${sy - 230 + k * 20} ${mx - 100} ${sy - 250 + k * 20}Z" fill="#FFF9EF"/>` +
      `<path d="M${mx - 90} ${sy - 230 + k * 20} Q${mx} ${sy - 210 + k * 20} ${mx + 90} ${sy - 230 + k * 20} L${mx + 80} ${sy - 110} Q${mx} ${sy - 94} ${mx - 80} ${sy - 110}Z" fill="#FFF9EF"/>`).join('') +
    `<path d="M${sx + 120} ${sy - 430} l60 22 l-60 22Z" fill="#D9577A"/>` +
    [sx - 200, sx - 80, sx + 40, sx + 160].map((wx) => `<circle cx="${wx}" cy="${sy - 10}" r="12" fill="${p.window}"/>`).join('') + `</g>` + `</g>`;
}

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
// ---------------------------------------------------------------- Hamnen (the harbour)
// On the quay looking south over the harbour to the fjord (docs/world-design.md §5): the warehouses on the left
// (east), the fish market on the right (west), the fishing boats and the tall trading ship in the water, the harbour
// light on its breakwater, and the castle on its headland to the right.
function harbour(p: Pal, id: string, name: string): Background {
  const n = p.night;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.5,
    magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [700, 170]),
      // the far shore of the fjord and the castle on its headland
      {
        depth: 0.2,
        draw: (t, span) =>
          hills(p, span, 560, 26, p.far, 131) + pineRow(p, span, 580, 170, 0.35, 0.5, 132) +
          `<path d="M1280 610 Q1430 440 1700 420 Q1960 416 2300 480 V640 H1280Z" fill="${p.rock}" ${line(p)}/>` +
          castleFar(p, 1720, 432, 0.9) +
          [0, 1, 2, 3].map((k) => gull(400 + k * 520 + 40 * Math.sin(t * 0.3 + k), 260 + 30 * Math.sin(t * 0.5 + k * 2), 1)).join(''),
      },
      // the water, the breakwater with the harbour light, boats and the trading ship
      {
        depth: 0.5,
        draw: (t, span) => {
          let o = `<rect x="-200" y="600" width="${span + 400}" height="700" fill="${p.water[0]}" ${line(p)}/>`;
          for (let y = 640; y < 820; y += 46) for (let x = -160 + ((y / 46) % 2) * 120; x < span + 200; x += 240) o += `<path d="M${x + 20 * Math.sin(t * 0.6 + y)} ${y} q20 -12 40 0 q20 12 40 0" fill="none" stroke="${p.water[1]}" stroke-width="5" stroke-linecap="round"/>`;
          // breakwater and harbour light
          o += `<path d="M300 650 Q700 620 1100 660" fill="none" stroke="${p.rock}" stroke-width="34" stroke-linecap="round"/><path d="M300 650 Q700 620 1100 660" fill="none" ${line(p)}/>`;
          o += harbourLight(p, 690, 640, 1);
          o += tradingShip(p, 1120, 720, 1);
          // fishing boats
          for (const [bx, col] of [[560, '#F2C14E'], [1900, '#3FB0A8'], [2520, '#C8453C']] as const) {
            const by = 790 + 6 * Math.sin(t * 0.8 + bx);
            o += `<g ${line(p)}><path d="M${bx - 120} ${by - 30} H${bx + 120} Q${bx + 100} ${by + 20} ${bx} ${by + 20} Q${bx - 100} ${by + 20} ${bx - 120} ${by - 30}Z" fill="${col}"/><path d="M${bx} ${by - 30} V${by - 200}" stroke="#6B4A33" stroke-width="8"/>` +
              `<path d="M${bx + 6} ${by - 190} L${bx + 90} ${by - 50} H${bx + 6}Z" fill="#FFF9EF"/></g>`;
          }
          return o;
        },
      },
      // the quay: warehouses on the left, the fish market on the right, bollards and crates
      {
        depth: 0.85,
        draw: (_t, span) => {
          const base = 840;
          let o = warehouse(p, -40, base, 260, 520, '#C8453C') + warehouse(p, 260, base, 240, 470, '#F2C14E');
          // the fish market: stalls under an awning
          o += fishStall(p, span - 530, base, 460);
          return o;
        },
      },
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="840" width="${span + 400}" height="460" fill="${n ? '#8C7A8E' : '#C9A57A'}" ${line(p)}/>`;
          for (let y = 870; y < 1300; y += 50) o += `<path d="M-200 ${y} H${span + 200}" stroke="${n ? '#7A6A7E' : '#B08868'}" stroke-width="5"/>`;
          o += `<path d="M-200 846 H${span + 200}" stroke="${p.snow}" stroke-width="12"/>`;
          for (const x of [500, 1300, 2100, 2700]) o += `<g ${line(p)}><rect x="${x - 22}" y="820" width="44" height="60" rx="14" fill="#5A4A52"/><ellipse cx="${x}" cy="820" rx="26" ry="10" fill="#5A4A52"/></g>`;
          o += `<path d="M522 836 Q700 900 960 820" fill="none" stroke="#C9A57A" stroke-width="6"/>` + snowfall(t, span, n ? 16 : 26, 0.8);
          return o;
        },
      },
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          `<g ${line(p, 4)}><rect x="-60" y="990" width="200" height="150" rx="10" fill="#C99A6B"/><path d="M-60 1040 H140 M-60 1090 H140" stroke="#8A5A3B" stroke-width="6"/>` +
          `<rect x="${span - 200}" y="1010" width="260" height="130" rx="40" fill="#8A6A5A"/><path d="M${span - 180} 1040 q60 30 120 0 q60 30 120 0" fill="none" stroke="#5A4A52" stroke-width="5"/></g>`,
      },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- the mountains: shared pieces
/** A range of snow-capped peaks along a base line (the same peaks seen through Istornet's windows). */
export function peaks(p: Pal, base: number, list: [number, number, number][]): string {
  return list.map(([x, h, w]) =>
    `<path d="M${x - w / 2} ${base} L${x} ${base - h} L${x + w / 2} ${base}Z" fill="${p.far}" ${line(p)}/>` +
    `<path d="M${f(x - w * 0.14)} ${f(base - h * 0.72)} L${x} ${base - h} L${f(x + w * 0.14)} ${f(base - h * 0.72)} Q${x} ${f(base - h * 0.64)} ${f(x - w * 0.14)} ${f(base - h * 0.72)}Z" fill="${p.snow}" ${line(p, 2)}/>`).join('');
}
/** Frusna forsen: the waterfall that freezes into an organ of icicles. Drawn by this one function wherever it shows. */
export function frozenFalls(p: Pal, x: number, base: number, s: number): string {
  const ice = p.night ? '#9FC3EE' : '#CFEFFC', ice2 = p.night ? '#7FB0E6' : '#9BD9F7';
  let o = `<g transform="translate(${f(x)} ${f(base)}) scale(${s})" ${line(p, 3 / s)}>`;
  o += `<path d="M-260 0 L-220 -520 Q-120 -600 0 -590 Q120 -600 220 -520 L260 0Z" fill="${p.rock}"/>`;
  o += `<path d="M-120 -560 Q0 -590 120 -560 L130 -20 Q0 10 -130 -20Z" fill="${ice}"/>`;
  for (let i = 0; i < 9; i++) {
    const cx = -110 + i * 27.5, len = 300 + ((i * 53) % 7) * 34;
    o += `<path d="M${cx - 11} -560 V${-560 + len} L${cx} ${-560 + len + 40} L${cx + 11} ${-560 + len} V-560Z" fill="${i % 2 ? ice2 : '#FFFFFF'}"/>`;
  }
  o += `<path d="M-150 -560 Q0 -610 150 -560" fill="none" stroke="${p.snow}" stroke-width="${f(22)}" stroke-linecap="round"/>`;
  o += `<ellipse cx="0" cy="-10" rx="190" ry="34" fill="${ice}"/>`;
  return o + `</g>`;
}

// ---------------------------------------------------------------- Issjön (Kristoffer's ice lake)
// The high mountain lake where Kristoffer cuts ice (docs/world-design.md §4): the characters stand on the frozen lake.
// Cut lines and an open channel with floating blocks behind them, Kristoffer's sledge loaded with ice and a stack of
// blocks on the left, the mountains all round, and Frusna forsen on its cliff to the right.
function iceLake(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const iceCol = n ? '#9FB4E6' : '#DDF2FB', iceDeep = n ? '#5A79B8' : '#7FC4E8', block = n ? '#B9D4F4' : '#CFEFFC', block2 = n ? '#8FB0E6' : '#9BD9F7';
  const iceBlock = (x: number, y: number, w = 90, h = 70) => `<g ${line(p)}><rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="8" fill="${block}"/><path d="M${x + w * 0.55} ${y - h} v${h} " stroke="#FFFFFF" stroke-width="4" opacity="0.8"/><rect x="${x + w * 0.62}" y="${y - h}" width="${w * 0.38}" height="${h}" rx="6" fill="${block2}" opacity="0.6" stroke="none"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.55,
    layers: [
      skyLayer(p, `${id}-sky`, [2200, 160]),
      { depth: 0.15, draw: () => peaks(p, 640, [[100, 300, 560], [560, 420, 640], [1040, 340, 560], [1500, 460, 700], [1980, 360, 600], [2400, 300, 520]]) },
      {
        depth: 0.4,
        draw: (_t, span) => hills(p, span, 650, 20, p.snow, 141) + pineRow(p, span, 680, 150, 0.45, 0.65, 142, (x) => x > 1700 && x < 2300) + frozenFalls(p, 2000, 700, 0.62),
      },
      // the far shore of the lake, the sledge loaded with ice, a stack of blocks
      {
        depth: 0.8,
        draw: (t) => {
          let o = `<path d="M-200 820 Q400 790 900 810 Q1500 790 2900 815 V860 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          o += pine(p, 60, 830, 1.0) + pine(p, 210, 840, 0.75);
          // the sledge
          o += `<g ${line(p)}><path d="M330 830 H760 Q800 830 800 800" fill="none" stroke="#8A5A3B" stroke-width="12" stroke-linecap="round"/><rect x="350" y="770" width="390" height="40" rx="8" fill="#C4553D"/>` +
            `<path d="M380 810 v20 M700 810 v20" stroke="#8A5A3B" stroke-width="10"/></g>` + iceBlock(370, 770) + iceBlock(470, 770) + iceBlock(570, 770, 90, 60) + iceBlock(420, 700, 90, 60);
          o += iceBlock(860, 820) + iceBlock(960, 820) + iceBlock(905, 750, 90, 66);
          // a lantern on a pole by the sledge (lit in the evening)
          o += (n ? `<circle cx="300" cy="700" r="70" fill="#F6C945" opacity="0.3"/>` : '') + `<g ${line(p)}><rect x="294" y="710" width="12" height="110" fill="#5A4A52"/><rect x="282" y="676" width="36" height="40" rx="8" fill="#F6C945"/><path d="M278 676 h44 l-8 -14 h-28Z" fill="#5A4A52"/></g>`;
          return o + smoke(p, t, -1000, 0, 0);
        },
      },
      // the frozen lake: pale ice, scratches from skates and sledges, the cut grid and the open channel
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="850" width="${span + 400}" height="450" fill="${iceCol}" ${line(p)}/>`;
          o += `<path d="M-200 856 H${span + 200}" stroke="${p.snow}" stroke-width="14"/>`;
          o += `<rect x="1300" y="872" width="900" height="44" rx="10" fill="${iceDeep}" ${line(p)}/>`;
          for (const bx of [1380, 1620, 1900]) o += `<rect x="${bx + 10 * Math.sin(t * 0.5 + bx)}" y="876" width="120" height="30" rx="6" fill="${block}" ${line(p, 2)}/>`;
          for (let x = 1300; x <= 2200; x += 150) o += `<path d="M${x} 916 V1010" stroke="${iceDeep}" stroke-width="5" opacity="0.7"/>`;
          o += `<path d="M1300 1010 H2200" stroke="${iceDeep}" stroke-width="5" opacity="0.7"/>`;
          o += `<path d="M200 1060 q300 -30 600 0 M500 1150 q260 -24 520 0 M1500 1120 q300 -30 600 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
          return o + snowfall(t, span, n ? 16 : 26, 0.85);
        },
      },
      // in front: a snowbank with the big ice saw stuck in it, and the tongs
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          mound(p, -60, 1110, 460, 100) + mound(p, span + 40, 1110, 420, 90) +
          `<g ${line(p, 4)}><path d="M${span - 160} 1060 L${span - 60} 760 L${span - 30} 770 L${span - 120} 1064Z" fill="#9AA3B8"/>` +
          Array.from({ length: 9 }, (_, i) => `<path d="M${f(span - 150 + i * 10)} ${f(1040 - i * 30)} l-12 -4" />`).join('') +
          `<rect x="${span - 74}" y="730" width="60" height="26" rx="8" fill="#8A5A3B"/></g>`,
      },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Slottsträdgården (the castle garden)
// The garden between the courtyard wall and the cliff, south of the castle (docs/world-design.md §6), looking north:
// the castle behind it is drawn by castleFront(), as in its own place. In the garden: snowy hedges, the frozen pond,
// apple trees with snow on their branches, rose arches, a bench, lanterns and Elsa's snow sculptures. The frozen pond
// lies in front, on the characters' ground, so they can skate on it (episode 3); a snow cover on it is a prop
// (`pond-snow`, src/props/birthday.ts), so Elsa's magic can sweep it away in a scene.
export const POND = { cx: 0.7, rx: 0.46, y: 985, ry: 78 }; // centre and half-width in stage widths; y, ry in design px
function castleGarden(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const L = (w = 3) => line(p, w);
  const cx = POND.cx * 1920, rx = POND.rx * 1920;
  const G = { bark: n ? '#6A5A66' : '#8B5E3C', ice: n ? '#6F8FC8' : '#BFE6F7', iceLight: n ? '#8FAEE0' : '#E8F6FF', iceDeep: n ? '#5A79B8' : '#96D4F4' };
  const appleTree = (x: number, base: number, s: number) => {
    const tr = n ? '#7A6A70' : '#8B5E3C';
    let o = `<g transform="translate(${x} ${base}) scale(${s})" ${line(p, 4 / s)}><path d="M-18 0 Q-10 -120 -14 -200 H14 Q10 -120 18 0Z" fill="${tr}"/>`;
    for (const [dx, dy, a] of [[-90, -330, -30], [90, -320, 30], [-40, -380, -10], [50, -390, 12], [0, -300, 0]] as const)
      o += `<path d="M0 -190 Q${dx * 0.5} ${(dy - 190) / 2} ${dx} ${dy}" fill="none" stroke="${tr}" stroke-width="16" stroke-linecap="round"/><path d="M${dx - 30} ${dy + 6} q30 -24 60 0" fill="none" stroke="${p.snow}" stroke-width="14" stroke-linecap="round"/>` + void a;
    o += [[-60, -300], [70, -280], [20, -350]].map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="10" fill="#C8453C"/>`).join('');
    return o + `</g>`;
  };
  const roseArch = (x: number, base: number) =>
    `<g ${line(p)}><path d="M${x - 80} ${base} V${base - 200} Q${x} ${base - 300} ${x + 80} ${base - 200} V${base}" fill="none" stroke="#8A5A3B" stroke-width="12"/>` +
    `<path d="M${x - 92} ${base - 210} Q${x} ${base - 312} ${x + 92} ${base - 210}" fill="none" stroke="${p.snow}" stroke-width="14" stroke-linecap="round"/>` +
    [[-80, -120], [-76, -200], [-30, -268], [40, -266], [80, -160]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${base + dy}" r="9" fill="#D9577A"/>`).join('') + `</g>`;
  const lantern = (x: number) =>
    (n ? `<circle cx="${x}" cy="${716}" r="76" fill="${p.window}" opacity="0.24"/>` : '') +
    `<g ${line(p, 3)}><rect x="${x - 5}" y="734" width="10" height="130" fill="#5A4A52"/><rect x="${x - 16}" y="696" width="32" height="40" rx="7" fill="${p.window}"/><path d="M${x - 20} 696 h40 l-8 -14 h-24Z" fill="#5A4A52"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.35,
    magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [2200, 150]),
      { depth: 0.2, draw: (_t, span) => hills(p, span, 470, 26, p.far, 151) + pineRow(p, span, 500, 120, 0.45, 0.7, 152) },
      // the castle behind the garden, drawn as in its own place (castleFront), further away
      {
        depth: 0.35,
        draw: (_t, span) => {
          const k = 2.0, base = 760, cx = 1200, s = 0.5, x0 = cx - (500 - 120) * k;
          return `<path d="M-200 ${base - 4} Q${span * 0.5} ${base - 14} ${span + 200} ${base - 4} V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
            `<g transform="translate(${cx} ${base}) scale(${s}) translate(${-cx} ${-base})">${castleFront(p, x0, k, base)}</g>`;
        },
      },
      // the garden: a low stone wall, apple trees, rose arches, hedges, bench, lanterns, sculptures
      {
        depth: 0.75,
        draw: (_t, span) => {
          let o = `<g ${line(p)}><rect x="-200" y="760" width="${span + 400}" height="44" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/></g><path d="M-200 762 H${span + 200}" stroke="${p.snow}" stroke-width="14" stroke-linecap="round"/>`;
          // apple trees at the sides, one rose arch framing the path to the gate (with a lantern either side)
          o += appleTree(110, 850, 1.0) + appleTree(2470, 850, 0.95) + appleTree(2700, 840, 0.8);
          o += roseArch(1280, 860);
          // hedges
          for (const [hx, hw] of [[330, 260], [2240, 280]] as const) o += `<g ${line(p)}><rect x="${hx - hw / 2}" y="790" width="${hw}" height="80" rx="38" fill="${p.pine}"/></g><path d="M${hx - hw / 2 + 12} 798 Q${hx} 776 ${hx + hw / 2 - 12} 798" stroke="${p.snow}" stroke-width="16" stroke-linecap="round" fill="none"/>`;
          // a bench, and Elsa's snow sculptures: a snow hare and a snow star on pedestals
          o += `<g ${line(p)}><rect x="1920" y="800" width="160" height="16" rx="6" fill="#8A5A3B"/><rect x="1920" y="770" width="160" height="12" rx="6" fill="#8A5A3B"/><path d="M1932 816 v40 M2068 816 v40" stroke="#5A4A52" stroke-width="10"/></g>` +
            `<path d="M1926 768 h150" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/>`;
          const pedestal = (x: number) => `<rect x="${x - 50}" y="800" width="100" height="70" rx="8" fill="${n ? '#AEB4D6' : '#F1EEE6'}" ${line(p)}/>`;
          o += pedestal(560) + `<g ${line(p)}><path d="M520 800 q-6 -60 40 -66 q46 -4 50 44 q2 22 -14 22Z" fill="#FFFFFF"/><path d="M552 738 q-10 -70 8 -76 q12 6 2 76 M566 738 q6 -66 26 -70 q8 12 -10 72" fill="#FFFFFF"/><circle cx="586" cy="760" r="4" fill="#2B2D5C"/></g>`;
          o += pedestal(1720) + `<path d="M1720 700 l18 40 l44 4 l-34 28 l12 42 l-40 -24 l-40 24 l12 -42 l-34 -28 l44 -4Z" fill="#FFFFFF" ${line(p)}/>`;
          o += lantern(1150) + lantern(1410);
          return o;
        },
      },
      // the snowy ground and the frozen pond
      {
        depth: 1,
        draw: (t, span) => {
          let o = hills(p, span, 858, 8, p.snow, 103, 700);
          // a soft snow bank round the pond, then the ice
          o += `<ellipse cx="${f(cx)}" cy="${POND.y}" rx="${f(rx + 46)}" ry="${POND.ry + 22}" fill="${p.snowShade}" ${L()}/>`;
          o += `<ellipse cx="${f(cx)}" cy="${POND.y}" rx="${f(rx)}" ry="${POND.ry}" fill="${G.ice}" ${L()}/>`;
          o += `<ellipse cx="${f(cx)}" cy="${POND.y + 14}" rx="${f(rx * 0.86)}" ry="${POND.ry * 0.62}" fill="${G.iceDeep}" opacity="0.35"/>`;
          // light streaks on the ice, and frost flowers etched in it
          o += `<path d="M${f(cx - rx * 0.7)} ${POND.y - 30} Q${f(cx - rx * 0.3)} ${POND.y - 46} ${f(cx + rx * 0.1)} ${POND.y - 34} M${f(cx + rx * 0.25)} ${POND.y + 30} Q${f(cx + rx * 0.5)} ${POND.y + 20} ${f(cx + rx * 0.75)} ${POND.y + 26}" fill="none" stroke="${G.iceLight}" stroke-width="10" stroke-linecap="round" opacity="0.9"/>`;
          for (let i = 0; i < 9; i++) {
            const fx = cx + (i / 8 - 0.5) * rx * 1.5, fy = POND.y + 34 * Math.sin(i * 2.1);
            const r = 14 + 6 * ((i * 7) % 3);
            let d = '';
            for (let a = 0; a < 3; a++) { const an = (a * Math.PI) / 3 + 0.3; d += `M${f(fx - Math.cos(an) * r)} ${f(fy - Math.sin(an) * r * 0.45)} L${f(fx + Math.cos(an) * r)} ${f(fy + Math.sin(an) * r * 0.45)} `; }
            o += `<path d="${d}" stroke="${G.iceLight}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`;
          }
          if (n) o += `<ellipse cx="${f(cx + rx * 0.45)}" cy="${POND.y - 10}" rx="60" ry="12" fill="#FFF3C8" opacity="0.35"/>`; // the moon on the ice
          return o + snowfall(t, span, n ? 14 : 24, n ? 0.8 : 0.9);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 460, 100) + mound(p, span + 40, 1110, 460, 100) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Stjärntornet (indoors, episode 3)
// The round room at the top of the star tower, the castle's north-east corner tower (docs/world-design.md §6): star
// charts on the curved wall, a celestial globe, a bookshelf, a window seat with cushions, the spiral stair coming up
// through the floor, and the cone roof with a hatch in it. The hatch itself is a prop (`roof-hatch`), so the king can
// slide it open in a scene; behind it the sky. Through the windows at night: Jupiter (bright, steady) and Saturn.
export const HATCH = { x0: 820, x1: 1100, top: -40, bottom: 250 };
function starTower(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const T = {
    wall: n ? '#5A5E94' : '#E9E1F2', stave: n ? '#4E5286' : '#D6CCE6', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    rib: n ? '#5A4A62' : '#9C7A5C', roof: n ? '#3F4B78' : '#C9B8DC', floor: n ? '#5E5274' : '#D9B48C', board: n ? '#514666' : '#C49A70',
    chart: n ? '#B9BFDC' : '#FFF4E0', ink: n ? '#3F4B78' : '#5C6E95', brass: n ? '#C9A35A' : '#F2C14E', globe: n ? '#3F5C99' : '#5C7FC0',
    cushion: n ? '#9A4A78' : '#D9577A', cushion2: n ? '#3F8C88' : '#3FB0A8',
  };
  const wallBot = 830, floorY = 870, W1 = [250, 400], W2 = [1520, 1670], winTop = 300, winBot = 620;
  const L = (w = 3) => line(p, w);
  const planets = () =>
    !n ? '' :
      // Jupiter high in the hatch, Saturn low in the right-hand window: steady light, no twinkle
      `<circle cx="990" cy="80" r="20" fill="#FFF8E1" opacity="0.18"/><circle cx="990" cy="80" r="9" fill="#FFF8E1"/>` +
      `<circle cx="1612" cy="420" r="14" fill="#F2D58A" opacity="0.18"/><circle cx="1612" cy="420" r="6" fill="#F2D58A"/>`;
  // a star chart: parchment with a constellation (stars joined by thin lines); shapes in a 0..1 box
  const CONSTELLATIONS: Record<string, { pts: [number, number][]; path: number[] }> = {
    // Karlavagnen (the Plough): the wagon and its shaft
    karlavagnen: { pts: [[0.08, 0.3], [0.28, 0.22], [0.44, 0.3], [0.58, 0.42], [0.62, 0.72], [0.9, 0.78], [0.92, 0.46]], path: [0, 1, 2, 3, 4, 5, 6, 3] },
    // Cassiopeia: the W
    cassiopeja: { pts: [[0.08, 0.3], [0.3, 0.72], [0.5, 0.4], [0.7, 0.75], [0.92, 0.28]], path: [0, 1, 2, 3, 4] },
    // Orion: shoulders, belt and feet
    orion: { pts: [[0.25, 0.12], [0.75, 0.18], [0.4, 0.5], [0.5, 0.48], [0.6, 0.46], [0.22, 0.88], [0.8, 0.84]], path: [0, 2, 3, 4, 1, 4, 6, 5, 2] },
  };
  const chart = (x: number, y: number, w: number, h: number, which: keyof typeof CONSTELLATIONS) => {
    const c = CONSTELLATIONS[which];
    const P = c.pts.map(([u, v]) => [x + 16 + u * (w - 32), y + 16 + v * (h - 32)] as [number, number]);
    let o = `<g ${L()}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${T.chart}"/></g>`;
    o += `<path d="M${c.path.map((i) => `${f(P[i][0])} ${f(P[i][1])}`).join(' L')}" fill="none" stroke="${T.ink}" stroke-width="2.5" opacity="0.6"/>`;
    o += P.map(([a, b], i) => `<circle cx="${f(a)}" cy="${f(b)}" r="${i % 3 === 0 ? 7 : 5}" fill="${T.ink}"/>`).join('');
    return o;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1,
    magicLight: n ? 1 : 0.7,
    layers: [
      // the sky outside the windows and above the hatch
      {
        depth: 0.25,
        draw: (t, span) =>
          sky(p, `${id}-sky`, span) + (n ? stars(t, span, 900, 110) + aurora(t, span) : '') + sunOrMoon(p, 360, 380) + clouds(p, span, 7) +
          (n ? '' : hills(p, span, 600, 20, p.far, 111)),
      },
      // the round room: curved wall with staves, windows, star charts, the globe, shelves, the window seat
      {
        depth: 1,
        draw: (_t, span) => {
          const right = span + 200;
          const mid = 960; // the middle of the room, under the hatch
          // the planets sit in this layer, behind the wall, so they stay in the hatch and the window as the camera moves
          let o = planets();
          o += `<path fill-rule="evenodd" d="M-200 250 H${right} V${wallBot} H-200Z ${archHole(W1[0], W1[1], winTop, winBot)} ${archHole(W2[0], W2[1], winTop, winBot)}" fill="${T.wall}" ${L()}/>`;
          // vertical staves that bunch together towards the sides: the wall is round
          for (let i = -9; i <= 9; i++) {
            const x = mid + Math.sin((i / 10) * (Math.PI / 2)) * mid * 1.25;
            if ((x > W1[0] - 10 && x < W1[1] + 10) || (x > W2[0] - 10 && x < W2[1] + 10)) continue;
            o += `<path d="M${f(x)} 250 V${wallBot - 120}" stroke="${T.stave}" stroke-width="5"/>`;
          }
          for (const [a, b] of [W1, W2]) o += windowFrame(p, a, b, winTop, winBot, T.wood);
          // star charts and a moon map
          o += chart(520, 330, 220, 160, 'karlavagnen') + chart(1180, 300, 190, 140, 'cassiopeja') + chart(1370, 420, 120, 110, 'orion');
          o += `<g ${L()}><rect x="790" y="400" width="140" height="140" rx="8" fill="${T.chart}"/><circle cx="860" cy="470" r="48" fill="${n ? '#D9DEF0' : '#FFFFFF'}"/></g>` +
            `<g fill="${n ? '#B3BFE2' : '#DCEBF7'}" stroke="${T.ink}" stroke-width="2"><circle cx="844" cy="454" r="10"/><circle cx="876" cy="480" r="8"/><circle cx="850" cy="492" r="5"/></g>`;
          // the bookshelf, left of the stair
          o += `<g ${L()}><rect x="470" y="560" width="200" height="270" rx="6" fill="${T.wood}"/>` +
            [610, 690, 770].map((y) => `<rect x="480" y="${y}" width="180" height="10" fill="${T.woodDark}"/>`).join('') +
            [0, 1, 2, 3, 4, 5].map((k) => `<rect x="${488 + k * 28}" y="${566 + (k % 2) * 6}" width="22" height="${42 - (k % 2) * 6}" rx="3" fill="${['#5C7FC0', '#D9577A', '#F2C14E', '#3FB0A8', '#B9A2D8', '#FFF4E0'][k]}"/>`).join('') +
            [0, 1, 2, 3].map((k) => `<rect x="${490 + k * 40}" y="${648 + (k % 2) * 4}" width="30" height="${40 - (k % 2) * 4}" rx="3" fill="${['#F2C14E', '#5C7FC0', '#FFF4E0', '#D9577A'][k]}"/>`).join('') + `</g>`;
          // an oil lamp on top of the bookshelf, glowing warmly
          o += (n ? `<circle cx="570" cy="520" r="170" fill="${p.window}" opacity="0.16"/><circle cx="570" cy="520" r="70" fill="${p.window}" opacity="0.22"/>` : '') +
            `<g ${L()}><rect x="550" y="510" width="40" height="50" rx="12" fill="${p.window}"/><path d="M546 510 h48 l-8 -16 h-32Z" fill="${T.woodDark}"/><rect x="544" y="556" width="52" height="8" rx="3" fill="${T.brass}"/></g>`;
          // the celestial globe on its stand, with a brass ring
          o += `<g ${L()}><path d="M1250 ${floorY} L1280 ${floorY - 90} L1310 ${floorY}" fill="none" stroke="${T.woodDark}" stroke-width="10"/><path d="M1250 ${floorY} L1280 ${floorY - 90} L1310 ${floorY}" fill="none"/>` +
            `<circle cx="1280" cy="${floorY - 160}" r="66" fill="${T.globe}"/><ellipse cx="1280" cy="${floorY - 160}" rx="78" ry="22" fill="none" stroke="${T.brass}" stroke-width="8" transform="rotate(-20 1280 ${floorY - 160})"/></g>` +
            [[-30, -30], [20, -46], [10, 10], [-20, 20], [36, -6]].map(([dx, dy]) => `<circle cx="${1280 + dx}" cy="${floorY - 160 + dy}" r="4" fill="#FFF4E0"/>`).join('');
          // the window seat under the right-hand window, with cushions (where Anna falls asleep)
          o += `<g ${L()}><rect x="1440" y="${floorY - 120}" width="320" height="120" rx="10" fill="${T.wood}"/><rect x="1430" y="${floorY - 140}" width="340" height="30" rx="12" fill="${T.cushion}"/>` +
            `<ellipse cx="1490" cy="${floorY - 162}" rx="50" ry="30" fill="${T.cushion2}"/><ellipse cx="1710" cy="${floorY - 160}" rx="46" ry="28" fill="#F2C14E"/></g>`;
          // the cone roof from inside: ribs meeting above the hatch; the hatch opening shows the sky
          o += `<path fill-rule="evenodd" d="M-200 -200 H${right} V250 Q${mid} 200 -200 250Z M${HATCH.x0} ${HATCH.top} H${HATCH.x1} V${HATCH.bottom - 30} H${HATCH.x0}Z" fill="${T.roof}" ${L()}/>`;
          for (let i = -6; i <= 6; i++) {
            if (i === 0) continue;
            // ribs run up to the hatch frame and stop there
            const xb = mid + i * 230, xt = i < 0 ? HATCH.x0 - 30 + i * 40 : HATCH.x1 + 30 + i * 40;
            o += `<path d="M${f(xb)} ${f(250 - Math.abs(i) * 4)} L${f(xt)} -200" stroke="${T.rib}" stroke-width="16" stroke-linecap="round"/>`;
          }
          // the hatch frame and its runner rails (the hatch slides to the right along them)
          o += `<g ${L()}><rect x="${HATCH.x0 - 20}" y="${HATCH.top - 10}" width="20" height="${HATCH.bottom - HATCH.top - 20}" fill="${T.woodDark}"/><rect x="${HATCH.x1}" y="${HATCH.top - 10}" width="20" height="${HATCH.bottom - HATCH.top - 20}" fill="${T.woodDark}"/>` +
            `<rect x="${HATCH.x0 - 20}" y="${HATCH.bottom - 34}" width="${HATCH.x1 - HATCH.x0 + 360}" height="16" rx="6" fill="${T.brass}"/></g>`;
          // the brass crank on the wall that opens the hatch
          o += `<g ${L()}><circle cx="720" cy="300" r="26" fill="${T.brass}"/><path d="M720 300 L750 270" stroke="${T.woodDark}" stroke-width="10"/><circle cx="752" cy="268" r="9" fill="${T.woodDark}"/></g>`;
          o += `<path d="M-200 250 Q${mid} 200 ${right} 250" fill="none" stroke="${T.woodDark}" stroke-width="18"/>`;
          // wainscot
          o += `<rect x="-200" y="${wallBot - 110}" width="${right + 200}" height="110" fill="${T.woodDark}" opacity="0.35"/><path d="M-200 ${wallBot - 110} H${right}" stroke="${T.woodDark}" stroke-width="6"/>`;
          // the floor, a round rug with a star, and the stair opening with its rail
          o += boardFloor(p, span, wallBot, T.floor, T.board);
          o += `<ellipse cx="${f(mid)}" cy="960" rx="420" ry="60" fill="${n ? '#3F4B78' : '#5C6E95'}" ${L()}/><ellipse cx="${f(mid)}" cy="960" rx="330" ry="44" fill="none" stroke="#F2C14E" stroke-width="6"/>` +
            `<path d="M${f(mid)} 930 l10 22 l24 2 l-18 14 l6 22 l-22 -12 l-22 12 l6 -22 l-18 -14 l24 -2Z" fill="#F2C14E" stroke="${p.line}" stroke-width="2"/>`;
          // the stair opening: the top steps of the spiral stair curving down out of sight
          o += `<ellipse cx="150" cy="905" rx="170" ry="38" fill="${n ? '#2E2846' : '#6E5A50'}" ${L()}/>` +
            `<path d="M20 905 Q90 888 170 896 L176 912 Q96 906 28 920Z M60 922 Q130 908 220 918 L222 932 Q140 926 70 938Z" fill="${T.wood}" ${L(2)}/>`;
          if (n) o += `<ellipse cx="${f(mid)}" cy="${floorY + 40}" rx="260" ry="40" fill="#CFEFFC" opacity="0.08"/>`;
          return o;
        },
      },
      // the spiral stair's railing coming up through the floor on the left (behind the characters, so nothing
      // covers the view through the telescope)
      {
        depth: 1,
        draw: () =>
          `<g ${line(p, 3)}>` +
          [-20, 60, 140, 220, 290].map((x) => `<rect x="${x}" y="${f(880 - 64 * Math.sin(((x + 60) / 360) * Math.PI))}" width="16" height="260" rx="6" fill="${T.wood}"/>`).join('') +
          `<path d="M-60 900 Q120 812 300 880" fill="none" stroke="${p.line}" stroke-width="26" stroke-linecap="round"/><path d="M-60 900 Q120 812 300 880" fill="none" stroke="${T.woodDark}" stroke-width="20" stroke-linecap="round"/></g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Stora salen (the feast hall)
// The great feast hall fills the whole west wing of the ground floor (docs/world-design.md §6). Seen facing its west
// wall, so south is on the left and north on the right: the fireplace big enough to walk into at the south end, with
// the king's high chair at the head of the table beside it, tall windows and woven hangings along the wall, two crown
// chandeliers, and the great doors to the long corridor (the kitchen is just across it) at the north end. The one
// huge table runs the length of the hall. It is furniture among the characters (an object at FEAST_TABLE.z), so
// whoever stands further in than that is at the table, and whoever stands in front of it is in front of the table.
export const FEAST_TABLE = { x0: 760, x1: 2620, top: 772, z: 0.45 };
function feastHall(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const H = {
    wall: n ? '#6E5E8E' : '#F4E3C4', panel: n ? '#5A4C76' : '#C99A6B', beam: n ? '#4A3F5E' : '#9A7558', beamDark: n ? '#3E3452' : '#7E5C42',
    border: n ? '#7A6A9E' : '#FFF4E0', stone: n ? '#9AA1C8' : '#E9E1D2', stoneShade: n ? '#8088B4' : '#D3C8B4', soot: n ? '#2A2640' : '#4A3A3A',
    floor: n ? '#6E6088' : '#D9B48A', board: n ? '#5E5276' : '#C49E74', cloth: n ? '#C9CDE6' : '#FFFFFF', band: n ? '#9A4A78' : '#D9577A',
    wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B', gold: '#F2C14E', goldDark: n ? '#B8913A' : '#D9A632',
    red: n ? '#9A4A78' : '#C8453C', teal: n ? '#3E7F86' : '#3FB0A8', ice: n ? '#7FB0E6' : '#96D4F4', anna: n ? '#583A78' : '#6B4A8E',
  };
  const wallBot = 840, floorY = 868, winTop = 220, winBot = 640;
  const wins = [[880, 1040], [1500, 1660], [2120, 2280]];
  const fire = 360; // the fireplace at the south end
  const doors = 2900; // the great doors at the north end
  const T = FEAST_TABLE;
  const L = (w = 3) => line(p, w);
  // a crown chandelier (ljuskrona) of turned wood with a ring of candles
  const chandelier = (t: number, x: number) => {
    let c = `<path d="M${x} -60 V120" stroke="${H.woodDark}" stroke-width="6"/><g ${L(2)}>` +
      `<path d="M${x - 170} 184 L${x} 120 L${x + 170} 184" fill="none" stroke="${H.woodDark}" stroke-width="3"/>` +
      `<ellipse cx="${x}" cy="190" rx="175" ry="26" fill="${H.wood}"/><ellipse cx="${x}" cy="184" rx="130" ry="14" fill="none" stroke="${H.woodDark}" stroke-width="4"/>` +
      `<circle cx="${x}" cy="120" r="16" fill="${H.gold}"/>`;
    const cs = [-150, -90, -30, 30, 90, 150];
    for (const dx of cs) c += `<rect x="${x + dx - 7}" y="146" width="14" height="36" rx="4" fill="#FFF4E0"/>`;
    c += `</g>`;
    for (const dx of cs) c += flame(t, x + dx, 146, 0.22, dx + x);
    if (n) c += softGlow(x, 170, 300, '#F6C945', 0.35);
    return c;
  };
  // a woven hanging (bonad): a tree of life with hearts and birds, and a fringe
  const hanging = (x: number, col: string) => {
    let o = `<g ${L()}><path d="M${x - 130} 236 H${x + 130}" stroke="${H.woodDark}" stroke-width="10" stroke-linecap="round"/>` +
      `<rect x="${x - 110}" y="244" width="220" height="330" rx="6" fill="${col}"/>` +
      `<rect x="${x - 94}" y="260" width="188" height="298" rx="4" fill="none" stroke="${H.border}" stroke-width="5"/>` +
      `<path d="M${x} 540 V320 M${x} 470 q-50 -20 -60 -70 M${x} 470 q50 -20 60 -70 M${x} 400 q-36 -14 -44 -50 M${x} 400 q36 -14 44 -50" fill="none" stroke="${H.border}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M${x} 330 c-16 -22 -40 -4 -20 14 l20 18 l20 -18 c20 -18 -4 -36 -20 -14Z" fill="${H.gold}" stroke-width="2"/>` +
      `<circle cx="${x - 62}" cy="396" r="10" fill="${H.gold}" stroke-width="2"/><circle cx="${x + 62}" cy="396" r="10" fill="${H.gold}" stroke-width="2"/></g>`;
    for (let k = 0; k < 11; k++) o += `<path d="M${x - 100 + k * 20} 574 v20" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`;
    return o;
  };
  // chairs along the far side of the table; the king's and the queen's at the head, by the fire, then the princesses'
  const chair = (x: number, back: string, top: number, emblem = '') =>
    `<g ${L()}><path d="M${x - 50} ${floorY - 150} V${top + 40} Q${x} ${top - 10} ${x + 50} ${top + 40} V${floorY - 150}Z" fill="${back}"/>` +
    `<path d="M${x - 50} ${floorY - 150} V${top + 40} Q${x} ${top - 10} ${x + 50} ${top + 40} V${floorY - 150}" fill="none" stroke="${H.woodDark}" stroke-width="8"/>` +
    `<path d="M${x - 50} ${floorY - 150} V${top + 40} Q${x} ${top - 10} ${x + 50} ${top + 40} V${floorY - 150}" fill="none"/>` + emblem +
    `<rect x="${x - 60}" y="${floorY - 160}" width="120" height="24" rx="8" fill="${H.wood}"/>` +
    `<rect x="${x - 54}" y="${floorY - 136}" width="14" height="136" fill="${H.woodDark}"/><rect x="${x + 40}" y="${floorY - 136}" width="14" height="136" fill="${H.woodDark}"/></g>`;
  const crown = (x: number, y: number, s: number) => `<path d="M${f(x - 30 * s)} ${f(y)} l${f(-4 * s)} ${f(-40 * s)} l${f(18 * s)} ${f(18 * s)} l${f(16 * s)} ${f(-30 * s)} l${f(16 * s)} ${f(30 * s)} l${f(18 * s)} ${f(-18 * s)} l${f(-4 * s)} ${f(40 * s)}Z" fill="${H.gold}" ${L(2)}/>`;
  const flake = (x: number, y: number, r: number) => `<path d="M${x} ${y - r} V${y + r} M${f(x - r * 0.87)} ${f(y - r / 2)} L${f(x + r * 0.87)} ${f(y + r / 2)} M${f(x - r * 0.87)} ${f(y + r / 2)} L${f(x + r * 0.87)} ${f(y - r / 2)}" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`;
  const heart = (x: number, y: number, s: number, col: string) => `<path d="M${x} ${f(y + 14 * s)} c${f(-22 * s)} ${f(-14 * s)} ${f(-22 * s)} ${f(-36 * s)} 0 ${f(-28 * s)} c${f(22 * s)} ${f(-8 * s)} ${f(22 * s)} ${f(14 * s)} 0 ${f(28 * s)}Z" fill="${col}" ${L(2)}/>`;
  const seats: [number, string, number, string][] = [
    [820, n ? '#3A4A8C' : '#2E4A9A', 470, crown(820, 520, 1.1)],
    [1010, n ? '#3A4A8C' : '#2E4A9A', 500, heart(1010, 548, 1, '#FFFFFF')],
    [1200, H.anna, 560, heart(1200, 610, 0.9, H.gold)],
    [1390, H.ice, 560, flake(1390, 610, 22)],
  ];
  for (let x = 1580; x < T.x1 - 40; x += 190) seats.push([x, H.red, 580, `<circle cx="${x}" cy="630" r="14" fill="${H.gold}" ${L(2)}/>`]);
  return {
    id,
    name,
    ground: 0.9,
    width: 1.8,
    magicLight: n ? 1 : 0.6,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      {
        z: T.z,
        depth: 1 + (0.92 - 1) * T.z,
        draw: (t: number) => {
          // the cloth reaches almost to the floor, the legs stand where z = T.z meets the floor
          const legY = 972 + (floorY - 972) * T.z;
          let o = `<g ${L()}><rect x="${T.x0 + 30}" y="${T.top + 90}" width="26" height="${f(legY - T.top - 90)}" fill="${H.woodDark}"/><rect x="${T.x1 - 56}" y="${T.top + 90}" width="26" height="${f(legY - T.top - 90)}" fill="${H.woodDark}"/>` +
            `<rect x="${T.x0}" y="${T.top}" width="${T.x1 - T.x0}" height="22" rx="8" fill="${H.cloth}"/>` +
            `<path d="M${T.x0} ${T.top + 16} H${T.x1} V${T.top + 104} Q${(T.x0 + T.x1) / 2} ${T.top + 112} ${T.x0} ${T.top + 104}Z" fill="${H.cloth}"/>` +
            `<path d="M${T.x0 + 4} ${T.top + 66} H${T.x1 - 4}" stroke="${H.band}" stroke-width="16"/>` +
            `<path d="M${T.x0 + 4} ${T.top + 56} H${T.x1 - 4} M${T.x0 + 4} ${T.top + 76} H${T.x1 - 4}" stroke="${H.gold}" stroke-width="3"/></g>`;
          // plates at every seat, candlesticks, a bowl of apples, jugs
          for (const [x] of seats) o += `<ellipse cx="${x}" cy="${T.top + 2}" rx="44" ry="10" fill="${n ? '#E6E8F4' : '#FFFFFF'}" ${L(2)}/><ellipse cx="${x}" cy="${T.top + 1}" rx="24" ry="5" fill="none" stroke="${H.teal}" stroke-width="3"/>`;
          for (const x of [1110, 1690, 2260]) o += `<g ${L(2)}><rect x="${x - 22}" y="${T.top - 14}" width="44" height="14" rx="5" fill="${H.gold}"/><rect x="${x - 6}" y="${T.top - 70}" width="12" height="58" fill="${H.gold}"/><rect x="${x - 7}" y="${T.top - 120}" width="14" height="50" rx="3" fill="#FFF4E0"/></g>` + flame(t, x, T.top - 120, 0.24, x);
          o += `<g ${L(2)}><path d="M1440 ${T.top} q60 26 120 0 Z" fill="${H.wood}"/>` + [1462, 1500, 1538, 1481, 1520].map((x, k) => `<circle cx="${x}" cy="${T.top - 8 - (k > 2 ? 22 : 0)}" r="18" fill="${k % 2 ? H.gold : '#D9453C'}"/>`).join('') + `</g>`;
          for (const x of [1880, 2450]) o += `<g ${L(2)}><path d="M${x - 24} ${T.top} L${x - 20} ${T.top - 70} Q${x} ${T.top - 84} ${x + 20} ${T.top - 70} L${x + 24} ${T.top}Z" fill="${H.ice}"/><path d="M${x + 20} ${T.top - 60} q22 6 6 34" fill="none" stroke="${H.ice}" stroke-width="7"/></g>`;
          return o;
        },
      },
    ],
    layers: [
      // west, out of the windows: the snowy land behind the castle rise
      {
        depth: 0.3,
        draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 1580, 330) + clouds(p, span, 9) + hills(p, span, 540, 30, p.far, 161) + hills(p, span, 600, 20, p.snow, 162) + pineRow(p, span, 620, 150, 0.5, 0.75, 163),
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${wins.map(([a, b]) => archHole(a, b, winTop, winBot)).join(' ')}" fill="${H.wall}" ${L()}/>`;
          // ceiling beams, a painted border of folk flowers, panelled lower wall
          o += `<rect x="-200" y="-200" width="${right + 200}" height="250" fill="${H.beam}" ${L()}/>`;
          for (let x = -100; x < right; x += 260) o += `<rect x="${x}" y="-200" width="40" height="250" fill="${H.beamDark}"/>`;
          o += `<rect x="-200" y="50" width="${right + 200}" height="56" fill="${H.border}" ${L()}/>`;
          for (let x = -150; x < right; x += 110) o += `<g stroke="none"><path d="M${x} 78 c-14 -18 -34 -2 -16 12 l16 14 l16 -14 c18 -14 -2 -30 -16 -12Z" fill="${H.red}"/><ellipse cx="${x + 36}" cy="80" rx="14" ry="6" fill="${H.teal}"/><ellipse cx="${x - 36}" cy="80" rx="14" ry="6" fill="${H.teal}"/><circle cx="${x + 55}" cy="80" r="6" fill="${H.gold}"/></g>`;
          o += `<rect x="-200" y="${wallBot - 150}" width="${right + 200}" height="150" fill="${H.panel}" ${L()}/>`;
          for (let x = -160; x < right; x += 200) o += `<rect x="${x}" y="${wallBot - 128}" width="160" height="104" rx="10" fill="none" stroke="${H.beamDark}" stroke-width="3" opacity="0.5"/>`;
          for (const [a, b] of wins) o += windowFrame(p, a, b, winTop, winBot, H.woodDark);
          o += hanging(1270, H.red) + hanging(1890, H.teal);
          // the royal shield between the last window and the doors
          o += `<g ${L()}><path d="M2500 300 H2640 V400 Q2640 470 2570 500 Q2500 470 2500 400Z" fill="${H.ice}"/><path d="M2570 300 V500 Q2640 470 2640 400 V300Z" fill="${H.band}"/></g>` + crown(2570, 290, 1) + flake(2535, 390, 24) + heart(2605, 400, 0.9, '#FFFFFF');
          // the great doors to the long corridor (north end)
          o += `<g ${L()}><path d="M${doors - 170} ${wallBot} V380 Q${doors - 170} 230 ${doors} 230 Q${doors + 170} 230 ${doors + 170} 380 V${wallBot}Z" fill="${H.woodDark}"/>` +
            `<path d="M${doors} 236 V${wallBot}" stroke="${n ? '#2E2638' : '#5A3A28'}" stroke-width="8"/>` +
            `<path d="M${doors - 170} 380 Q${doors - 170} 230 ${doors} 230 Q${doors + 170} 230 ${doors + 170} 380" fill="none" stroke="${H.gold}" stroke-width="12"/>` +
            [-120, -60, 60, 120].map((dx) => [420, 560, 700].map((y) => `<circle cx="${doors + dx}" cy="${y}" r="7" fill="${H.gold}" stroke-width="1.5"/>`).join('')).join('') +
            `<circle cx="${doors - 28}" cy="560" r="14" fill="${H.gold}"/><circle cx="${doors + 28}" cy="560" r="14" fill="${H.gold}"/></g>`;
          // the fireplace you can walk into, with its hood up to the ceiling and the kettle on its hook
          o += `<g ${L()}><path d="M${fire - 300} 430 L${fire - 200} 50 H${fire + 200} L${fire + 300} 430Z" fill="${H.stone}"/>` +
            `<path d="M${fire + 60} 430 L${fire + 120} 50 H${fire + 200} L${fire + 300} 430Z" fill="${H.stoneShade}" stroke="none"/>` +
            `<path d="M${fire - 300} 430 L${fire - 200} 50 H${fire + 200} L${fire + 300} 430" fill="none"/>` +
            `<rect x="${fire - 330}" y="430" width="660" height="${floorY - 430}" fill="${H.stone}"/>` +
            `<path d="M${fire - 240} ${floorY} V600 Q${fire - 240} 500 ${fire} 500 Q${fire + 240} 500 ${fire + 240} 600 V${floorY}Z" fill="${H.soot}"/>` +
            `<rect x="${fire - 370}" y="412" width="740" height="34" rx="8" fill="${H.woodDark}"/></g>`;
          for (let y = 470, k = 0; y < floorY - 30; y += 56, k++) for (const x of [fire - 316 + (k % 2) * 20, fire + 254 - (k % 2) * 20]) o += `<rect x="${x}" y="${y}" width="56" height="40" rx="6" fill="none" stroke="${H.stoneShade}" stroke-width="3"/>`;
          o += crown(fire, 230, 1.6) + `<path d="M${fire - 70} 330 q70 40 140 0" fill="none" stroke="${H.goldDark}" stroke-width="8" stroke-linecap="round"/>`;
          o += `<g ${L()}><rect x="${fire - 150}" y="${floorY - 34}" width="300" height="30" rx="12" fill="${H.wood}" transform="rotate(-4 ${fire} ${floorY - 20})"/><rect x="${fire - 130}" y="${floorY - 40}" width="260" height="28" rx="12" fill="${H.woodDark}" transform="rotate(5 ${fire} ${floorY - 26})"/></g>` +
            flame(t, fire - 70, floorY - 40, 1.5, 1) + flame(t, fire + 10, floorY - 40, 1.9, 2) + flame(t, fire + 90, floorY - 40, 1.3, 3) +
            `<path d="M${fire + 120} 500 V610" stroke="#3A3440" stroke-width="5"/><g ${L()}><path d="M${fire + 70} 610 h100 v40 q-50 50 -100 0Z" fill="#3A3440"/><path d="M${fire + 66} 610 h108" stroke="#3A3440" stroke-width="8" stroke-linecap="round"/></g>`;
          o += softGlow(fire, floorY - 120, 360, '#F6C945', n ? 0.5 : 0.25);
          // candlesticks and pewter plates on the mantel
          o += [fire - 280, fire + 280].map((x) => `<g ${L(2)}><rect x="${x - 6}" y="356" width="12" height="56" fill="${H.gold}"/><rect x="${x - 7}" y="320" width="14" height="38" rx="3" fill="#FFF4E0"/></g>` + flame(t, x, 320, 0.22, x)).join('') +
            [fire - 150, fire - 60, fire + 60, fire + 150].map((x) => `<circle cx="${x}" cy="384" r="28" fill="${n ? '#A9B0CC' : '#C8CCD6'}" ${L(2)}/>`).join('');
          // the chairs on the far side of the table
          for (const [x, col, top, em] of seats) o += chair(x, col, top, em);
          o += chandelier(t, 1270) + chandelier(t, 2190);
          return o;
        },
      },
      // the floor: wide boards, warm light from the fire
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${H.floor}" ${line(p)}/>`;
          for (let y = wallBot + 34; y < 1300; y += 40 + (y - wallBot) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${H.board}" stroke-width="4"/>`;
          o += `<g transform="translate(${fire} ${wallBot + 70}) scale(1 0.22)">${softGlow(0, 0, 560, '#F6C945', n ? 0.4 : 0.2)}</g>`;
          return o;
        },
      },
      // in front: a basket of firewood by the hearth
      {
        depth: 1.3,
        front: true,
        draw: () =>
          `<g ${line(p, 4)}>` + [[-10, 990, -12], [60, 976, 8], [120, 994, -4]].map(([x, y, a]) => `<rect x="${x}" y="${y - 30}" width="150" height="44" rx="20" fill="${a > 0 ? H.woodDark : '#B08868'}" transform="rotate(${a} ${x + 75} ${y})"/>`).join('') +
          `<path d="M-60 1000 H300 L270 1140 H-30Z" fill="${n ? '#8A7A5A' : '#C99A6B'}"/>` +
          [1030, 1070, 1110].map((y) => `<path d="M-50 ${y} H${292 - (y - 1000) * 0.2}" stroke="${n ? '#6E5E44' : '#A87C50'}" stroke-width="6"/>`).join('') + `</g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Matsalen (the family's everyday dining room)
// The small dining room on the north side of the main hall (docs/world-design.md §6), facing the north wall with its
// two windows to the hillside, as from the kitchen and the sisters' room. A tiled stove (kakelugn) in the corner, the
// family portrait over the table and a brass lamp above it, a painted cupboard on the right. The round table is
// furniture among the characters (an object at FAMILY_TABLE.z): each of the family has their own chair behind it,
// in their own colour, and Olof has a little stool at the end.
export const FAMILY_TABLE = { x0: 720, x1: 1600, top: 790, z: 0.4 };
function diningRoom(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const D = {
    wall: n ? '#5E6A9E' : '#E2F0EE', stripe: n ? '#6C79B4' : '#CBE6E2', panel: n ? '#4E5A8C' : '#7FB8B0', beam: n ? '#4A3F5E' : '#B08868',
    floor: n ? '#6A5A7E' : '#E3C29A', board: n ? '#5A4C6E' : '#CFA97E', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    tile: n ? '#B9BFDC' : '#FFFFFF', tileBlue: n ? '#5C7FC0' : '#5FA8D6', brass: '#E0B44A', cupboard: n ? '#3E6A7A' : '#3F8F9A',
    cloth: n ? '#C9CDE6' : '#FFFFFF', check: n ? '#9A4A78' : '#D9577A', curtain: n ? '#9A4A78' : '#F4A6B8',
  };
  const wallBot = 830, floorY = 870, W1 = [470, 650], W2 = [1650, 1830], winTop = 250, winBot = 600;
  const T = FAMILY_TABLE;
  const L = (w = 3) => line(p, w);
  const chair = (x: number, back: string, emblem: string, h = 0) =>
    `<g ${L()}><rect x="${x - 46}" y="${560 + h}" width="92" height="${floorY - 150 - 560 - h}" rx="22" fill="${back}"/>` +
    `<rect x="${x - 30}" y="${590 + h}" width="60" height="${floorY - 210 - 590 - h}" rx="14" fill="none" stroke="#FFFFFF" stroke-width="4" opacity="0.6"/>` + emblem +
    `<rect x="${x - 58}" y="${floorY - 160}" width="116" height="24" rx="8" fill="${D.wood}"/>` +
    `<rect x="${x - 52}" y="${floorY - 136}" width="12" height="136" fill="${D.woodDark}"/><rect x="${x + 40}" y="${floorY - 136}" width="12" height="136" fill="${D.woodDark}"/></g>`;
  // Elsa (ice blue, snowflake), the queen (blue, a white heart), the king (blue, crown), Anna (her purple, a gold heart)
  const seats: [number, string, string][] = [
    [830, n ? '#7FB0E6' : '#96D4F4', `<path d="M830 616 V664 M810 628 L850 652 M810 652 L850 628" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>`],
    [1040, n ? '#3A4A8C' : '#2E4A9A', `<path d="M1040 660 c-20 -12 -20 -32 0 -26 c20 -6 20 14 0 26Z" fill="#FFFFFF" stroke-width="2"/>`],
    [1270, n ? '#3A4A8C' : '#2E4A9A', `<path d="M1246 656 l-3 -30 l14 14 l12 -24 l12 24 l14 -14 l-3 30Z" fill="#F2C14E" stroke-width="2"/>`],
    [1480, n ? '#583A78' : '#6B4A8E', `<path d="M1480 660 c-20 -12 -20 -32 0 -26 c20 -6 20 14 0 26Z" fill="#F2C14E" stroke-width="2"/>`],
  ];
  return {
    id,
    name,
    ground: 0.9,
    width: 1.2,
    magicLight: n ? 1 : 0.7,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      {
        z: T.z,
        depth: 1 + (0.92 - 1) * T.z,
        draw: (t: number) => {
          const legY = 972 + (floorY - 972) * T.z;
          let o = `<g ${L()}><rect x="${T.x0 + 60}" y="${T.top + 80}" width="24" height="${f(legY - T.top - 80)}" fill="${D.woodDark}"/><rect x="${T.x1 - 84}" y="${T.top + 80}" width="24" height="${f(legY - T.top - 80)}" fill="${D.woodDark}"/>` +
            `<path d="M${T.x0} ${T.top} Q${(T.x0 + T.x1) / 2} ${T.top - 16} ${T.x1} ${T.top} L${T.x1 + 10} ${T.top + 90} Q${(T.x0 + T.x1) / 2} ${T.top + 110} ${T.x0 - 10} ${T.top + 90}Z" fill="${D.cloth}"/></g>`;
          // the checked edge of the cloth
          for (let x = T.x0; x < T.x1; x += 40) o += `<rect x="${x}" y="${T.top + 68}" width="20" height="18" fill="${D.check}" opacity="0.85"/>`;
          o += `<path d="M${T.x0 - 6} ${T.top + 62} Q${(T.x0 + T.x1) / 2} ${T.top + 82} ${T.x1 + 6} ${T.top + 62}" fill="none" ${L(2)}/>`;
          // breakfast: a porridge bowl at every place, bread, the milk jug, lingonberries, a candle
          for (const [x] of seats) o += `<g ${L(2)}><path d="M${x - 34} ${T.top - 14} q34 34 68 0Z" fill="${['#96D4F4', '#FFFFFF', '#FFFFFF', '#F4A6B8'][seats.findIndex((s) => s[0] === x)]}"/><ellipse cx="${x}" cy="${T.top - 14}" rx="34" ry="7" fill="#FFF4E0"/></g>`;
          o += `<g ${L(2)}><path d="M1110 ${T.top - 4} h100 l-10 -34 h-80Z" fill="#C99A6B"/>` + [1130, 1160, 1190].map((x) => `<ellipse cx="${x}" cy="${T.top - 42}" rx="20" ry="12" fill="#E0A93A"/>`).join('') +
            `<path d="M1330 ${T.top - 2} L1326 ${T.top - 60} Q1350 ${T.top - 76} 1374 ${T.top - 60} L1370 ${T.top - 2}Z" fill="#FFFFFF"/><path d="M1326 ${T.top - 40} h48" stroke="#5FA8D6" stroke-width="5"/>` +
            `<rect x="960" y="${T.top - 40}" width="40" height="38" rx="8" fill="#D9453C"/><rect x="956" y="${T.top - 48}" width="48" height="12" rx="4" fill="#FFFFFF"/>` +
            `<rect x="1244" y="${T.top - 12}" width="40" height="12" rx="4" fill="#E0B44A"/><rect x="1257" y="${T.top - 56}" width="14" height="44" rx="3" fill="#FFF4E0"/></g>` + flame(t, 1264, T.top - 56, 0.2, 5);
          return o;
        },
      },
    ],
    layers: [
      // north, out of the windows: the hillside behind the castle
      {
        depth: 0.3,
        draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 1740, 330) + hills(p, span, 560, 30, p.snow, 171) + pineRow(p, span, 590, 140, 0.55, 0.8, 172),
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${archHole(W1[0], W1[1], winTop, winBot)} ${archHole(W2[0], W2[1], winTop, winBot)}" fill="${D.wall}" ${L()}/>`;
          // painted stripes on the wall, a beam under the ceiling, and a panelled lower wall
          for (let x = -180; x < right; x += 120) if (!((x > W1[0] - 60 && x < W1[1] + 20) || (x > W2[0] - 60 && x < W2[1] + 20))) o += `<rect x="${x}" y="110" width="40" height="${wallBot - 250}" fill="${D.stripe}" stroke="none"/>`;
          o += `<rect x="-200" y="-200" width="${right + 200}" height="310" fill="${D.beam}" ${L()}/>`;
          o += `<rect x="-200" y="${wallBot - 140}" width="${right + 200}" height="140" fill="${D.panel}" ${L()}/>`;
          for (let x = -160; x < right; x += 170) o += `<rect x="${x}" y="${wallBot - 120}" width="130" height="96" rx="10" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.45"/>`;
          for (const [a, b] of [W1, W2]) o += windowFrame(p, a, b, winTop, winBot, D.wood);
          for (const [a, b] of [W1, W2]) o += `<g ${L()}><path d="M${a - 40} ${winTop - 10} H${b + 40} V${winTop + 60} Q${(a + b) / 2} ${winTop + 110} ${a - 40} ${winTop + 60}Z" fill="${D.curtain}"/></g>` +
            Array.from({ length: 5 }, (_, i) => `<circle cx="${a - 20 + i * ((b - a + 40) / 4)}" cy="${winTop + 30}" r="7" fill="#FFFFFF" opacity="0.8"/>`).join('');
          // the tiled stove (kakelugn) in the corner: white tiles with blue flowers, brass doors, a crown on top
          o += `<g ${L()}><rect x="40" y="200" width="300" height="${floorY - 200}" rx="20" fill="${D.tile}"/>` +
            `<path d="M20 200 H360 V160 Q190 110 20 160Z" fill="${D.tile}"/><rect x="20" y="${floorY - 60}" width="340" height="60" rx="10" fill="${D.tile}"/></g>`;
          for (let y = 230; y < floorY - 80; y += 70) for (let x = 70; x < 320; x += 80) o += `<rect x="${x}" y="${y}" width="66" height="60" rx="6" fill="none" stroke="${D.tileBlue}" stroke-width="2" opacity="0.5"/><circle cx="${x + 33}" cy="${y + 30}" r="11" fill="none" stroke="${D.tileBlue}" stroke-width="4"/>`;
          o += `<g ${L()}><rect x="140" y="560" width="100" height="80" rx="10" fill="${D.brass}"/><path d="M190 560 V640" stroke="#B8913A" stroke-width="4"/>` +
            `<rect x="150" y="${floorY - 140}" width="80" height="50" rx="8" fill="${D.brass}"/></g>` +
            (n ? softGlow(190, 600, 170, '#F6C945', 0.45) + `<rect x="150" y="580" width="80" height="40" rx="8" fill="#EE9B3A" opacity="0.7"/>` : '');
          // the family portrait over the table, and the brass lamp hanging above it
          o += `<g ${L()}><rect x="1010" y="230" width="300" height="220" rx="10" fill="${D.woodDark}"/><rect x="1028" y="248" width="264" height="184" rx="6" fill="${n ? '#8C97C8' : '#FFF9EF'}"/>` +
            [[1080, 330, 26, '#5A3A2A'], [1140, 324, 28, '#A9552F'], [1200, 350, 22, '#F8F0DC'], [1250, 350, 22, '#D2703F']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('') +
            `<path d="M1048 432 q32 -60 64 0 M1110 432 q32 -64 64 0 M1176 432 q24 -44 48 0 M1226 432 q24 -44 48 0" fill="${n ? '#5C7FC0' : '#2E4A9A'}"/>` +
            `<path d="M1124 296 l-2 -16 l9 8 l8 -14 l8 14 l9 -8 l-2 16Z" fill="#F2C14E" stroke-width="1.5"/></g>`;
          for (const x of [930, 1390]) o += (n ? softGlow(x - 28, 300, 150, '#F6C945', 0.5) : '') +
            `<g ${L(2)}><path d="M${x - 24} 300 Q${x} 270 ${x + 24} 300 V380 Q${x} 400 ${x - 24} 380Z" fill="${D.brass}"/><path d="M${x} 370 q-30 0 -30 -30" fill="none" stroke="#B8913A" stroke-width="5"/>` +
            `<rect x="${x - 40}" y="336" width="24" height="10" rx="3" fill="#B8913A"/><rect x="${x - 35}" y="300" width="14" height="38" rx="3" fill="#FFF4E0"/></g>` + flame(t, x - 28, 300, 0.22, x);
          // the painted cupboard (blue-green with flowers), dishes on its open shelf
          o += `<g ${L()}><rect x="1950" y="310" width="300" height="${floorY - 310}" rx="10" fill="${D.cupboard}"/><path d="M1930 310 H2270 V280 Q2100 230 1930 280Z" fill="${D.cupboard}"/>` +
            `<rect x="1970" y="340" width="260" height="190" rx="6" fill="${n ? '#2E3A6E' : '#2F6F78'}"/><path d="M1970 440 H2230" stroke="${D.woodDark}" stroke-width="8"/>` +
            [2010, 2070, 2130, 2190].map((x, i) => `<circle cx="${x}" cy="406" r="26" fill="#FFFFFF"/><circle cx="${x}" cy="406" r="12" fill="none" stroke="${['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6'][i]}" stroke-width="5"/>`).join('') +
            [2000, 2050, 2100, 2150, 2200].map((x, i) => `<rect x="${x - 14}" y="${478 + (i % 2) * 6}" width="28" height="${44 - (i % 2) * 6}" rx="6" fill="${['#FFF4E0', '#96D4F4', '#FFF4E0', '#F4A6B8', '#FFF4E0'][i]}"/>`).join('') +
            `<rect x="1970" y="560" width="125" height="250" rx="8" fill="none"/><rect x="2105" y="560" width="125" height="250" rx="8" fill="none"/></g>` +
            [2032, 2167].map((x) => `<g stroke="none"><circle cx="${x}" cy="680" r="16" fill="#D9577A"/>${[0, 1, 2, 3, 4].map((k) => `<ellipse cx="${f(x + 30 * Math.cos(k * 1.256))}" cy="${f(680 + 30 * Math.sin(k * 1.256))}" rx="12" ry="7" fill="${k % 2 ? '#F2C14E' : '#FFF4E0'}" transform="rotate(${f((k * 72))} ${f(x + 30 * Math.cos(k * 1.256))} ${f(680 + 30 * Math.sin(k * 1.256))})"/>`).join('')}<path d="M${x} 710 V770 M${x} 740 q-24 -6 -30 -24 M${x} 740 q24 -6 30 -24" fill="none" stroke="#78C29A" stroke-width="5"/></g>`).join('');
          // the chairs behind the table, and Olof's stool at the end
          for (const [x, col, em] of seats) o += chair(x, col, em);
          o += `<g ${L()}><rect x="1650" y="${floorY - 110}" width="110" height="26" rx="10" fill="#EE9B3A"/><path d="M1660 ${floorY - 84} L1650 ${floorY} M1750 ${floorY - 84} L1760 ${floorY}" stroke="${D.woodDark}" stroke-width="10"/>` +
            `<path d="M1680 ${floorY - 110} l6 -16 l6 16 M1700 ${floorY - 110} l6 -20 l6 20" fill="#78C29A" stroke-width="2"/></g>`;
          return o;
        },
      },
      // the floor: boards and a striped rag rug under the table
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${D.floor}" ${line(p)}/>`;
          for (let y = wallBot + 34; y < 1300; y += 40 + (y - wallBot) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${D.board}" stroke-width="4"/>`;
          o += `<rect x="560" y="900" width="1240" height="120" rx="14" fill="${n ? '#7A6A9E' : '#FFF4E0'}" ${line(p)}/>` +
            [0, 1, 2, 3, 4, 5].map((k) => `<rect x="${600 + k * 196}" y="904" width="${k % 2 ? 60 : 40}" height="112" fill="${['#D9577A', '#3FB0A8', '#F2C14E'][k % 3]}" opacity="${n ? 0.6 : 0.85}"/>`).join('');
          return o;
        },
      },
    ],
  };
}

/**
 * The royal sleigh: raspberry body, gold scrolls, curled gold runners, a fur rug on the seat. Drawn by this one
 * function wherever it shows (Borggården, Stallet). (x, y) = the middle of its runners on the ground; facing right.
 */
export function royalSleigh(p: Pal, x: number, y: number, s: number, snow: boolean): string {
  const n = p.night;
  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${line(p, 3 / s)}>` +
    `<path d="M-200 0 H170 Q240 0 240 -60 Q240 -90 210 -90" fill="none" stroke="#B8913A" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M-150 0 v-40 M120 0 v-40" stroke="#B8913A" stroke-width="10"/>` +
    `<path d="M-190 -40 H150 Q210 -50 200 -140 Q190 -190 150 -170 Q150 -110 90 -110 H-60 V-200 Q-110 -250 -190 -210Z" fill="#D9577A"/>` +
    `<path d="M-170 -70 q30 -30 60 0 q30 30 60 0 M20 -70 q30 -30 60 0 q30 30 60 0" fill="none" stroke="#F2C14E" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="M-60 -110 Q20 -140 90 -112" fill="${n ? '#B9BFDC' : '#FFF4E0'}"/>` +
    (snow ? `<path d="M-190 -210 Q-110 -250 -60 -200" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/>` : '') +
    `</g>`
  );
}

// ---------------------------------------------------------------- Borggården (the castle courtyard)
// The cobbled courtyard inside the gate (docs/world-design.md §6), looking north: the middle block straight ahead
// with Entréhallen's big doors, Balsalen's windows and the balcony over the courtyard (where it is in `slottet`), the
// main hall's roof and its centre tower with the raspberry flag behind, the two wings' courtyard walls on either side
// (Stora salen in the west wing on the left, with its door to the courtyard; Tronsalen in the east wing on the right),
// and the corner towers over the wing roofs: Istornet on the left, Stjärntornet on the right, as on the map. All of it
// is built from the castle's own parts (roundTower, hallBlock in kit.ts), so it is the same castle as from outside.
// In the courtyard: the old well, the royal sleigh, snowball lanterns, and torches by the doors.
function courtyard(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const c = castlePal(p);
  const VX = 960, VY = 640; // the vanishing point, at eye level
  // r = 1 is the front of the middle block; larger r is nearer, smaller r further away
  const P = (r: number, x: number, y: number) => `${f(VX + r * (x - VX))} ${f(VY + r * (y - VY))}`;
  const S = 2; // the middle block is drawn with the castle parts at this scale
  const MB = { x0: 960 - 210 * S, x1: 960 + 210 * S, base: 820, eave: 820 - 230 * S, ridge: 820 - 259 * S };
  const WING = { eave: 440, ridge: 300, base: 820 };
  const cobble = n ? '#8C93B8' : '#C9C3BA', cobbleLine = n ? '#7A80A8' : '#ADA69B';
  // a quadrilateral on a wing wall, between depths r0 and r1, from y1 (top) to y2 (bottom) as seen at r = 1
  const onWall = (xw: number, r0: number, r1: number, y1: number, y2: number) => `M${P(r0, xw, y1)} L${P(r1, xw, y1)} L${P(r1, xw, y2)} L${P(r0, xw, y2)}Z`;
  const wing = (side: -1 | 1) => {
    const xw = side < 0 ? MB.x0 : MB.x1; // the courtyard wall of the wing, at r = 1
    const xr = VX + side * (210 * S + 180); // the wing's ridge, over its middle
    let o = '';
    // the roof: from the main hall (r 0.72) to beyond the screen
    o += `<path d="M${P(0.72, xw, WING.eave)} L${P(0.72, xr, WING.ridge)} L${P(4, xr, WING.ridge)} L${P(4, xw, WING.eave)}Z" fill="${c.roof}" ${line(p)}/>`;
    o += `<path d="M${P(0.72, xr, WING.ridge)} L${P(4, xr, WING.ridge)}" stroke="${c.roofShade}" stroke-width="8"/>`;
    // the wall, its dark-wood band, and snow along the eave
    o += `<path d="M${P(0.72, xw, WING.eave)} L${P(4, xw, WING.eave)} L${P(4, xw, WING.base)} L${P(0.72, xw, WING.base)}Z" fill="${c.stone}" ${line(p)}/>`;
    o += `<path d="M${P(0.72, xw, WING.eave + 12)} L${P(4, xw, WING.eave + 12)}" stroke="${c.band}" stroke-width="7"/>`;
    o += `<path d="M${P(0.72, xw, WING.eave - 4)} L${P(4, xw, WING.eave - 4)}" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/>`;
    // two rows of windows (the great hall's tall ones below), spaced as they come nearer
    for (const r of [1.08, 1.32, 1.62, 2.02, 2.56]) {
      const d = 0.06 * r;
      o += `<path d="${onWall(xw, r - d, r + d, 492, 556)}" fill="${p.window}" ${line(p, 2.5)}/>`;
      if (!(side < 0 && r === 1.62)) o += `<path d="${onWall(xw, r - d, r + d, 620, 760)}" fill="${p.window}" ${line(p, 2.5)}/><path d="M${P(r, xw, 620)} L${P(r, xw, 760)}" stroke="${c.band}" stroke-width="${f(3 * r)}"/>`;
    }
    if (side < 0) {
      // Stora salen's door to the courtyard, with a snowy step
      o += `<path d="${onWall(xw, 1.53, 1.71, 640, WING.base)}" fill="${c.band}" ${line(p)}/><path d="M${P(1.62, xw, 650)} L${P(1.62, xw, WING.base)}" stroke="${n ? '#3E3238' : '#4E3524'}" stroke-width="5"/>`;
      o += `<path d="${onWall(xw, 1.49, 1.75, WING.base - 14, WING.base)}" fill="${p.snow}" ${line(p, 2)}/>`;
    }
    return o;
  };
  // snowball lanterns (snölyktor): a little pyramid of snowballs, lit inside in the evening
  const snowLantern = (x: number, y: number, s: number) => {
    let o = n ? softGlow(x, y - 40 * s, 90 * s, '#F6C945', 0.55) : '';
    o += `<g ${line(p, 2)}>`;
    for (const [dx, dy] of [[-30, 0], [0, 0], [30, 0], [-15, -26], [15, -26], [0, -52]]) o += `<circle cx="${f(x + dx * s)}" cy="${f(y - 14 * s + dy * s)}" r="${f(15 * s)}" fill="${p.snow}"/>`;
    o += `</g>`;
    if (n) o += `<circle cx="${f(x)}" cy="${f(y - 30 * s)}" r="${f(9 * s)}" fill="#F6C945" opacity="0.9"/>`;
    return o;
  };
  const torch = (t: number, x: number, y: number) =>
    `<g ${line(p, 2.5)}><path d="M${x - 5} ${y} L${x - 7} ${y - 120} H${x + 7} L${x + 5} ${y}Z" fill="#5A4A52"/><rect x="${x - 14}" y="${y - 140}" width="28" height="22" rx="6" fill="#8A5A3B"/></g>` +
    (n ? softGlow(x, y - 160, 100, '#F6C945', 0.55) + flame(t, x, y - 138, 0.4, x) : '');
  return {
    id,
    name,
    ground: 0.9,
    width: 1,
    magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [1300, 120]),
      // the wooded hillside behind the castle (north), over the roofs
      { depth: 0.3, draw: (_t, span) => hills(p, span, 330, 30, p.far, 181) + pineRow(p, span, 360, 110, 0.45, 0.65, 182) },
      {
        depth: 0.6,
        draw: (t) => {
          let o = '';
          // the corner towers, over the wing roofs: Istornet (north-west, left) and Stjärntornet (north-east, right)
          o += roundTower(p, 290, 62, 480, 200, 96, true) + roundTower(p, 1640, 54, 480, 220, 104, false);
          // the main hall's roof behind the middle block, and its centre tower with the flag
          o += hallBlock(p, 210, 1710, 640, 339, 273, []);
          o += `<rect x="917" y="190" width="86" height="120" fill="${c.stone}" ${line(p)}/><rect x="948" y="212" width="24" height="40" rx="11" fill="${p.window}" ${line(p, 2.4)}/>` +
            `<path d="M900 190 L960 84 L1020 190Z" fill="${c.roof}" ${line(p)}/><path d="M960 84 l0 -34" ${line(p)}/><path d="M960 50 l40 15 l-40 15Z" fill="${c.flag}" ${line(p, 2.4)}/>`;
          // the wings' roofs and courtyard walls
          o += wing(-1) + wing(1);
          // the middle block: Balsalen with the balcony above, Entréhallen with the big doors below
          o += `<g transform="translate(960 820) scale(${S})">` + hallBlock(p, -210, 210, 0, -230, -259, [-165], 3 / S);
          for (const x of [-170, -100, 100, 170]) o += `<rect x="${x - 11}" y="-93" width="22" height="36" rx="10" fill="${p.window}" ${line(p, 2.4 / S)}/>`;
          // the balcony over the courtyard (where it is in castleFront: east of the centre)
          o += `<rect x="-14" y="-128" width="196" height="10" fill="${c.band}" ${line(p, 3 / S)}/>` +
            Array.from({ length: 11 }, (_, i) => `<path d="M${f(-10 + i * 18.8)} -128 v-20" stroke="${c.band}" stroke-width="3"/>`).join('') +
            `<path d="M-14 -150 H182" stroke="${c.band}" stroke-width="5" stroke-linecap="round"/><path d="M-14 -152 H182" stroke="${p.snow}" stroke-width="3" stroke-linecap="round"/>`;
          // Entréhallen's doors, under a carved arch, up three steps
          o += `<path d="M-34 -6 V-80 Q0 -122 34 -80 V-6Z" fill="${c.band}" ${line(p, 3 / S)}/><path d="M0 -112 V-6" stroke="${n ? '#3E3238' : '#4E3524'}" stroke-width="2"/>` +
            `<path d="M-34 -80 Q0 -122 34 -80" fill="none" stroke="#F2C14E" stroke-width="3.5"/><circle cx="-7" cy="-44" r="3" fill="#F2C14E"/><circle cx="7" cy="-44" r="3" fill="#F2C14E"/>` +
            [0, 1, 2].map((k) => `<rect x="${-46 - k * 8}" y="${-6 + k * 3}" width="${92 + k * 16}" height="4" rx="1.5" fill="${k === 2 ? p.snow : c.shade}" ${line(p, 2 / S)}/>`).join('');
          o += `</g>`;
          // the courtyard floor: snow, with the cobbles swept clear on the path to the doors
          o += `<path d="M${P(0.72, MB.x0, 820)} L${P(4, MB.x0, 820)} L${P(4, MB.x1, 820)} L${P(0.72, MB.x1, 820)}Z" fill="${p.snow}"/>`;
          o += `<path d="M${MB.x0} 820 H${MB.x1}" ${line(p)}/><path d="M${P(1, MB.x0, 820)} L${P(4, MB.x0, 820)} M${P(1, MB.x1, 820)} L${P(4, MB.x1, 820)}" ${line(p)}/>`;
          o += `<path d="M880 836 L960 836 L1040 836 L1260 1300 L660 1300Z" fill="${cobble}"/>`;
          for (let k = 0; k < 9; k++) {
            const r = 1.1 + k * 0.28, y = VY + r * (840 - VY) + k * 3;
            for (let i = -3; i <= 3; i++) { const x = 960 + i * 34 * r * 0.9 + ((k % 2) * 17 * r); if (Math.abs(x - 960) < 80 + 54 * r) o += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(13 * r)}" ry="${f(5 * r)}" fill="none" stroke="${cobbleLine}" stroke-width="2"/>`; }
          }
          o += `<path d="M880 836 L660 1300 M1040 836 L1260 1300" stroke="${p.snowShade}" stroke-width="10" stroke-linecap="round"/>`;
          // torches either side of the doors, and warm light on the snow at night
          o += torch(t, 860, 826) + torch(t, 1060, 826);
          if (n) o += `<ellipse cx="960" cy="870" rx="520" ry="60" fill="${p.window}" opacity="0.14"/>`;
          return o;
        },
      },
      // the old well (left), the royal sleigh (right) and snowball lanterns along the walls
      {
        depth: 0.85,
        draw: () => {
          let o = snowLantern(500, 862, 0.8) + snowLantern(1420, 862, 0.8);
          // the old well: a round stone rim, two posts, a little shingled roof, the crank and the bucket
          const wx = 640, wy = 900;
          o += `<g ${line(p)}><path d="M${wx - 110} ${wy - 110} V${wy} Q${wx} ${wy + 34} ${wx + 110} ${wy} V${wy - 110}Z" fill="${c.stone}"/>` +
            `<ellipse cx="${wx}" cy="${wy - 110}" rx="110" ry="28" fill="${c.shade}"/><ellipse cx="${wx}" cy="${wy - 108}" rx="84" ry="18" fill="${n ? '#2E3A6E' : '#4A5A78'}"/>` +
            [[-80, -70], [-20, -50], [40, -76], [70, -30], [-60, -24], [10, -18]].map(([dx, dy]) => `<rect x="${wx + dx}" y="${wy + dy}" width="44" height="24" rx="8" fill="none" stroke="${c.shade}" stroke-width="3"/>`).join('') +
            `<rect x="${wx - 104}" y="${wy - 330}" width="16" height="230" fill="#8A5A3B"/><rect x="${wx + 88}" y="${wy - 330}" width="16" height="230" fill="#8A5A3B"/>` +
            `<path d="M${wx - 150} ${wy - 300} L${wx} ${wy - 390} L${wx + 150} ${wy - 300}Z" fill="${c.roof}"/><path d="M${wx - 150} ${wy - 302} L${wx} ${wy - 392} L${wx + 150} ${wy - 302}" fill="none" stroke="${p.snow}" stroke-width="12"/>` +
            `<path d="M${wx - 96} ${wy - 250} H${wx + 120} l14 30" fill="none" stroke="#5A4A52" stroke-width="8"/><path d="M${wx} ${wy - 250} V${wy - 190}" stroke="#5A4A52" stroke-width="3"/>` +
            `<path d="M${wx - 20} ${wy - 190} h40 l-6 40 h-28Z" fill="#8A5A3B"/>` +
            `<path d="M${wx - 110} ${wy - 112} Q${wx} ${wy - 150} ${wx + 110} ${wy - 112}" fill="none" stroke="${p.snow}" stroke-width="12" stroke-linecap="round"/></g>`;
          o += royalSleigh(p, 1300, 905, 1, true);
          return o;
        },
      },
      // the courtyard where the characters stand
      { depth: 1, draw: (t, span) => `<path d="M-200 1040 Q480 1010 960 1030 Q1440 1010 2120 1040 V1300 H-200Z" fill="${p.snowShade}" opacity="0.4"/>` + snowfall(t, span, n ? 18 : 28, n ? 0.8 : 0.9) },
      { depth: 1.3, front: true, draw: () => mound(p, -80, 1110, 480, 110) + mound(p, 2000, 1110, 480, 100) + snowLantern(250, 1080, 1.3) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Harängen (the hare kids' meadow)
// The open snow meadow beyond the big spruce (docs/world-design.md §4), looking back north-west: Stora granen stands at
// the meadow's far edge, drawn by bigSpruceTree() as in its own place, with the forest behind it and the mountains far
// off. On the meadow: the hare kids' old stump in the middle (one can stand on it: `on: "stubben"`), low snowy bushes,
// hare tracks everywhere, birches at the edges.
export const STUMP = { x0: 1250, x1: 1490, top: 896 };
function hareMeadow(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const bark = n ? '#C9CBE0' : '#F7F4EC', mark = n ? '#4A4A6A' : '#5A5560';
  const birch = (x: number, base: number, s: number) => {
    let o = `<g ${line(p)}><path d="M${f(x - 16 * s)} ${base} L${f(x - 8 * s)} ${f(base - 520 * s)} L${f(x + 8 * s)} ${f(base - 520 * s)} L${f(x + 16 * s)} ${base}Z" fill="${bark}"/>`;
    o += `<path d="M${x} ${f(base - 300 * s)} q${f(-60 * s)} ${f(-40 * s)} ${f(-120 * s)} ${f(-120 * s)} M${x} ${f(base - 380 * s)} q${f(50 * s)} ${f(-40 * s)} ${f(110 * s)} ${f(-130 * s)} M${x} ${f(base - 460 * s)} q${f(-30 * s)} ${f(-30 * s)} ${f(-60 * s)} ${f(-90 * s)}" fill="none" stroke="${n ? '#6A6080' : '#9C7A6C'}" stroke-width="${f(7 * s)}"/></g>`;
    for (let k = 0; k < 6; k++) o += `<path d="M${f(x - 10 * s)} ${f(base - 50 * s - k * 74 * s)} h${f(12 * s)}" stroke="${mark}" stroke-width="${f(5 * s)}" stroke-linecap="round"/>`;
    o += `<path d="M${f(x - 120 * s)} ${f(base - 420 * s)} q${f(20 * s)} ${f(-8 * s)} ${f(36 * s)} ${f(4 * s)} M${f(x + 110 * s)} ${f(base - 510 * s)} q${f(-20 * s)} ${f(-8 * s)} ${f(-34 * s)} ${f(6 * s)}" stroke="${p.snow}" stroke-width="${f(8 * s)}" stroke-linecap="round" fill="none"/>`;
    return o;
  };
  const bush = (x: number, y: number, s: number) =>
    `<g ${line(p)}><ellipse cx="${x}" cy="${f(y - 34 * s)}" rx="${f(90 * s)}" ry="${f(46 * s)}" fill="${p.pineShade}"/>` +
    `<path d="M${f(x - 86 * s)} ${f(y - 46 * s)} Q${x} ${f(y - 110 * s)} ${f(x + 86 * s)} ${f(y - 46 * s)} Q${x} ${f(y - 70 * s)} ${f(x - 86 * s)} ${f(y - 46 * s)}Z" fill="${p.snow}"/></g>` +
    `<path d="M${f(x - 40 * s)} ${f(y - 70 * s)} l${f(-14 * s)} ${f(-30 * s)} M${f(x + 30 * s)} ${f(y - 76 * s)} l${f(10 * s)} ${f(-34 * s)}" stroke="${n ? '#6A6080' : '#9C7A6C'}" stroke-width="${f(4 * s)}" stroke-linecap="round"/>`;
  // hare tracks: two long hind feet ahead of two small front feet, in hops
  const tracks = (x0: number, y0: number, dx: number, dy: number, hops: number, s: number) => {
    let o = '';
    for (let i = 0; i < hops; i++) {
      const x = x0 + i * dx, y = y0 + i * dy + (i % 2) * 6 * s;
      o += `<g fill="${n ? '#8E9AC8' : '#9EB6CF'}" opacity="0.7"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(14 * s)}" ry="${f(5 * s)}"/><ellipse cx="${f(x)}" cy="${f(y + 14 * s)}" rx="${f(14 * s)}" ry="${f(5 * s)}"/>` +
        `<circle cx="${f(x - 30 * s * Math.sign(dx))}" cy="${f(y + 4 * s)}" r="${f(5 * s)}"/><circle cx="${f(x - 46 * s * Math.sign(dx))}" cy="${f(y + 10 * s)}" r="${f(5 * s)}"/></g>`;
    }
    return o;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1.5,
    magicLight: n ? 1 : 0.55,
    surfaces: { stubben: { x0: STUMP.x0 + 20, x1: STUMP.x1 - 20, y: STUMP.top + 4 } },
    layers: [
      skyLayer(p, `${id}-sky`, [2250, 160]),
      { depth: 0.12, draw: () => peaks(p, 660, [[200, 260, 560], [760, 340, 640], [1500, 290, 560], [2200, 360, 660]]) },
      // the forest at the meadow's far edge, and Stora granen standing out of it on the left
      { depth: 0.3, draw: (_t, span) => hills(p, span, 690, 22, p.far, 191) + pineRow(p, span, 710, 150, 0.5, 0.72, 192, (x) => x > 420 && x < 900) },
      { depth: 0.45, draw: (_t, span) => hills(p, span, 770, 10, p.snow, 193, 900) + bigSpruceTree(p, 660, 780, 0.6) + pine(p, 1080, 780, 0.6) + pine(p, 1900, 776, 0.7) + pine(p, 2060, 782, 0.55) },
      // the meadow: birches, bushes, tracks across the snow
      {
        depth: 0.75,
        draw: (_t, span) =>
          hills(p, span, 830, 8, p.snow, 194, 800) + birch(140, 860, 1) + birch(330, 850, 0.8) + birch(2560, 856, 0.95) +
          bush(920, 860, 0.9) + bush(1900, 856, 1) + bush(2240, 866, 0.7) + tracks(1000, 880, 70, -3, 9, 0.8),
      },
      // the characters' snowfield: the hare kids' old stump, a little snow jump, more tracks
      {
        depth: 1,
        draw: (t, span) => {
          let o = hills(p, span, 900, 8, p.snow, 195, 800);
          o += tracks(420, 1010, 90, 4, 8, 1) + tracks(2700, 1030, -90, -2, 6, 1);
          // the stump: wide, old, with rings on top and a cap of snow
          const { x0, x1, top } = STUMP, cx = (x0 + x1) / 2;
          o += `<g ${line(p, 4)}><path d="M${x0 - 20} 990 Q${x0 + 10} 960 ${x0 + 4} ${top + 20} L${x1 - 4} ${top + 20} Q${x1 - 10} 960 ${x1 + 20} 990 Q${cx} 1004 ${x0 - 20} 990Z" fill="${p.trunk}"/>` +
            `<ellipse cx="${cx}" cy="${top + 20}" rx="${(x1 - x0) / 2 - 4}" ry="22" fill="${n ? '#B0A0A8' : '#E8CFA6'}"/>` +
            `<ellipse cx="${cx}" cy="${top + 20}" rx="70" ry="12" fill="none" stroke="${p.trunk}" stroke-width="3"/><ellipse cx="${cx}" cy="${top + 20}" rx="34" ry="6" fill="none" stroke="${p.trunk}" stroke-width="3"/>` +
            `<path d="M${x0 + 10} ${top + 12} Q${cx - 40} ${top - 14} ${cx + 10} ${top + 2} Q${cx + 60} ${top - 10} ${x1 - 30} ${top + 10}" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>` +
            `<path d="M${x0 + 40} 950 v40 M${x1 - 60} 940 v50 M${cx} 960 v36" stroke="#9C7A5C" stroke-width="4" opacity="0.6"/></g>`;
          // the hare kids' snow jump
          o += `<g ${line(p)}><path d="M1880 1004 Q1990 1000 2060 930 Q2084 940 2090 960 Q2080 1000 2140 1006 Q2010 1016 1880 1004Z" fill="${p.snow}"/><path d="M2060 930 Q2084 940 2090 960 Q2080 1000 2140 1006 Q2090 1004 2070 980 Z" fill="${p.snowShade}"/></g>`;
          return o + snowfall(t, span, n ? 16 : 26, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 520, 110) + mound(p, span + 60, 1110, 520, 100) + cornerBranch(p, -40, 1) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Frusna forsen (the frozen falls)
// The waterfall that freezes into a giant organ of icicles (docs/world-design.md §4), up in the mountains east of
// Issjön. The falls themselves are drawn by frozenFalls(), as on Issjön's skyline and Bäcken's horizon, here close up
// in the middle of their cliff. In front, the river below the falls is frozen too: the characters stand on its snowy
// banks and can slide on the ice. Icicles hang from the ledges either side, and at night the ice glows.
function frozenFallsPlace(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const ice = n ? '#9FC3EE' : '#CFEFFC', ice2 = n ? '#7FB0E6' : '#9BD9F7', riverIce = n ? '#9FB4E6' : '#DDF2FB';
  const FX = 1340; // the falls' centre (layer 0.55)
  const icicles = (x0: number, x1: number, y: number, seed: number) => {
    let o = `<g ${line(p, 2)}>`;
    for (let x = x0, i = 0; x < x1; x += 26, i++) { const len = 30 + ((i * 37 + seed) % 5) * 16; o += `<path d="M${x - 8} ${y} L${x} ${y + len} L${x + 8} ${y}Z" fill="${i % 2 ? ice : '#FFFFFF'}"/>`; }
    return o + `</g>`;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.6,
    layers: [
      { depth: 0.02, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 560) + aurora(t, span) : '') + sunOrMoon(p, 420, 150) + clouds(p, span, 12) },
      { depth: 0.12, draw: () => peaks(p, 620, [[120, 340, 620], [700, 260, 560], [2100, 280, 560], [2600, 380, 660]]) },
      // the cliff the river falls over, with snow on its ledges and pines on top
      {
        depth: 0.55,
        draw: (t, span) => {
          let o = '';
          if (n) o += softGlow(FX, 520, 560, '#CFEFFC', 0.45);
          o += `<path d="M-200 360 Q200 300 520 330 Q800 220 ${FX - 300} 150 L${FX + 300} 150 Q1900 220 2200 320 Q2500 300 ${span + 200} 350 V880 H-200Z" fill="${n ? '#9AA4C6' : '#D2DAE7'}" ${line(p)}/>`;
          o += `<path d="M300 380 l30 120 l-20 90 M760 300 l-20 140 l30 120 M1000 220 l24 160 M1700 230 l-20 150 l24 110 M2060 320 l-24 130 M2500 360 l20 130 l-16 80" fill="none" stroke="${p.rock}" stroke-width="5" stroke-linecap="round"/>`;
          // ledges and strata in the rock
          o += `<path d="M-200 560 Q300 520 700 560 Q900 500 ${FX - 320} 470 M${FX + 320} 480 Q1900 520 2300 560 Q2600 520 ${span + 200} 560 M100 720 Q500 680 900 700 M1900 700 Q2300 680 2700 710" fill="none" stroke="${p.snow}" stroke-width="16" stroke-linecap="round"/>`;
          o += icicles(140, 640, 566, 1) + icicles(1830, 2360, 566, 3) + icicles(160, 860, 724, 5) + icicles(1940, 2600, 714, 2);
          o += `<path d="M-200 362 Q200 302 520 332 Q800 222 ${FX - 300} 152 M${FX + 300} 152 Q1900 222 2200 322 Q2500 302 ${span + 200} 352" fill="none" stroke="${p.snow}" stroke-width="22" stroke-linecap="round"/>`;
          o += pine(p, 120, 360, 0.7) + pine(p, 300, 330, 0.55) + pine(p, 2300, 330, 0.6) + pine(p, 2520, 320, 0.75);
          o += frozenFalls(p, FX, 880, 1.25);
          // a few icicles twinkling on the falls
          for (let i = 0; i < 5; i++) { const a = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.9); o += `<path d="M${FX - 100 + i * 50} ${300 + (i % 3) * 110} l6 -14 l6 14 l-6 14Z" fill="#FFFFFF" opacity="${a.toFixed(2)}"/>`; }
          return o;
        },
      },
      // the foot of the falls: frozen spray in round humps, boulders with snow caps
      {
        depth: 0.8,
        draw: (_t, span) => {
          let o = `<path d="M-200 900 Q400 860 900 880 Q1340 900 1800 880 Q2300 860 ${span + 200} 900 V960 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          o += [[1120, 900, 90], [1250, 880, 70], [1560, 890, 100], [1680, 904, 60]].map(([x, y, r]) => `<path d="M${x - r} ${y} Q${x} ${y - r * 1.2} ${x + r} ${y}Z" fill="${ice}" ${line(p)}/><path d="M${x - r * 0.4} ${y - r * 0.3} q${r * 0.3} ${-r * 0.4} ${r * 0.6} 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>`).join('');
          o += rock(p, 380, 900, 1.3) + rock(p, 620, 910, 0.8) + rock(p, 2140, 905, 1.2) + rock(p, 2420, 900, 0.9);
          return o;
        },
      },
      // the frozen river below the falls, between snowy banks: the characters' ground
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="930" width="${span + 400}" height="400" fill="${p.snow}" ${line(p)}/>`;
          o += `<path d="M1000 940 Q1340 925 1700 940 Q1900 1030 2050 1300 H500 Q700 1030 1000 940Z" fill="${riverIce}" ${line(p)}/>`;
          o += `<path d="M1100 990 q140 -14 280 0 M900 1100 q200 -20 400 0 M1450 1060 q160 -16 320 0 M1200 1200 q260 -24 520 0" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.9"/>`;
          o += `<path d="M1240 960 Q1300 1040 1260 1140 M1520 980 Q1480 1060 1560 1180" fill="none" stroke="${ice2}" stroke-width="5" opacity="0.7"/>`;
          return o + snowfall(t, span, n ? 14 : 22, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 520, 120) + mound(p, span + 40, 1110, 480, 110) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Entréhallen (the entrance hall)
// The hall inside the big doors from the courtyard (docs/world-design.md §6), looking north, in perspective as
// Borggården is: the grand staircase straight ahead up to the gallery of Trapphallen, the double doors west into
// Stora salen on the left wall and east into Tronsalen on the right wall (gold arches and studs, as the great doors
// in both halls), a stone floor of light and dark tiles, banners, and the big chandelier.
function entranceHall(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const E = {
    wall: n ? '#6A6A9E' : '#F6EEDC', side: n ? '#5E5E92' : '#EADFC8', panel: n ? '#5A5A8C' : '#D8C7A6', beam: n ? '#4A3F5E' : '#9A7558',
    tileA: n ? '#9AA1C8' : '#F1EEE6', tileB: n ? '#6E76A8' : '#9AA8C8', stair: n ? '#AEB4D6' : '#E9E1D2', stairShade: n ? '#8C94C0' : '#D3C8B4',
    carpet: n ? '#9A4A78' : '#D9577A', door: n ? '#4A3F5E' : '#8A5A3B', gold: '#F2C14E', goldDark: n ? '#B8913A' : '#D9A632',
    ice: n ? '#7FB0E6' : '#96D4F4', rail: n ? '#4A3F5E' : '#8A5A3B',
  };
  const VX = 960, VY = 600;
  const P = (r: number, x: number, y: number) => `${f(VX + r * (x - VX))} ${f(VY + r * (y - VY))}`;
  const BW = { x0: 420, x1: 1500, floor: 780, ceil: 130 }; // the back wall at r = 1
  const R = 3.2; // the nearest depth drawn (off the screen)
  const L = (w = 3) => line(p, w);
  // a double door on a side wall, between depths r0 and r1, with an arched top
  const sideDoor = (xw: number, r0: number, r1: number) => {
    const top = 420, spring = 500, rm = (r0 + r1) / 2;
    const d = `M${P(r0, xw, BW.floor)} L${P(r0, xw, spring)} Q${P(r0, xw, top - 10)} ${P(rm, xw, top - 30)} Q${P(r1, xw, top - 10)} ${P(r1, xw, spring)} L${P(r1, xw, BW.floor)}Z`;
    let o = `<path d="${d}" fill="${E.door}" ${L()}/>`;
    o += `<path d="M${P(r0, xw, spring)} Q${P(r0, xw, top - 10)} ${P(rm, xw, top - 30)} Q${P(r1, xw, top - 10)} ${P(r1, xw, spring)}" fill="none" stroke="${E.gold}" stroke-width="${f(10 * rm)}"/>`;
    o += `<path d="M${P(rm, xw, top - 24)} L${P(rm, xw, BW.floor)}" stroke="${n ? '#2E2638' : '#5A3A28'}" stroke-width="${f(5 * rm)}"/>`;
    for (const u of [0.18, 0.36, 0.64, 0.82]) for (const y of [560, 660, 740]) { const r = r0 + (r1 - r0) * u; const [x, yy] = P(r, xw, y).split(' ').map(Number); o += `<circle cx="${x}" cy="${yy}" r="${f(5 * r)}" fill="${E.gold}"/>`; }
    return o;
  };
  const banner = (x: number, y: number, col: string, emblem: string) =>
    `<g ${L()}><path d="M${x - 46} ${y} H${x + 46} V${y + 220} L${x} ${y + 184} L${x - 46} ${y + 220}Z" fill="${col}"/><path d="M${x - 56} ${y} H${x + 56}" stroke="${E.goldDark}" stroke-width="10" stroke-linecap="round"/></g>` + emblem;
  return {
    id,
    name,
    ground: 0.9,
    width: 1,
    magicLight: n ? 1 : 0.6,
    layers: [
      {
        depth: 0.6,
        draw: (t) => {
          let o = '';
          // the back wall (north), above and behind the staircase
          o += `<rect x="${BW.x0}" y="${BW.ceil}" width="${BW.x1 - BW.x0}" height="${BW.floor - BW.ceil}" fill="${E.wall}" ${L()}/>`;
          // the gallery of Trapphallen across the back wall, with its arched window to the long corridor
          o += `<path d="M820 430 V250 Q960 150 1100 250 V430Z" fill="${n ? '#3E4478' : '#E2D6BC'}" ${L()}/><path d="M960 172 V430" stroke="${E.rail}" stroke-width="6"/>`;
          o += banner(600, 190, E.carpet, `<path d="M576 290 l-3 -30 l14 14 l13 -24 l13 24 l14 -14 l-3 30Z" fill="${E.gold}" ${L(2)}/>`) +
            banner(1320, 190, E.ice, `<path d="M1320 250 V320 M1290 268 L1350 302 M1290 302 L1350 268" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`);
          o += `<rect x="${BW.x0}" y="430" width="${BW.x1 - BW.x0}" height="22" fill="${E.rail}" ${L()}/>`;
          for (let x = BW.x0 + 20; x < BW.x1; x += 34) o += `<rect x="${x}" y="452" width="12" height="60" rx="5" fill="${E.rail}" ${L(1.5)}/>`;
          o += `<rect x="${BW.x0}" y="510" width="${BW.x1 - BW.x0}" height="14" fill="${E.rail}" ${L()}/>`;
          // under the gallery, the lower back wall with panels
          o += `<rect x="${BW.x0}" y="524" width="${BW.x1 - BW.x0}" height="${BW.floor - 524}" fill="${E.panel}" ${L()}/>`;
          // the grand staircase: wide at the bottom, up to the gallery, with a raspberry runner and banisters
          const steps = 9;
          for (let k = 0; k < steps; k++) {
            const u0 = k / steps, u1 = (k + 1) / steps;
            const y0 = BW.floor - u0 * (BW.floor - 512), y1 = BW.floor - u1 * (BW.floor - 512);
            const hw0 = 330 - u0 * 120, hw1 = 330 - u1 * 120;
            o += `<path d="M${f(960 - hw0)} ${f(y0)} L${f(960 - hw1)} ${f(y1)} L${f(960 + hw1)} ${f(y1)} L${f(960 + hw0)} ${f(y0)}Z" fill="${k % 2 ? E.stair : E.stairShade}" ${L(2)}/>`;
          }
          o += `<path d="M900 ${BW.floor} L920 512 H1000 L1020 ${BW.floor}Z" fill="${E.carpet}" ${L(2)}/><path d="M906 ${BW.floor} L924 512 M1014 ${BW.floor} L996 512" stroke="${E.gold}" stroke-width="4"/>`;
          for (const side of [-1, 1]) {
            const xb = 960 + side * 340, xt = 960 + side * 214;
            o += `<path d="M${xb} ${BW.floor - 90} L${xt} 452" stroke="${E.rail}" stroke-width="14" stroke-linecap="round"/>`;
            for (let k = 1; k < 8; k++) { const u = k / 8, x = xb + (xt - xb) * u, y = BW.floor - 90 + (452 - BW.floor + 90) * u; o += `<path d="M${f(x)} ${f(y)} V${f(y + 80 - u * 20)}" stroke="${E.rail}" stroke-width="6"/>`; }
            o += `<g ${L()}><rect x="${xb - 22}" y="${BW.floor - 120}" width="44" height="120" rx="6" fill="${E.rail}"/><circle cx="${xb}" cy="${BW.floor - 132}" r="20" fill="${E.gold}"/></g>`;
          }
          // the side walls, in perspective
          for (const side of [-1, 1] as const) {
            const xw = side < 0 ? BW.x0 : BW.x1;
            o += `<path d="M${P(1, xw, BW.ceil)} L${P(R, xw, BW.ceil)} L${P(R, xw, BW.floor)} L${P(1, xw, BW.floor)}Z" fill="${E.side}" ${L()}/>`;
            o += `<path d="M${P(1, xw, 640)} L${P(R, xw, 640)}" stroke="${E.panel}" stroke-width="10"/>`;
            o += `<path d="M${P(1, xw, 640)} L${P(R, xw, 640)} L${P(R, xw, BW.floor)} L${P(1, xw, BW.floor)}Z" fill="${E.panel}" opacity="0.7"/>`;
            o += sideDoor(xw, 1.3, 1.75);
            // a tall window high on each side wall, nearer
            o += `<path d="M${P(2.05, xw, 260)} L${P(2.35, xw, 260)} L${P(2.35, xw, 520)} L${P(2.05, xw, 520)}Z" fill="${n ? '#2E3A6E' : '#CFEBFA'}" ${L()}/>`;
          }
          // the ceiling, with beams running towards the back
          o += `<path d="M${P(1, BW.x0, BW.ceil)} L${P(1, BW.x1, BW.ceil)} L${P(R, BW.x1, BW.ceil)} L${P(R, BW.x0, BW.ceil)}Z" fill="${E.beam}" ${L()}/>`;
          for (let x = BW.x0 + 135; x < BW.x1; x += 270) o += `<path d="M${P(1, x, BW.ceil)} L${P(R, x, BW.ceil)}" stroke="${n ? '#3E3452' : '#7E5C42'}" stroke-width="16"/>`;
          // the floor: light and dark stone tiles in perspective
          const rs = [1, 1.12, 1.26, 1.43, 1.64, 1.9, 2.24, 2.7, R];
          const xs = Array.from({ length: 9 }, (_, i) => BW.x0 + (i * (BW.x1 - BW.x0)) / 8);
          for (let a = 0; a < rs.length - 1; a++) for (let b = 0; b < xs.length - 1; b++) {
            o += `<path d="M${P(rs[a], xs[b], BW.floor)} L${P(rs[a], xs[b + 1], BW.floor)} L${P(rs[a + 1], xs[b + 1], BW.floor)} L${P(rs[a + 1], xs[b], BW.floor)}Z" fill="${(a + b) % 2 ? E.tileB : E.tileA}"/>`;
          }
          o += `<path d="M${P(1, BW.x0, BW.floor)} L${P(1, BW.x1, BW.floor)}" ${L()}/>`;
          // the chandelier, hanging in the middle of the hall
          o += `<path d="M960 -40 V170" stroke="${E.goldDark}" stroke-width="5"/><g ${L(2)}><ellipse cx="960" cy="200" rx="150" ry="24" fill="${E.gold}"/><ellipse cx="960" cy="236" rx="90" ry="16" fill="${E.goldDark}"/>`;
          const cs = [-120, -60, 0, 60, 120];
          for (const dx of cs) o += `<rect x="${960 + dx - 7}" y="160" width="14" height="34" rx="4" fill="#FFF4E0"/>`;
          o += `</g>`;
          for (const dx of cs) o += flame(t, 960 + dx, 160, 0.22, dx);
          if (n) o += softGlow(960, 200, 360, '#F6C945', 0.35);
          return o;
        },
      },
      // a rug inside the doors, where the characters stand
      { depth: 1, draw: () => `<path d="M560 940 H1360 L1440 1060 H480Z" fill="${E.carpet}" opacity="0.9" ${line(p)}/><path d="M590 960 H1330 L1396 1044 H524Z" fill="none" stroke="${E.gold}" stroke-width="6"/>` },
    ],
  };
}

// ---------------------------------------------------------------- Biblioteket (the library)
// The library at the east end of the upper floor (docs/world-design.md §6), facing its north wall: shelves to the
// ceiling with the rolling ladder, a window seat with cushions in the left window, the kingdom's map, the big globe,
// and on the right the little door with a star to Stjärntornet's stair. The princesses have their lessons at the
// table, which is furniture among the characters (LESSON_TABLE, z 0.4): characters further in sit at it.
export const LESSON_TABLE = { x0: 820, x1: 1500, top: 800, z: 0.4 };
function library(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const B = {
    wall: n ? '#5E5A8E' : '#E8E0F0', wood: n ? '#6E5A70' : '#A8744E', woodDark: n ? '#4A3F5E' : '#7A5236', beam: n ? '#4A3F5E' : '#9A7558',
    floor: n ? '#5E5274' : '#C99A6B', board: n ? '#514666' : '#B8875C', rug: n ? '#3E4A86' : '#2E4A9A', cushion: n ? '#9A4A78' : '#D9577A',
    globe: n ? '#3F5C99' : '#5C7FC0', land: n ? '#5E9A7E' : '#9ED6B6', brass: n ? '#C9A35A' : '#F2C14E', paper: n ? '#B9BFDC' : '#FFF4E0',
  };
  const books = ['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6', '#B9A2D8', '#EE9B3A', '#78C29A', '#C8453C'];
  const wallBot = 840, floorY = 870, W1 = [300, 520], winTop = 230, winBot = 620;
  const T = LESSON_TABLE;
  const L = (w = 3) => line(p, w);
  // a bookcase to the ceiling: shelves full of books of every colour (seeded, so it never changes)
  const shelves = (x0: number, x1: number) => {
    let o = `<g ${L()}><rect x="${x0}" y="110" width="${x1 - x0}" height="${floorY - 110}" fill="${B.woodDark}"/>`;
    for (let y = 230; y < floorY; y += 120) {
      let x = x0 + 14, k = Math.round(x0 / 7);
      while (x < x1 - 30) {
        const kk = Math.abs(k), w = 18 + ((kk * 7) % 4) * 6, h = 70 + ((kk * 13) % 5) * 8, lean = kk % 11 === 5;
        if (x + w > x1 - 14) break;
        o += `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="3" fill="${books[(((k * 5) % books.length) + books.length) % books.length]}" ${lean ? `transform="rotate(8 ${x} ${y})"` : ''} stroke-width="2"/>`;
        x += w + 3 + (lean ? 10 : 0); k++;
      }
      o += `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="16" fill="${B.wood}"/>`;
    }
    o += `<rect x="${x0}" y="110" width="${x1 - x0}" height="${floorY - 110}" fill="none"/><rect x="${x0 - 10}" y="100" width="${x1 - x0 + 20}" height="24" rx="4" fill="${B.wood}"/></g>`;
    return o;
  };
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.65,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      {
        z: T.z,
        depth: 1 + (0.92 - 1) * T.z,
        draw: (t: number) => {
          const legY = 972 + (floorY - 972) * T.z;
          let o = `<g ${L()}><rect x="${T.x0 + 20}" y="${T.top + 20}" width="24" height="${f(legY - T.top - 20)}" fill="${B.woodDark}"/><rect x="${T.x1 - 44}" y="${T.top + 20}" width="24" height="${f(legY - T.top - 20)}" fill="${B.woodDark}"/>` +
            `<rect x="${T.x0}" y="${T.top}" width="${T.x1 - T.x0}" height="30" rx="8" fill="${B.wood}"/><path d="M${T.x0 + 10} ${T.top + 22} H${T.x1 - 10}" stroke="${B.woodDark}" stroke-width="4"/></g>`;
          // lessons: an open atlas, a slate with sums, an inkwell and a quill, a pile of books, a candle
          o += `<g ${L(2)}><path d="M900 ${T.top} L920 ${T.top - 30} H1040 L1060 ${T.top}Z" fill="${B.paper}"/><path d="M980 ${T.top - 30} V${T.top}" stroke="${B.woodDark}" stroke-width="2"/>` +
            `<path d="M940 ${T.top - 20} q20 -8 30 0 M1000 ${T.top - 18} q16 -10 34 -2" fill="none" stroke="#5FA8D6" stroke-width="4"/>` +
            `<rect x="1120" y="${T.top - 14}" width="110" height="14" rx="3" fill="#4A4A5A"/><rect x="1260" y="${T.top - 30}" width="30" height="30" rx="8" fill="#2E3A5E"/>` +
            `<path d="M1280 ${T.top - 28} q30 -50 60 -76 q-10 40 -54 78Z" fill="#FFFFFF"/>` +
            `<rect x="1360" y="${T.top - 22}" width="100" height="22" rx="4" fill="#D9577A"/><rect x="1366" y="${T.top - 42}" width="88" height="20" rx="4" fill="#3FB0A8"/>` +
            `<rect x="1394" y="${T.top - 54}" width="30" height="12" rx="4" fill="${B.brass}"/></g>`;
          if (n) o += `<rect x="1402" y="${T.top - 100}" width="14" height="46" rx="3" fill="#FFF4E0" ${L(2)}/>` + flame(t, 1409, T.top - 100, 0.22, 9) + softGlow(1409, T.top - 110, 200, '#F6C945', 0.4);
          return o;
        },
      },
    ],
    layers: [
      // north, out of the window: the hillside behind the castle
      {
        depth: 0.3,
        draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 440, 330) + hills(p, span, 560, 30, p.snow, 201) + pineRow(p, span, 590, 140, 0.55, 0.8, 202),
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${archHole(W1[0], W1[1], winTop, winBot)}" fill="${B.wall}" ${L()}/>`;
          o += `<rect x="-200" y="-200" width="${right + 200}" height="300" fill="${B.beam}" ${L()}/>`;
          o += windowFrame(p, W1[0], W1[1], winTop, winBot, B.wood);
          // the window seat: a deep sill with cushions, between two bookcases
          o += shelves(-60, 220) + shelves(600, 1180) + shelves(1640, 2060);
          o += `<g ${L()}><rect x="220" y="${winBot}" width="380" height="${floorY - winBot}" fill="${B.wood}"/><rect x="210" y="${winBot - 10}" width="400" height="34" rx="8" fill="${B.woodDark}"/>` +
            `<rect x="230" y="${winBot - 64}" width="120" height="60" rx="26" fill="${B.cushion}"/><rect x="470" y="${winBot - 60}" width="110" height="56" rx="24" fill="#F2C14E"/><rect x="340" y="${winBot - 46}" width="140" height="40" rx="18" fill="#96D4F4"/>` +
            `<rect x="250" ${''}y="${winBot + 60}" width="150" height="160" rx="10" fill="none" stroke="${B.woodDark}" stroke-width="4"/><rect x="420" y="${winBot + 60}" width="150" height="160" rx="10" fill="none" stroke="${B.woodDark}" stroke-width="4"/></g>`;
          // the rolling ladder on its rail along the big bookcase
          o += `<path d="M590 150 H1190" stroke="${B.brass}" stroke-width="8" stroke-linecap="round"/>` +
            `<g ${L()}><path d="M940 150 L880 ${floorY} M1020 150 L960 ${floorY}" stroke="${B.wood}" stroke-width="14" stroke-linecap="round"/></g>` +
            Array.from({ length: 9 }, (_, k) => { const u = (k + 1) / 10, y = 150 + u * (floorY - 150); return `<path d="M${f(940 - 60 * u)} ${f(y)} H${f(1020 - 60 * u)}" stroke="${B.woodDark}" stroke-width="8"/>`; }).join('') +
            `<circle cx="880" cy="${floorY - 6}" r="10" fill="${B.brass}" ${L(2)}/><circle cx="960" cy="${floorY - 6}" r="10" fill="${B.brass}" ${L(2)}/>`;
          // the kingdom's map (the king's), over a low cupboard
          o += `<g ${L()}><rect x="1220" y="250" width="380" height="270" rx="8" fill="${B.wood}"/><rect x="1238" y="268" width="344" height="234" rx="4" fill="${n ? '#8C97C8' : '#A9DCF2'}"/>` +
            `<path d="M1300 290 Q1420 276 1560 292 L1570 480 L1270 480 Q1300 430 1268 380 Q1300 330 1300 290Z" fill="${n ? '#B9BFDC' : '#FCFEFF'}"/>` +
            `<path d="M1320 340 l22 -30 l22 30 M1380 330 l20 -28 l20 28 M1450 344 l20 -28 l20 28" fill="${n ? '#9AA1C8' : '#D9DBF0'}"/>` +
            `<path d="M1400 470 l10 -26 l10 26 M1396 452 h28" fill="#D9577A" stroke-width="2"/><path d="M1300 420 q60 20 110 -10 q50 -24 110 6" fill="none" stroke="#5FA8D6" stroke-width="6"/>` +
            `<rect x="1230" y="640" width="360" height="${floorY - 640}" rx="8" fill="${B.wood}"/><path d="M1410 650 V${floorY - 10}" stroke="${B.woodDark}" stroke-width="4"/></g>`;
          // the big globe on its stand
          o += `<g ${L()}><path d="M1470 ${floorY} l30 -60 h60 l30 60Z" fill="${B.woodDark}"/><rect x="1522" y="700" width="16" height="110" fill="${B.woodDark}"/>` +
            `<circle cx="1530" cy="660" r="96" fill="${B.globe}"/><path d="M1470 610 q30 -20 50 10 q20 30 -10 50 q-30 10 -40 -20Z M1560 640 q30 -10 40 20 q0 30 -30 40 q-20 -20 -10 -60Z" fill="${B.land}" stroke-width="2"/>` +
            `<path d="M1434 660 A96 96 0 0 0 1626 660" fill="none" stroke="${B.brass}" stroke-width="10"/><path d="M1530 560 A100 100 0 0 1 1630 660" fill="none" stroke="${B.brass}" stroke-width="8"/></g>`;
          // the little door to Stjärntornet's stair, with a star
          o += `<g ${L()}><path d="M2120 ${wallBot} V560 Q2120 470 2200 470 Q2280 470 2280 560 V${wallBot}Z" fill="${n ? '#3F4B78' : '#5C6E95'}"/>` +
            `<path d="M2200 520 l12 26 l28 4 l-20 20 l5 28 l-25 -13 l-25 13 l5 -28 l-20 -20 l28 -4Z" fill="${B.brass}" stroke-width="2"/><circle cx="2256" cy="680" r="10" fill="${B.brass}"/></g>`;
          // a reading lamp by the window seat, lit in the evening
          o += `<g ${L(2)}><path d="M640 ${winBot - 10} v-70" stroke="${B.brass}" stroke-width="6"/><path d="M610 ${winBot - 80} h60 l-12 -40 h-36Z" fill="${n ? '#F6C945' : '#FFF4E0'}"/></g>` + (n ? softGlow(640, winBot - 90, 200, '#F6C945', 0.5) : '');
          // the two small chairs for the princesses' lessons, behind the table
          for (const [x, col] of [[1000, n ? '#7FB0E6' : '#96D4F4'], [1320, n ? '#583A78' : '#6B4A8E']] as [number, string][])
            o += `<g ${L()}><rect x="${x - 44}" y="580" width="88" height="${floorY - 150 - 580}" rx="22" fill="${col}"/><rect x="${x - 56}" y="${floorY - 160}" width="112" height="24" rx="8" fill="${B.wood}"/>` +
              `<rect x="${x - 50}" y="${floorY - 136}" width="12" height="136" fill="${B.woodDark}"/><rect x="${x + 38}" y="${floorY - 136}" width="12" height="136" fill="${B.woodDark}"/></g>`;
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${B.floor}" ${line(p)}/>`;
          for (let y = wallBot + 34; y < 1300; y += 40 + (y - wallBot) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${B.board}" stroke-width="4"/>`;
          o += `<ellipse cx="1160" cy="985" rx="620" ry="76" fill="${B.rug}" ${line(p)}/><ellipse cx="1160" cy="985" rx="560" ry="62" fill="none" stroke="#F2C14E" stroke-width="6"/>` +
            [-400, -200, 0, 200, 400].map((dx) => `<circle cx="${1160 + dx}" cy="985" r="12" fill="#F2C14E"/>`).join('');
          return o;
        },
      },
      // in front: a stack of books on the floor
      { depth: 1.3, front: true, draw: (_t, span) => `<g ${line(p, 4)}><rect x="${span - 380}" y="1030" width="200" height="40" rx="6" fill="#5FA8D6"/><rect x="${span - 366}" y="990" width="180" height="40" rx="6" fill="#F2C14E"/><rect x="${span - 390}" y="950" width="190" height="40" rx="6" fill="#D9577A"/></g>` },
    ],
  };
}

// ---------------------------------------------------------------- Stallet (the stables)
// The castle's stables by the road in from the gate (docs/world-design.md §6), inside, facing the stalls: the big barn
// doors on the left, open a crack to the snow, two horses looking over their half doors, and Sven's own stall with a
// carrot on the door; the hay loft above, harness with sleigh bells on the wall, lanterns, and the royal sleigh in its
// bay on the right, drawn by royalSleigh() as in Borggården.
function stables(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const S = {
    plank: n ? '#6E5A70' : '#C99A6B', plankLine: n ? '#5A4A60' : '#B08868', beam: n ? '#4A3F5E' : '#8A5A3B', dark: n ? '#3E3452' : '#6B4A33',
    hay: n ? '#B8A066' : '#F2D27A', hayShade: n ? '#9A8450' : '#E0B44A', floor: n ? '#5E5274' : '#B89A74', straw: n ? '#A8925E' : '#E8C977',
    stallDoor: n ? '#5A4A60' : '#A8744E', white: n ? '#C9CDE6' : '#FFFFFF', brown: n ? '#7A5A4A' : '#A8714A', mane: n ? '#3E3238' : '#5A3A28',
  };
  const wallBot = 860, floorY = 880;
  const L = (w = 3) => line(p, w);
  const horse = (x: number, body: string, mane: string, blaze: boolean) =>
    `<g ${L()}><path d="M${x - 40} 600 Q${x - 60} 520 ${x - 10} 470 L${x + 50} 450 Q${x + 90} 450 ${x + 100} 500 L${x + 110} 560 Q${x + 112} 590 ${x + 84} 594 Q${x + 50} 596 ${x + 40} 560 L${x + 26} 600Z" fill="${body}"/>` +
    `<path d="M${x - 14} 470 l-6 -36 l22 26 M${x + 14} 458 l4 -34 l14 28" fill="${body}"/>` +
    `<path d="M${x - 40} 600 Q${x - 54} 520 ${x - 14} 476 Q${x - 30} 530 ${x - 20} 600Z" fill="${mane}"/>` +
    (blaze ? `<path d="M${x + 56} 470 Q${x + 80} 520 ${x + 92} 580 Q${x + 76} 584 ${x + 70} 560 Q${x + 60} 520 ${x + 56} 470Z" fill="#FFFFFF" stroke="none"/>` : '') +
    `<circle cx="${x + 40}" cy="500" r="7" fill="#3A3440" stroke="none"/><circle cx="${x + 42}" cy="497" r="2.5" fill="#FFFFFF" stroke="none"/><circle cx="${x + 98}" cy="574" r="4" fill="#3A3440" stroke="none"/></g>`;
  const stall = (x: number, w: number) =>
    `<g ${L()}><rect x="${x}" y="420" width="${w}" height="${floorY - 420}" fill="${S.dark}"/><rect x="${x - 14}" y="400" width="${w + 28}" height="26" fill="${S.beam}"/>` +
    `<rect x="${x - 14}" y="400" width="24" height="${floorY - 400}" fill="${S.beam}"/><rect x="${x + w - 10}" y="400" width="24" height="${floorY - 400}" fill="${S.beam}"/></g>`;
  const halfDoor = (x: number, w: number) =>
    `<g ${L()}><rect x="${x}" y="600" width="${w}" height="${floorY - 600}" fill="${S.stallDoor}"/><path d="M${x} 600 L${x + w} ${floorY} M${x + w} 600 L${x} ${floorY}" stroke="${S.beam}" stroke-width="10"/>` +
    `<rect x="${x - 6}" y="594" width="${w + 12}" height="18" rx="4" fill="${S.beam}"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.6,
    magicLight: n ? 1 : 0.6,
    layers: [
      // outside the doors: snow and the courtyard wall
      { depth: 0.4, draw: (t, span) => sky(p, `${id}-sky`, span) + (n ? stars(t, span, 600, 30) : '') + hills(p, span, 640, 10, p.snow, 211) },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          // plank walls with the big doors cut out
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z M120 ${wallBot} V300 H420 V${wallBot}Z" fill="${S.plank}" ${L()}/>`;
          for (let x = -180; x < right; x += 60) if (x < 110 || x > 430) o += `<path d="M${x} 110 V${wallBot}" stroke="${S.plankLine}" stroke-width="3"/>`;
          // the barn doors: one open a crack (light falls in), one shut, with the cross brace
          o += `<g ${L()}><rect x="270" y="300" width="160" height="${wallBot - 300}" fill="${S.stallDoor}"/><path d="M270 300 L430 ${wallBot} M430 300 L270 ${wallBot}" stroke="${S.beam}" stroke-width="12"/>` +
            `<rect x="40" y="300" width="110" height="${wallBot - 300}" fill="${S.stallDoor}" transform="skewY(-6) translate(0 10)"/><rect x="100" y="280" width="340" height="24" fill="${S.beam}"/></g>`;
          // rafters and the hay loft above the stalls
          o += `<rect x="-200" y="-200" width="${right + 200}" height="310" fill="${S.beam}" ${L()}/>`;
          for (let x = -100; x < right; x += 340) o += `<path d="M${x} 110 L${x + 120} -20" stroke="${S.dark}" stroke-width="18"/>`;
          o += `<rect x="560" y="300" width="${right - 560}" height="40" fill="${S.beam}" ${L()}/>` +
            `<path d="M580 300 Q640 250 700 300 Q760 240 840 300 Q920 230 1000 300 Q1100 250 1180 300 Q1300 240 1400 300 Q1500 250 1600 300 Q1700 240 1820 300 Q1900 250 2000 300 Q2100 230 2200 300 Q2300 250 ${right} 300Z" fill="${S.hay}" ${L()}/>` +
            [760, 1430, 2210].map((x) => `<path d="M${x} 340 q-4 16 4 26 M${x + 16} 340 q4 14 -2 22" fill="none" stroke="${S.hayShade}" stroke-width="5" stroke-linecap="round"/>`).join('');
          // three stalls: two horses, and Sven's with a carrot on the door
          o += stall(600, 300) + stall(960, 300) + stall(1320, 320);
          o += horse(700, S.white, n ? '#9AA1C8' : '#D9DBF0', false) + horse(1060, S.brown, S.mane, true);
          o += halfDoor(600, 300) + halfDoor(960, 300) + halfDoor(1320, 320);
          o += `<g ${L()}><rect x="1420" y="470" width="120" height="80" rx="12" fill="${S.white}"/><path d="M1446 520 l60 -16 l-50 30Z" fill="#EE9B3A"/><path d="M1506 504 l14 -12 M1506 504 l18 0" stroke="#78C29A" stroke-width="5" stroke-linecap="round"/></g>`;
          // harness with sleigh bells on wall pegs, and a lantern
          o += `<g ${L()}><rect x="1720" y="420" width="16" height="16" rx="4" fill="${S.dark}"/><path d="M1728 436 Q1700 560 1780 640 Q1860 560 1832 436" fill="none" stroke="#C8453C" stroke-width="16"/><rect x="1824" y="420" width="16" height="16" rx="4" fill="${S.dark}"/></g>` +
            [0.15, 0.35, 0.55, 0.75].map((u) => { const a = Math.PI * u; return `<circle cx="${f(1780 - 52 * Math.cos(a))}" cy="${f(436 + 190 * Math.sin(a) - 4)}" r="12" fill="#F2C14E" ${L(2)}/>`; }).join('');
          for (const x of [500, 1950]) o += (n ? softGlow(x, 470, 200, '#F6C945', 0.5) : '') + `<g ${L(2)}><path d="M${x} 400 v28" stroke="${S.dark}" stroke-width="4"/><rect x="${x - 18}" y="428" width="36" height="46" rx="8" fill="#F6C945"/><path d="M${x - 22} 428 h44 l-8 -14 h-28Z" fill="${S.dark}"/></g>`;
          // the royal sleigh in its bay
          o += royalSleigh(p, 2260, wallBot - 2, 0.95, false);
          o += `<g ${L()}><rect x="2560" y="360" width="200" height="220" rx="10" fill="${n ? '#2E3A6E' : '#CFEBFA'}"/><path d="M2560 520 Q2660 490 2760 520 V580 H2560Z" fill="${p.snow}"/>` +
            `<path d="M2660 360 V580 M2560 470 H2760" stroke="${S.beam}" stroke-width="10"/><rect x="2560" y="360" width="200" height="220" rx="10" fill="none" stroke="${S.beam}" stroke-width="12"/></g>` +
            `<g ${L()}><path d="M2500 ${wallBot} L2470 420" stroke="${S.dark}" stroke-width="10" stroke-linecap="round"/><path d="M2456 430 l-4 -60 M2470 424 l0 -62 M2484 418 l4 -60" stroke="#9AA3B8" stroke-width="6" stroke-linecap="round"/></g>`;
          o += `<g ${L()}><rect x="2000" y="480" width="16" height="16" rx="4" fill="${S.dark}"/><path d="M2008 496 v60" stroke="#8A5A3B" stroke-width="6"/><path d="M1990 556 h36 l-4 30 h-28Z" fill="#9AA3B8"/></g>`;
          return o;
        },
      },
      // the floor: straw over the boards
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${S.floor}" ${line(p)}/>`;
          for (let i = 0; i < 60; i++) { const x = ((i * 397) % (span + 200)) - 100, y = 900 + ((i * 131) % 360); o += `<path d="M${x} ${y} l${18 + (i % 4) * 6} ${(i % 3) - 1 * 4}" stroke="${S.straw}" stroke-width="4" stroke-linecap="round"/>`; }
          o += `<path d="M180 ${wallBot} L60 1300 H520 L430 ${wallBot}Z" fill="${n ? '#CFEFFC' : '#FFFFFF'}" opacity="${n ? 0.06 : 0.25}"/>`;
          return o;
        },
      },
      // in front: a hay bale, the water trough and a bucket of carrots
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          `<g ${line(p, 4)}><rect x="-60" y="990" width="320" height="150" rx="16" fill="${S.hay}"/><path d="M-60 1040 H260 M-60 1090 H260" stroke="${S.hayShade}" stroke-width="8"/>` +
          `<rect x="${span - 360}" y="1010" width="200" height="130" rx="14" fill="#9AA3B8"/>` +
          [0, 1, 2].map((k) => `<path d="M${span - 330 + k * 50} 1010 l20 -70 l20 70Z" fill="#EE9B3A"/><path d="M${span - 310 + k * 50} 940 l-10 -20 M${span - 310 + k * 50} 940 l10 -22" stroke="#78C29A" stroke-width="6" stroke-linecap="round"/>`).join('') + `</g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Bageriet (the bakery on Stortorget)
// Inside the yellow bakery on the north side of Stortorget, under the bun sign (docs/world-design.md §5). Seen facing
// the back wall: the brick oven on the left, shelves of loaves, cinnamon buns and lussekatter behind the counter, and
// on the right the shop window with the raspberry awning outside and the square beyond: the frozen fountain and the
// string lights, as in `stortorget`. The counter is furniture among the characters (COUNTER, z 0.35): whoever is
// further in stands behind it, like the baker.
export const COUNTER = { x0: 700, x1: 1640, top: 800, z: 0.35 };
function bakery(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const K = {
    wall: n ? '#7A6A8E' : '#FCEBC6', tile: n ? '#B9BFDC' : '#FFFFFF', tileBlue: n ? '#5C7FC0' : '#5FA8D6', beam: n ? '#4A3F5E' : '#9A7558',
    brick: n ? '#8A5A5E' : '#C8704F', brickLine: n ? '#6E4448' : '#A85A3E', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    floor: n ? '#6A5876' : '#E8B48F', tileLine: n ? '#5A4A66' : '#D09A78', bun: '#E0A93A', bunDark: '#B07A2E', saffron: '#F2B630', counter: n ? '#3E6A7A' : '#3F8F9A',
  };
  const wallBot = 840, floorY = 870, WIN = [1820, 2300], winTop = 220, winBot = 700;
  const C = COUNTER;
  const L = (w = 3) => line(p, w);
  const bun = (x: number, y: number, s = 1) => `<g ${L(2)}><ellipse cx="${x}" cy="${y}" rx="${f(26 * s)}" ry="${f(16 * s)}" fill="${K.bun}"/><path d="M${f(x - 14 * s)} ${f(y - 2 * s)} q${f(14 * s)} ${f(-12 * s)} ${f(28 * s)} 0" fill="none" stroke="${K.bunDark}" stroke-width="3"/><circle cx="${f(x - 6 * s)}" cy="${f(y - 8 * s)}" r="2" fill="#FFFFFF" stroke="none"/><circle cx="${f(x + 8 * s)}" cy="${f(y - 6 * s)}" r="2" fill="#FFFFFF" stroke="none"/></g>`;
  // a lussekatt: the S-shaped saffron bun with a raisin in each curl
  const lussekatt = (x: number, y: number, s = 1) => `<path d="M${f(x - 24 * s)} ${f(y - 10 * s)} q${f(-14 * s)} ${f(14 * s)} ${f(4 * s)} ${f(18 * s)} Q${x} ${f(y + 6 * s)} ${x} ${y} Q${x} ${f(y - 6 * s)} ${f(x + 20 * s)} ${f(y - 8 * s)} q${f(18 * s)} ${f(4 * s)} ${f(4 * s)} ${f(18 * s)}" fill="none" stroke="${K.saffron}" stroke-width="${f(12 * s)}" stroke-linecap="round"/><circle cx="${f(x - 22 * s)}" cy="${f(y)}" r="${f(4 * s)}" fill="#5A3A4A"/><circle cx="${f(x + 22 * s)}" cy="${f(y)}" r="${f(4 * s)}" fill="#5A3A4A"/>`;
  const loaf = (x: number, y: number) => `<g ${L(2)}><path d="M${x - 40} ${y} Q${x - 40} ${y - 44} ${x} ${y - 46} Q${x + 40} ${y - 44} ${x + 40} ${y}Z" fill="#C98A4A"/><path d="M${x - 20} ${y - 34} l10 14 M${x} ${y - 38} l10 14 M${x + 20} ${y - 34} l8 12" stroke="#A86A34" stroke-width="3"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.65,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      {
        z: C.z,
        depth: 1 + (0.92 - 1) * C.z,
        draw: () => {
          const legY = 972 + (floorY - 972) * C.z;
          let o = `<g ${L()}><rect x="${C.x0}" y="${C.top}" width="${C.x1 - C.x0}" height="${f(legY - C.top)}" fill="${K.counter}"/>` +
            `<rect x="${C.x0 - 16}" y="${C.top - 16}" width="${C.x1 - C.x0 + 32}" height="24" rx="6" fill="${K.wood}"/></g>`;
          // painted flowers on the counter's front
          for (let x = C.x0 + 120; x < C.x1 - 60; x += 240) o += `<g stroke="none"><circle cx="${x}" cy="${C.top + 60}" r="13" fill="#D9577A"/>${[0, 1, 2, 3, 4].map((k) => `<circle cx="${f(x + 24 * Math.cos(k * 1.256))}" cy="${f(C.top + 60 + 24 * Math.sin(k * 1.256))}" r="9" fill="${k % 2 ? '#F2C14E' : '#FFF4E0'}"/>`).join('')}<path d="M${x} ${C.top + 90} V${C.top + 120}" stroke="#78C29A" stroke-width="5"/></g>`;
          // on the counter: a glass dome over a cake, a tray of lussekatter, the scale, the shop bell
          o += `<g ${L(2)}><rect x="760" y="${C.top - 26}" width="130" height="10" rx="4" fill="${K.tile}"/><path d="M780 ${C.top - 26} Q780 ${C.top - 120} 825 ${C.top - 124} Q870 ${C.top - 120} 870 ${C.top - 26}" fill="#E8F6FF" opacity="0.7"/>` +
            `<rect x="790" y="${C.top - 70}" width="70" height="44" rx="8" fill="#F4A6B8"/><circle cx="825" cy="${C.top - 76}" r="8" fill="#D9453C"/></g>`;
          o += `<g ${L(2)}><rect x="980" y="${C.top - 20}" width="300" height="14" rx="5" fill="#9AA3B8"/></g>` + [1020, 1090, 1160, 1230].map((x) => lussekatt(x, C.top - 34, 0.95)).join('');
          o += `<g ${L(2)}><rect x="1370" y="${C.top - 30}" width="90" height="16" rx="4" fill="${K.woodDark}"/><path d="M1415 ${C.top - 30} V${C.top - 80}" stroke="#B8913A" stroke-width="6"/><path d="M1380 ${C.top - 80} H1450" stroke="#B8913A" stroke-width="5"/>` +
            `<path d="M1370 ${C.top - 80} q14 22 28 0Z M1432 ${C.top - 80} q14 22 28 0Z" fill="#E0B44A"/>` +
            `<path d="M1530 ${C.top - 16} q0 -40 26 -40 q26 0 26 40Z" fill="#E0B44A"/><circle cx="1556" cy="${C.top - 62}" r="6" fill="#B8913A"/></g>`;
          return o;
        },
      },
    ],
    layers: [
      // out of the shop window: Stortorget, with the frozen fountain and the string lights
      {
        depth: 0.5,
        draw: (t, span) => {
          let o = sky(p, `${id}-sky`, span) + (n ? stars(t, span, 400, 40) : '');
          o += `<rect x="-200" y="560" width="${span + 400}" height="700" fill="${n ? '#9AA1C8' : '#E8E2D4'}"/>`;
          for (let y = 580; y < 900; y += 40) for (let x = -200 + ((y / 40) % 2) * 36; x < span + 200; x += 72) o += `<rect x="${x}" y="${y}" width="62" height="30" rx="11" fill="${n ? '#8C94C0' : '#DCD4C2'}" stroke="none"/>`;
          o += `<g transform="translate(1800 540) scale(0.6) translate(-1800 -540)">` + townHouse(p, 1560, 540, 200, 280, '#D9577A') + townHouse(p, 1800, 540, 220, 320, '#9ED6B6') + townHouse(p, 2040, 540, 200, 290, '#F2C14E') + `</g>`;
          // the rink and the frozen fountain, as on the square
          o += `<ellipse cx="1810" cy="690" rx="300" ry="60" fill="${n ? '#7F9BD0' : '#CFEFFC'}" ${line(p)}/><ellipse cx="1810" cy="690" rx="300" ry="60" fill="none" stroke="${p.snow}" stroke-width="12"/>` +
            `<g ${line(p)}><ellipse cx="1810" cy="650" rx="60" ry="14" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/><rect x="1799" y="586" width="22" height="64" fill="${n ? '#AEB4D6' : '#F1EEE6'}"/>` +
            `<path d="M1810 586 q-36 -6 -48 36 M1810 586 q36 -6 48 36 M1810 586 v-36" fill="none" stroke="${n ? '#9FC3EE' : '#9BD9F7'}" stroke-width="10" stroke-linecap="round"/></g>`;
          o += `<path d="M1500 300 Q1800 390 2100 300" fill="none" stroke="#5A4A52" stroke-width="3"/>`;
          for (let k = 0; k < 8; k++) { const u = k / 7, x = 1500 + u * 600, y = 300 + 68 * Math.sin(u * Math.PI); o += (n ? softGlow(x, y + 12, 26, '#F6C945', 0.6) : '') + `<circle cx="${f(x)}" cy="${f(y + 12)}" r="9" fill="${['#F6C945', '#D9577A', '#3FB0A8'][k % 3]}" ${line(p, 2)}/>`; }
          return o + snowfall(t, span, 14, 0.8);
        },
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z M${WIN[0]} ${winBot} V${winTop} H${WIN[1]} V${winBot}Z" fill="${K.wall}" ${L()}/>`;
          o += `<rect x="-200" y="-200" width="${right + 200}" height="300" fill="${K.beam}" ${L()}/>`;
          for (let x = -180; x < right; x += 44) if (x < WIN[0] - 44 || x > WIN[1]) o += `<rect x="${x}" y="${wallBot - 120}" width="40" height="40" rx="4" fill="${K.tile}" ${L(2)}/><circle cx="${x + 20}" cy="${wallBot - 100}" r="8" fill="none" stroke="${K.tileBlue}" stroke-width="4"/>`;
          // the shop window: small panes, the raspberry awning outside at the top, the bun sign hanging outside
          o += `<path d="M${WIN[0] - 20} ${winTop - 40} H${WIN[1] + 20} L${WIN[1]} ${winTop + 40} H${WIN[0]}Z" fill="#D9577A" ${L()}/>` +
            Array.from({ length: 6 }, (_, k) => `<path d="M${WIN[0] + 20 + k * 80} ${winTop - 40} l-6 80" stroke="#FFFFFF" stroke-width="22" stroke-opacity="0.8"/>`).join('');
          o += `<g transform="translate(${WIN[0] + 380} ${winTop + 120})"><path d="M0 -70 V-34" stroke="#5A4A52" stroke-width="4"/><rect x="-36" y="-30" width="72" height="56" rx="10" fill="#F2C14E" ${L(2)}/><circle cx="-10" cy="-2" r="12" fill="#E0A93A" ${L(2)}/><circle cx="12" cy="-2" r="12" fill="#E0A93A" ${L(2)}/></g>`;
          for (const x of [WIN[0], (WIN[0] + WIN[1]) / 2, WIN[1]]) o += `<path d="M${x} ${winTop} V${winBot}" stroke="${K.wood}" stroke-width="14"/>`;
          for (const y of [winTop + 160, winTop + 320]) o += `<path d="M${WIN[0]} ${y} H${WIN[1]}" stroke="${K.wood}" stroke-width="10"/>`;
          o += `<rect x="${WIN[0]}" y="${winTop}" width="${WIN[1] - WIN[0]}" height="${winBot - winTop}" fill="none" ${L()}/><rect x="${WIN[0] - 20}" y="${winBot}" width="${WIN[1] - WIN[0] + 40}" height="30" rx="6" fill="${K.wood}" ${L()}/>`;
          // a straw heart and a basket of lussekatter in the window
          o += `<path d="M2060 ${winTop + 230} c-30 -40 -80 -10 -40 30 l40 40 l40 -40 c40 -40 -10 -70 -40 -30Z" fill="none" stroke="#E0B44A" stroke-width="8"/>` +
            `<g ${L(2)}><path d="M1880 ${winBot} q70 40 140 0Z" fill="#C99A6B"/></g>` + lussekatt(1925, winBot - 14, 0.8) + lussekatt(1975, winBot - 18, 0.8);
          // the brick oven on the left with the fire in its mouth, the peel leaning beside it
          o += `<g ${L()}><path d="M20 ${floorY} V360 Q20 230 260 220 Q500 230 500 360 V${floorY}Z" fill="${K.brick}"/>` +
            `<path d="M150 640 V540 Q150 460 260 460 Q370 460 370 540 V640Z" fill="${n ? '#2A2030' : '#4A3030'}"/><rect x="120" y="640" width="280" height="30" rx="6" fill="${K.brickLine}"/></g>`;
          for (let y = 280; y < floorY - 20; y += 44) for (let x = 40 + ((y / 44) % 2) * 30; x < 480; x += 80) if (!(x > 120 && x < 380 && y > 440 && y < 680)) o += `<rect x="${x}" y="${y}" width="66" height="30" rx="5" fill="none" stroke="${K.brickLine}" stroke-width="3"/>`;
          o += flame(t, 220, 636, 1, 1) + flame(t, 270, 636, 1.2, 2) + flame(t, 310, 636, 0.8, 3) + softGlow(260, 600, 220, '#F6C945', n ? 0.5 : 0.25);
          o += `<g ${L()}><path d="M540 260 L600 ${floorY - 40}" stroke="${K.wood}" stroke-width="14" stroke-linecap="round"/><ellipse cx="608" cy="${floorY - 60}" rx="44" ry="60" fill="${K.wood}" transform="rotate(-8 608 ${floorY - 60})"/></g>`;
          // shelves behind the counter: loaves, cinnamon buns and lussekatter in baskets
          o += `<g ${L()}><rect x="740" y="180" width="880" height="${floorY - 180}" fill="${K.woodDark}"/></g>`;
          for (const y of [340, 500, 660]) o += `<rect x="730" y="${y}" width="900" height="18" fill="${K.wood}" ${L()}/>`;
          o += [820, 920, 1020, 1120].map((x) => loaf(x, 340)).join('') + [1250, 1330, 1410, 1490, 1570].map((x) => bun(x, 326)).join('');
          o += [800, 880, 960, 1040].map((x) => bun(x, 486)).join('') + `<g ${L(2)}><path d="M1130 500 q120 -10 240 0 l-20 -60 h-200Z" fill="#C99A6B"/></g>` + [1190, 1250, 1310].map((x) => lussekatt(x, 456, 0.9)).join('') + [1450, 1530].map((x) => loaf(x, 500)).join('');
          o += `<g ${L(2)}>` + [800, 900, 1000, 1100].map((x, i) => `<rect x="${x - 34}" y="600" width="68" height="60" rx="10" fill="${['#FFF4E0', '#96D4F4', '#F4A6B8', '#FFF4E0'][i]}"/>`).join('') + `</g>` + [1250, 1340, 1430, 1520].map((x) => bun(x, 646, 0.9)).join('');
          // a garland of dried flowers over the shelves, and the bun-tin sign on the wall
          o += `<path d="M740 170 Q1180 240 1620 170" fill="none" stroke="#78C29A" stroke-width="8"/>` + [880, 1040, 1180, 1320, 1480].map((x, i) => `<circle cx="${x}" cy="${170 + 50 * Math.sin(((x - 740) / 880) * Math.PI) * 0.9}" r="11" fill="${['#D9577A', '#F2C14E', '#FFF4E0'][i % 3]}" ${L(2)}/>`).join('');
          if (n) o += softGlow(1180, 300, 520, '#F6C945', 0.25);
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = `<rect x="-200" y="${wallBot}" width="${span + 400}" height="${1300 - wallBot}" fill="${K.floor}" ${line(p)}/>`;
          for (let y = wallBot + 40; y < 1300; y += 60) o += `<path d="M-200 ${y} H${span + 200}" stroke="${K.tileLine}" stroke-width="4"/>`;
          for (let x = -200; x < span + 200; x += 120) o += `<path d="M${x} ${wallBot} L${x - 60} 1300" stroke="${K.tileLine}" stroke-width="4"/>`;
          return o;
        },
      },
      // in front: flour sacks
      {
        depth: 1.3,
        front: true,
        draw: () =>
          `<g ${line(p, 4)}><path d="M-60 1130 Q-70 990 0 970 Q60 950 110 975 Q170 990 160 1130Z" fill="${n ? '#B9BFDC' : '#FFF9EF'}"/><path d="M0 975 q30 -30 60 0" fill="none"/>` +
          `<path d="M140 1130 Q130 1020 190 1004 Q250 990 290 1010 Q340 1030 330 1130Z" fill="${n ? '#AEB4D6' : '#F4ECDC'}"/><path d="M40 1060 h60 M200 1070 h70" stroke="#5FA8D6" stroke-width="6"/></g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Stavkyrkan (the stave church)
// The dark wooden church on the hill north of the town (docs/world-design.md §5), where the Christmas lights and
// Lucia are held, seen from the hillside behind it looking south: the town's roofs and the clock tower below on the
// left, the fjord beyond, and the castle on its rise on the right, seen from the north-east as from everywhere in
// town (castleFar()). The church itself is drawn by staveChurch(), with its stacked roofs, curled roof ends, the
// covered gallery round its foot and a separate bell tower; lanterns along the path are lit in the evening.
/** The stave church: drawn by this one function wherever it shows. (x, base) = the middle of its foot. */
export function staveChurch(p: Pal, t: number, x: number, base: number, s: number): string {
  const n = p.night;
  const wood = n ? '#4A3A48' : '#6B4A33', woodLight = n ? '#5E4A58' : '#8A5A3B', roof = n ? '#3E3238' : '#4E3524', gold = '#F2C14E';
  const w = 3 / s;
  const tier = (hw: number, y0: number, y1: number, curls: boolean) => {
    let o = `<path d="M${-hw - 40} ${y0} L${-hw * 0.35} ${y1} H${hw * 0.35} L${hw + 40} ${y0} Q0 ${y0 + 16} ${-hw - 40} ${y0}Z" fill="${roof}" ${line(p, w)}/>`;
    for (let k = 1; k < 4; k++) { const y = y0 + (y1 - y0) * (k / 4); o += `<path d="M${f(-hw - 40 + (hw * 0.65 + 40) * (k / 4))} ${f(y)} Q0 ${f(y + 10)} ${f(hw + 40 - (hw * 0.65 + 40) * (k / 4))} ${f(y)}" fill="none" stroke="${woodLight}" stroke-width="3"/>`; }
    o += `<path d="M${-hw - 40} ${y0 - 4} Q0 ${y0 + 12} ${hw + 40} ${y0 - 4}" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linecap="round"/>`;
    if (curls) for (const sd of [-1, 1]) o += `<path d="M${sd * (hw * 0.35)} ${y1} q${sd * 10} -30 ${sd * 30} -30 q${sd * 16} 0 ${sd * 12} 14 q${sd * -4} 10 ${sd * -14} 4" fill="none" stroke="${roof}" stroke-width="8" stroke-linecap="round"/>`;
    return o;
  };
  let o = `<g transform="translate(${f(x)} ${f(base)}) scale(${s})">`;
  // the covered gallery round the foot, with little arches
  o += `<rect x="-300" y="-130" width="600" height="130" fill="${wood}" ${line(p, w)}/>`;
  for (let k = 0; k < 8; k++) o += `<path d="M${-270 + k * 72} 0 V-70 Q${-240 + k * 72} -100 ${-210 + k * 72} -70 V0" fill="${n ? '#2A2030' : '#3E2A22'}" ${line(p, w * 0.7)}/>`;
  o += tier(260, -130, -200, false);
  o += '<!--TOWER-->';
  // the nave walls, with staves and small round windows
  o += `<rect x="-190" y="-330" width="380" height="140" fill="${wood}" ${line(p, w)}/>`;
  for (let k = -170; k < 190; k += 34) o += `<path d="M${k} -330 V-190" stroke="${woodLight}" stroke-width="4"/>`;
  for (const wx of [-110, 0, 110]) o += `<circle cx="${wx}" cy="-262" r="20" fill="${p.window}" ${line(p, w * 0.8)}/>`;
  // the nave's steep roof, gable towards us, with carved curls crossing at the top
  o += `<path d="M-236 -326 L0 -600 L236 -326 Q0 -310 -236 -326Z" fill="${roof}" ${line(p, w)}/>`;
  for (let k = 1; k < 5; k++) { const u = k / 5, y = -326 - u * 274, hw = 236 * (1 - u); o += `<path d="M${f(-hw)} ${f(y)} Q0 ${f(y + 10)} ${f(hw)} ${f(y)}" fill="none" stroke="${woodLight}" stroke-width="3"/>`; }
  o += `<path d="M-236 -330 L0 -604 L236 -330" fill="none" stroke="${p.snow}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>`;
  o += `<path d="M0 -600 l-40 -50 q-16 -24 6 -30 q20 -2 14 18 M0 -600 l40 -50 q16 -24 -6 -30 q-20 -2 -14 18" fill="none" stroke="${roof}" stroke-width="9" stroke-linecap="round"/>`;
  o += `<circle cx="0" cy="-430" r="30" fill="${p.window}" ${line(p, w * 0.8)}/><path d="M0 -460 V-400 M-30 -430 H30" stroke="${woodLight}" stroke-width="5"/>`;
  // the little tower on the ridge, behind the gable: two small roofs, then the spire with a gold star for Christmas
  const tower = `<rect x="-60" y="-640" width="120" height="120" fill="${wood}" ${line(p, w)}/>` + tier(70, -640, -680, false) +
    `<rect x="-36" y="-720" width="72" height="44" fill="${wood}" ${line(p, w)}/><circle cx="0" cy="-698" r="12" fill="${p.window}" ${line(p, w * 0.6)}/>` +
    `<path d="M-56 -720 L0 -900 L56 -720 Q0 -708 -56 -720Z" fill="${roof}" ${line(p, w)}/><path d="M-40 -760 Q0 -752 40 -760" stroke="${p.snow}" stroke-width="8" fill="none"/>` +
    `<path d="M0 -900 V-930" stroke="${gold}" stroke-width="6"/><path d="M0 -976 l10 20 l22 3 l-16 15 l4 22 l-20 -11 l-20 11 l4 -22 l-16 -15 l22 -3Z" fill="${gold}" ${line(p, w * 0.8)}/>`;
  o = o.replace('<!--TOWER-->', tower);
  // the carved door under the gallery, and a string of Christmas lights along the gallery roof
  o += `<path d="M-40 0 V-90 Q0 -130 40 -90 V0Z" fill="${n ? '#5A3A28' : '#8A5A3B'}" ${line(p, w)}/><path d="M-40 -90 Q0 -130 40 -90" fill="none" stroke="${gold}" stroke-width="5"/>`;
  for (let k = 0; k <= 14; k++) { const u = k / 14, lx = -290 + u * 580, ly = -126 + 18 * Math.sin(u * Math.PI * 4); o += (n ? `<circle cx="${f(lx)}" cy="${f(ly + 8)}" r="16" fill="#F6C945" opacity="${(0.3 + 0.2 * Math.sin(t * 2 + k)).toFixed(2)}"/>` : '') + `<circle cx="${f(lx)}" cy="${f(ly + 8)}" r="7" fill="${['#F6C945', '#D9577A', '#FFFFFF'][k % 3]}" ${line(p, w * 0.6)}/>`; }
  return o + `</g>`;
}
function staveChurchPlace(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const lantern = (t: number, x: number, y: number) =>
    (n ? softGlow(x, y - 70, 110, '#F6C945', 0.6) : '') +
    `<g ${line(p, 2.5)}><rect x="${x - 5}" y="${y - 60}" width="10" height="60" fill="#5A4A52"/><rect x="${x - 18}" y="${y - 100}" width="36" height="42" rx="7" fill="${n ? '#F6C945' : '#FFF4E0'}"/><path d="M${x - 22} ${y - 100} h44 l-8 -14 h-28Z" fill="#5A4A52"/></g>` +
    (n ? flame(t, x, y - 64, 0.25, x) : '');
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.55,
    layers: [
      skyLayer(p, `${id}-sky`, [380, 160]),
      // south, below the hill: the fjord, the town's roofs and the clock tower, and the castle on its rise (right)
      {
        depth: 0.2,
        draw: (t, span) => {
          let o = `<rect x="-200" y="560" width="${span + 400}" height="200" fill="${p.water[1]}" ${line(p)}/>` + hills(p, span, 530, 18, p.far, 221);
          for (let x = 60, i = 0; x < 1500; x += 80, i++) if (Math.abs(x - 330) > 50) o += townFar(p, x, 700 + (i % 3) * 8, 0.24 + (i % 2) * 0.03, i);
          o += clockTower(p, t, 330, 706, 0.3); // the clock tower is south-east of the church: on the left, looking south
          o += `<path d="M1500 700 Q1640 560 1840 540 Q2040 540 2200 640 Q2260 690 2300 700Z" fill="${p.rock}" ${line(p)}/>` + castleFar(p, 1870, 560, 0.62);
          return o;
        },
      },
      // the hilltop: snow, birches, the fence round the churchyard, the bell tower
      {
        depth: 0.55,
        draw: (t, span) =>
          hills(p, span, 760, 14, p.snow, 222, 900) + fence(p, 120, 640, 800) + fence(p, 1440, 2200, 800) +
          // the separate bell tower: a little wooden tower with a pointed roof and the bell
          `<g ${line(p)}><path d="M1520 800 L1540 560 H1640 L1660 800Z" fill="${n ? '#4A3A48' : '#6B4A33'}"/><rect x="1550" y="560" width="80" height="80" fill="${n ? '#2A2030' : '#3E2A22'}"/>` +
          `<path d="M1570 600 q20 -30 40 0 v20 h-40Z" fill="#F2C14E"/><path d="M1520 562 L1590 440 L1660 562Z" fill="${n ? '#3E3238' : '#4E3524'}"/><path d="M1530 556 Q1590 540 1650 556" stroke="${p.snow}" stroke-width="10" fill="none"/></g>`,
      },
      { depth: 0.65, draw: (t) => staveChurch(p, t, 900, 830, 0.82) },
      // the path up to the door, lined with lanterns, where the characters stand
      {
        depth: 1,
        draw: (t, span) =>
          hills(p, span, 880, 8, p.snow, 223, 800) + `<path d="M860 880 Q840 960 760 1300 H1240 Q1000 960 960 880Z" fill="${p.snowShade}" opacity="0.7"/>` +
          lantern(t, 560, 990) + lantern(t, 1340, 990) + lantern(t, 300, 1040) + lantern(t, 1640, 1040) + snowfall(t, span, n ? 16 : 26, 0.85),
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 520, 110) + mound(p, span + 40, 1110, 500, 100) + cornerBranch(p, span + 20, -1) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Slottsbacken (the street up to the castle)
// A landing halfway up Slottsbacken, the cobbled street that winds in zigzags with steps and little bridges from
// Stortorget up the castle's rocky rise to the gate (docs/world-design.md §5). Looking up the hill: the castle at the
// top, seen from the south-east as from the garden (castleFront(), Istornet left, Stjärntornet right, the
// gatehouse towards the east), the zigzags with their stone walls, a little bridge over a cleft, the old houses
// clinging to the slope, and street lamps lit in the evening. The characters stand on the landing.
function castleHill(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const stone = n ? '#AEB4D6' : '#F1EEE6', wall = n ? '#9AA1C8' : '#DCD6C8', cobble = n ? '#8C94C0' : '#DCD4C2', street = n ? '#9AA1C8' : '#E8E2D4';
  const lamp = (t: number, x: number, y: number, s: number) =>
    (n ? softGlow(x, y - 150 * s, 120 * s, '#F6C945', 0.65) : '') +
    `<g ${line(p, 3)}><rect x="${f(x - 6 * s)}" y="${f(y - 130 * s)}" width="${f(12 * s)}" height="${f(130 * s)}" fill="#5A4A52"/><path d="M${f(x - 20 * s)} ${f(y - 130 * s)} h${f(40 * s)}" stroke="#5A4A52" stroke-width="${f(8 * s)}"/>` +
    `<rect x="${f(x - 18 * s)}" y="${f(y - 178 * s)}" width="${f(36 * s)}" height="${f(46 * s)}" rx="${f(7 * s)}" fill="${n ? '#F6C945' : '#FFF4E0'}"/><path d="M${f(x - 24 * s)} ${f(y - 178 * s)} h${f(48 * s)} l${f(-10 * s)} ${f(-16 * s)} h${f(-28 * s)}Z" fill="#5A4A52"/></g>` +
    (n ? flame(t, x, y - 140 * s, 0.22 * s, x) : '');
  // the castle up top: the same castleFront() as from the garden, smaller
  const CX = 1180, CB = 500, CS = 0.56;
  const gateX = CX + (CX - (500 - 120) + (580 - 120) - CX) * CS; // where the gatehouse ends up on screen
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.55,
    layers: [
      skyLayer(p, `${id}-sky`, [2340, 150]),
      // the castle on top of its rocky rise, and the upper zigzags of the street up to the gate
      {
        depth: 0.3,
        draw: (_t, span) => {
          let o = hills(p, span, 520, 24, p.far, 301) + pineRow(p, span, 540, 170, 0.4, 0.6, 302, (x) => x > 600 && x < 1800);
          o += `<path d="M300 1000 Q420 640 700 540 Q1000 470 1500 480 Q1820 500 1980 620 Q2160 780 2300 1000Z" fill="${p.rock}" ${line(p)}/>`;
          o += `<path d="M560 700 q80 -40 140 -20 M1700 620 q90 30 130 90 M860 820 q60 -30 120 -10" fill="none" stroke="${n ? '#7A85A8' : '#9FAEC6'}" stroke-width="5" stroke-linecap="round"/>`;
          o += `<g transform="translate(${CX} ${CB}) scale(${CS}) translate(${-CX} ${-CB})">${castleFront(p, CX - (500 - 120), 1, CB)}</g>`;
          // the zigzags: a broad cobbled ribbon with a snowy wall on its outer edge, climbing to the gate
          const zz = `M${f(gateX)} ${CB} L${f(gateX + 300)} 560 L960 630 L1560 700 L1240 760`;
          o += `<path d="${zz}" fill="none" stroke="${p.line}" stroke-width="64" stroke-linejoin="round" stroke-linecap="round"/><path d="${zz}" fill="none" stroke="${street}" stroke-width="58" stroke-linejoin="round" stroke-linecap="round"/>`;
          o += `<path d="${zz}" fill="none" stroke="${cobble}" stroke-width="40" stroke-dasharray="10 14" stroke-linejoin="round"/>`;
          // a little wooden bridge over a cleft on the middle zigzag
          o += `<g ${line(p, 2.5)}><path d="M1140 652 Q1210 630 1280 662" fill="none" stroke="#8A5A3B" stroke-width="12"/><path d="M1140 640 V618 M1175 634 V612 M1210 630 V608 M1245 636 V614 M1280 650 V628" stroke="#8A5A3B" stroke-width="5"/><path d="M1140 620 Q1210 596 1280 630" fill="none" stroke="#8A5A3B" stroke-width="6"/></g>`;
          return o;
        },
      },
      // the old houses on the slope either side of the street, and the stone walls of the lower zigzag
      {
        depth: 0.65,
        draw: (t, span) => {
          const base = 840;
          let o = townHouse(p, 140, base, 220, 360, '#C8453C') + townHouse(p, 420, base - 40, 200, 300, '#F2C14E') +
            townHouse(p, 2120, base - 30, 210, 320, '#3FB0A8') + townHouse(p, 2400, base, 230, 360, '#B9A2D8') + townHouse(p, 2660, base, 220, 330, '#96D4F4');
          o += smoke(p, t, 2400, base - 560, 0.8);
          // the stone wall behind the landing, with the steps going up between its two ends
          o += `<g ${line(p)}><rect x="560" y="${base - 90}" width="560" height="90" fill="${wall}"/><rect x="1500" y="${base - 90}" width="480" height="90" fill="${wall}"/></g>`;
          for (const [x0, x1] of [[560, 1120], [1500, 1980]]) for (let x = x0 + 10; x < x1 - 40; x += 70) o += `<rect x="${x}" y="${base - 70}" width="56" height="26" rx="6" fill="none" stroke="${stone}" stroke-width="4"/>`;
          o += `<path d="M560 ${base - 90} H1120 M1500 ${base - 90} H1980" stroke="${p.snow}" stroke-width="14" stroke-linecap="round"/>`;
          for (let k = 0; k < 7; k++) {
            const w = 380 - k * 26, y = base - k * 30;
            o += `<rect x="${f(1310 - w / 2)}" y="${y - 26}" width="${w}" height="26" fill="${k % 2 ? wall : stone}" ${line(p, 2.5)}/>`;
          }
          o += `<path d="M1120 ${base - 100} L1220 ${base - 230} M1500 ${base - 100} L1400 ${base - 230}" stroke="#5A4A52" stroke-width="7" stroke-linecap="round"/>`;
          return o + lamp(t, 1060, base - 90, 0.8) + lamp(t, 1560, base - 90, 0.8);
        },
      },
      // the landing: cobbles, where the characters stand
      {
        depth: 1,
        draw: (t, span) => {
          let o = `<rect x="-200" y="850" width="${span + 400}" height="450" fill="${street}" ${line(p)}/>`;
          for (let y = 870; y < 1300; y += 40) for (let x = -200 + ((y / 40) % 2) * 36; x < span + 200; x += 72) o += `<rect x="${x}" y="${y}" width="62" height="28" rx="11" fill="${cobble}" stroke="none"/>`;
          o += `<path d="M-200 856 H${span + 200}" stroke="${p.snow}" stroke-width="14"/>`;
          return o + lamp(t, 300, 960, 1.15) + lamp(t, 2360, 960, 1.15) + snowfall(t, span, n ? 16 : 26, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 420, 90) + mound(p, span + 40, 1110, 440, 90) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Kälkbacken (the castle's sledging slope)
// The castle's own steep little slope on the hillside behind it, straight out from Kapprummet's back door (§6). From
// the top, looking south-west down the slope: the castle at its foot seen from the north-east, exactly as castleFar()
// draws it from the hills (Stjärntornet nearest, Istornet at the far corner, glowing), the town's roofs to the left
// of it, and the fjord beyond. Sledge tracks run down the slope; at the top there is a rack of sledges, a sign and
// two torches that are lit in the evening.
function sledSlope(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const torch = (t: number, x: number, y: number) =>
    (n ? softGlow(x, y - 130, 130, '#F6C945', 0.65) : '') +
    `<g ${line(p, 3)}><path d="M${x} ${y} V${y - 120}" stroke="#6B4A33" stroke-width="12" stroke-linecap="round"/><path d="M${x - 16} ${y - 120} h32 l-6 -16 h-20Z" fill="#5A4A52"/></g>` +
    (n ? flame(t, x, y - 132, 0.45, x) : '');
  const sledge = (x: number, y: number, col: string, tilt: number) =>
    `<g transform="rotate(${tilt} ${x} ${y})" ${line(p, 3)}><rect x="${x - 70}" y="${y - 40}" width="140" height="22" rx="6" fill="${col}"/><path d="M${x - 60} ${y - 18} V${y} M${x + 50} ${y - 18} V${y}" stroke="#5A4A52" stroke-width="6"/>` +
    `<path d="M${x - 80} ${y} H${x + 70} Q${x + 100} ${y} ${x + 96} ${y - 30}" fill="none" stroke="#5A4A52" stroke-width="7"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.5,
    magicLight: n ? 1 : 0.5,
    layers: [
      skyLayer(p, `${id}-sky`, [520, 160]),
      // beyond: the fjord, the far shore, the town's roofs to the left of the castle
      {
        depth: 0.15,
        draw: (_t, span) => {
          let o = hills(p, span, 560, 20, p.far, 311) + `<rect x="-200" y="600" width="${span + 400}" height="140" fill="${p.water[1]}" ${line(p)}/>`;
          for (let x = 260, i = 0; x < 1100; x += 70, i++) o += townFar(p, x, 700 + (i % 3) * 6, 0.22 + (i % 2) * 0.03, i + 2);
          return o;
        },
      },
      // the castle at the foot of the slope, from the north-east
      { depth: 0.35, draw: () => `<path d="M1000 760 Q1200 610 1500 600 Q1820 600 2000 700 Q2080 740 2120 760Z" fill="${p.rock}" ${line(p)}/>` + castleFar(p, 1540, 640, 1.15) },
      // the slope running down to the castle: snow, sledge tracks, little pines either side
      {
        depth: 0.6,
        draw: (_t, span) => {
          let o = `<path d="M-200 700 Q300 690 700 760 Q1100 850 1500 830 Q2000 800 2500 690 Q2800 660 ${span + 200} 680 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>`;
          o += `<path d="M880 1000 Q1100 900 1380 820 M960 1010 Q1180 910 1440 826 M1700 1000 Q1600 900 1520 830" fill="none" stroke="${p.snowShade}" stroke-width="10" stroke-linecap="round"/>`;
          o += `<path d="M1180 900 q40 -26 90 -14" fill="none" stroke="${p.snowShade}" stroke-width="22" stroke-linecap="round"/>`;
          for (const [x, y, s] of [[160, 760, 0.8], [420, 780, 0.65], [2260, 760, 0.7], [2560, 730, 0.85], [2020, 800, 0.55]] as const) o += pine(p, x, y, s);
          return o;
        },
      },
      // the top of the slope, where the characters stand: the sign, the sledge rack, two torches
      {
        depth: 1,
        draw: (t, span) => {
          let o = hills(p, span, 900, 10, p.snow, 312, 700);
          o += `<path d="M700 920 Q900 960 1000 1300 M820 920 Q1020 960 1120 1300" fill="none" stroke="${p.snowShade}" stroke-width="10" stroke-linecap="round"/>`;
          // the sign: a sledge painted on a board
          o += `<g ${line(p, 3)}><path d="M2140 960 V780" stroke="#6B4A33" stroke-width="12"/><rect x="2040" y="700" width="200" height="100" rx="12" fill="#C99A6B"/>` +
            `<path d="M2080 768 h110 q20 0 16 -20 M2090 768 v-16 h90 v16" fill="none" stroke="#D9577A" stroke-width="7" stroke-linecap="round"/><path d="M2040 704 q100 -24 200 0" stroke="${p.snow}" stroke-width="12" fill="none"/></g>`;
          // the rack with the family's sledges leaning on it
          o += `<g ${line(p, 3)}><path d="M2320 960 V800 M2620 960 V800 M2300 820 H2640" stroke="#8A5A3B" stroke-width="12" stroke-linecap="round"/></g>` +
            sledge(2400, 930, '#D9577A', -70) + sledge(2480, 930, '#96D4F4', -70) + sledge(2560, 930, '#B9A2D8', -70);
          return o + torch(t, 560, 940) + torch(t, 1320, 940) + snowfall(t, span, n ? 18 : 30, 0.9);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 520, 110) + mound(p, span + 40, 1110, 480, 100) + cornerBranch(p, -20, 1) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Värdshuset (the inn)
// The warm inn by the harbour (§5), seen facing its south wall: two small-paned windows look out over Hamnen, with
// the tall trading ship and the harbour light (drawn by the same tradingShip() and harbourLight() as in Hamnen),
// the big stone fireplace with a pot over the fire on the right, the bar with barrels and a jar of cinnamon buns on
// the left, a ship model on the mantel, lanterns from the beams, and the long table (INN_TABLE) with its benches.
export const INN_TABLE = { x0: 700, x1: 1700, top: 806, z: 0.4 };
function inn(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const K = {
    wall: n ? '#6E5A70' : '#E9C9A0', plank: n ? '#5E4A62' : '#D6AE82', beam: n ? '#3E3452' : '#7A5038', wood: n ? '#6E5A70' : '#B08868', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    stone: n ? '#9AA1C8' : '#CFCBC2', stoneLine: n ? '#7A82A8' : '#B0AA9E', floor: n ? '#5E4E6A' : '#B8865E', board: n ? '#4E405A' : '#A07250', table: n ? '#7A5A5A' : '#A8744E',
  };
  const wallBot = 850, floorY = 872, W1 = [860, 1180], W2 = [1460, 1780], winTop = 260, winBot = 640;
  const T = INN_TABLE;
  const L = (w = 3) => line(p, w);
  const lantern = (x: number, y: number) =>
    (n ? softGlow(x, y + 30, 140, '#F6C945', 0.6) : '') +
    `<g ${L(2.5)}><path d="M${x} 100 V${y}" stroke="#5A4A52" stroke-width="4"/><rect x="${x - 20}" y="${y}" width="40" height="52" rx="8" fill="${n ? '#F6C945' : '#FFF4E0'}"/><path d="M${x - 24} ${y} h48 l-10 -14 h-28Z M${x - 20} ${y + 52} h40" fill="#5A4A52"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.65,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    objects: [
      {
        z: T.z,
        depth: 1 + (0.92 - 1) * T.z,
        draw: (t) => {
          const legY = 972 + (floorY - 972) * T.z;
          let o = `<g ${L()}><rect x="${T.x0}" y="${T.top}" width="${T.x1 - T.x0}" height="22" rx="6" fill="${K.table}"/>` +
            [T.x0 + 40, T.x1 - 60].map((x) => `<rect x="${x}" y="${T.top + 22}" width="20" height="${f(legY - T.top - 22)}" fill="${K.woodDark}"/>`).join('') + `</g>`;
          // on the table: mugs of cocoa, a plate of cinnamon buns, a candle in a bottle
          o += `<g ${L(2)}>` + [820, 1080, 1460, 1620].map((x, i) => `<rect x="${x - 18}" y="${T.top - 40}" width="36" height="40" rx="6" fill="${['#5FA8D6', '#D9577A', '#F2C14E', '#78C29A'][i]}"/><path d="M${x + 18} ${T.top - 30} q14 0 14 12 q0 12 -14 12" fill="none"/>`).join('') +
            `<ellipse cx="1260" cy="${T.top - 6}" rx="90" ry="14" fill="#FFFFFF"/>` + [1210, 1260, 1310].map((x) => `<circle cx="${x}" cy="${T.top - 22}" r="20" fill="#E0A93A"/><path d="M${x - 10} ${T.top - 24} q10 -12 20 0" fill="none" stroke="#B07A2E" stroke-width="3"/>`).join('') +
            `<path d="M1360 ${T.top} q-4 -50 10 -60 v-20 h12 v20 q14 10 10 60Z" fill="#4F8C7E"/><rect x="1370" y="${T.top - 112}" width="12" height="34" rx="4" fill="#FFF4E0"/></g>` +
            (n ? softGlow(1376, T.top - 124, 60, '#F6C945', 0.7) : '') + flame(t, 1376, T.top - 112, 0.2, 3);
          return o;
        },
      },
    ],
    layers: [
      // out of the windows: Hamnen, with the trading ship and the harbour light
      {
        depth: 0.8,
        draw: (t, span) => {
          let o = sky(p, `${id}-sky`, span) + (n ? stars(t, span, 400, 40) : '') + hills(p, span, 470, 16, p.far, 321);
          o += `<rect x="-200" y="490" width="${span + 400}" height="800" fill="${p.water[0]}" ${line(p)}/>`;
          for (let y = 520; y < 700; y += 40) for (let x = 700 + ((y / 40) % 2) * 100; x < 2000; x += 200) o += `<path d="M${x + 16 * Math.sin(t * 0.6 + y)} ${y} q16 -10 32 0 q16 10 32 0" fill="none" stroke="${p.water[1]}" stroke-width="4" stroke-linecap="round"/>`;
          return o + tradingShip(p, 990, 600, 0.36) + harbourLight(p, 1600, 560, 0.5) + gull(1200 + 30 * Math.sin(t * 0.3), 330, 0.8) + gull(1560, 380 + 20 * Math.sin(t * 0.4), 0.7);
        },
      },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z M${W1[0]} ${winBot} V${winTop} H${W1[1]} V${winBot}Z M${W2[0]} ${winBot} V${winTop} H${W2[1]} V${winBot}Z" fill="${K.wall}" ${L()}/>`;
          for (let x = -180; x < right; x += 90) if (!((x > W1[0] - 90 && x < W1[1]) || (x > W2[0] - 90 && x < W2[1]))) o += `<path d="M${x} 120 V${wallBot}" stroke="${K.plank}" stroke-width="5"/>`;
          o += `<rect x="-200" y="-200" width="${right + 200}" height="320" fill="${K.beam}" ${L()}/>`;
          // the windows: small panes, deep sills with a pot of flowers
          for (const [a, b] of [W1, W2]) {
            for (const x of [a, (a + b) / 2, b]) o += `<path d="M${x} ${winTop} V${winBot}" stroke="${K.woodDark}" stroke-width="12"/>`;
            for (const y of [winTop + 127, winTop + 254]) o += `<path d="M${a} ${y} H${b}" stroke="${K.woodDark}" stroke-width="9"/>`;
            o += `<rect x="${a}" y="${winTop}" width="${b - a}" height="${winBot - winTop}" fill="none" ${L()}/><rect x="${a - 24}" y="${winBot}" width="${b - a + 48}" height="22" rx="6" fill="${K.wood}" ${L()}/>`;
          }
          o += `<g ${L(2)}><path d="M1080 ${winBot} l-10 -40 h60 l-10 40Z" fill="#C8704F"/><circle cx="1090" cy="${winBot - 56}" r="14" fill="#D9577A"/><circle cx="1110" cy="${winBot - 50}" r="12" fill="#F2C14E"/></g>`;
          // the bar on the left: barrels on their sides, a jar of cinnamon buns, mugs on hooks
          o += `<g ${L()}><rect x="60" y="560" width="560" height="${floorY - 560}" fill="${K.woodDark}"/><rect x="40" y="540" width="600" height="30" rx="6" fill="${K.wood}"/></g>`;
          o += `<g ${L()}><rect x="80" y="120" width="20" height="300" fill="${K.woodDark}"/><rect x="560" y="120" width="20" height="300" fill="${K.woodDark}"/><rect x="70" y="404" width="520" height="22" fill="${K.woodDark}"/><rect x="70" y="262" width="520" height="16" fill="${K.woodDark}"/></g>`;
          for (const [x, y] of [[200, 338], [460, 338], [330, 196]] as const) o += `<g ${L()}><ellipse cx="${x}" cy="${y}" rx="80" ry="70" fill="${K.wood}"/><ellipse cx="${x}" cy="${y}" rx="40" ry="70" fill="none" stroke="${K.woodDark}" stroke-width="4"/><path d="M${x - 60} ${y - 46} v92 M${x + 60} ${y - 46} v92" stroke="#5A4A52" stroke-width="6"/><circle cx="${x}" cy="${y}" r="8" fill="${K.woodDark}"/></g>`;
          o += `<path d="M60 430 H620" stroke="${K.woodDark}" stroke-width="14"/>` + [140, 230, 320, 410, 500].map((x, i) => `<path d="M${x} 430 v14" stroke="#5A4A52" stroke-width="4"/><rect x="${x - 16}" y="444" width="32" height="38" rx="6" fill="${['#5FA8D6', '#D9577A', '#F2C14E', '#78C29A', '#B9A2D8'][i]}" ${L(2)}/>`).join('');
          o += `<g ${L(2)}><rect x="470" y="470" width="90" height="70" rx="14" fill="#E8F6FF" opacity="0.8"/></g>` + [495, 535].map((x) => `<circle cx="${x}" cy="510" r="16" fill="#E0A93A" ${L(2)}/>`).join('') + `<circle cx="515" cy="486" r="16" fill="#E0A93A" ${L(2)}/>`;
          // the big stone fireplace on the right with a pot over the fire; a ship model on the mantel
          const fx = 2260;
          o += `<g ${L()}><rect x="${fx - 300}" y="300" width="600" height="${floorY - 300}" fill="${K.stone}"/><path d="M${fx - 170} ${floorY} V620 Q${fx - 170} 520 ${fx} 520 Q${fx + 170} 520 ${fx + 170} 620 V${floorY}Z" fill="${n ? '#2A2030' : '#3E3030'}"/>` +
            `<rect x="${fx - 340}" y="440" width="680" height="34" rx="6" fill="${K.woodDark}"/></g>`;
          for (let y = 320; y < floorY - 20; y += 50) for (let x = fx - 290 + ((y / 50) % 2) * 40; x < fx + 270; x += 90) if (!(y > 500 && x > fx - 200 && x < fx + 170)) if (y < 430 || y > 480) o += `<rect x="${x}" y="${y}" width="76" height="38" rx="10" fill="none" stroke="${K.stoneLine}" stroke-width="3"/>`;
          o += `<path d="M${fx - 120} 600 Q${fx} 640 ${fx + 120} 600" fill="none" stroke="#5A4A52" stroke-width="5"/><path d="M${fx - 60} 700 Q${fx - 64} 640 ${fx} 640 Q${fx + 64} 640 ${fx + 60} 700Z" fill="#3A3440" ${L(2)}/><path d="M${fx} 600 V640" stroke="#5A4A52" stroke-width="4"/>`;
          o += flame(t, fx - 50, floorY - 20, 1.1, 1) + flame(t, fx + 10, floorY - 20, 1.4, 2) + flame(t, fx + 70, floorY - 20, 1, 3) + softGlow(fx, floorY - 100, 280, '#F6C945', n ? 0.5 : 0.25);
          // the ship model on the mantel: the trading ship in small
          o += tradingShip(p, fx, 436, 0.18);
          o += lantern(760, 160) + lantern(1320, 180) + lantern(1900, 160);
          if (n) o += softGlow(1300, 380, 560, '#F6C945', 0.2);
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) => {
          let o = boardFloor(p, span, wallBot, K.floor, K.board);
          // the benches either side of the table
          o += `<g ${line(p)}><rect x="660" y="${wallBot + 2}" width="1080" height="16" rx="5" fill="${K.woodDark}"/></g>`;
          return o;
        },
      },
      // in front: a barrel and a basket of firewood
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          `<g ${line(p, 4)}><path d="M-40 1140 Q-60 1040 -40 960 H140 Q160 1040 140 1140Z" fill="${K.wood}"/><path d="M-50 990 H150 M-56 1100 H146" stroke="#5A4A52" stroke-width="8"/></g>` +
          `<g ${line(p, 4)}><path d="M${span - 260} 1140 L${span - 280} 1020 H${span - 20} L${span - 40} 1140Z" fill="#C99A6B"/>` + [0, 1, 2].map((k) => `<rect x="${span - 270 + k * 76}" y="${990 - (k % 2) * 16}" width="70" height="34" rx="14" fill="${K.woodDark}"/>`).join('') + `</g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Storgården (the farm)
// The big red farm in Bygden where Sven has friends (§4), in winter, looking south-east: the huge red hay barn
// with its white trim on the left, the red farmhouse with smoke from the chimney on the right, cows at the barn
// door, hens by their little house, a goat on the woodpile, a sledge with milk churns, and far off on the ridge
// Väderkvarnen, the windmill (drawn by windmill(), which every view of it will use).
/** Väderkvarnen: the old post mill on the ridge, red-brown with white sails. (x, base) = its foot. */
export function windmill(p: Pal, t: number, x: number, base: number, s: number, turning = true): string {
  const n = p.night, body = n ? '#7A4A48' : '#B8574A', roof = n ? '#4E3A44' : '#6B4A33', sail = n ? '#C9CDE6' : '#FFF9EF';
  const a = turning ? t * 0.25 : 0.4;
  const hub = [0, -330];
  let sails = '';
  for (let k = 0; k < 4; k++) {
    const r = a + (k * Math.PI) / 2, c = Math.cos(r), si = Math.sin(r);
    const tip = (d: number, off: number) => `${f(hub[0] + c * d - si * off)} ${f(hub[1] + si * d + c * off)}`;
    sails += `<path d="M${tip(30, -6)} L${tip(250, -6)} L${tip(250, 44)} L${tip(70, 44)}Z" fill="${sail}"/><path d="M${tip(20, 0)} L${tip(260, 0)}" stroke="${roof}" stroke-width="10"/>` +
      `<path d="M${tip(120, -6)} L${tip(120, 44)} M${tip(190, -6)} L${tip(190, 44)}" stroke="${roof}" stroke-width="4"/>`;
  }
  return `<g transform="translate(${f(x)} ${f(base)}) scale(${s})" ${line(p, 3 / s)}>` +
    `<path d="M-60 0 L-30 -120 H30 L60 0Z" fill="${n ? '#8C97B8' : '#B7C3D6'}"/>` +
    `<rect x="-80" y="-380" width="160" height="260" rx="8" fill="${body}"/><path d="M-96 -380 Q0 -470 96 -380Z" fill="${roof}"/><path d="M-90 -384 Q0 -458 90 -384" stroke="${p.snow}" stroke-width="12" fill="none"/>` +
    `<rect x="-24" y="-250" width="48" height="60" rx="6" fill="${p.window}"/><path d="M-26 -120 V-170 Q0 -194 26 -170 V-120Z" fill="${roof}"/>` +
    sails + `<circle cx="${hub[0]}" cy="${hub[1]}" r="18" fill="${roof}"/></g>`;
}
/**
 * Storgården's big haystack, forked out in the farmyard for the cows (episode 4): it stands among the characters at
 * depth HAYSTACK.z, so whoever is further in is hidden in the hay up to the chest (jumping into it), and its top is a
 * surface to stand on (`on: "hostacken"`: the goat kid). x in design px, (x0..x1) its foot, `top` its crown.
 */
export const HAYSTACK = { x0: 840, x1: 1240, top: 640, z: 0.3 };
export function haystack(p: Pal, x0 = HAYSTACK.x0, x1 = HAYSTACK.x1, top = HAYSTACK.top, base = 972 - 102.6 * HAYSTACK.z): string {
  const n = p.night, hay = n ? '#B8A066' : '#F2D27A', shade = n ? '#9A8452' : '#E0B44A', mid = (x0 + x1) / 2, w = x1 - x0;
  const dome = `M${x0} ${f(base)} C${f(x0 + w * 0.02)} ${f(top + 120)} ${f(mid - w * 0.36)} ${top} ${mid} ${top} C${f(mid + w * 0.36)} ${top} ${f(x1 - w * 0.02)} ${f(top + 120)} ${x1} ${f(base)} Q${mid} ${f(base + 16)} ${x0} ${f(base)}Z`;
  let o = `<defs><clipPath id="hostack-${n ? 'n' : 'd'}-${x0}"><path d="${dome}"/></clipPath></defs>`;
  // a pitchfork stuck in its side, behind the hay
  o += `<g ${line(p, 3)}><path d="M${x1 - 60} ${top + 40} L${x1 + 50} ${f(top - 120)}" stroke="#2B2D5C" stroke-width="16" stroke-linecap="round"/><path d="M${x1 - 60} ${top + 40} L${x1 + 50} ${f(top - 120)}" stroke="#B08868" stroke-width="9" stroke-linecap="round"/></g>`;
  o += `<path d="${dome}" fill="${hay}"/>`;
  o += `<g clip-path="url(#hostack-${n ? 'n' : 'd'}-${x0})" stroke="none"><path d="M${f(mid + w * 0.1)} ${top} C${f(mid + w * 0.4)} ${top + 40} ${f(x1 - 10)} ${f(top + 160)} ${x1} ${f(base)} L${f(mid + w * 0.18)} ${f(base)} Q${f(mid + w * 0.3)} ${top + 140} ${f(mid + w * 0.1)} ${top}Z" fill="${shade}"/></g>`;
  // straws
  let strands = '';
  for (let i = 0; i < 18; i++) {
    const u = (i * 0.618) % 1, x = x0 + 40 + u * (w - 80), y = top + 50 + ((i * 37) % 100) / 100 * (base - top - 80);
    strands += `M${f(x)} ${f(y)} q${(i % 2 ? 1 : -1) * 14} -10 ${(i % 2 ? 1 : -1) * 30} -4 `;
  }
  o += `<path d="${strands}" fill="none" stroke="${shade}" stroke-width="4" stroke-linecap="round"/>`;
  o += `<path d="${dome}" fill="none" ${line(p, 3)}/>`;
  // a few loose wisps on top
  o += `<path d="M${mid - 40} ${top + 6} q-10 -26 4 -34 M${mid + 10} ${top + 2} q6 -24 24 -28 M${mid - 4} ${top} q-2 -20 -14 -26" fill="none" stroke="${hay}" stroke-width="7" stroke-linecap="round"/>`;
  return o;
}
function farm(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const red = n ? '#8E3F48' : '#C8453C', redDark = n ? '#6E3036' : '#A8362F', white = n ? '#C9CDE6' : '#FFFFFF', roof = n ? '#3E3238' : '#4E3A3A';
  const L = (w = 3) => line(p, w);
  const cowAt = (x: number, y: number, s: number, flip: boolean) => cow(p, x, y, s, flip);
  const hen = (x: number, y: number, col: string, flip: boolean) =>
    `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" ${L(2.5)}><path d="M-30 -10 Q-34 -50 0 -50 Q16 -70 30 -54 Q40 -44 30 -30 Q24 -4 -6 -4Z" fill="${col}"/><path d="M14 -68 q4 -10 10 -2 q4 -8 8 2Z" fill="#D9453C"/>` +
    `<path d="M34 -48 l12 4 l-12 4Z" fill="#F2C14E"/><circle cx="22" cy="-52" r="3" fill="#3A3440" stroke="none"/><path d="M-4 -4 v14 M8 -4 v14" stroke="#E0A93A" stroke-width="4"/><path d="M-30 -20 q-14 -18 -6 -34" fill="none"/></g>`;
  const goat = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})" ${L(3)}><rect x="-60" y="-80" width="110" height="54" rx="24" fill="${n ? '#B9BFDC' : '#F1EEE6'}"/><path d="M-50 -30 V0 M-26 -30 V0 M20 -30 V0 M40 -30 V0" stroke="#5A4A52" stroke-width="7"/>` +
    `<path d="M40 -76 Q60 -120 90 -104 Q104 -90 92 -70 Q80 -60 60 -66Z" fill="${n ? '#B9BFDC' : '#F1EEE6'}"/><path d="M64 -108 q-10 -30 -30 -30 M74 -110 q0 -30 -16 -40" fill="none" stroke="#8A7A6A" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M88 -70 q4 20 -6 26" fill="none" stroke="#8A7A6A" stroke-width="6"/><circle cx="78" cy="-92" r="4" fill="#3A3440" stroke="none"/><path d="M-60 -74 q-12 -10 -6 -24" fill="none"/></g>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.5,
    magicLight: n ? 1 : 0.5,
    // the haystack among the characters, and its top to stand on
    objects: [{ z: HAYSTACK.z, depth: 1, draw: () => haystack(p) }],
    surfaces: { hostacken: { x0: HAYSTACK.x0 + 140, x1: HAYSTACK.x1 - 140, y: HAYSTACK.top + 8 } },
    layers: [
      skyLayer(p, `${id}-sky`, [2400, 160]),
      // the rolling fields of Bygden, and Väderkvarnen on its ridge to the south-east
      {
        depth: 0.2,
        draw: (t, span) =>
          hills(p, span, 600, 30, p.far, 331, 700) + `<path d="M900 640 Q1200 520 1500 530 Q1800 540 2100 640Z" fill="${p.snowShade}" ${line(p)}/>` +
          windmill(p, t, 1500, 540, 0.5) + pineRow(p, span, 650, 220, 0.3, 0.45, 332, (x) => x > 900 && x < 2100),
      },
      // the fields nearer, with fences, a hay stack under snow
      {
        depth: 0.5,
        draw: (_t, span) =>
          hills(p, span, 760, 16, p.snow, 333, 800) + fence(p, 700, 1300, 790) + fence(p, 1700, 2300, 790) +
          `<g ${L()}><path d="M960 800 Q960 690 1040 680 Q1120 690 1120 800Z" fill="${n ? '#B8A066' : '#F2D27A'}"/><path d="M956 720 Q1040 650 1124 720 Q1040 700 956 720Z" fill="${p.snow}"/></g>`,
      },
      // the barn, the farmhouse and the hen house
      {
        depth: 0.75,
        draw: (t, span) => {
          const base = 860;
          // the big red hay barn with a gambrel roof, white trim and the big double doors open a crack
          let o = `<g ${L()}><path d="M80 ${base} V520 L200 380 L520 330 L840 380 L960 520 V${base}Z" fill="${red}"/><path d="M60 524 L200 376 L520 324 L840 376 L980 524" fill="none" stroke="${roof}" stroke-width="30" stroke-linejoin="round"/>` +
            `<path d="M60 524 L200 376 L520 324 L840 376 L980 524" fill="none" stroke="${p.snow}" stroke-width="12" stroke-linejoin="round"/></g>`;
          for (let x = 110; x < 940; x += 40) o += `<path d="M${x} 540 V${base}" stroke="${redDark}" stroke-width="4"/>`;
          o += `<g ${L()}><rect x="370" y="600" width="300" height="${base - 600}" fill="${redDark}"/><path d="M370 600 h300 v${base - 600} h-300Z M370 600 L520 ${base} M670 600 L520 ${base} M520 600 V${base}" fill="none" stroke="${white}" stroke-width="10"/>` +
            `<rect x="470" y="440" width="100" height="90" fill="${n ? '#3A2E3E' : '#6B4A33'}"/><path d="M470 440 h100 v90 h-100Z" fill="none" stroke="${white}" stroke-width="8"/><path d="M480 520 q40 -50 80 0" fill="${n ? '#B8A066' : '#F2D27A'}" stroke="none"/></g>`;
          o += `<path d="M80 ${base} V520 M960 520 V${base}" stroke="${white}" stroke-width="12"/>`;
          // the farmhouse: red with white corners and window frames, smoke from the chimney
          const hx = 2240;
          o += `<g ${L()}><rect x="${hx - 260}" y="560" width="520" height="${base - 560}" fill="${red}"/><path d="M${hx - 290} 566 L${hx} 380 L${hx + 290} 566Z" fill="${roof}"/><path d="M${hx - 280} 560 L${hx} 384 L${hx + 280} 560" fill="none" stroke="${p.snow}" stroke-width="14"/>` +
            `<rect x="${hx + 120}" y="400" width="44" height="90" fill="${redDark}"/></g>` + smoke(p, t, hx + 142, 380, 1);
          o += `<path d="M${hx - 260} 560 V${base} M${hx + 260} 560 V${base}" stroke="${white}" stroke-width="14"/>`;
          for (const [wx, wy] of [[hx - 170, 640], [hx + 170, 640], [hx - 170, 760], [hx + 170, 760], [hx, 470]] as const) o += `<g ${L(2.5)}><rect x="${wx - 34}" y="${wy - 40}" width="68" height="80" fill="${p.window}"/><path d="M${wx - 34} ${wy - 40} h68 v80 h-68Z M${wx} ${wy - 40} V${wy + 40} M${wx - 34} ${wy} H${wx + 34}" fill="none" stroke="${white}" stroke-width="8"/></g>`;
          o += `<g ${L()}><rect x="${hx - 40}" y="${base - 150}" width="80" height="150" fill="#3F8F9A"/><path d="M${hx - 60} ${base - 150} L${hx} ${base - 190} L${hx + 60} ${base - 150}Z" fill="${white}"/></g>`;
          // a wreath of straw on the door
          o += `<circle cx="${hx}" cy="${base - 100}" r="20" fill="none" stroke="#E0B44A" stroke-width="7"/>`;
          // the hen house on legs, with a ramp
          o += `<g ${L()}><rect x="1260" y="700" width="200" height="120" fill="${n ? '#B8A066' : '#F2C14E'}"/><path d="M1240 704 L1360 630 L1480 704Z" fill="${roof}"/><path d="M1246 700 L1360 634 L1474 700" stroke="${p.snow}" stroke-width="10" fill="none"/>` +
            `<path d="M1280 820 v40 M1440 820 v40" stroke="#6B4A33" stroke-width="10"/><rect x="1330" y="740" width="44" height="56" rx="20" fill="${n ? '#3A2E3E' : '#6B4A33'}"/><path d="M1330 796 L1250 ${base}" stroke="#8A5A3B" stroke-width="12"/></g>`;
          if (n) o += softGlow(hx, 680, 360, '#F6C945', 0.25);
          return o;
        },
      },
      // the farmyard, where the characters stand: cows by the barn, hens, the goat on the woodpile, a sledge with churns
      {
        depth: 1,
        draw: (t, span) => {
          let o = hills(p, span, 880, 8, p.snow, 334, 900);
          o += `<path d="M520 880 Q600 1000 760 1300 M2240 880 Q2160 1000 2040 1300" fill="none" stroke="${p.snowShade}" stroke-width="40" stroke-linecap="round" opacity="0.7"/>`;
          o += cowAt(260, 940, 0.9, false) + cowAt(780, 930, 0.8, true);
          o += hen(1240, 950, '#C8704F', false) + hen(1330, 966, '#FFFFFF', true) + hen(1420, 946, '#E0A93A', false);
          o += woodpile(p, 1700, 920, 1) + goat(1720, 870);
          // the sledge with milk churns
          o += `<g ${L()}><rect x="1960" y="900" width="220" height="26" rx="6" fill="#8A5A3B"/><path d="M1940 940 H2200 Q2230 940 2224 910" fill="none" stroke="#5A4A52" stroke-width="7"/><path d="M1980 926 v14 M2160 926 v14" stroke="#5A4A52" stroke-width="6"/>` +
            [2010, 2080, 2150].map((x) => `<path d="M${x - 24} 900 V840 Q${x - 24} 824 ${x - 12} 820 V806 H${x + 12} V820 Q${x + 24} 824 ${x + 24} 840 V900Z" fill="${n ? '#9AA1C8' : '#C9D0DC'}"/>`).join('') + `</g>`;
          return o + snowfall(t, span, n ? 16 : 26, 0.85);
        },
      },
      { depth: 1.3, front: true, draw: (_t, span) => mound(p, -60, 1110, 460, 100) + mound(p, span + 40, 1110, 460, 100) },
      frontSnow(p),
    ],
  };
}

// ---------------------------------------------------------------- Lekrummet (the playroom)
// The playroom in the west wing upstairs, next to Pysselrummet (§6), on the courtyard side, facing its east wall:
// two windows look across the courtyard to the east wing and Stjärntornet. The rocking horse, the dolls' house, the toy
// box with its lid open, and the wooden model of the castle itself on a low table, built like the real one
// (castleFront() in small: Istornet left, Stjärntornet right); building blocks and a spinning top on the rag rug, a
// shelf of teddies and dolls, and the door to the craft room on the right.
function playroom(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const K = {
    wall: n ? '#6A6A9A' : '#DCEFE6', panel: n ? '#5A5A86' : '#BFE0D2', trim: n ? '#4A3F5E' : '#8A5A3B', wood: n ? '#6E5A70' : '#C99A6B', woodDark: n ? '#4A3F5E' : '#8A5A3B',
    floor: n ? '#5E4E6A' : '#D6AE82', board: n ? '#4E405A' : '#C0946A', beam: n ? '#3E3452' : '#9A7558',
  };
  const wallBot = 840, floorY = 868, W = [[260, 560], [1700, 2000]] as const, winTop = 240, winBot = 620;
  const L = (w = 3) => line(p, w);
  return {
    id,
    name,
    ground: 0.9,
    width: 1.3,
    magicLight: n ? 1 : 0.6,
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    layers: [
      // out of the windows: across the courtyard to the east wing, with Stjärntornet at its north end (left)
      { depth: 0.8, draw: (t, span) => courtyardView('left', false)(p, t, span) },
      {
        depth: 0.92,
        draw: (t, span) => {
          const right = span + 200;
          let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${W.map(([a, b]) => archHole(a, b, winTop, winBot)).join(' ')}" fill="${K.wall}" ${L()}/>`;
          o += `<rect x="-200" y="${wallBot - 230}" width="${right + 200}" height="230" fill="${K.panel}" ${L()}/><path d="M-200 ${wallBot - 230} H${right}" stroke="${K.trim}" stroke-width="10"/>`;
          // painted stars along the wall under the ceiling
          for (let x = -160; x < right; x += 160) o += `<path d="M${x} 150 l8 16 l18 2 l-13 12 l4 18 l-17 -9 l-17 9 l4 -18 l-13 -12 l18 -2Z" fill="${['#F2C14E', '#D9577A', '#5FA8D6'][((x + 160) / 160) % 3]}" ${L(2)}/>`;
          o += `<rect x="-200" y="-200" width="${right + 200}" height="300" fill="${K.beam}" ${L()}/>`;
          for (const [a, b] of W) o += windowFrame(p, a, b, winTop, winBot, K.trim);
          // the shelf of teddies and dolls between the windows
          o += `<rect x="700" y="420" width="560" height="20" rx="5" fill="${K.wood}" ${L()}/>`;
          const teddy = (x: number, col: string) => `<g ${L(2.5)}><circle cx="${x - 22}" cy="346" r="12" fill="${col}"/><circle cx="${x + 22}" cy="346" r="12" fill="${col}"/><circle cx="${x}" cy="364" r="28" fill="${col}"/><ellipse cx="${x}" cy="404" rx="30" ry="20" fill="${col}"/><ellipse cx="${x}" cy="372" rx="10" ry="7" fill="#FFF4E0"/><circle cx="${x - 9}" cy="358" r="3" fill="#3A3440" stroke="none"/><circle cx="${x + 9}" cy="358" r="3" fill="#3A3440" stroke="none"/></g>`;
          const doll = (x: number, hair: string, dress: string) => `<g ${L(2.5)}><path d="M${x - 24} 420 L${x - 14} 372 H${x + 14} L${x + 24} 420Z" fill="${dress}"/><circle cx="${x}" cy="352" r="20" fill="#FDE7D6"/><path d="M${x - 20} 350 Q${x} 318 ${x + 20} 350 Q${x + 24} 380 ${x + 16} 384 Q${x + 12} 352 ${x} 342 Q${x - 12} 352 ${x - 16} 384 Q${x - 24} 380 ${x - 20} 350Z" fill="${hair}"/></g>`;
          o += teddy(770, '#C98A4A') + doll(880, '#F4EBC8', '#96D4F4') + doll(970, '#C8704F', '#B9A2D8') + teddy(1080, '#E8C9A0') + `<g ${L(2.5)}><rect x="1150" y="360" width="70" height="60" rx="8" fill="#D9577A"/><circle cx="1185" cy="390" r="16" fill="#F2C14E"/></g>`;
          // the door to Pysselrummet on the right, with a paper snowflake on it
          o += `<g ${L()}><path d="M2240 ${wallBot} V420 Q2240 340 2340 340 Q2440 340 2440 420 V${wallBot}Z" fill="${K.wood}"/><circle cx="2410" cy="620" r="10" fill="#E0B44A"/></g>` +
            `<path d="M2340 460 v80 M2305 480 l70 40 M2305 520 l70 -40" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/>`;
          // the dolls' house against the wall on the left: open at the front, little rooms
          o += `<g ${L()}><rect x="40" y="560" width="220" height="280" fill="#C8453C"/><path d="M20 566 L150 460 L280 566Z" fill="#6B4A33"/><rect x="58" y="580" width="184" height="244" fill="#FCEBC6"/>` +
            `<path d="M58 700 H242 M150 580 V824" stroke="#C8453C" stroke-width="8"/><rect x="72" y="640" width="60" height="30" rx="5" fill="#5FA8D6"/><rect x="170" y="620" width="40" height="50" rx="5" fill="#78C29A"/><rect x="74" y="760" width="56" height="40" rx="6" fill="#D9577A"/><circle cx="196" cy="780" r="18" fill="#F2C14E"/></g>`;
          if (n) o += softGlow(1000, 300, 600, '#F6C945', 0.2);
          return o;
        },
      },
      // the floor and rag rug; the castle model on its low table, the rocking horse, the toy box
      {
        depth: 1,
        draw: (t, span) => {
          let o = boardFloor(p, span, wallBot, K.floor, K.board);
          // the rag rug: stripes
          o += `<g ${L()}><rect x="560" y="900" width="1320" height="200" rx="40" fill="#F4A6B8"/></g>` + ['#96D4F4', '#F2C14E', '#78C29A', '#B9A2D8'].map((c, i) => `<rect x="580" y="${918 + i * 42}" width="1280" height="20" rx="10" fill="${c}"/>`).join('');
          // the castle model on its low table
          o += `<g ${L()}><rect x="760" y="760" width="560" height="26" rx="6" fill="${K.wood}"/><path d="M790 786 V880 M1290 786 V880" stroke="${K.woodDark}" stroke-width="14"/></g>`;
          o += `<g transform="translate(1040 760) scale(0.3) translate(-1040 -760)">${castleFront(p, 1040 - (500 - 120), 1, 760)}</g>`;
          // building blocks and a spinning top on the rug
          o += `<g ${L(2.5)}>` + [[1460, 1000, '#D9577A'], [1520, 1000, '#5FA8D6'], [1490, 950, '#F2C14E'], [700, 1040, '#78C29A']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="56" height="50" rx="6" fill="${c}"/>`).join('') +
            `<path d="M1680 1060 L1630 1010 Q1680 980 1730 1010Z" fill="#B9A2D8"/><path d="M1680 1010 v-26" stroke="#5A4A52" stroke-width="6"/></g>`;
          // the rocking horse on the left
          const rx = 380, ry = 960;
          o += `<g ${L()}><path d="M${rx - 200} ${ry} Q${rx} ${ry + 60} ${rx + 200} ${ry}" fill="none" stroke="${K.woodDark}" stroke-width="16" stroke-linecap="round"/>` +
            `<path d="M${rx - 110} ${ry + 20} L${rx - 80} ${ry - 100} M${rx + 110} ${ry + 20} L${rx + 80} ${ry - 100}" stroke="${K.woodDark}" stroke-width="12"/>` +
            `<path d="M${rx - 130} ${ry - 100} Q${rx - 140} ${ry - 180} ${rx - 40} ${ry - 180} H${rx + 70} Q${rx + 120} ${ry - 180} ${rx + 130} ${ry - 120} Q${rx + 120} ${ry - 90} ${rx + 90} ${ry - 90} H${rx - 100}Z" fill="#FFFFFF"/>` +
            `<path d="M${rx + 70} ${ry - 170} Q${rx + 90} ${ry - 280} ${rx + 160} ${ry - 280} Q${rx + 200} ${ry - 260} ${rx + 190} ${ry - 230} L${rx + 130} ${ry - 210} Q${rx + 120} ${ry - 170} ${rx + 120} ${ry - 140}Z" fill="#FFFFFF"/>` +
            `<path d="M${rx + 90} ${ry - 240} Q${rx + 70} ${ry - 200} ${rx + 60} ${ry - 170} Q${rx + 80} ${ry - 220} ${rx + 120} ${ry - 280}Z" fill="#D9577A"/><rect x="${rx - 40}" y="${ry - 196}" width="80" height="24" rx="8" fill="#5FA8D6"/>` +
            `<circle cx="${rx + 160}" cy="${ry - 256}" r="6" fill="#3A3440" stroke="none"/><path d="M${rx - 130} ${ry - 130} q-40 10 -40 60" fill="none" stroke="#D9577A" stroke-width="12" stroke-linecap="round"/></g>`;
          // the toy box on the right with its lid open: a ball, a drum and a wooden sword peeking out
          o += `<g ${L()}><path d="M1960 870 L1980 760 H2220 L2240 870Z" fill="#3F8F9A" transform="rotate(-6 2100 760)"/><rect x="1960" y="760" width="280" height="170" rx="10" fill="#5FA8D6"/>` +
            `<circle cx="2030" cy="752" r="30" fill="#D9577A"/><rect x="2080" y="716" width="70" height="44" rx="8" fill="#F2C14E"/><path d="M2180 760 L2200 680 M2186 704 h28" stroke="${K.woodDark}" stroke-width="10" stroke-linecap="round"/>` +
            `<path d="M1990 820 h220" stroke="#FFFFFF" stroke-width="8" stroke-opacity="0.7"/></g>`;
          return o;
        },
      },
      // in front: a teddy sitting on the floor, a cushion
      {
        depth: 1.3,
        front: true,
        draw: (_t, span) =>
          `<g ${line(p, 4)}><path d="M-60 1140 Q-70 1020 60 1010 Q200 1000 220 1140Z" fill="#B9A2D8"/><path d="M0 1060 q60 -20 120 0" fill="none"/></g>` +
          `<g ${line(p, 4)}><ellipse cx="${span - 120}" cy="1110" rx="70" ry="50" fill="#C98A4A"/><circle cx="${span - 120}" cy="1030" r="50" fill="#C98A4A"/><circle cx="${span - 160}" cy="990" r="18" fill="#C98A4A"/><circle cx="${span - 80}" cy="990" r="18" fill="#C98A4A"/>` +
          `<ellipse cx="${span - 120}" cy="1046" rx="18" ry="12" fill="#FFF4E0"/><circle cx="${span - 136}" cy="1022" r="5" fill="#3A3440" stroke="none"/><circle cx="${span - 104}" cy="1022" r="5" fill="#3A3440" stroke="none"/></g>`,
      },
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
  cabinPlace(DAY, 'cabin', 'Kristoffers stuga'),
  cabinPlace(NIGHT, 'cabin-night', 'Kvällsstugan'),
  forest(),
  stream(),
  bigSpruce(),
  hill(),
  castlePlace(DAY, 'slottet', 'Slottet'),
  castlePlace(NIGHT, 'slottet-night', 'Slottet på kvällen'),
  sledHill(),
  sistersRoom(DAY, 'systrarnas-rum', 'Elsas och Annas rum'),
  sistersRoom(NIGHT, 'systrarnas-rum-night', 'Elsas och Annas rum på kvällen'),
  kitchen(DAY, 'koket', 'Köket'),
  kitchen(NIGHT, 'koket-night', 'Köket på kvällen'),
  familyRoom(DAY, 'familjerummet', 'Familjerummet'),
  familyRoom(NIGHT, 'familjerummet-night', 'Familjerummet på kvällen'),
  familyRoom(DAY, 'familjerummet-jul', 'Familjerummet på julafton', 'tree'),
  familyRoom(DAY, 'familjerummet-julbord', 'Familjerummet: julbordet', 'table'),
  iceTower(DAY, 'istornet', 'Istornet'),
  iceTower(NIGHT, 'istornet-night', 'Istornet på kvällen'),
  throneRoom(DAY, 'tronsalen', 'Tronsalen'),
  throneRoom(NIGHT, 'tronsalen-night', 'Tronsalen på kvällen'),
  mainSquare(DAY, 'stortorget', 'Stortorget'),
  mainSquare(NIGHT, 'stortorget-night', 'Stortorget på kvällen'),
  harbour(DAY, 'hamnen', 'Hamnen'),
  harbour(NIGHT, 'hamnen-night', 'Hamnen på kvällen'),
  iceLake(DAY, 'issjon', 'Issjön'),
  iceLake(NIGHT, 'issjon-night', 'Issjön på kvällen'),
  castleGarden(DAY, 'slottstradgarden', 'Slottsträdgården'),
  castleGarden(NIGHT, 'slottstradgarden-night', 'Slottsträdgården på kvällen'),
  starTower(DAY, 'stjarntornet', 'Stjärntornet'),
  starTower(NIGHT, 'stjarntornet-night', 'Stjärntornet på kvällen'),
  feastHall(DAY, 'stora-salen', 'Stora salen'),
  feastHall(NIGHT, 'stora-salen-night', 'Stora salen på kvällen'),
  diningRoom(DAY, 'matsalen', 'Matsalen'),
  diningRoom(NIGHT, 'matsalen-night', 'Matsalen på kvällen'),
  courtyard(DAY, 'borggarden', 'Borggården'),
  courtyard(NIGHT, 'borggarden-night', 'Borggården på kvällen'),
  hareMeadow(DAY, 'harangen', 'Harängen'),
  hareMeadow(NIGHT, 'harangen-night', 'Harängen på kvällen'),
  frozenFallsPlace(DAY, 'frusna-forsen', 'Frusna forsen'),
  frozenFallsPlace(NIGHT, 'frusna-forsen-night', 'Frusna forsen på kvällen'),
  entranceHall(DAY, 'entrehallen', 'Entréhallen'),
  entranceHall(NIGHT, 'entrehallen-night', 'Entréhallen på kvällen'),
  library(DAY, 'biblioteket', 'Biblioteket'),
  library(NIGHT, 'biblioteket-night', 'Biblioteket på kvällen'),
  stables(DAY, 'stallet', 'Stallet'),
  stables(NIGHT, 'stallet-night', 'Stallet på kvällen'),
  bakery(DAY, 'bageriet', 'Bageriet'),
  bakery(NIGHT, 'bageriet-night', 'Bageriet på kvällen'),
  staveChurchPlace(DAY, 'stavkyrkan', 'Stavkyrkan'),
  staveChurchPlace(NIGHT, 'stavkyrkan-night', 'Stavkyrkan på kvällen'),
  castleHill(DAY, 'slottsbacken', 'Slottsbacken'),
  castleHill(NIGHT, 'slottsbacken-night', 'Slottsbacken på kvällen'),
  sledSlope(DAY, 'kalkbacken', 'Kälkbacken'),
  sledSlope(NIGHT, 'kalkbacken-night', 'Kälkbacken på kvällen'),
  inn(DAY, 'vardshuset', 'Värdshuset'),
  inn(NIGHT, 'vardshuset-night', 'Värdshuset på kvällen'),
  farm(DAY, 'storgarden', 'Storgården'),
  farm(NIGHT, 'storgarden-night', 'Storgården på kvällen'),
  playroom(DAY, 'lekrummet', 'Lekrummet'),
  playroom(NIGHT, 'lekrummet-night', 'Lekrummet på kvällen'),
  title,
];
