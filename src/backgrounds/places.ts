// The places of Elsas Vinterland. Every place: sky (far, still), far land, middle,
// the characters' ground (depth 1) and a little foreground framing (in front).
import type { Background } from './index';
import { BASE, adventStar, candlestick, christmasTable, christmasTree, moraClock, plateShelf, presents, strawGoat } from './christmas';
import {
  DAY, NIGHT, aurora, bigTrunk, cabin, castleFar, castleFront, clouds, cornerBranch, f, fence, hills, line, mound, pine, pineRow,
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
          `<path d="M-200 640 Q300 520 640 600 Q980 500 1300 590 Q1620 520 2400 600 V1300 H-200Z" fill="${p.far}" ${line(p)}/>` +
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
const archHole = (a: number, b: number, top: number, bot: number) => { const r = (b - a) / 2; return `M${a} ${bot} V${top + r} A${r} ${r} 0 0 1 ${b} ${top + r} V${bot}Z`; };
function windowFrame(p: Pal, a: number, b: number, top: number, bot: number, wood: string): string {
  const r = (b - a) / 2;
  return `<path d="${archHole(a, b, top, bot)} M${(a + b) / 2} ${top} V${bot} M${a} ${top + r + (bot - top - r) * 0.45} H${b}" fill="none" stroke="${wood}" stroke-width="12" stroke-linejoin="round"/><path d="${archHole(a, b, top, bot)}" fill="none" ${line(p)}/>` +
    `<rect x="${a - 24}" y="${bot}" width="${b - a + 48}" height="18" rx="6" fill="${wood}" ${line(p)}/>`;
}
function boardFloor(p: Pal, span: number, top: number, fill: string, board: string): string {
  let o = `<rect x="-200" y="${top}" width="${span + 400}" height="${1300 - top}" fill="${fill}" ${line(p)}/>`;
  for (let y = top + 34; y < 1300; y += 40 + (y - top) * 0.12) o += `<path d="M-200 ${f(y)} H${span + 200}" stroke="${board}" stroke-width="4"/>`;
  return o;
}
/** A slowly swaying flame (no flicker): style guide §12. */
function flame(t: number, x: number, y: number, s: number, seed: number): string {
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
function townHouse(p: Pal, x: number, base: number, w: number, h: number, col: string, o: { roof?: string; door?: string; sign?: string; signCol?: string; awning?: string } = {}): string {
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
const TOWN_COLS = ['#F2C14E', '#3FB0A8', '#C8453C', '#96D4F4', '#B9A2D8', '#EE9B3A', '#9ED6B6'];
function townFar(p: Pal, x: number, base: number, s: number, i: number): string {
  return `<g transform="translate(${f(x)} ${f(base)}) scale(${s}) translate(${f(-x)} ${f(-base)})">${townHouse(p, x, base, 220, 300, TOWN_COLS[i % TOWN_COLS.length])}</g>`;
}
/** The clock tower on Stortorget: stone, a clock face, a copper spire with a weather vane. */
function clockTower(p: Pal, t: number, x: number, base: number, s: number): string {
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
const gull = (x: number, y: number, s: number) => `<path d="M${f(x - 26 * s)} ${f(y)} q${f(13 * s)} ${f(-14 * s)} ${f(26 * s)} 0 q${f(13 * s)} ${f(-14 * s)} ${f(26 * s)} 0" fill="none" stroke="#5A5E8C" stroke-width="${f(4 * s)}" stroke-linecap="round"/>`;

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
          o += `<g ${line(p)}><path d="M640 640 L660 470 L720 470 L740 640Z" fill="#FFFFFF"/><path d="M646 590 L734 590 L728 548 L652 548Z M656 512 L724 512 L721 488 L659 488Z" fill="#C8453C" stroke="none"/><path d="M640 640 L660 470 L720 470 L740 640Z" fill="none"/>` +
            `<rect x="664" y="432" width="52" height="40" rx="6" fill="#F6C945"/><path d="M656 432 L690 398 L724 432Z" fill="#C8453C"/></g>` +
            (n ? `<circle cx="690" cy="452" r="90" fill="#F6C945" opacity="0.3"/>` : '');
          // the tall trading ship
          const sx = 1120, sy = 720;
          o += `<g ${line(p)}><path d="M${sx - 300} ${sy - 60} H${sx + 320} Q${sx + 280} ${sy + 30} ${sx + 200} ${sy + 40} H${sx - 220} Q${sx - 290} ${sy + 20} ${sx - 300} ${sy - 60}Z" fill="#8A5A3B"/>` +
            `<path d="M${sx - 290} ${sy - 40} H${sx + 310}" stroke="#F2C14E" stroke-width="10"/>` +
            [sx - 120, sx + 120].map((mx, k) => `<path d="M${mx} ${sy - 60} V${sy - 470 + k * 40}" stroke="#6B4A33" stroke-width="12"/>` +
              `<path d="M${mx - 110} ${sy - 400 + k * 40} Q${mx} ${sy - 380 + k * 40} ${mx + 110} ${sy - 400 + k * 40} L${mx + 100} ${sy - 250 + k * 20} Q${mx} ${sy - 230 + k * 20} ${mx - 100} ${sy - 250 + k * 20}Z" fill="#FFF9EF"/>` +
              `<path d="M${mx - 90} ${sy - 230 + k * 20} Q${mx} ${sy - 210 + k * 20} ${mx + 90} ${sy - 230 + k * 20} L${mx + 80} ${sy - 110} Q${mx} ${sy - 94} ${mx - 80} ${sy - 110}Z" fill="#FFF9EF"/>`).join('') +
            `<path d="M${sx + 120} ${sy - 430} l60 22 l-60 22Z" fill="#D9577A"/>` +
            [sx - 200, sx - 80, sx + 40, sx + 160].map((wx) => `<circle cx="${wx}" cy="${sy - 10}" r="12" fill="${p.window}"/>`).join('') + `</g>`;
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
          const warehouse = (x: number, w: number, h: number, col: string) =>
            `<g ${line(p)}><rect x="${x - w / 2}" y="${base - h}" width="${w}" height="${h}" fill="${col}"/>` +
            `<path d="M${x - w / 2 - 14} ${base - h} L${x} ${base - h - w * 0.5} L${x + w / 2 + 14} ${base - h}Z" fill="${col}"/><path d="M${x - w / 2 - 14} ${base - h} L${x} ${base - h - w * 0.5} L${x + w / 2 + 14} ${base - h}" fill="none" stroke="${p.snow}" stroke-width="8"/>` +
            `<rect x="${x - 34}" y="${base - h + 40}" width="68" height="80" fill="#8A5A3B"/><rect x="${x - 34}" y="${base - h + 160}" width="68" height="80" fill="#8A5A3B"/>` +
            `<path d="M${x} ${base - h - w * 0.3} v-30 h90 v60" fill="none" stroke="#5A4A52" stroke-width="6"/><rect x="${x + 76}" y="${base - h - 6}" width="28" height="24" fill="#C99A6B"/>` +
            `<rect x="${x - 50}" y="${base - 120}" width="100" height="120" fill="${p.night ? '#4A3F5E' : '#6B4A33'}"/>` + `</g>`;
          let o = warehouse(-40, 260, 520, '#C8453C') + warehouse(260, 240, 470, '#F2C14E');
          // the fish market: stalls under an awning, a sign with a fish
          o += `<g ${line(p)}><rect x="${span - 760}" y="${base - 90}" width="460" height="90" fill="#C99A6B"/>` +
            `<path d="M${span - 780} ${base - 260} H${span - 280} L${span - 300} ${base - 200} H${span - 760}Z" fill="#5FA8D6"/>` +
            [0, 1, 2, 3, 4].map((k) => `<path d="M${span - 740 + k * 100} ${base - 260} l-6 60" stroke="#FFFFFF" stroke-width="14" stroke-opacity="0.85"/>`).join('') +
            `<path d="M${span - 760} ${base - 200} V${base - 90} M${span - 300} ${base - 200} V${base - 90}" stroke="#8A5A3B" stroke-width="10"/>` +
            [0, 1, 2, 3].map((k) => `<path d="M${span - 700 + k * 100} ${base - 110} q30 -20 60 0 q-30 20 -60 0 l-16 -10 v20Z" fill="#9AA3B8"/>`).join('') + `</g>`;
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
function peaks(p: Pal, base: number, list: [number, number, number][]): string {
  return list.map(([x, h, w]) =>
    `<path d="M${x - w / 2} ${base} L${x} ${base - h} L${x + w / 2} ${base}Z" fill="${p.far}" ${line(p)}/>` +
    `<path d="M${f(x - w * 0.14)} ${f(base - h * 0.72)} L${x} ${base - h} L${f(x + w * 0.14)} ${f(base - h * 0.72)} Q${x} ${f(base - h * 0.64)} ${f(x - w * 0.14)} ${f(base - h * 0.72)}Z" fill="${p.snow}" ${line(p, 2)}/>`).join('');
}
/** Frusna forsen: the waterfall that freezes into an organ of icicles. Drawn by this one function wherever it shows. */
function frozenFalls(p: Pal, x: number, base: number, s: number): string {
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
  title,
];
