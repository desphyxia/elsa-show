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
function snowyHill(p: Pal, id: string, name: string): Background {
  return {
    id,
    name,
    ground: 0.9,
    width: 1.25,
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
      {
        depth: 1,
        draw: (t, span) =>
          `<path d="M-200 760 Q480 680 980 740 Q1460 690 2400 750 Q2700 720 2900 760 V1300 H-200Z" fill="${p.snow}" ${line(p)}/>` +
          `<path d="M200 860 Q600 830 900 870 M1150 900 Q1450 870 1750 905 M1950 880 Q2150 860 2350 885" fill="none" stroke="${p.snowShade}" stroke-width="8" stroke-linecap="round"/>` +
          snowfall(t, span, p.night ? 20 : 36, p.night ? 0.8 : 0.9),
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
  const bed = (x0: number, x1: number, quilt: string, messy: boolean) => {
    const top = floorY - 180;
    let b = `<g ${L()}>`;
    b += `<rect x="${x0}" y="${top - 70}" width="34" height="${floorY - top + 70}" rx="14" fill="${R.wood}"/>`; // headboard
    b += `<rect x="${x1 - 30}" y="${top - 10}" width="30" height="${floorY - top + 10}" rx="12" fill="${R.wood}"/>`; // footboard
    b += `<rect x="${x0 + 20}" y="${top + 20}" width="${x1 - x0 - 40}" height="44" rx="10" fill="${R.linen}"/>`; // mattress
    b += messy
      ? `<path d="M${x0 + 120} ${top + 12} Q${x0 + 200} ${top - 30} ${x0 + 280} ${top + 6} Q${x1 - 120} ${top - 24} ${x1 - 40} ${top + 18} L${x1 - 26} ${floorY - 50} Q${(x0 + x1) / 2} ${floorY - 30} ${x0 + 150} ${floorY - 46}Z" fill="${quilt}"/>` +
        `<ellipse cx="${x0 + 96}" cy="${top - 2}" rx="56" ry="24" fill="${R.linen}" transform="rotate(-14 ${x0 + 96} ${top - 2})"/>`
      : `<path d="M${x0 + 150} ${top + 14} H${x1 - 34} L${x1 - 30} ${floorY - 44} Q${(x0 + x1) / 2 + 60} ${floorY - 34} ${x0 + 150} ${floorY - 44}Z" fill="${quilt}"/>` +
        `<path d="M${x0 + 150} ${top + 14} H${x1 - 34}" stroke="${R.linen}" stroke-width="12"/>` +
        `<ellipse cx="${x0 + 92}" cy="${top + 4}" rx="56" ry="22" fill="${R.linen}"/>`;
    b += `</g>`;
    return b;
  };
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
          o += bed(260, 860, R.elsaQuilt, false) + bed(1540, 2140, R.annaQuilt, true);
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
  sistersRoom(DAY, 'systrarnas-rum', 'Elsas och Annas rum'),
  sistersRoom(NIGHT, 'systrarnas-rum-night', 'Elsas och Annas rum på kvällen'),
  title,
];
