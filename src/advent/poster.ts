// The advent calendar poster: the castle seen from the garden (as in `slottet`): Istornet on the left, Stjärntornet
// on the right, the main hall with its centre tower, the two wings end-on and the gatehouse between them. It has
// 24 windows, and number 24 is the gate.
// Two sheets with the same layout, A4 landscape, units of 0.1 mm (2970 × 2100):
//   front: the castle with closed, numbered windows. Cut each window on three sides; the dotted edge is the hinge.
//   back:  a picture at every window position. Glue the front on top, with glue only between the windows.
import { C, snowflake, starShape, windowPic } from './art';
import { DAYS } from './days';

export const POSTER_W = 2970;
export const POSTER_H = 2100;

export interface Win { n: number; x: number; y: number; w: number; h: number }

const col = (n: number[], x: number, ys: number[], w: number, h: number): Win[] => n.map((k, i) => ({ n: k, x: x - w / 2, y: ys[i], w, h }));

export const WINDOWS: Win[] = [
  ...col([13, 2, 18], 500, [800, 1040, 1280], 150, 180), // Istornet
  ...col([10, 21, 6], 2470, [860, 1100, 1340], 150, 180), // Stjärntornet
  ...col([1], 1485, [640], 150, 160), // the centre tower
  ...[7, 15, 4, 19, 11, 22].map((n, i) => ({ n, x: [780, 1100, 1320, 1650, 1870, 2190][i] - 70, y: 1078, w: 140, h: 140 })), // main hall
  ...[[3, 850, 1420], [16, 1030, 1420], [9, 850, 1650], [20, 1030, 1650]].map(([n, x, y]) => ({ n, x: x - 70, y, w: 140, h: 170 })), // west wing
  ...[[14, 1940, 1420], [5, 2120, 1420], [23, 1940, 1650], [8, 2120, 1650]].map(([n, x, y]) => ({ n, x: x - 70, y, w: 140, h: 170 })), // east wing
  { n: 12, x: 1415 - 55, y: 1335, w: 110, h: 140 }, // gatehouse
  { n: 17, x: 1555 - 55, y: 1335, w: 110, h: 140 },
  { n: 24, x: 1385, y: 1530, w: 200, h: 320 }, // the gate
];

const O = (w = 6) => `stroke="${C.navy}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const GROUND = 1860;

function tower(x0: number, x1: number, top: number, tip: number, wall: string, roof: string, ice: boolean): string {
  const cx = (x0 + x1) / 2;
  return (
    `<rect x="${x0}" y="${top}" width="${x1 - x0}" height="${GROUND - top}" fill="${wall}" ${O()}/>` +
    (ice ? `<path d="M${x0 + 34} ${top + 40} V${GROUND - 60}" stroke="#fff" stroke-width="14" stroke-linecap="round"/>` : `<path d="M${x1 - 40} ${top + 10} V${GROUND - 10}" stroke="${C.stoneShade}" stroke-width="40"/>`) +
    `<path d="M${x0 - 34} ${top} Q${cx} ${top + 40} ${x1 + 34} ${top} L${cx} ${tip}Z" fill="${roof}" ${O()}/>` +
    `<path d="M${x0 - 30} ${top + 2} Q${cx} ${top + 40} ${x1 + 30} ${top + 2}" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/>`
  );
}

/** The castle without its windows (they are drawn per sheet). */
function castle(): string {
  let o = '';
  // the wooded hill behind
  o += `<path d="M0 1560 Q400 1430 800 1500 T1600 1470 T2400 1500 T2970 1450 V${GROUND + 40} H0Z" fill="#E4F1F9" stroke="${C.bgLine}" stroke-width="5"/>`;
  // Istornet (ice) and Stjärntornet (slate), behind the main hall
  o += tower(380, 620, 720, 340, C.ice, C.iceDeep, true);
  o += snowflake(500, 290, 46, C.iceBlue, 9);
  o += tower(2350, 2590, 780, 430, C.stone, C.roof, false);
  o += starShape(2470, 380, 58, C.yellow, 7);
  // the centre tower, then the main hall in front of its base
  o += tower(1385, 1585, 600, 430, C.stone, C.roof, false);
  o += `<path d="M1485 430 V350" ${O(7)}/><path d="M1485 352 l70 26 l-70 26Z" fill="${C.raspberry}" ${O(5)}/>`;
  o += `<rect x="620" y="1050" width="1730" height="${GROUND - 1050}" fill="${C.stone}" ${O()}/>`;
  o += `<path d="M600 1050 L720 850 L2250 850 L2370 1050Z" fill="${C.roof}" ${O()}/>`;
  o += `<path d="M724 852 H2246" stroke="#fff" stroke-width="22" stroke-linecap="round"/>`;
  o += `<rect x="620" y="1050" width="1730" height="16" fill="${C.band}" ${O(4)}/>`;
  // a garland of lights along the eaves
  for (let x = 680; x <= 2290; x += 64) {
    const y = 1066 + 14 * Math.sin(((x - 680) / 64) * Math.PI) ** 2;
    o += `<circle cx="${x}" cy="${y.toFixed(0)}" r="9" fill="${[C.raspberry, C.yellow, C.teal][(x / 64) % 3 | 0]}" ${O(3)}/>`;
  }
  // the wings, end-on, with their gables
  for (const [x0, x1] of [[700, 1180], [1790, 2270]]) {
    const cx = (x0 + x1) / 2;
    o += `<rect x="${x0}" y="1380" width="${x1 - x0}" height="${GROUND - 1380}" fill="${C.stone}" ${O()}/>`;
    o += `<path d="M${x0 - 20} 1380 L${cx} 1160 L${x1 + 20} 1380Z" fill="${C.stone}" ${O()}/>`;
    o += `<path d="M${x0 - 34} 1392 L${cx} 1150 L${x1 + 34} 1392" fill="none" stroke="${C.navy}" stroke-width="40" stroke-linejoin="round" stroke-linecap="round"/>`;
    o += `<path d="M${x0 - 34} 1392 L${cx} 1150 L${x1 + 34} 1392" fill="none" stroke="${C.roof}" stroke-width="28" stroke-linejoin="round" stroke-linecap="round"/>`;
    o += `<path d="M${x0 - 20} 1374 L${cx} 1146" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`;
    o += `<rect x="${x0}" y="1380" width="${x1 - x0}" height="14" fill="${C.band}" ${O(4)}/>`;
    o += `<circle cx="${cx}" cy="1300" r="38" fill="${C.window}" ${O(5)}/>`;
    // a wreath under the gable
  }
  // the courtyard wall and the gatehouse
  o += `<rect x="1180" y="1600" width="610" height="${GROUND - 1600}" fill="${C.stoneShade}" ${O()}/>`;
  for (let x = 1196; x < 1780; x += 70) o += `<rect x="${x}" y="1566" width="40" height="36" fill="${C.stoneShade}" ${O(4)}/>`;
  o += `<rect x="1335" y="1300" width="300" height="${GROUND - 1300}" fill="${C.stone}" ${O()}/>`;
  o += `<path d="M1315 1300 L1485 1170 L1655 1300Z" fill="${C.roof}" ${O()}/><path d="M1320 1296 L1485 1172" stroke="#fff" stroke-width="12" stroke-linecap="round"/>`;
  // snow on the ground, pines and lanterns
  o += `<path d="M0 ${GROUND - 10} Q500 ${GROUND - 50} 1000 ${GROUND - 14} T2000 ${GROUND - 20} T2970 ${GROUND - 30} V2100 H0Z" fill="#fff" stroke="${C.bgLine}" stroke-width="5"/>`;
  o += `<path d="M1385 ${GROUND + 6} Q1485 ${GROUND + 150} 1430 2100 M1585 ${GROUND + 6} Q1500 ${GROUND + 150} 1560 2100" fill="none" stroke="${C.snowShade}" stroke-width="10"/>`;
  const pine = (x: number, s: number) =>
    `<g transform="translate(${x} ${GROUND + 30}) scale(${s})"><rect x="-14" y="-40" width="28" height="44" fill="#B08868" ${O(5)}/>` +
    `<path d="M0 -520 L-120 -330 L-70 -330 L-170 -170 L-100 -170 L-200 -30 L200 -30 L100 -170 L170 -170 L70 -330 L120 -330Z" fill="${C.pine}" ${O(6)}/>` +
    `<path d="M-60 -340 Q0 -310 60 -340 M-110 -180 Q0 -150 110 -180 M-150 -40 Q0 -10 150 -40" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/></g>`;
  o += pine(190, 1.05) + pine(2800, 1.1) + pine(80, 0.7) + pine(2920, 0.65);
  const lantern = (x: number) =>
    `<circle cx="${x}" cy="1760" r="60" fill="${C.window}" opacity="0.3"/><g ${O(5)}><rect x="${x - 8}" y="1790" width="16" height="120" fill="#5A4A52"/><rect x="${x - 26}" y="1730" width="52" height="64" rx="10" fill="${C.window}"/><path d="M${x - 32} 1730 h64 l-12 -22 h-40Z" fill="#5A4A52"/></g>`;
  o += lantern(1300) + lantern(1670);
  return o;
}

function sky(): string {
  let o =
    `<defs><linearGradient id="adv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky}"/><stop offset="1" stop-color="${C.skyLight}"/></linearGradient></defs>` +
    `<rect width="${POSTER_W}" height="${POSTER_H}" fill="url(#adv-sky)"/>`;
  // snowflakes scattered in the sky (a fixed pattern, away from the towers)
  const flakes = [[140, 420, 34], [300, 760, 22], [820, 520, 30], [1080, 380, 22], [1900, 420, 26], [2150, 600, 34], [2760, 360, 30], [2800, 820, 22], [960, 700, 18], [1960, 760, 18], [230, 1180, 26], [2740, 1180, 26]];
  for (const [x, y, r] of flakes) o += snowflake(x, y, r, '#fff', 6);
  return o;
}

const title = (text: string, sub: string) =>
  `<text x="${POSTER_W / 2}" y="190" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="140" fill="${C.navy}">${text}</text>` +
  `<text x="${POSTER_W / 2}" y="262" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="500" font-size="54" fill="${C.ink}">${sub}</text>`;

const rx = (w: Win) => (w.n === 24 ? w.w / 2 : 18);

/** The front sheet: the castle with 24 closed windows. */
export function posterFront(): string {
  let o = sky() + castle() + title('Slottets adventskalender', 'december 2026 · en lucka om dagen');
  for (const w of WINDOWS) {
    const r = Math.min(w.w, w.h) * (w.n === 24 ? 0.3 : 0.36);
    const cx = w.x + w.w / 2, cy = w.y + w.h / 2 + (w.n === 24 ? 30 : 0);
    o += `<rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="${rx(w)}" fill="${w.n === 24 ? '#8A5A3B' : C.windowLight}" ${O(7)}/>`;
    if (w.n === 24) {
      // the gate: two wooden doors with a wreath
      o += `<path d="M${cx} ${w.y + 10} V${w.y + w.h - 4}" stroke="#5E3D27" stroke-width="6"/>`;
      o += `<circle cx="${cx}" cy="${w.y + 120}" r="62" fill="none" stroke="${C.navy}" stroke-width="40"/><circle cx="${cx}" cy="${w.y + 120}" r="62" fill="none" stroke="${C.pine}" stroke-width="28"/>`;
      o += [0, 72, 144, 216, 288].map((a) => `<circle cx="${(cx + 62 * Math.cos((a * Math.PI) / 180)).toFixed(0)}" cy="${(w.y + 120 + 62 * Math.sin((a * Math.PI) / 180)).toFixed(0)}" r="10" fill="${C.red}" ${O(3)}/>`).join('');
      o += `<circle cx="${cx}" cy="${w.y + 250}" r="56" fill="#fff" ${O(6)}/>`;
      o += `<text x="${cx}" y="${w.y + 274}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="72" fill="${C.raspberry}">24</text>`;
    } else {
      o += `<path d="M${cx} ${w.y + 8} V${w.y + w.h - 8} M${w.x + 8} ${w.y + w.h * 0.5} H${w.x + w.w - 8}" stroke="#E9CF7A" stroke-width="5"/>`;
      o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" ${O(5)}/>`;
      o += `<text x="${cx}" y="${cy + r * 0.42}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="${r * 1.2}" fill="${C.navy}">${w.n}</text>`;
    }
    // the hinge: a dotted line on the left edge (don't cut here)
    o += `<path d="M${w.x} ${w.y + rx(w)} V${w.y + w.h - rx(w)}" stroke="#fff" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>`;
  }
  o += `<text x="2940" y="2080" text-anchor="end" font-family="Fredoka, sans-serif" font-weight="500" font-size="32" fill="${C.ink}">Skär längs luckornas kanter på tre sidor. Den prickade kanten är gångjärnet.</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${POSTER_W} ${POSTER_H}">${o}</svg>`;
}

/** The back sheet: a picture behind every window (it bleeds a little past each window's edges). */
export function posterBack(): string {
  let o = `<rect width="${POSTER_W}" height="${POSTER_H}" fill="#fff"/>`;
  const bleed = 20;
  for (const w of WINDOWS) {
    const day = DAYS[w.n - 1];
    const x = w.x - bleed, y = w.y - bleed, ww = w.w + bleed * 2, hh = w.h + bleed * 2;
    o += `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${rx(w) + 10}" fill="${C.windowLight}"/>`;
    if (w.n === 24) {
      o += `<g transform="translate(${w.x + w.w / 2 - 90} ${w.y + 40}) scale(0.9)">${windowPic(day.window)}</g>`;
      o += `<text x="${w.x + w.w / 2}" y="${w.y + 290}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="54" fill="${C.raspberry}">God jul!</text>`;
    } else {
      const s = (Math.min(w.w, w.h) * 0.92) / 200;
      o += `<g transform="translate(${w.x + w.w / 2 - 100 * s} ${w.y + w.h / 2 - 100 * s}) scale(${s.toFixed(3)})">${windowPic(day.window)}</g>`;
    }
    o += `<text x="${w.x + w.w - 8}" y="${w.y + w.h - 8}" text-anchor="end" font-family="Fredoka, sans-serif" font-weight="600" font-size="26" fill="${C.ink}" opacity="0.6">${w.n}</text>`;
  }
  o += `<text x="${POSTER_W / 2}" y="2060" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="500" font-size="34" fill="${C.ink}">Baksidan. Limma framsidan ovanpå, med lim bara mellan luckorna.</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${POSTER_W} ${POSTER_H}">${o}</svg>`;
}

/** The poster's castle with lit windows, cropped, placed in the box (x, y, w, h) of another drawing. */
export function castleAt(x: number, y: number, w: number, h: number): string {
  const lit = WINDOWS.map(
    (v) => `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" rx="${rx(v)}" fill="${v.n === 24 ? '#8A5A3B' : C.window}" ${O(7)}/>`,
  ).join('');
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="300 270 2370 1660" preserveAspectRatio="xMidYMid meet">${castle()}${lit}</svg>`;
}
