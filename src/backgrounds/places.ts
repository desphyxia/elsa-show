// The places of Elsas Vinterland. Every place: sky (far, still), far land, middle,
// the characters' ground (depth 1) and a little foreground framing (in front).
import type { Background } from './index';
import {
  DAY, NIGHT, aurora, bigTrunk, cabin, castleFar, castleFront, clouds, cornerBranch, cottage, f, fence, hills, line, mound, pine, pineRow,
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
          `<path d="M-200 640 Q300 520 640 600 Q980 500 1300 590 Q1620 520 2400 600 V1300 H-200Z" fill="${p.far}" ${line(p)}/>` +
          // the castle on the horizon to the south-west, above the town (docs/world-design.md §8)
          castleFar(p, 800, 566, 0.62) + cottage(p, 960, 586, 0.26) + cottage(p, 1030, 580, 0.24) + cottage(p, 1095, 584, 0.25) +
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
          // the town far below, with the castle on its rise beside it
          castleFar(p, 1400, 730, 0.56) +
          cottage(p, 1570, 736, 0.45) + cottage(p, 1650, 740, 0.4) + cottage(p, 1790, 732, 0.5) + smoke(p, t, 1810, 670, 0.5) +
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
          cottage(p, 1200, 696, 0.34) + cottage(p, 1270, 700, 0.3) + cottage(p, 1340, 694, 0.36) + smoke(p, t, 1350, 650, 0.4) +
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
function familyRoom(p: Pal, id: string, name: string): Background {
  const n = p.night;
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
    width: 1.3,
    magicLight: n ? 1 : 0.7,
    layers: [
      // west, out of the windows: the slope down to the fjord and the far shore
      {
        depth: 0.3,
        draw: (t, span) =>
          sky(p, `${id}-sky`, span) + (n ? stars(t, span, 520, 60) + aurora(t, span) : '') + sunOrMoon(p, 1840, 330) +
          hills(p, span, 520, 20, p.far, 91) +
          `<rect x="-200" y="540" width="${span + 400}" height="60" fill="${p.water[0]}" ${line(p)}/><path d="M-200 562 H${span + 200}" stroke="${p.water[1]}" stroke-width="6" stroke-dasharray="40 60"/>` +
          hills(p, span, 600, 16, p.snow, 92) + pineRow(p, span, 640, 260, 0.5, 0.7, 93),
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
          // Pappa's armchair (left) and Mamma's rocking chair with the knitting basket (right)
          o += `<g ${L()}><path d="M690 ${floorY - 20} V${floorY - 260} Q690 ${floorY - 320} 760 ${floorY - 320} H880 Q950 ${floorY - 320} 950 ${floorY - 260} V${floorY - 20}Z" fill="${F.chairPappa}"/>` +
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
          // ceiling beam and a lamp hanging from it
          o += `<rect x="-200" y="-200" width="${right + 200}" height="260" fill="${F.beam}" ${L()}/>` +
            `<path d="M560 60 V170" stroke="${F.woodDark}" stroke-width="4"/><path d="M510 220 Q560 160 610 220Z" fill="${n ? '#F6C945' : '#FFF4E0'}" ${L()}/>` +
            (n ? `<circle cx="560" cy="230" r="140" fill="#F6C945" opacity="0.18"/>` : '');
          return o;
        },
      },
      {
        depth: 1,
        draw: (_t, span) =>
          boardFloor(p, span, wallBot, F.floor, F.board) +
          `<rect x="760" y="930" width="880" height="110" rx="20" fill="${n ? '#7A6A9E' : '#FFF4E0'}" ${line(p)}/>` +
          ['#D9577A', '#F2C14E', '#3FB0A8', '#5FA8D6'].map((c, i) => `<path d="M790 ${952 + i * 22} H1610" stroke="${c}" stroke-width="10" opacity="${n ? 0.6 : 0.9}"/>`).join('') +
          (n ? `<ellipse cx="1190" cy="960" rx="520" ry="80" fill="#F6C945" opacity="0.12"/>` : ''),
      },
      // in front: the corner of the low table with the board game and two cups of cocoa
      {
        depth: 1.3,
        front: true,
        draw: () =>
          `<g ${line(p, 4)}><rect x="-120" y="990" width="420" height="40" rx="12" fill="${F.wood}"/><rect x="-80" y="1030" width="30" height="120" fill="${F.woodDark}"/><rect x="250" y="1030" width="30" height="120" fill="${F.woodDark}"/>` +
          `<rect x="-40" y="960" width="160" height="34" rx="6" fill="#FFF4E0"/>` + [0, 1, 2, 3].map((i) => `<rect x="${-30 + i * 36}" y="${966}" width="18" height="18" fill="${['#D9577A', '#3FB0A8', '#F2C14E', '#5FA8D6'][i]}" stroke="none"/>`).join('') +
          `<rect x="170" y="940" width="46" height="50" rx="10" fill="#D9577A"/><path d="M216 950 q20 0 20 16 q0 16 -20 16" fill="none"/><rect x="236" y="944" width="40" height="46" rx="10" fill="#5FA8D6"/></g>`,
      },
    ],
  };
}

// ---------------------------------------------------------------- Slottsträdgården (episode 3)
// The castle garden south of the castle (docs/world-design.md §6), looking north: the castle behind the hedges with
// Istornet on the left and Stjärntornet on the right, bare apple trees, rose arches under snow, and in the middle
// the pond, frozen in winter. Characters can stand on the ice (it lies on the ground line). A snow cover on the pond
// is a prop (`pond-snow`), so Elsa's magic can sweep it away in a scene.
export const POND = { cx: 0.7, rx: 0.46, y: 985, ry: 78 }; // centre and half-width in stage widths; y, ry in design px
function castleGarden(p: Pal, id: string, name: string): Background {
  const n = p.night;
  const G = {
    hedge: p.pine, hedgeShade: p.pineShade, bark: n ? '#6A5A66' : '#9C7A5C', arch: n ? '#8C97B8' : '#FFFFFF',
    ice: n ? '#6F8FC8' : '#BFE6F7', iceLight: n ? '#8FAEE0' : '#E8F6FF', iceDeep: n ? '#5A79B8' : '#96D4F4', rose: n ? '#9A4A78' : '#D9577A',
  };
  const L = (w = 3) => line(p, w);
  const cx = POND.cx * 1920, rx = POND.rx * 1920;
  // a bare apple tree: a short trunk, a round crown of crooked branches with snow along them
  const appleTree = (x: number, y: number, s: number) => {
    let br = '';
    const arms: [number, number, number, number][] = [[-70, -150, -110, -210], [-30, -170, -40, -250], [20, -175, 50, -255], [60, -150, 120, -200], [-90, -120, -150, -140], [90, -125, 150, -150]];
    for (const [x1, y1, x2, y2] of arms) br += `<path d="M0 -100 Q${x1} ${y1} ${x2} ${y2}" fill="none" stroke="${G.bark}" stroke-width="14" stroke-linecap="round"/><path d="M${(x1 + x2) / 2 - 12} ${(y1 + y2) / 2 - 8} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - 20} ${x2} ${y2 - 6}" fill="none" stroke="${p.snow}" stroke-width="9" stroke-linecap="round"/>`;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><g ${L(4)}><path d="M-16 0 Q-10 -60 -6 -100 H6 Q10 -60 16 0Z" fill="${G.bark}"/></g>${br}</g>`;
  };
  // a wooden rose arch with snow on top and a few winter rose hips
  const roseArch = (x: number, y: number, s: number) =>
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${L(4)}>` +
    `<path d="M-90 0 V-170 Q-90 -260 0 -260 Q90 -260 90 -170 V0" fill="none" stroke="${G.bark}" stroke-width="18"/>` +
    `<path d="M-90 0 V-170 Q-90 -260 0 -260 Q90 -260 90 -170 V0" fill="none" stroke="${p.line}" stroke-width="3"/>` +
    `<path d="M-104 -176 Q-100 -282 0 -284 Q100 -282 104 -176 Q92 -196 92 -172 Q86 -250 0 -262 Q-86 -250 -92 -172 Q-92 -196 -104 -176Z" fill="${p.snow}"/>` +
    [[-90, -120], [-84, -60], [88, -140], [90, -80], [40, -262], [-50, -258]].map(([hx, hy]) => `<circle cx="${hx}" cy="${hy}" r="9" fill="${G.rose}"/>`).join('') +
    `</g>`;
  // a clipped hedge with a white cap of snow
  const hedge = (x0: number, x1: number, y: number, h: number) =>
    `<g ${L()}><rect x="${x0}" y="${y - h}" width="${x1 - x0}" height="${h + 10}" rx="${h / 2.4}" fill="${G.hedge}"/></g>` +
    `<rect x="${x0 + h * 0.3}" y="${y - h * 0.5}" width="${x1 - x0 - h * 0.6}" height="${h * 0.4}" rx="${h * 0.2}" fill="${G.hedgeShade}"/>` +
    `<path d="M${x0 + 6} ${y - h + 18} Q${x0 + 10} ${y - h - 14} ${x0 + 50} ${y - h - 10} H${x1 - 50} Q${x1 - 10} ${y - h - 14} ${x1 - 6} ${y - h + 18} Q${(x0 + x1) / 2} ${y - h + 4} ${x0 + 6} ${y - h + 18}Z" fill="${p.snow}" ${L()}/>`;
  return {
    id,
    name,
    ground: 0.9,
    width: 1.4,
    magicLight: n ? 1 : 0.55,
    layers: [
      skyLayer(p, `${id}-sky`, [2300, 160]),
      // the wooded hillside behind the castle (north)
      { depth: 0.2, draw: (_t, span) => hills(p, span, 520, 24, p.far, 101) + pineRow(p, span, 548, 120, 0.45, 0.65, 102) },
      // the castle from the garden: the same front view as `slottet`, further off and a little to the right
      {
        depth: 0.4,
        draw: (_t, span) => {
          const k = 2.0, base = 700, ccx = 1500, s = 0.5, x0 = ccx - (500 - 120) * k;
          return (
            `<path d="M-200 ${base - 6} Q${span * 0.3} ${base - 18} ${span * 0.6} ${base - 6} Q${span * 0.85} ${base + 4} ${span + 200} ${base - 8} V1300 H-200Z" fill="${p.snow}" ${L()}/>` +
            `<g transform="translate(${ccx} ${base}) scale(${s}) translate(${-ccx} ${-base})">${castleFront(p, x0, k, base)}</g>`
          );
        },
      },
      // the garden: hedges, rose arches and apple trees
      {
        depth: 0.7,
        draw: () =>
          hedge(-120, 700, 780, 70) + hedge(980, 1500, 776, 60) + hedge(1780, 2700, 784, 70) +
          appleTree(330, 790, 1.15) + appleTree(1250, 778, 0.95) + appleTree(2380, 792, 1.2) +
          roseArch(840, 800, 0.9) + roseArch(1640, 798, 0.9) +
          (n ? [840, 1640].map((x) => `<circle cx="${x}" cy="640" r="90" fill="${p.window}" opacity="0.12"/>`).join('') : ''),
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
          // a garden bench by the pond, with snow on it
          o += `<g ${L()}><rect x="140" y="880" width="220" height="22" rx="8" fill="${G.bark}"/><rect x="160" y="902" width="14" height="50" fill="${G.bark}"/><rect x="326" y="902" width="14" height="50" fill="${G.bark}"/><rect x="140" y="830" width="220" height="20" rx="8" fill="${G.bark}"/></g>` +
            `<path d="M146 880 Q250 860 354 880Z" fill="${p.snow}" ${L(2)}/>`;
          return o + snowfall(t, span, n ? 14 : 24, n ? 0.8 : 0.9);
        },
      },
      { depth: 1.3, front: true, draw: () => mound(p, -60, 1110, 560, 120) + mound(p, 2820, 1110, 560, 110) },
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
  snowyHill(DAY, 'snowy-hill-slope', 'Snökullen: pulkabacken', true),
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
  castleGarden(DAY, 'slottstradgarden', 'Slottsträdgården'),
  castleGarden(NIGHT, 'slottstradgarden-night', 'Slottsträdgården på kvällen'),
  starTower(DAY, 'stjarntornet', 'Stjärntornet'),
  starTower(NIGHT, 'stjarntornet-night', 'Stjärntornet på kvällen'),
  title,
];
