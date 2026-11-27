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

/**
 * The castle far off on the horizon: the same silhouette as on the world maps (tools/world-maps.cjs, castle()),
 * a pale stone hall, slim towers with slate roofs and raspberry pennants, and Elsa's ice tower on the left.
 * (x, y) is the foot of the rock it stands on; s = 1 is about 140 px wide.
 */
export function castle(p: Pal, x: number, y: number, s: number): string {
  const S = (v: number) => v * s;
  const stone = p.night ? '#B9BCD8' : '#F1EEE6';
  const stoneShade = p.night ? '#A3A7CB' : '#DCD6C8';
  const roof = p.night ? '#6C7BA8' : '#8FA0C0';
  const rasp = '#D9577A';
  const ice = p.night ? '#BFE6FA' : '#CFEFFC';
  const ice2 = '#9BD9F7';
  const win = p.night ? '#F6C945' : '#F2D58A';
  const ol = `stroke="${p.line}" stroke-width="${f(Math.max(2, S(1.6)))}" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d: string, fill: string) => `<path d="${d}" fill="${fill}" ${ol}/>`;
  const R = (rx: number, ry: number, w: number, h: number, fill: string) => `<rect x="${f(rx)}" y="${f(ry)}" width="${f(w)}" height="${f(h)}" rx="${f(S(1))}" fill="${fill}" ${ol}/>`;
  const tower = (tx: number, ty: number, w: number, h: number, roofH: number, isIce = false) => {
    if (isIce)
      return (
        (p.night ? `<ellipse cx="${f(tx)}" cy="${f(ty - h * 0.6)}" rx="${f(w * 1.8)}" ry="${f(h)}" fill="${ice}" opacity="0.35"/>` : '') +
        P(`M${f(tx - w / 2)} ${f(ty)} L${f(tx - w * 0.42)} ${f(ty - h)} L${f(tx + w * 0.42)} ${f(ty - h)} L${f(tx + w / 2)} ${f(ty)} Z`, ice) +
        P(`M${f(tx - w * 0.55)} ${f(ty - h)} L${f(tx)} ${f(ty - h - roofH * 1.25)} L${f(tx + w * 0.55)} ${f(ty - h)} Z`, ice2) +
        `<circle cx="${f(tx)}" cy="${f(ty - h - roofH * 1.25 - S(6))}" r="${f(S(4))}" fill="#FFFFFF" ${ol}/>`
      );
    return (
      R(tx - w / 2, ty - h, w, h, stone) +
      `<rect x="${f(tx + w * 0.05)}" y="${f(ty - h)}" width="${f(w * 0.45)}" height="${f(h)}" fill="${stoneShade}"/>` +
      P(`M${f(tx - w * 0.62)} ${f(ty - h)} L${f(tx)} ${f(ty - h - roofH)} L${f(tx + w * 0.62)} ${f(ty - h)} Z`, roof) +
      `<path d="M${f(tx)} ${f(ty - h - roofH)} l0 ${f(-S(8))}" ${ol}/>` +
      P(`M${f(tx)} ${f(ty - h - roofH - S(8))} l${f(S(8))} ${f(S(3))} l${f(-S(8))} ${f(S(3))} Z`, rasp) +
      `<rect x="${f(tx - S(2.5))}" y="${f(ty - h * 0.7)}" width="${f(S(5))}" height="${f(S(8))}" rx="${f(S(2))}" fill="${win}"/>`
    );
  };
  let out = P(`M${f(x - S(70))} ${f(y + S(14))} Q${f(x - S(60))} ${f(y - S(6))} ${f(x - S(30))} ${f(y - S(4))} L${f(x + S(40))} ${f(y - S(4))} Q${f(x + S(66))} ${f(y - S(4))} ${f(x + S(72))} ${f(y + S(14))} Z`, p.rock);
  out += tower(x + S(30), y - S(4), S(14), S(58), S(26));
  out += R(x - S(36), y - S(40), S(72), S(36), stone) + `<rect x="${f(x + S(4))}" y="${f(y - S(40))}" width="${f(S(32))}" height="${f(S(36))}" fill="${stoneShade}"/>`;
  out += P(`M${f(x - S(40))} ${f(y - S(40))} L${f(x - S(26))} ${f(y - S(60))} L${f(x + S(26))} ${f(y - S(60))} L${f(x + S(40))} ${f(y - S(40))} Z`, roof);
  for (const wx of [-26, -14, 14, 26]) out += `<rect x="${f(x + S(wx) - S(3))}" y="${f(y - S(30))}" width="${f(S(6))}" height="${f(S(11))}" rx="${f(S(3))}" fill="${win}"/>`;
  out += tower(x, y - S(56), S(16), S(22), S(30));
  out += tower(x + S(48), y - S(2), S(16), S(46), S(24));
  out += tower(x - S(50), y - S(2), S(18), S(60), S(26), true);
  return out;
}
