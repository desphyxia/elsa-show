// Rooms inside the castle (episode 2). Same layer rules as the outdoor places: the view out of the
// windows is far (still), the back wall sits just behind the characters, the floor is their ground,
// and furniture they sit "in" (bed quilts, the Christmas table) is drawn in front of them, so a
// standing character reads as sitting up in bed or at the table.
// Style guide §10: calm, light outlines (3 px), large shapes, the bottom 40 % kept quiet.
import type { Background, Layer } from './index';
import { NIGHT, f, hills, pine, snowfall, stars, type Pal } from './kit';

// ---------------------------------------------------------------- colour helpers
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mix colour c toward tint by a (0 = c, 1 = tint). Used to dim a room for dawn or night. */
export function mix(c: string, tint: string, a: number): string {
  if (a <= 0) return c;
  const x = hex(c);
  const y = hex(tint);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * a).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Interior colours; `dim` darkens everything toward a blue night tint. */
interface RoomPal {
  line: string;
  wall: string;
  wallB: string;
  panel: string;
  beam: string;
  floor: string;
  floorLine: string;
  frame: string;
  wood: string;
  woodDark: string;
  snow: string;
  rasp: string;
  yellow: string;
  teal: string;
  red: string;
  ice: string;
  iceDeep: string;
  cream: string;
  green: string;
  greenShade: string;
  glow: string;
}

const BASE: RoomPal = {
  line: '#8FA8CF',
  wall: '#FBEBD3',
  wallB: '#DDEFFA',
  panel: '#CFE6DE',
  beam: '#C99A6B',
  floor: '#E8C49A',
  floorLine: '#D2A77A',
  frame: '#FFF9EF',
  wood: '#D9A877',
  woodDark: '#A9754C',
  snow: '#FFFFFF',
  rasp: '#D9577A',
  yellow: '#F2C14E',
  teal: '#3FB0A8',
  red: '#C8453C',
  ice: '#CFEFFC',
  iceDeep: '#96D4F4',
  cream: '#F7E7C4',
  green: '#7FBF98',
  greenShade: '#64A883',
  glow: '#F6C945',
};

function dimmed(a: number): RoomPal {
  const tint = '#2E3A6E';
  const out = { ...BASE };
  for (const k of Object.keys(out) as (keyof RoomPal)[]) if (k !== 'glow') out[k] = mix(BASE[k], tint, k === 'line' ? a * 0.4 : a);
  return out;
}

const ln = (c: RoomPal, w = 3) => `stroke="${c.line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const rect = (c: RoomPal, x: number, y: number, w: number, h: number, fill: string, rx = 8, sw = 3) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${sw ? ln(c, sw) : ''}/>`;

/** A clip that is everything except the given window rectangles (so the far view shows through). */
function wallClip(id: string, span: number, holes: [number, number, number, number][]): string {
  const big = `M-300 -300 H${f(span + 300)} V1400 H-300Z`;
  const hs = holes.map(([x, y, w, h]) => `M${f(x)} ${f(y)} h${f(w)} v${f(h)} h${f(-w)}Z`).join(' ');
  return `<defs><clipPath id="${id}"><path d="${big} ${hs}" clip-rule="evenodd"/></clipPath></defs>`;
}

/** Window frame, mullions and sill around a glass rectangle (the glass itself is the far layer). */
function windowFrame(c: RoomPal, x: number, y: number, w: number, h: number): string {
  return (
    `<g ${ln(c)}>` +
    `<rect x="${f(x - 18)}" y="${f(y - 18)}" width="${f(w + 36)}" height="${f(h + 36)}" rx="14" fill="none" stroke="${c.frame}" stroke-width="22"/>` +
    `<rect x="${f(x - 29)}" y="${f(y - 29)}" width="${f(w + 58)}" height="${f(h + 58)}" rx="18" fill="none"/>` +
    `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="6" fill="none"/>` +
    `<path d="M${f(x + w / 2)} ${f(y)} V${f(y + h)} M${f(x)} ${f(y + h * 0.45)} H${f(x + w)}" stroke="${c.frame}" stroke-width="14"/>` +
    `<path d="M${f(x - 50)} ${f(y + h + 22)} H${f(x + w + 50)} Q${f(x + w + 60)} ${f(y + h + 40)} ${f(x + w + 44)} ${f(y + h + 50)} H${f(x - 44)} Q${f(x - 60)} ${f(y + h + 40)} ${f(x - 50)} ${f(y + h + 22)}Z" fill="${c.frame}"/>` +
    `</g>`
  );
}

/** A soft round glow (radial gradient), for lamps, candles and the fire. */
let glowN = 0;
function softGlow(x: number, y: number, r: number, col: string, o: number): string {
  const id = `glow${glowN++ % 1000}`;
  return (
    `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"/>`
  );
}

/** A short scalloped valance over the sisters' window: Elsa's half frost blue, Anna's half warm yellow. */
function valance(c: RoomPal, x: number, y: number, w: number): string {
  const half = (x0: number, col: string) => {
    let d = `M${x0} ${y - 40} H${x0 + w / 2 + 30} V${y + 20}`;
    for (let i = 0; i < 4; i++) d += ` q${-(w / 2 + 30) / 8} 26 ${-(w / 2 + 30) / 4} 0`;
    return `<path d="${d} Z" fill="${col}" ${ln(c)}/>`;
  };
  return half(x - 30, c.ice) + half(x + w / 2, mix(c.yellow, c.frame, 0.4)) + flake(x + w / 4 - 10, y - 12, 12, c.frame, 3) + `<circle cx="${x + (3 * w) / 4 + 10}" cy="${y - 12}" r="8" fill="${c.rasp}"/>`;
}

/** A soft six-armed snowflake (decoration, frost). */
function flake(x: number, y: number, r: number, stroke: string, w = 3): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const ex = x + Math.cos(a) * r;
    const ey = y + Math.sin(a) * r;
    d += `M${f(x)} ${f(y)} L${f(ex)} ${f(ey)} `;
    const bx = x + Math.cos(a) * r * 0.6;
    const by = y + Math.sin(a) * r * 0.6;
    for (const s of [-1, 1]) d += `M${f(bx)} ${f(by)} L${f(bx + Math.cos(a + s * 0.7) * r * 0.3)} ${f(by + Math.sin(a + s * 0.7) * r * 0.3)} `;
  }
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
}

/** Folk-painted border under the ceiling: small tulips and dots in a calm row. */
function folkBorder(c: RoomPal, span: number, y: number): string {
  let out = `<path d="M-300 ${y} H${f(span + 300)} M-300 ${y + 46} H${f(span + 300)}" stroke="${c.rasp}" stroke-width="4" opacity="0.6"/>`;
  for (let x = -200; x < span + 200; x += 120) {
    out +=
      `<path d="M${x} ${y + 34} q-10 -12 -2 -22 q6 6 2 10 q6 -14 12 -2 q-4 4 -2 10 q8 -10 0 -18" fill="none" stroke="${c.teal}" stroke-width="3" opacity="0.55"/>` +
      `<circle cx="${x + 60}" cy="${y + 23}" r="5" fill="${c.yellow}" opacity="0.7"/>`;
  }
  return out;
}

/** Ceiling beam along the top of a room. */
const beam = (c: RoomPal, span: number) => `<rect x="-300" y="-300" width="${f(span + 600)}" height="${300 + 62}" fill="${c.beam}" ${ln(c)}/>`;

/** Floor planks from y0 down, with a few quiet plank lines. */
function floor(c: RoomPal, span: number, y0: number): string {
  let out = `<rect x="-300" y="${y0}" width="${f(span + 600)}" height="${1400 - y0}" fill="${c.floor}" ${ln(c)}/>`;
  for (const y of [y0 + 70, y0 + 170, y0 + 300]) out += `<path d="M-300 ${y} H${f(span + 300)}" stroke="${c.floorLine}" stroke-width="3"/>`;
  return out;
}

/** An oval rag rug (trasmatta) in soft stripes. */
function ragRug(c: RoomPal, x: number, y: number, w: number, h: number, cols: string[]): string {
  let out = `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w / 2)}" ry="${f(h / 2)}" fill="${cols[0]}" ${ln(c)}/>`;
  cols.slice(1).forEach((col, i) => {
    const k = 1 - (i + 1) / cols.length;
    out += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f((w / 2) * k)}" ry="${f((h / 2) * k)}" fill="${col}" stroke="none"/>`;
  });
  return out;
}

// ---------------------------------------------------------------- the view outside
interface Sky {
  top: string;
  mid: string;
  low: string;
}
const DAWN: Sky = { top: '#33407E', mid: '#6E6FAF', low: '#F0B4B0' };
const NIGHT_SKY: Sky = { top: NIGHT.sky[0], mid: NIGHT.sky[1], low: NIGHT.sky[2] };

/** Snowy land with a few warm windows, seen far off through a window. */
function outside(id: string, sky: Sky, moon: [number, number] | null): Layer {
  const p: Pal = { ...NIGHT };
  return {
    depth: 0.15,
    draw: (t, span) =>
      `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="0" y2="600"><stop offset="0" stop-color="${sky.top}"/><stop offset="0.55" stop-color="${sky.mid}"/><stop offset="1" stop-color="${sky.low}"/></linearGradient></defs>` +
      `<rect x="-300" y="-300" width="${f(span + 600)}" height="1700" fill="url(#${id})"/>` +
      stars(t, span, 420, 60) +
      (moon ? `<circle cx="${moon[0]}" cy="${moon[1]}" r="38" fill="#FFF3C8"/><circle cx="${moon[0] + 16}" cy="${moon[1] - 10}" r="34" fill="${sky.top}"/>` : '') +
      hills(p, span, 560, 30, '#7F8FC4', 61) +
      pine(p, 300, 600, 0.6) + pine(p, 1260, 590, 0.7) + pine(p, 1700, 600, 0.55) + pine(p, 2600, 595, 0.65) +
      hills(p, span, 640, 18, p.snow, 62, 700) +
      snowfall(t, span, 40, 0.9, 0.8, 63),
  };
}

// ---------------------------------------------------------------- Elsas och Annas rum
/** Where the beds stand (stage x, screen widths): Elsa's on the left, Anna's on the right. */
export const SISTERS_BEDS = { elsa: 0.19, anna: 0.81 };
/** Top of the nightstand by Anna's bed (stage x, y in 1080 px), for the snow globe. */
export const NIGHTSTAND = { x: 0.612, y: 812 };
const QUILT_TOP = 724;

/** A box bed (skåpsäng) facing us: the alcove, its canopy and the pillow (behind the sleeper). */
function bedBack(c: RoomPal, x: number, side: 'elsa' | 'anna'): string {
  const w = 540;
  const L = x - w / 2;
  const elsa = side === 'elsa';
  const wood = elsa ? mix(c.ice, c.iceDeep, 0.25) : c.wood;
  const woodDark = elsa ? c.iceDeep : c.woodDark;
  const inner = elsa ? mix(c.wallB, '#2E3A6E', 0.12) : mix(c.cream, c.woodDark, 0.18);
  const curtain = elsa ? c.ice : mix(c.rasp, c.frame, 0.35);
  let deco = '';
  if (elsa) for (const dx of [-170, 0, 170]) deco += flake(x + dx, 250, 22, c.frame, 4);
  else [c.yellow, c.teal, c.rasp, c.yellow].forEach((col, i) => (deco += `<circle cx="${x - 170 + i * 113}" cy="250" r="12" fill="${col}" ${ln(c, 2)}/>`));
  // curtains gathered at both sides of the alcove opening
  const curtains =
    `<path d="M${L + 30} 300 Q${L + 90} 420 ${L + 52} 560 Q${L + 80} 700 ${L + 40} 990 L${L + 30} 990Z" fill="${curtain}" ${ln(c)}/>` +
    `<path d="M${L + w - 30} 300 Q${L + w - 90} 420 ${L + w - 52} 560 Q${L + w - 80} 700 ${L + w - 40} 990 L${L + w - 30} 990Z" fill="${curtain}" ${ln(c)}/>` +
    (elsa
      ? flake(L + 52, 430, 14, c.frame, 3) + flake(L + 60, 700, 12, c.frame, 3) + flake(L + w - 52, 520, 14, c.frame, 3) + flake(L + w - 56, 820, 12, c.frame, 3)
      : `<path d="M${L + 40} 470 Q${L + 64} 480 ${L + 52} 500 M${L + w - 40} 610 Q${L + w - 64} 620 ${L + w - 52} 640" stroke="${c.yellow}" stroke-width="6" fill="none"/>`);
  // the pillow sits behind the sleeper's shoulders; Anna's is askew (her bed is never made)
  const pillow = elsa
    ? `<path d="M${x - 170} 650 Q${x - 180} 560 ${x - 120} 556 Q${x} 540 ${x + 120} 556 Q${x + 180} 560 ${x + 170} 650 Q${x} 664 ${x - 170} 650Z" fill="${c.frame}" ${ln(c)}/>`
    : `<g transform="rotate(-9 ${x} 610)"><path d="M${x - 170} 660 Q${x - 180} 570 ${x - 120} 566 Q${x} 550 ${x + 120} 566 Q${x + 180} 570 ${x + 170} 660 Q${x} 674 ${x - 170} 660Z" fill="${mix(c.yellow, c.frame, 0.55)}" ${ln(c)}/>` +
      `<path d="M${x - 110} 580 Q${x - 60} 600 ${x - 20} 584 M${x + 30} 600 Q${x + 80} 616 ${x + 120} 596" stroke="${c.rasp}" stroke-width="5" fill="none" opacity="0.6"/></g>`;
  return (
    `<g ${ln(c)}>` +
    `<path d="M${L} 990 V250 Q${L} 180 ${L + 70} 172 Q${x} 140 ${L + w - 70} 172 Q${L + w} 180 ${L + w} 250 V990Z" fill="${wood}"/>` +
    `<path d="M${L + 34} 990 V300 Q${x} 262 ${L + w - 34} 300 V990Z" fill="${inner}"/>` +
    `<path d="M${L - 16} 214 Q${x} 150 ${L + w + 16} 214" fill="none" stroke="${woodDark}" stroke-width="10"/>` +
    deco +
    pillow +
    curtains +
    `</g>`
  );
}

/** The bed's front board and quilt, drawn in front of the sleeper (covers them from the chest down). */
function bedFront(c: RoomPal, x: number, side: 'elsa' | 'anna'): string {
  const w = 540;
  const L = x - w / 2;
  const elsa = side === 'elsa';
  const board = elsa ? mix(c.ice, c.iceDeep, 0.25) : c.wood;
  const quilt = elsa ? c.iceDeep : c.rasp;
  const quiltLight = elsa ? c.ice : mix(c.rasp, c.frame, 0.4);
  const q = QUILT_TOP;
  // Elsa's quilt is smooth and tidy; Anna's is a rumpled heap with a sock peeking out
  const top = elsa
    ? `M${L + 26} ${q + 26} Q${L + 40} ${q} ${L + 120} ${q + 4} Q${x} ${q - 8} ${L + w - 120} ${q + 4} Q${L + w - 40} ${q} ${L + w - 26} ${q + 26}`
    : `M${L + 26} ${q + 20} Q${L + 60} ${q - 26} ${L + 150} ${q - 6} Q${L + 200} ${q - 30} ${x + 10} ${q + 4} Q${x + 90} ${q - 34} ${L + w - 110} ${q - 4} Q${L + w - 40} ${q - 16} ${L + w - 26} ${q + 22}`;
  const pattern = elsa
    ? flake(x - 130, q + 110, 20, c.frame, 4) + flake(x + 10, q + 140, 20, c.frame, 4) + flake(x + 150, q + 100, 20, c.frame, 4)
    : `<path d="M${L + 40} ${q + 80} H${L + w - 40} M${L + 40} ${q + 150} H${L + w - 40}" stroke="${c.yellow}" stroke-width="10" opacity="0.8"/>` +
      `<path d="M${L + 40} ${q + 115} H${L + w - 40}" stroke="${c.teal}" stroke-width="8" opacity="0.8"/>`;
  const sock = elsa
    ? ''
    : `<path d="M${L + w - 70} ${q + 200} q30 10 34 50 q4 28 -24 24 q-26 -4 -20 -30 q4 -26 10 -44Z" fill="${c.yellow}" ${ln(c)}/>` +
      `<path d="M${L + w - 70} ${q + 214} q22 6 30 4" stroke="${c.rasp}" stroke-width="6" fill="none"/>`;
  return (
    `<g ${ln(c)}>` +
    `<path d="${top} V${q + 236} H${L + 26}Z" fill="${quilt}"/>` +
    `<path d="${top}" fill="none" stroke="${quiltLight}" stroke-width="10" opacity="0.8" transform="translate(0 12)"/>` +
    pattern +
    sock +
    `<rect x="${L - 6}" y="${q + 220}" width="${w + 12}" height="${990 - q - 220 + 18}" rx="12" fill="${board}"/>` +
    `<path d="M${L + 30} ${q + 262} H${L + w - 30}" stroke="${elsa ? c.frame : c.woodDark}" stroke-width="6" opacity="0.7"/>` +
    `<rect x="${L - 16}" y="${q - 20}" width="34" height="${990 - q + 38}" rx="10" fill="${board}"/>` +
    `<rect x="${L + w - 18}" y="${q - 20}" width="34" height="${990 - q + 38}" rx="10" fill="${board}"/>` +
    `</g>`
  );
}

function sistersRoom(mode: 'morning' | 'night'): Background {
  const c = mode === 'night' ? dimmed(0.42) : dimmed(0.28);
  const id = mode === 'night' ? 'systrarnas-rum-natt' : 'systrarnas-rum';
  const win: [number, number, number, number] = [812, 236, 296, 380];
  const [wx, wy, ww, wh] = win;
  const bx = { elsa: SISTERS_BEDS.elsa * 1920, anna: SISTERS_BEDS.anna * 1920 };
  return {
    id,
    name: mode === 'night' ? 'Elsas och Annas rum på natten' : 'Elsas och Annas rum',
    ground: 0.9,
    width: 1,
    magicLight: mode === 'night' ? 1 : 0.85,
    layers: [
      outside(`${id}-sky`, mode === 'night' ? NIGHT_SKY : DAWN, mode === 'night' ? [1040, 300] : null),
      {
        depth: 0.9,
        draw: (_t, span) =>
          wallClip(`${id}-wall`, span, [win]) +
          `<g clip-path="url(#${id}-wall)">` +
          // Elsa's half is calm blue, Anna's half warm; they meet under the window
          `<rect x="-300" y="-300" width="${f(wx + ww / 2 + 300)}" height="1700" fill="${c.wallB}"/>` +
          `<rect x="${f(wx + ww / 2)}" y="-300" width="${f(span + 300)}" height="1700" fill="${c.wall}"/>` +
          `<rect x="-300" y="690" width="${f(span + 600)}" height="200" fill="${c.panel}" ${ln(c)}/>` +
          beam(c, span) +
          folkBorder(c, span, 84) +
          '</g>' +
          // Elsa's side: frost-flower curtain, a framed snowflake, the little door to the ice-tower stair
          `<path d="M662 874 V640 Q662 540 718 540 Q774 540 774 640 V874Z" fill="${c.iceDeep}" ${ln(c)}/>` +
          `<path d="M676 874 V648 Q676 560 718 560 Q760 560 760 648 V874" fill="none" stroke="${c.ice}" stroke-width="5"/>` +
          flake(718, 650, 24, c.frame, 5) +
          `<circle cx="752" cy="760" r="8" fill="${c.yellow}" ${ln(c, 2)}/>` +
          // Anna's side: striped curtain, two maps pinned up, bunting
          `<g ${ln(c)}><g transform="rotate(-4 1200 400)"><rect x="1150" y="330" width="120" height="96" rx="6" fill="${c.cream}"/>` +
          `<path d="M1168 400 q20 -40 44 -20 q16 14 34 -18 M1178 350 q14 10 28 0" stroke="${c.teal}" stroke-width="5" fill="none"/><circle cx="1240" cy="360" r="7" fill="${c.rasp}"/></g>` +
          `<g transform="rotate(5 1210 520)"><rect x="1158" y="460" width="104" height="80" rx="6" fill="${mix(c.cream, c.teal, 0.15)}"/>` +
          `<path d="M1172 520 q30 -30 60 -6 M1196 476 l10 10 l10 -10" stroke="${c.woodDark}" stroke-width="4" fill="none"/></g></g>` +
          '',
      },
      {
        depth: 1,
        draw: (_t, span) =>
          floor(c, span, 870) +
          ragRug(c, 960, 1010, 760, 110, [mix(c.teal, c.frame, 0.45), mix(c.rasp, c.frame, 0.5), mix(c.yellow, c.frame, 0.45), c.frame]) +
          (mode === 'night'
            ? // moonlight from the window, a soft pale patch on the floor
              `<path d="M${wx} ${wy + wh + 40} L${wx + ww} ${wy + wh + 40} L${wx + ww + 200} 1080 L${wx - 140} 1080Z" fill="#DCE6FF" opacity="0.12"/>`
            : '') +
          // the nightstand by Anna's bed (the snow globe stands on it)
          `<g ${ln(c)}><rect x="${NIGHTSTAND.x * 1920 - 62}" y="${NIGHTSTAND.y}" width="124" height="${990 - NIGHTSTAND.y}" rx="10" fill="${c.wood}"/>` +
          `<rect x="${NIGHTSTAND.x * 1920 - 74}" y="${NIGHTSTAND.y - 10}" width="148" height="22" rx="8" fill="${c.woodDark}"/>` +
          `<rect x="${NIGHTSTAND.x * 1920 - 44}" y="${NIGHTSTAND.y + 44}" width="88" height="54" rx="8" fill="none"/><circle cx="${NIGHTSTAND.x * 1920}" cy="${NIGHTSTAND.y + 71}" r="6" fill="${c.yellow}"/></g>` +
          bedBack(c, bx.elsa, 'elsa') +
          bedBack(c, bx.anna, 'anna'),
      },
      {
        depth: 0.9,
        draw: () =>
          windowFrame(c, wx, wy, ww, wh) +
          valance(c, wx, wy, ww) +
          // the frost star Elsa breathed onto the glass in the morning is still there at night
          (mode === 'night'
            ? `<circle cx="${wx + ww * 0.27}" cy="${wy + wh * 0.25}" r="56" fill="${c.ice}" opacity="0.25"/>` + flake(wx + ww * 0.27, wy + wh * 0.25, 40, '#EAF6FD', 5)
            : ''),
      },
      { depth: 1, front: true, draw: () => bedFront(c, bx.elsa, 'elsa') + bedFront(c, bx.anna, 'anna') },
    ],
  };
}

// ---------------------------------------------------------------- Familjerummet
/** The family room is 1.6 screens wide: the tree (left), the fireplace (middle), the clock (right). */
export const FAMILY_ROOM = { tree: 0.21, treeTop: 150, fireplace: 0.8, width: 1.6 };
/** Top edge of the Christmas table (y in 1080 px): put dishes on it at this height. */
export const TABLE_TOP = 752;

/** The family Christmas tree: no star yet (Elsa makes one), red apples, straw goats, woven hearts. */
function christmasTree(c: RoomPal, x: number, base: number, top: number): string {
  const tiers = 5;
  const h = base - top - 150; // the tip lands exactly at `top`
  let out = `<g ${ln(c)}>` + `<rect x="${x - 34}" y="${base - 70}" width="68" height="60" rx="10" fill="${c.woodDark}"/>`;
  // a wooden tub wrapped in a cloth, standing on the floor
  out += `<path d="M${x - 110} ${base} L${x - 96} ${base - 70} H${x + 96} L${x + 110} ${base}Z" fill="${c.red}"/>`;
  out += `<path d="M${x - 104} ${base - 34} H${x + 104}" stroke="${c.frame}" stroke-width="8"/>`;
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers;
    const w = 640 * (1 - u * 0.78);
    const yb = base - 80 - u * h;
    const yt = yb - h / tiers - 70;
    out += `<path d="M${f(x - w / 2)} ${f(yb)} Q${f(x - w / 4)} ${f(yt + 60)} ${f(x)} ${f(yt)} Q${f(x + w / 4)} ${f(yt + 60)} ${f(x + w / 2)} ${f(yb)} Q${f(x)} ${f(yb + 34)} ${f(x - w / 2)} ${f(yb)}Z" fill="${c.green}"/>`;
    out += `<path stroke="none" fill="${c.greenShade}" d="M${f(x + 20)} ${f(yt + 40)} Q${f(x + w / 4)} ${f(yt + 70)} ${f(x + w / 2)} ${f(yb)} Q${f(x + w / 4)} ${f(yb + 24)} ${f(x + 30)} ${f(yb + 26)} Q${f(x + 90)} ${f(yb - 60)} ${f(x + 20)} ${f(yt + 40)}Z"/>`;
  }
  // garland swoops (gold) and ornaments, placed by hand so nothing sits on the very top
  out += `<g fill="none" stroke="${c.yellow}" stroke-width="7" opacity="0.9">`;
  for (const [y, w] of [[base - 210, 470], [base - 400, 340], [base - 580, 220]] as [number, number][])
    out += `<path d="M${f(x - w / 2)} ${f(y - 30)} Q${f(x)} ${f(y + 40)} ${f(x + w / 2)} ${f(y - 50)}"/>`;
  out += `</g>`;
  const apple = (ax: number, ay: number) => `<circle cx="${f(ax)}" cy="${f(ay)}" r="17" fill="${c.red}"/><path d="M${f(ax)} ${f(ay - 17)} q2 -10 8 -12" fill="none" stroke="${c.woodDark}" stroke-width="4"/>`;
  const heart = (hx: number, hy: number) =>
    `<path d="M${f(hx)} ${f(hy + 18)} L${f(hx - 18)} ${f(hy)} Q${f(hx - 22)} ${f(hy - 16)} ${f(hx - 8)} ${f(hy - 16)} Q${f(hx)} ${f(hy - 14)} ${f(hx)} ${f(hy - 6)} Q${f(hx)} ${f(hy - 14)} ${f(hx + 8)} ${f(hy - 16)} Q${f(hx + 22)} ${f(hy - 16)} ${f(hx + 18)} ${f(hy)}Z" fill="${c.frame}"/>` +
    `<path d="M${f(hx - 9)} ${f(hy - 12)} L${f(hx + 9)} ${f(hy + 6)} M${f(hx + 9)} ${f(hy - 12)} L${f(hx - 9)} ${f(hy + 6)}" stroke="${c.red}" stroke-width="4"/>`;
  const goat = (gx: number, gy: number) =>
    `<path d="M${f(gx - 18)} ${f(gy)} V${f(gy + 22)} M${f(gx + 14)} ${f(gy)} V${f(gy + 22)} M${f(gx - 22)} ${f(gy)} H${f(gx + 18)} L${f(gx + 26)} ${f(gy - 18)} Q${f(gx + 34)} ${f(gy - 30)} ${f(gx + 20)} ${f(gy - 28)}" fill="none" stroke="${mix(c.yellow, c.woodDark, 0.25)}" stroke-width="7"/>` +
    `<path d="M${f(gx - 16)} ${f(gy)} h8 M${f(gx + 2)} ${f(gy)} h8" stroke="${c.red}" stroke-width="5"/>`;
  for (const [ax, ay] of [[-150, -170], [120, -230], [-40, -330], [90, -430], [-80, -520], [30, -640]]) out += apple(x + ax, base + ay);
  for (const [hx, hy] of [[190, -150], [-170, -300], [140, -350], [-20, -470]]) out += heart(x + hx, base + hy);
  for (const [gx, gy] of [[20, -200], [-120, -420], [70, -560]]) out += goat(x + gx, base + gy);
  return out + `</g>`;
}

/** A few wrapped presents (decoration; the ones that get opened are props). */
function presents(c: RoomPal, x: number, y: number): string {
  const box = (bx: number, w: number, h: number, col: string, rib: string) =>
    `<rect x="${f(bx - w / 2)}" y="${f(y - h)}" width="${w}" height="${h}" rx="8" fill="${col}"/>` +
    `<path d="M${f(bx)} ${f(y - h)} V${y} M${f(bx - w / 2)} ${f(y - h / 2)} H${f(bx + w / 2)}" stroke="${rib}" stroke-width="9"/>` +
    `<path d="M${f(bx)} ${f(y - h)} q-26 -24 -30 -6 q4 12 30 6 q26 -24 30 -6 q-4 12 -30 6" fill="${rib}"/>`;
  return (
    `<g ${ln(c)}>` +
    box(x - 230, 120, 90, c.teal, c.yellow) + box(x - 120, 90, 120, c.frame, c.rasp) + box(x + 140, 110, 80, c.yellow, c.red) +
    box(x + 250, 84, 110, mix(c.rasp, c.frame, 0.3), c.frame) + box(x - 300, 70, 56, c.red, c.frame) +
    `</g>`
  );
}

/** A white plastered corner fireplace with a gentle fire (flames sway slowly; nothing flashes). */
function fireplace(c: RoomPal, t: number, x: number): string {
  const flame = (dx: number, h: number, w: number, col: string, ph: number) => {
    const s = 1 + 0.06 * Math.sin(t * 2.1 + ph) + 0.03 * Math.sin(t * 3.3 + ph * 2);
    const sway = 6 * Math.sin(t * 1.4 + ph);
    const by = 950;
    return `<path d="M${f(x + dx - w / 2)} ${by} Q${f(x + dx - w / 2)} ${f(by - h * s * 0.5)} ${f(x + dx + sway)} ${f(by - h * s)} Q${f(x + dx + w / 2)} ${f(by - h * s * 0.5)} ${f(x + dx + w / 2)} ${by}Z" fill="${col}" stroke="none"/>`;
  };
  const glow = 0.3 + 0.03 * Math.sin(t * 1.7);
  return (
    `<defs><radialGradient id="fire-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${c.glow}" stop-opacity="0.9"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>` +
    `<ellipse cx="${x}" cy="860" rx="520" ry="300" fill="url(#fire-glow)" opacity="${glow.toFixed(3)}"/>` +
    `<g ${ln(c)}>` +
    `<path d="M${x - 230} 990 V470 Q${x - 230} 430 ${x - 190} 430 H${x + 190} Q${x + 230} 430 ${x + 230} 470 V990Z" fill="${c.frame}"/>` +
    `<path d="M${x - 150} 430 L${x - 110} 160 Q${x} 120 ${x + 110} 160 L${x + 150} 430Z" fill="${c.frame}"/>` +
    `<rect x="${x - 270}" y="420" width="540" height="40" rx="12" fill="${c.wood}"/>` +
    `<path d="M${x - 140} 990 V700 Q${x - 140} 600 ${x} 600 Q${x + 140} 600 ${x + 140} 700 V990Z" fill="#4A3A48"/>` +
    `</g>` +
    `<rect x="${x - 100}" y="930" width="200" height="30" rx="12" fill="${c.woodDark}" ${ln(c)}/>` +
    flame(-40, 170, 90, c.red, 0) + flame(30, 210, 100, '#EE9B3A', 1.3) + flame(-5, 130, 70, c.yellow, 2.6) + flame(55, 110, 50, c.yellow, 4) +
    // spruce garland and two candles on the mantelpiece
    `<path d="M${x - 260} 420 Q${x - 130} 470 ${x} 430 Q${x + 130} 470 ${x + 260} 420" fill="none" stroke="${c.green}" stroke-width="22" stroke-linecap="round"/>` +
    `<circle cx="${x - 130}" cy="448" r="9" fill="${c.red}"/><circle cx="${x + 130}" cy="448" r="9" fill="${c.red}"/><circle cx="${x}" cy="432" r="9" fill="${c.red}"/>` +
    candle(c, t, x - 200, 420, 70) + candle(c, t, x + 200, 420, 70, 1.7)
  );
}

/** A candle whose flame sways softly (it never flickers on and off). */
function candle(c: RoomPal, t: number, x: number, y: number, h: number, ph = 0): string {
  const sway = 3 * Math.sin(t * 1.6 + ph);
  return (
    softGlow(x, y - h - 16, 46, c.glow, 0.5) +
    `<rect x="${x - 10}" y="${y - h}" width="20" height="${h}" rx="6" fill="${c.frame}" ${ln(c, 2)}/>` +
    `<path d="M${x - 7} ${y - h - 4} Q${f(x - 6 + sway)} ${y - h - 20} ${f(x + sway)} ${y - h - 30} Q${f(x + 6 + sway)} ${y - h - 20} ${x + 7} ${y - h - 4}Z" fill="${c.yellow}"/>`
  );
}

/** A hanging paper advent star in a window, glowing softly. */
function adventStar(c: RoomPal, x: number, y: number): string {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 ? 26 : 62;
    d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)} `;
  }
  return (
    `<path d="M${x} ${y - 160} V${y - 62}" stroke="${c.line}" stroke-width="3"/>` +
    softGlow(x, y, 130, c.glow, 0.45) +
    `<path d="${d}Z" fill="#FFE9A8" ${ln(c)}/>` +
    `<circle cx="${x}" cy="${y}" r="16" fill="${c.glow}"/>`
  );
}

/** An advent candlestick (seven warm lights) on a window sill. */
function candlestick(c: RoomPal, x: number, y: number): string {
  let out = softGlow(x, y - 50, 150, c.glow, 0.4) + `<path d="M${x - 110} ${y} L${x} ${y - 80} L${x + 110} ${y}Z" fill="${c.wood}" ${ln(c)}/>`;
  for (let i = -3; i <= 3; i++) {
    const bx = x + i * 28;
    const by = y - 80 + Math.abs(i) * (80 / 3.4) - 4;
    out += `<path d="M${bx - 7} ${f(by)} Q${bx} ${f(by - 26)} ${bx + 7} ${f(by)}Z" fill="#FFE9A8" ${ln(c, 2)}/>`;
  }
  return out;
}

/** A big straw Christmas goat (julbock) with red ribbons, standing on the floor. */
function strawGoat(c: RoomPal, x: number, y: number): string {
  const straw = mix(c.yellow, c.woodDark, 0.15);
  const st = `fill="none" stroke="${straw}" stroke-linecap="round" stroke-linejoin="round"`;
  return (
    `<g ${st}>` +
    // outline first (a lighter, wider stroke underneath), then the straw
    [c.line, straw].map((col, i) =>
      `<path stroke="${col}" stroke-width="${i ? 22 : 30}" d="M${x - 70} ${y - 100} H${x + 50} M${x - 60} ${y - 100} V${y} M${x - 30} ${y - 100} V${y} M${x + 20} ${y - 100} V${y} M${x + 46} ${y - 100} V${y} M${x + 50} ${y - 100} L${x + 80} ${y - 170} L${x + 110} ${y - 160}"/>`
    ).join('') +
    `<path stroke="${straw}" stroke-width="12" d="M${x + 76} ${y - 172} Q${x + 50} ${y - 230} ${x + 20} ${y - 200} Q${x + 30} ${y - 180} ${x + 50} ${y - 196}"/>` +
    `<path stroke="${straw}" stroke-width="14" d="M${x - 70} ${y - 100} q-30 -10 -34 -40"/>` +
    `</g>` +
    `<path d="M${x - 50} ${y - 112} v26 M${x + 30} ${y - 112} v26 M${x + 62} ${y - 150} l24 10" stroke="${c.red}" stroke-width="10" stroke-linecap="round"/>`
  );
}

/** A tall Mora clock with a slowly swinging pendulum. */
function moraClock(c: RoomPal, t: number, x: number): string {
  const swing = 10 * Math.sin(t * 1.6);
  return (
    `<g ${ln(c)}>` +
    `<path d="M${x - 70} 990 Q${x - 104} 760 ${x - 66} 560 Q${x - 60} 440 ${x - 70} 380 Q${x} 300 ${x + 70} 380 Q${x + 60} 440 ${x + 66} 560 Q${x + 104} 760 ${x + 70} 990Z" fill="${mix(c.panel, c.teal, 0.25)}"/>` +
    `<circle cx="${x}" cy="420" r="52" fill="${c.frame}"/>` +
    `<path d="M${x} 420 V386 M${x} 420 L${x + 24} 432" stroke="${c.woodDark}" stroke-width="5"/>` +
    `<rect x="${x - 34}" y="520" width="68" height="300" rx="30" fill="${mix(c.panel, c.teal, 0.1)}"/>` +
    `<g transform="rotate(${swing.toFixed(2)} ${x} 530)"><path d="M${x} 530 V760" stroke="${c.woodDark}" stroke-width="4"/><circle cx="${x}" cy="772" r="22" fill="${c.yellow}"/></g>` +
    `<path d="M${x - 60} 860 Q${x} 900 ${x + 60} 860" fill="none" stroke="${c.rasp}" stroke-width="6" opacity="0.7"/>` +
    `</g>`
  );
}

/** A plate shelf with painted plates. */
function plateShelf(c: RoomPal, x: number, y: number): string {
  let out = `<g ${ln(c)}><rect x="${x - 200}" y="${y}" width="400" height="20" rx="6" fill="${c.wood}"/>`;
  [c.teal, c.rasp, c.yellow, c.teal].forEach((col, i) => {
    const px = x - 150 + i * 100;
    out += `<circle cx="${px}" cy="${y - 42}" r="42" fill="${c.frame}"/><circle cx="${px}" cy="${y - 42}" r="26" fill="none" stroke="${col}" stroke-width="6"/>`;
  });
  return out + `</g>`;
}

/** The long Christmas table in front of the family (white cloth with a red folk border), with candles at the ends. */
function christmasTable(c: RoomPal, t: number, x0: number, x1: number): string {
  const y = TABLE_TOP;
  let hem = '';
  for (let x = x0 + 40; x < x1 - 40; x += 64) hem += `<path d="M${x} 948 l16 -18 l16 18 l16 -18" fill="none" stroke="${c.red}" stroke-width="5"/>`;
  return (
    `<g ${ln(c)}>` +
    `<rect x="${x0 + 60}" y="${y + 200}" width="30" height="${1080 - y - 150}" rx="8" fill="${c.woodDark}"/>` +
    `<rect x="${x1 - 90}" y="${y + 200}" width="30" height="${1080 - y - 150}" rx="8" fill="${c.woodDark}"/>` +
    `<path d="M${x0} ${y} H${x1} Q${x1 + 14} ${y} ${x1 + 14} ${y + 16} V${y + 236} Q${x1 + 14} ${y + 250} ${x1} ${y + 250} H${x0} Q${x0 - 14} ${y + 250} ${x0 - 14} ${y + 236} V${y + 16} Q${x0 - 14} ${y} ${x0} ${y}Z" fill="${c.frame}"/>` +
    `<path d="M${x0 - 14} ${y + 22} H${x1 + 14}" stroke="${mix(c.frame, c.line, 0.4)}" stroke-width="3"/>` +
    `<path d="M${x0 - 14} 912 H${x1 + 14} M${x0 - 14} 966 H${x1 + 14}" stroke="${c.red}" stroke-width="6"/>` +
    hem +
    `</g>` +
    candle(c, t, x0 + 70, y + 8, 90, 0.4) + candle(c, t, x1 - 70, y + 8, 90, 2.2)
  );
}

function familyRoom(table: boolean): Background {
  const c = BASE;
  const id = table ? 'familjerummet-julbord' : 'familjerummet';
  const W = FAMILY_ROOM.width * 1920;
  const tx = FAMILY_ROOM.tree * 1920;
  const fx = FAMILY_ROOM.fireplace * 1920;
  const wins: [number, number, number, number][] = [
    [820, 250, 300, 380],
    [2060, 250, 300, 380],
  ];
  const layers: Layer[] = [
    outside(`${id}-sky`, NIGHT_SKY, [2280, 320]),
    {
      depth: 0.9,
      draw: (t, span) =>
        wallClip(`${id}-wall`, span, wins) +
        `<g clip-path="url(#${id}-wall)">` +
        `<rect x="-300" y="-300" width="${f(span + 600)}" height="1700" fill="${c.wall}"/>` +
        `<rect x="-300" y="700" width="${f(span + 600)}" height="200" fill="${c.panel}" ${ln(c)}/>` +
        beam(c, span) +
        folkBorder(c, span, 84) +
        '</g>' +
        wins.map(([x, y, w, h]) => windowFrame(c, x, y, w, h)).join('') +
        adventStar(c, wins[0][0] + wins[0][2] / 2, 400) +
        candlestick(c, wins[1][0] + wins[1][2] / 2, wins[1][1] + wins[1][3] + 22) +
        plateShelf(c, 2600, 330),
    },
    {
      depth: 1,
      draw: (t, span) =>
        floor(c, span, 880) +
        ragRug(c, 1450, 1020, 900, 120, [mix(c.teal, c.frame, 0.35), mix(c.rasp, c.frame, 0.4), mix(c.yellow, c.frame, 0.35), c.frame]) +
        fireplace(c, t, fx) +
        moraClock(c, t, W - 170) +
        strawGoat(c, fx + 380, 990) +
        christmasTree(c, tx, 990, FAMILY_ROOM.treeTop) +
        presents(c, tx, 990),
    },
  ];
  if (table) layers.push({ depth: 1, front: true, draw: (t) => christmasTable(c, t, 180, W - 120) });
  return {
    id,
    name: table ? 'Familjerummet: julbordet' : 'Familjerummet',
    ground: 0.9,
    width: FAMILY_ROOM.width,
    magicLight: 0.7,
    layers,
  };
}

export const ROOMS: Background[] = [sistersRoom('morning'), sistersRoom('night'), familyRoom(false), familyRoom(true)];
