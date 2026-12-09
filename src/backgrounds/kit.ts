// Shared drawing kit for places, in a 1920×1080 design space (wider places extend to the right).
// Style guide §10: calmer and simpler than the characters, thinner lighter outlines, quiet ground.
import { rand } from '../motion/core';

export interface Pal {
  night: boolean;
  sky: [string, string, string];
  far: string;
  line: string;
  snow: string;
  snowShade: string;
  pine: string;
  pineShade: string;
  trunk: string;
  wood: string;
  woodDark: string;
  window: string;
  water: [string, string];
  rock: string;
}

export const DAY: Pal = {
  night: false,
  sky: ['#CDEBFA', '#EAF6FD', '#F4FBFF'],
  far: '#E4F1F9',
  line: '#8FA8CF',
  snow: '#FFFFFF',
  snowShade: '#DCEBF7',
  pine: '#9ED6B6',
  pineShade: '#86C7A3',
  trunk: '#B08868',
  wood: '#D0614F',
  woodDark: '#8E3F37',
  window: '#F6C945',
  water: ['#8FD0F0', '#BDE6F8'],
  rock: '#B7C3D6',
};

export const NIGHT: Pal = {
  night: true,
  sky: ['#1E2A5C', '#34407A', '#4E5B9A'],
  far: '#7F8FC4',
  line: '#8A9BD0',
  snow: '#C9D3EE',
  snowShade: '#B3BFE2',
  pine: '#4F8C7E',
  pineShade: '#437A6E',
  trunk: '#7A6A70',
  wood: '#A84F48',
  woodDark: '#6E3532',
  window: '#F6C945',
  water: ['#5A79B8', '#7F9BD0'],
  rock: '#8C97B8',
};

export const f = (v: number) => +v.toFixed(1);
export const line = (p: Pal, w = 3) => `stroke="${p.line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export function sky(p: Pal, id: string, span: number): string {
  return (
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="0.65" stop-color="${p.sky[1]}"/><stop offset="1" stop-color="${p.sky[2]}"/></linearGradient></defs>` +
    `<rect x="-200" y="-200" width="${f(span + 400)}" height="1480" fill="url(#${id})"/>`
  );
}

export function sunOrMoon(p: Pal, x: number, y: number): string {
  if (!p.night) return `<circle cx="${x}" cy="${y}" r="70" fill="#FFF1C1"/>`;
  return `<circle cx="${x}" cy="${y}" r="56" fill="#FFF3C8"/><circle cx="${x + 24}" cy="${y - 14}" r="50" fill="${p.sky[0]}"/>`;
}

export function clouds(p: Pal, span: number, seed: number): string {
  if (p.night) return '';
  let out = '';
  for (let x = 200; x < span; x += 700 + rand(seed, x) * 300) {
    const y = 120 + rand(seed + 1, x) * 140;
    out += `<path d="M${f(x)} ${f(y)} q0 -44 52 -44 q20 -40 70 -26 q42 -16 62 26 q44 4 40 44 Z"/>`;
  }
  return `<g fill="#FFFFFF" stroke="#B9D3EA" stroke-width="3" stroke-linejoin="round">${out}</g>`;
}

/** Still stars that only breathe very slowly (no twinkling/flashing). */
export function stars(t: number, span: number, maxY: number, count = 70): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rand(21, i) * span;
    const y = rand(23, i) * maxY;
    const r = 1.5 + rand(25, i) * 2.5;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#FFF8E1" opacity="${(0.75 + 0.2 * Math.sin(t * 0.5 + i)).toFixed(2)}"/>`;
  }
  return out;
}

/** Soft northern lights: wide translucent ribbons drifting slowly. */
export function aurora(t: number, span: number): string {
  const band = (y: number, amp: number, color: string, o: number, ph: number) => {
    const pts: string[] = [];
    for (let x = -80; x <= span + 80; x += 80) pts.push(`${x} ${f(y + amp * Math.sin(x / 260 + t * 0.25 + ph))}`);
    return `<path d="M${pts.join(' L')}" fill="none" stroke="${color}" stroke-width="70" stroke-linecap="round" opacity="${o}"/>`;
  };
  return band(170, 40, '#7FE0B8', 0.22, 0) + band(240, 30, '#B49BEA', 0.18, 1.7) + band(130, 25, '#9BE7D2', 0.15, 3.1);
}

/** A rolling band of land from y (baseline) with gentle waves, filled down to the bottom. */
export function hills(p: Pal, span: number, y: number, amp: number, fill: string, seed: number, wave = 520): string {
  let d = `M-200 ${f(y)}`;
  for (let x = -200; x <= span + 200; x += wave / 2) {
    const yy = y + (rand(seed, Math.round(x)) - 0.5) * 2 * amp;
    d += ` Q${f(x + wave / 4)} ${f(yy - amp * 0.6)} ${f(x + wave / 2)} ${f(yy)}`;
  }
  d += ` V1300 H-200Z`;
  return `<path d="${d}" fill="${fill}" ${line(p)}/>`;
}

export function pine(p: Pal, x: number, y: number, s: number): string {
  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s.toFixed(3)})" ${line(p)}>` +
    `<rect x="-7" y="-10" width="14" height="26" rx="5" fill="${p.trunk}"/>` +
    `<path d="M0 -150 Q12 -118 34 -96 Q20 -94 16 -92 Q36 -66 56 -46 Q36 -40 30 -38 Q52 -18 70 -2 Q0 12 -70 -2 Q-52 -18 -30 -38 Q-36 -40 -56 -46 Q-36 -66 -16 -92 Q-20 -94 -34 -96 Q-12 -118 0 -150Z" fill="${p.pine}"/>` +
    `<path stroke="none" fill="${p.pineShade}" d="M8 -128 Q20 -108 34 -96 Q20 -94 16 -92 Q36 -66 56 -46 Q36 -40 30 -38 Q52 -18 70 -2 Q40 6 14 6 Q40 -20 26 -48 Q34 -80 8 -128Z"/>` +
    `<path stroke="none" fill="${p.snow}" d="M-12 -96 Q0 -88 12 -96 Q4 -86 0 -86 Q-4 -86 -12 -96Z M-30 -40 Q0 -28 30 -40 Q12 -30 0 -30 Q-12 -30 -30 -40Z"/>` +
    `</g>`
  );
}

/** A row of pines across the span at baseline y, scale range s0..s1. */
export function pineRow(p: Pal, span: number, y: number, step: number, s0: number, s1: number, seed: number, skip?: (x: number) => boolean): string {
  let out = '';
  for (let x = -100; x < span + 100; x += step * (0.7 + 0.6 * rand(seed, Math.round(x)))) {
    if (skip?.(x)) continue;
    out += pine(p, x, y + rand(seed + 1, Math.round(x)) * 20, s0 + (s1 - s0) * rand(seed + 2, Math.round(x)));
  }
  return out;
}

export function cottage(p: Pal, x: number, y: number, s: number): string {
  const glow = p.night
    ? `<g stroke="none"><circle cx="-36" cy="-41" r="34" fill="${p.window}" opacity="0.25"/><circle cx="36" cy="-41" r="34" fill="${p.window}" opacity="0.25"/></g>`
    : '';
  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${line(p)}>` + glow +
    `<rect x="-60" y="-70" width="120" height="70" rx="6" fill="${p.wood}"/>` +
    `<rect x="-14" y="-40" width="28" height="40" rx="4" fill="${p.woodDark}"/>` +
    `<rect x="-48" y="-52" width="24" height="22" rx="3" fill="${p.window}"/>` +
    `<rect x="24" y="-52" width="24" height="22" rx="3" fill="${p.window}"/>` +
    `<path d="M-74 -66 L0 -122 L74 -66 Q0 -58 -74 -66Z" fill="${p.snow}"/>` +
    `<rect x="30" y="-128" width="16" height="30" rx="3" fill="${p.wood}"/>` +
    `</g>`
  );
}

/** Gentle chimney smoke: a few soft puffs rising and fading (slow). */
export function smoke(p: Pal, t: number, x: number, y: number, s = 1): string {
  let out = '';
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.18 + i / 5) % 1;
    out += `<circle cx="${f(x + 30 * s * Math.sin(u * 4 + i) + u * 40 * s)}" cy="${f(y - u * 220 * s)}" r="${f((14 + 30 * u) * s)}" fill="${p.night ? '#9AA6CF' : '#FFFFFF'}" opacity="${(0.55 * (1 - u)).toFixed(2)}"/>`;
  }
  return out;
}

/** Kristoffer's log cabin, big and close: logs, snowy roof, door, two warm windows, chimney. */
export function cabin(p: Pal, t: number, x: number, y: number, s: number): string {
  const glow = p.night
    ? `<g stroke="none"><ellipse cx="-110" cy="40" rx="120" ry="34" fill="${p.window}" opacity="0.18"/><ellipse cx="110" cy="40" rx="120" ry="34" fill="${p.window}" opacity="0.18"/>` +
      `<circle cx="-110" cy="-120" r="80" fill="${p.window}" opacity="0.22"/><circle cx="110" cy="-120" r="80" fill="${p.window}" opacity="0.22"/></g>`
    : '';
  let logs = '';
  for (let i = 0; i < 7; i++) logs += `<path d="M-200 ${-30 - i * 34} H200" stroke="${p.woodDark}" stroke-width="3" opacity="0.45"/>`;
  return (
    smoke(p, t, x + 120 * s, y - 360 * s, s) +
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${line(p, 4)}>` +
    glow +
    `<rect x="-210" y="-250" width="420" height="250" rx="10" fill="${p.wood}"/>` +
    logs +
    `<rect x="-38" y="-140" width="76" height="140" rx="8" fill="${p.woodDark}"/><circle cx="24" cy="-70" r="5" fill="${p.window}"/>` +
    `<rect x="-160" y="-180" width="90" height="74" rx="8" fill="${p.window}"/><path d="M-115 -180 V-106 M-160 -143 H-70" stroke="${p.woodDark}" stroke-width="5"/>` +
    `<rect x="70" y="-180" width="90" height="74" rx="8" fill="${p.window}"/><path d="M115 -180 V-106 M70 -143 H160" stroke="${p.woodDark}" stroke-width="5"/>` +
    `<rect x="100" y="-380" width="44" height="110" rx="6" fill="${p.wood}"/><path d="M96 -382 Q122 -400 148 -382 Z" fill="${p.snow}"/>` +
    `<path d="M-250 -236 L0 -400 L250 -236 Q0 -214 -250 -236Z" fill="${p.snow}"/>` +
    `<path d="M-250 -236 Q-240 -214 -222 -226 Q-200 -206 -180 -224 Q-150 -204 -128 -224 Q-90 -206 -70 -226 Q-30 -208 0 -224 Q40 -206 70 -226 Q100 -206 130 -224 Q160 -206 186 -226 Q216 -208 250 -236" fill="${p.snow}"/>` +
    `</g>`
  );
}

/** A tidy woodpile under a snow cap. */
export function woodpile(p: Pal, x: number, y: number, s: number): string {
  let logs = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) logs += `<circle cx="${-75 + c * 50 + r * 25}" cy="${-22 - r * 42}" r="22" fill="#C99A6B"/><circle cx="${-75 + c * 50 + r * 25}" cy="${-22 - r * 42}" r="9" fill="none" stroke="#9C7148" stroke-width="3"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${line(p, 4)}>${logs}<path d="M-100 -118 Q-20 -150 30 -136 Q60 -128 70 -112 Q-20 -128 -100 -118Z" fill="${p.snow}"/></g>`;
}

export function fence(p: Pal, x0: number, x1: number, y: number): string {
  let posts = '';
  for (let x = x0; x <= x1; x += 70) posts += `<rect x="${x - 7}" y="${y - 90}" width="14" height="92" rx="5" fill="#C99A6B"/><path d="M${x - 9} ${y - 92} Q${x} ${y - 104} ${x + 9} ${y - 92}Z" fill="${p.snow}"/>`;
  return `<g ${line(p, 3)}><path d="M${x0} ${y - 64} H${x1} M${x0} ${y - 30} H${x1}" stroke="#9C7148" stroke-width="10"/>${posts}</g>`;
}

/** A snow-capped rock. */
export function rock(p: Pal, x: number, y: number, s: number): string {
  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" ${line(p, 4)}>` +
    `<path d="M-60 0 Q-70 -50 -20 -64 Q30 -76 56 -40 Q72 -10 60 0Z" fill="${p.rock}"/>` +
    `<path d="M-46 -42 Q-20 -72 22 -66 Q48 -60 56 -40 Q20 -54 -8 -44 Q-28 -36 -46 -42Z" fill="${p.snow}"/></g>`
  );
}

/** A soft snow mound for foregrounds. */
export function mound(p: Pal, x: number, y: number, w: number, h: number): string {
  return `<path d="M${f(x - w / 2)} ${f(y)} Q${f(x - w / 4)} ${f(y - h)} ${f(x)} ${f(y - h)} Q${f(x + w / 4)} ${f(y - h)} ${f(x + w / 2)} ${f(y)}Z" fill="${p.snow}" ${line(p)}/>`;
}

/** Slow, gentle snowfall across the span; wraps around. */
export function snowfall(t: number, span: number, count: number, opacity: number, size = 1, seed = 7): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const speed = (28 + rand(seed, i) * 30) * size;
    const x0 = rand(seed + 4, i) * span;
    const y = ((rand(seed + 6, i) * 1180 + t * speed) % 1180) - 60;
    const x = x0 + 18 * size * Math.sin(t * 0.6 + i);
    const r = (3 + rand(seed + 10, i) * 4) * size;
    out += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#FFFFFF" opacity="${opacity}"/>`;
  }
  return out;
}

/** A big snowy spruce branch reaching in from a top corner (foreground framing). */
export function cornerBranch(p: Pal, x: number, side: 1 | -1): string {
  let needles = '';
  for (let i = 0; i < 6; i++) {
    const bx = x + side * (40 + i * 70);
    const by = -10 + i * 26;
    needles += `<path d="M${bx} ${by} q${side * 40} 40 ${side * 10} 90 q${side * 50} -10 ${side * 70} -60 Z" fill="${p.pine}"/>`;
  }
  return (
    `<g ${line(p, 4)}>` +
    `<path d="M${x - side * 60} -40 Q${x + side * 200} 60 ${x + side * 480} 150" fill="none" stroke="${p.trunk}" stroke-width="22"/>` +
    needles +
    `<path d="M${x - side * 40} -30 Q${x + side * 200} 50 ${x + side * 470} 132 Q${x + side * 220} 70 ${x - side * 40} -6Z" fill="${p.snow}"/></g>`
  );
}

/** A tall pine trunk with snowy branch tips, used as a foreground framing element. */
export function bigTrunk(p: Pal, x: number, w: number): string {
  return (
    `<g ${line(p, 4)}><rect x="${x - w / 2}" y="-100" width="${w}" height="1300" rx="${w / 3}" fill="${p.trunk}"/>` +
    `<path d="M${x - w / 2 + 10} -100 V1200" stroke="#9C7A5C" stroke-width="6" opacity="0.6"/>` +
    `<path d="M${x + w / 2} 260 q50 -10 80 -46 M${x - w / 2} 420 q-50 -12 -76 -50" fill="none" stroke="${p.trunk}" stroke-width="16"/>` +
    `<path d="M${x + w / 2 + 40} 222 q22 -14 42 -28 q-6 22 -42 28Z M${x - w / 2 - 36} 380 q-22 -14 -40 -30 q6 24 40 30Z" fill="${p.snow}"/></g>`
  );
}

// ---------------------------------------------------------------- The castle (docs/world-design.md §6)
// The same castle as on every map: a main hall with a centre tower, two wings around a courtyard that opens to
// the south, Istornet (ice) at the north-west corner and Stjärntornet (slate) at the north-east corner.
export const castlePal = (p: Pal) => ({
  stone: p.night ? '#AEB4D6' : '#F1EEE6',
  shade: p.night ? '#9AA1C8' : '#DCD6C8',
  roof: p.night ? '#4E5B8C' : '#7183AA',
  roofShade: p.night ? '#3F4B78' : '#5C6E95',
  band: p.night ? '#5A4A52' : '#6B4A33',
  ice: p.night ? '#9FC3EE' : '#CFEFFC',
  iceRoof: p.night ? '#7FB0E6' : '#9BD9F7',
  flag: '#D9577A',
});

/** A round tower: wall from y0 (base) up to yTop, cone roof up to yTip. Ice towers glow softly. */
export function roundTower(p: Pal, cx: number, r: number, y0: number, yTop: number, yTip: number, ice: boolean, w = 3): string {
  const c = castlePal(p);
  const wall = ice ? c.ice : c.stone, roof = ice ? c.iceRoof : c.roof;
  let o = '';
  if (ice) o += `<ellipse cx="${f(cx)}" cy="${f((y0 + yTop) / 2)}" rx="${f(r * 2.2)}" ry="${f((y0 - yTip) * 0.6)}" fill="#CFEFFC" opacity="${p.night ? 0.35 : 0.4}" stroke="none"/>`;
  o += `<path d="M${f(cx - r)} ${f(yTop)} L${f(cx - r)} ${f(y0)} L${f(cx + r)} ${f(y0)} L${f(cx + r)} ${f(yTop)}Z" fill="${wall}" ${line(p, w)}/>`;
  if (!ice) o += `<rect x="${f(cx + r * 0.2)}" y="${f(yTop)}" width="${f(r * 0.8 - w / 2)}" height="${f(y0 - yTop)}" fill="${c.shade}" stroke="none"/>`;
  else o += `<path d="M${f(cx - r * 0.45)} ${f(y0 - 10)} L${f(cx - r * 0.35)} ${f(yTop + 12)}" stroke="#FFFFFF" stroke-width="${f(r * 0.12)}" stroke-linecap="round"/>`;
  if (ice) {
    // Elsa's workshop at the top: three tall arched ice windows round the room (as seen inside Istornet), the
    // side ones narrower because the wall curves away; one small stair window lower down
    const glass = p.night ? '#E8F6FF' : '#5FA8D6', wy = yTop + (y0 - yTop) * 0.12, wh = (y0 - yTop) * 0.34;
    for (const [dx, ww] of [[-0.62, 0.16], [0, 0.3], [0.62, 0.16]]) {
      const x0 = cx + dx * r - ww * r, x1 = cx + dx * r + ww * r, rr = (x1 - x0) / 2;
      o += `<path d="M${f(x0)} ${f(wy + wh)} V${f(wy + rr)} A${f(rr)} ${f(rr)} 0 0 1 ${f(x1)} ${f(wy + rr)} V${f(wy + wh)}Z" fill="${glass}" ${line(p, w * 0.8)}/>`;
    }
    o += `<rect x="${f(cx - r * 0.14)}" y="${f(y0 - (y0 - yTop) * 0.32)}" width="${f(r * 0.28)}" height="${f(r * 0.4)}" rx="${f(r * 0.14)}" fill="${glass}" ${line(p, w * 0.8)}/>`;
  } else for (const k of [0.35, 0.68]) {
    const wy = y0 - (y0 - yTop) * k;
    o += `<rect x="${f(cx - r * 0.18)}" y="${f(wy - r * 0.26)}" width="${f(r * 0.36)}" height="${f(r * 0.52)}" rx="${f(r * 0.18)}" fill="${p.window}" ${line(p, w * 0.8)}/>`;
  }
  o += `<path d="M${f(cx - r - r * 0.18)} ${f(yTop)} L${f(cx)} ${f(yTip)} L${f(cx + r + r * 0.18)} ${f(yTop)} Q${f(cx)} ${f(yTop + r * 0.25)} ${f(cx - r - r * 0.18)} ${f(yTop)}Z" fill="${roof}" ${line(p, w)}/>`;
  o += `<path d="M${f(cx)} ${f(yTip)} l0 ${f(-r * 0.4)}" ${line(p, w)}/>`;
  if (ice) {
    const sr = r * 0.32, sy = yTip - r * 0.4 - sr;
    let d = '';
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; d += `M${f(cx - Math.cos(a) * sr)} ${f(sy - Math.sin(a) * sr)} L${f(cx + Math.cos(a) * sr)} ${f(sy + Math.sin(a) * sr)} `; }
    o += `<path d="${d}" stroke="#5FA8D6" stroke-width="${f(r * 0.14)}" stroke-linecap="round"/><path d="${d}" stroke="#FFFFFF" stroke-width="${f(r * 0.06)}" stroke-linecap="round"/>`;
  } else o += `<path d="M${f(cx)} ${f(yTip - r * 0.4)} l${f(r * 0.5)} ${f(r * 0.18)} l${f(-r * 0.5)} ${f(r * 0.18)}Z" fill="${c.flag}" ${line(p, w * 0.8)}/>`;
  return o;
}

/** A wall block with a slate roof seen from the long side, a dark-wood band and rows of warm windows. */
export function hallBlock(p: Pal, x0: number, x1: number, yBase: number, yEave: number, yRidge: number, rows: number[], w = 3): string {
  const c = castlePal(p);
  let o = `<rect x="${f(x0)}" y="${f(yEave)}" width="${f(x1 - x0)}" height="${f(yBase - yEave)}" fill="${c.stone}" ${line(p, w)}/>`;
  o += `<path d="M${f(x0)} ${f(yEave + 10)} H${f(x1)}" stroke="${c.band}" stroke-width="${f(w * 2)}"/>`;
  const n = Math.max(2, Math.round((x1 - x0) / 70));
  for (const ry of rows) for (let i = 0; i < n; i++) {
    const cx = x0 + ((i + 0.5) * (x1 - x0)) / n;
    o += `<rect x="${f(cx - 11)}" y="${f(ry - 18)}" width="22" height="36" rx="10" fill="${p.window}" ${line(p, w * 0.8)}/>`;
  }
  o += `<path d="M${f(x0 - 14)} ${f(yEave)} L${f(x0 + 40)} ${f(yRidge)} L${f(x1 - 40)} ${f(yRidge)} L${f(x1 + 14)} ${f(yEave)}Z" fill="${c.roof}" ${line(p, w)}/>`;
  o += `<path d="M${f(x0 + 40)} ${f(yRidge)} L${f(x1 - 40)} ${f(yRidge)}" stroke="${c.roofShade}" stroke-width="${f(w * 2)}" stroke-linecap="round"/>`;
  return o;
}

/** A wing seen end-on: a gable facing the viewer. */
export function gableBlock(p: Pal, x0: number, x1: number, yBase: number, yEave: number, yRidge: number, rows: number[], w = 3): string {
  const c = castlePal(p);
  const cx = (x0 + x1) / 2;
  let o = `<rect x="${f(x0)}" y="${f(yEave)}" width="${f(x1 - x0)}" height="${f(yBase - yEave)}" fill="${c.stone}" ${line(p, w)}/>`;
  o += `<rect x="${f(cx + (x1 - x0) * 0.1)}" y="${f(yEave)}" width="${f((x1 - x0) * 0.4 - w / 2)}" height="${f(yBase - yEave)}" fill="${c.shade}" stroke="none"/>`;
  o += `<path d="M${f(x0)} ${f(yEave + 10)} H${f(x1)}" stroke="${c.band}" stroke-width="${f(w * 2)}"/>`;
  const n = Math.max(2, Math.round((x1 - x0) / 90));
  for (const ry of rows) for (let i = 0; i < n; i++) {
    const wx = x0 + ((i + 0.5) * (x1 - x0)) / n;
    o += `<rect x="${f(wx - 13)}" y="${f(ry - 22)}" width="26" height="44" rx="12" fill="${p.window}" ${line(p, w * 0.8)}/>`;
  }
  o += `<path d="M${f(x0 - 18)} ${f(yEave)} L${f(cx)} ${f(yRidge)} L${f(x1 + 18)} ${f(yEave)}Z" fill="${c.stone}" ${line(p, w)}/>`;
  o += `<path d="M${f(x0 - 18)} ${f(yEave)} L${f(cx)} ${f(yRidge)} L${f(x1 + 18)} ${f(yEave)}" fill="none" stroke="${c.roof}" stroke-width="${f(w * 5)}" stroke-linejoin="round"/>`;
  o += `<path d="M${f(x0 - 18)} ${f(yEave)} L${f(cx)} ${f(yRidge)} L${f(x1 + 18)} ${f(yEave)}" fill="none" ${line(p, w)}/>`;
  o += `<circle cx="${f(cx)}" cy="${f(yEave - (yEave - yRidge) * 0.42)}" r="${f((x1 - x0) * 0.06)}" fill="${p.window}" ${line(p, w * 0.8)}/>`;
  // carved roof-end at the top of the gable
  o += `<path d="M${f(cx)} ${f(yRidge)} q-14 -18 -4 -34 M${f(cx)} ${f(yRidge)} q14 -18 4 -34" fill="none" stroke="${c.band}" stroke-width="${f(w * 1.6)}" stroke-linecap="round"/>`;
  return o;
}

/**
 * The castle far away, seen from the north-east (from Snökullen, Backen, Stortorget and Hamnen, which all lie east of
 * it). Built from the same parts as the close view (castleFront) so it is recognisably the same castle: from left to
 * right, the gable end of the east wing (round window, carved roof-end), the east wing, Stjärntornet at the
 * north-east corner, the main hall with its centre tower and raspberry flag, and Istornet at the far (north-west)
 * corner, glowing, with its tall workshop windows. (x, y) = the middle of its base; s = 1 is about 480 px wide.
 */
export function castleFar(p: Pal, x: number, y: number, s: number): string {
  const c = castlePal(p);
  const w = 3 / s;
  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">` +
    `<path d="M-300 18 Q-270 -12 -220 -10 L190 -12 Q240 -12 260 18Z" fill="${p.rock}" ${line(p, w)}/>` +
    roundTower(p, 170, 30, -18, -200, -290, true, w) +
    hallBlock(p, -60, 170, -14, -124, -176, [-90, -50], w) +
    `<rect x="${f(40)}" y="-236" width="34" height="76" fill="${c.stone}" ${line(p, w)}/><path d="M33 -236 L57 -296 L81 -236Z" fill="${c.roof}" ${line(p, w)}/>` +
    `<path d="M57 -296 l0 -18" ${line(p, w)}/><path d="M57 -314 l22 8 l-22 8Z" fill="${c.flag}" ${line(p, w * 0.8)}/>` +
    hallBlock(p, -230, -60, 2, -96, -140, [-60, -24], w) +
    gableBlock(p, -296, -206, 8, -96, -176, [-58, -20], w) +
    roundTower(p, -60, 28, -4, -180, -262, false, w) +
    `</g>`
  );
}

/**
 * The castle seen from the south, from the garden in front of the gate: both wings end-on, the courtyard wall
 * with the gatehouse between them, the main hall and its centre tower behind, the two round towers at the back
 * corners (Istornet left, Stjärntornet right). Plan x (docs: 120-880) maps to screen x0 + (x - 120) * k.
 */
export function castleFront(p: Pal, x0: number, k: number, base: number): string {
  const c = castlePal(p);
  const X = (px: number) => x0 + (px - 120) * k;
  let o = '';
  // the two round towers at the back corners
  o += roundTower(p, X(120), 64, base - 300, base - 640, base - 800, true);
  o += roundTower(p, X(880), 54, base - 300, base - 600, base - 740, false);
  // the main hall at the back, with its centre tower
  o += hallBlock(p, X(150), X(850), base - 260, base - 520, base - 600, [base - 470, base - 380]);
  o += `<rect x="${f(X(500) - 40)}" y="${f(base - 700)}" width="80" height="110" fill="${c.stone}" ${line(p)}/>` +
    `<rect x="${f(X(500) - 11)}" y="${f(base - 676)}" width="22" height="36" rx="10" fill="${p.window}" ${line(p, 2.4)}/>` +
    `<path d="M${f(X(500) - 54)} ${f(base - 700)} L${f(X(500))} ${f(base - 830)} L${f(X(500) + 54)} ${f(base - 700)}Z" fill="${c.roof}" ${line(p)}/>` +
    `<path d="M${f(X(500))} ${f(base - 830)} l0 -40" ${line(p)}/><path d="M${f(X(500))} ${f(base - 870)} l44 16 l-44 16Z" fill="${c.flag}" ${line(p, 2.4)}/>`;
  // the middle block facing the courtyard: Balsalen's tall windows and the balcony, Entréhallen's doors
  o += hallBlock(p, X(360), X(640), base - 120, base - 400, base - 450, [base - 330]);
  o += `<path d="M${f(X(490))} ${f(base - 268)} H${f(X(620))}" stroke="${c.band}" stroke-width="10" stroke-linecap="round"/>` +
    Array.from({ length: 9 }, (_, i) => `<path d="M${f(X(490) + i * ((X(620) - X(490)) / 8))} ${f(base - 268)} v26" stroke="${c.band}" stroke-width="5"/>`).join('') +
    `<path d="M${f(X(490))} ${f(base - 242)} H${f(X(620))}" stroke="${c.band}" stroke-width="6"/>`;
  o += `<path d="M${f(X(500) - 50)} ${f(base - 120)} L${f(X(500) - 50)} ${f(base - 200)} Q${f(X(500))} ${f(base - 250)} ${f(X(500) + 50)} ${f(base - 200)} L${f(X(500) + 50)} ${f(base - 120)}Z" fill="${c.band}" ${line(p)}/>`;
  // the wings, end-on
  o += gableBlock(p, X(120), X(360), base, base - 330, base - 520, [base - 250, base - 120]);
  o += gableBlock(p, X(640), X(880), base, base - 330, base - 520, [base - 250, base - 120]);
  // the low courtyard wall and the gatehouse (towards the east, as on the map)
  o += `<rect x="${f(X(360))}" y="${f(base - 100)}" width="${f(X(640) - X(360))}" height="100" fill="${c.stone}" ${line(p)}/>` +
    `<path d="M${f(X(360))} ${f(base - 100)} H${f(X(640))}" stroke="${p.snow}" stroke-width="14" stroke-linecap="round"/>`;
  const gx = X(580);
  o += `<rect x="${f(gx - 80)}" y="${f(base - 230)}" width="160" height="230" fill="${c.stone}" ${line(p)}/>` +
    `<path d="M${f(gx - 98)} ${f(base - 230)} L${f(gx)} ${f(base - 330)} L${f(gx + 98)} ${f(base - 230)}Z" fill="${c.roof}" ${line(p)}/>` +
    `<path d="M${f(gx - 46)} ${f(base)} L${f(gx - 46)} ${f(base - 110)} Q${f(gx)} ${f(base - 170)} ${f(gx + 46)} ${f(base - 110)} L${f(gx + 46)} ${f(base)}Z" fill="${c.band}" ${line(p)}/>` +
    `<path d="M${f(gx)} ${f(base - 150)} V${f(base)}" stroke="${p.night ? '#3E3238' : '#4E3524'}" stroke-width="4"/>` +
    `<circle cx="${f(gx)}" cy="${f(base - 200)}" r="14" fill="${p.window}" ${line(p, 2.4)}/>`;
  // night: warm light spilling from the windows onto the snow
  if (p.night) o += `<ellipse cx="${f(X(500))}" cy="${f(base + 10)}" rx="${f((X(880) - X(120)) * 0.55)}" ry="40" fill="${p.window}" opacity="0.12" stroke="none"/>`;
  return o;
}

/** Across the courtyard: the other wing's long wall and roof, with a corner tower at the far end. */
export function courtyardView(towerAt: 'left' | 'right', ice: boolean) {
  return (p: Pal, t: number, span: number) => {
    const c = castlePal(p);
    const tx = towerAt === 'left' ? 120 : span - 120;
    return sky(p, 'room-sky-c', span) + (p.night ? stars(t, span, 300, 30) : '') + clouds(p, span, 6) +
      roundTower(p, tx, 120, 640, 120, -60, ice) +
      hallBlock(p, -200, span + 200, 640, 300, 200, [400, 520]) +
      `<rect x="-200" y="640" width="${span + 400}" height="400" fill="${p.snow}" ${line(p)}/><path d="M-200 650 H${span + 200}" stroke="${c.shade}" stroke-width="6"/>` + snowfall(t, span, 12, 0.8);
  };
}
