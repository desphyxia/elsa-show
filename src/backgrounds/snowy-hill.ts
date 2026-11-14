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

function cottage(x: number, y: number, s: number): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${s})" ${BG_LINE}>` +
    `<rect x="-60" y="-70" width="120" height="70" rx="6" fill="#D0614F"/>` +
    `<rect x="-14" y="-40" width="28" height="40" rx="4" fill="#8E3F37"/>` +
    `<rect x="-48" y="-52" width="24" height="22" rx="3" fill="#F6C945"/>` +
    `<rect x="24" y="-52" width="24" height="22" rx="3" fill="#F6C945"/>` +
    `<path d="M-74 -66 L0 -122 L74 -66 Q0 -58 -74 -66Z" fill="#FFFFFF"/>` +
    `<rect x="30" y="-128" width="16" height="30" rx="3" fill="#B5544A"/>` +
    `</g>`
  );
}

export const snowyHill: Background = {
  id: 'snowy-hill',
  name: 'Snökullen',
  ground: 0.9,
  render(t, w, h) {
    const sx = w / 1920;
    const sy = h / 1080;
    let flakes = '';
    for (let i = 0; i < 46; i++) {
      // slow, gentle fall with a little sideways drift; wraps around
      const speed = 28 + rand(7, i) * 30; // px per second
      const x0 = rand(11, i) * 1920;
      const y = ((rand(13, i) * 1180 + t * speed) % 1180) - 60;
      const x = x0 + 18 * Math.sin(t * 0.6 + i);
      const r = 3 + rand(17, i) * 4;
      flakes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#FFFFFF" opacity="0.9"/>`;
    }
    return `<g transform="scale(${sx} ${sy})">
<defs><linearGradient id="bg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDEBFA"/><stop offset="0.7" stop-color="#EAF6FD"/><stop offset="1" stop-color="#F4FBFF"/></linearGradient></defs>
<rect width="1920" height="1080" fill="url(#bg-sky)"/>
<circle cx="1580" cy="190" r="70" fill="#FFF1C1"/>
<g fill="#FFFFFF" stroke="#B9D3EA" stroke-width="3" stroke-linejoin="round">
  <path d="M260 230 q0 -44 52 -44 q20 -40 70 -26 q42 -16 62 26 q44 4 40 44 Z"/>
  <path d="M1080 150 q0 -36 44 -36 q18 -34 60 -22 q36 -12 52 22 q38 4 34 36 Z"/>
</g>
<path d="M-20 640 Q300 520 640 600 Q980 500 1300 590 Q1620 520 1940 600 V1100 H-20Z" fill="#E4F1F9" ${BG_LINE}/>
${cottage(1610, 600, 0.9)}
${pine(1470, 650, 0.75)}${pine(1790, 650, 0.95)}${pine(1880, 670, 0.7)}
${pine(250, 700, 1.0)}${pine(110, 720, 0.8)}
<path d="M-20 760 Q480 680 980 740 Q1460 690 1940 750 V1100 H-20Z" fill="#FFFFFF" ${BG_LINE}/>
<path d="M200 860 Q600 830 900 870 M1150 900 Q1450 870 1750 905" fill="none" stroke="#DCEBF7" stroke-width="8" stroke-linecap="round"/>
${flakes}
</g>`;
  },
};
