// "Snökullen": calm winter day. Soft sky, rounded hills, a small red cottage,
// rounded pines and slowly falling snow (style guide §10).
import { rand } from '../motion';
import type { Background } from './index';

const BG_LINE = 'stroke="#8FA8CF" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

function pine(x: number, y: number, s: number, fill = '#9ED6B6', shade = '#86C7A3'): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})" ${BG_LINE}>` +
    `<rect x="-7" y="-10" width="14" height="26" rx="5" fill="#B08868"/>` +
    `<path d="M0 -150 Q12 -118 34 -96 Q20 -94 16 -92 Q36 -66 56 -46 Q36 -40 30 -38 Q52 -18 70 -2 Q0 12 -70 -2 Q-52 -18 -30 -38 Q-36 -40 -56 -46 Q-36 -66 -16 -92 Q-20 -94 -34 -96 Q-12 -118 0 -150Z" fill="${fill}"/>` +
    `<path stroke="none" fill="${shade}" d="M8 -128 Q20 -108 34 -96 Q20 -94 16 -92 Q36 -66 56 -46 Q36 -40 30 -38 Q52 -18 70 -2 Q40 6 14 6 Q40 -20 26 -48 Q34 -80 8 -128Z"/>` +
    `<path stroke="none" fill="#FFFFFF" d="M-12 -96 Q0 -88 12 -96 Q4 -86 0 -86 Q-4 -86 -12 -96Z M-30 -40 Q0 -28 30 -40 Q12 -30 0 -30 Q-12 -30 -30 -40Z"/>` +
    `</g>`
  );
}

function cottage(x: number, y: number, s: number, night = false): string {
  const glow = night
    ? `<g stroke="none"><circle cx="-36" cy="-41" r="34" fill="#F6C945" opacity="0.25"/><circle cx="36" cy="-41" r="34" fill="#F6C945" opacity="0.25"/></g>`
    : '';
  return (
    `<g transform="translate(${x} ${y}) scale(${s})" ${BG_LINE}>` + glow +
    `<rect x="-60" y="-70" width="120" height="70" rx="6" fill="#D0614F"/>` +
    `<rect x="-14" y="-40" width="28" height="40" rx="4" fill="#8E3F37"/>` +
    `<rect x="-48" y="-52" width="24" height="22" rx="3" fill="#F6C945"/>` +
    `<rect x="24" y="-52" width="24" height="22" rx="3" fill="#F6C945"/>` +
    `<path d="M-74 -66 L0 -122 L74 -66 Q0 -58 -74 -66Z" fill="#FFFFFF"/>` +
    `<rect x="30" y="-128" width="16" height="30" rx="3" fill="#B5544A"/>` +
    `</g>`
  );
}

function snowfall(t: number, count: number, opacity: number): string {
  let flakes = '';
  for (let i = 0; i < count; i++) {
    // slow, gentle fall with a little sideways drift; wraps around
    const speed = 28 + rand(7, i) * 30; // px per second
    const x0 = rand(11, i) * 1920;
    const y = ((rand(13, i) * 1180 + t * speed) % 1180) - 60;
    const x = x0 + 18 * Math.sin(t * 0.6 + i);
    const r = 3 + rand(17, i) * 4;
    flakes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#FFFFFF" opacity="${opacity}"/>`;
  }
  return flakes;
}

/** Still stars that only breathe very slowly (no twinkling/flashing). */
function stars(t: number, count: number, maxY: number): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = rand(21, i) * 1920;
    const y = rand(23, i) * maxY;
    const r = 1.5 + rand(25, i) * 2.5;
    const o = 0.75 + 0.2 * Math.sin(t * 0.5 + i);
    out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#FFF8E1" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

/** Soft northern lights: wide translucent ribbons that drift slowly. */
function aurora(t: number): string {
  const band = (y: number, amp: number, color: string, o: number, ph: number) => {
    const pts: string[] = [];
    for (let x = -40; x <= 1960; x += 80) pts.push(`${x} ${(y + amp * Math.sin(x / 260 + t * 0.25 + ph)).toFixed(1)}`);
    return `<path d="M${pts.join(' L')}" fill="none" stroke="${color}" stroke-width="70" stroke-linecap="round" opacity="${o}"/>`;
  };
  return `<g>${band(170, 40, '#7FE0B8', 0.22, 0)}${band(240, 30, '#B49BEA', 0.18, 1.7)}${band(130, 25, '#9BE7D2', 0.15, 3.1)}</g>`;
}

function makeSnowyHill(night: boolean): Background {
  const line = night ? 'stroke="#8A9BD0" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"' : BG_LINE;
  return {
    id: night ? 'snowy-hill-night' : 'snowy-hill',
    name: night ? 'Snökullen på kvällen' : 'Snökullen',
    ground: 0.9,
    magicLight: night ? 1 : 0.5,
    render(t, w, h) {
      const sx = w / 1920;
      const sy = h / 1080;
      const sky = night
        ? '<stop offset="0" stop-color="#1E2A5C"/><stop offset="0.6" stop-color="#34407A"/><stop offset="1" stop-color="#4E5B9A"/>'
        : '<stop offset="0" stop-color="#CDEBFA"/><stop offset="0.7" stop-color="#EAF6FD"/><stop offset="1" stop-color="#F4FBFF"/>';
      const id = night ? 'bg-sky-n' : 'bg-sky';
      const sun = night
        ? `<circle cx="1580" cy="170" r="56" fill="#FFF3C8"/><circle cx="1604" cy="156" r="50" fill="#1E2A5C"/>`
        : `<circle cx="1580" cy="190" r="70" fill="#FFF1C1"/>`;
      const clouds = night
        ? ''
        : `<g fill="#FFFFFF" stroke="#B9D3EA" stroke-width="3" stroke-linejoin="round">
  <path d="M260 230 q0 -44 52 -44 q20 -40 70 -26 q42 -16 62 26 q44 4 40 44 Z"/>
  <path d="M1080 150 q0 -36 44 -36 q18 -34 60 -22 q36 -12 52 22 q38 4 34 36 Z"/>
</g>`;
      const pineFill = night ? '#4F8C7E' : undefined;
      const pineShade = night ? '#437A6E' : undefined;
      const P = (x: number, y: number, s2: number) => (night ? pine(x, y, s2, pineFill, pineShade).replace(BG_LINE, line) : pine(x, y, s2));
      return `<g transform="scale(${sx} ${sy})">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${sky}</linearGradient></defs>
<rect width="1920" height="1080" fill="url(#${id})"/>
${night ? stars(t, 60, 520) + aurora(t) : ''}
${sun}
${clouds}
<path d="M-20 640 Q300 520 640 600 Q980 500 1300 590 Q1620 520 1940 600 V1100 H-20Z" fill="${night ? '#7F8FC4' : '#E4F1F9'}" ${line}/>
${cottage(1610, 600, 0.9, night)}
${P(1470, 650, 0.75)}${P(1790, 650, 0.95)}${P(1880, 670, 0.7)}
${P(250, 700, 1.0)}${P(110, 720, 0.8)}
<path d="M-20 760 Q480 680 980 740 Q1460 690 1940 750 V1100 H-20Z" fill="${night ? '#C9D3EE' : '#FFFFFF'}" ${line}/>
<path d="M200 860 Q600 830 900 870 M1150 900 Q1450 870 1750 905" fill="none" stroke="${night ? '#B3BFE2' : '#DCEBF7'}" stroke-width="8" stroke-linecap="round"/>
${snowfall(t, night ? 24 : 46, night ? 0.8 : 0.9)}
</g>`;
    },
  };
}

export const snowyHill = makeSnowyHill(false);
export const snowyHillNight = makeSnowyHill(true);

/** Title backdrop: deep blue, still stars and slow snow. */
export const titleNight: Background = {
  id: 'title-night',
  name: 'Titelruta',
  ground: 0.9,
  magicLight: 1,
  render(t, w, h) {
    return `<g transform="scale(${w / 1920} ${h / 1080})">
<defs><radialGradient id="bg-title" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#3A4A8C"/><stop offset="1" stop-color="#1A2350"/></radialGradient></defs>
<rect width="1920" height="1080" fill="url(#bg-title)"/>
${stars(t, 80, 1080)}
<path d="M-20 980 Q480 930 980 960 Q1460 935 1940 970 V1100 H-20Z" fill="#C9D3EE" stroke="#8A9BD0" stroke-width="3"/>
${snowfall(t, 30, 0.85)}
</g>`;
  },
};
