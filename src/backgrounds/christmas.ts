// Christmas in the castle (episode 2): the tree with its presents, the mora clock, the advent star, the candlestick,
// the straw goat, the plate shelf and the long Christmas table. Drawn into the castle's own rooms (see the
// familjerummet-jul and familjerummet-julbord places), so the room stays recognisable at Christmas too
// (docs/world-design.md §1, rule 8). Colours from the episode's room palette (BASE, dimmed for evening).
import { f } from './kit';

export const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function mix(c: string, tint: string, a: number): string {
  if (a <= 0) return c;
  const x = hex(c);
  const y = hex(tint);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * a).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export interface RoomPal {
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

export const BASE: RoomPal = {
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

export function dimmed(a: number): RoomPal {
  const tint = '#2E3A6E';
  const out = { ...BASE };
  for (const k of Object.keys(out) as (keyof RoomPal)[]) if (k !== 'glow') out[k] = mix(BASE[k], tint, k === 'line' ? a * 0.4 : a);
  return out;
}

export const ln = (c: RoomPal, w = 3) => `stroke="${c.line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

export const rect = (c: RoomPal, x: number, y: number, w: number, h: number, fill: string, rx = 8, sw = 3) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" fill="${fill}" ${sw ? ln(c, sw) : ''}/>`;

/** A clip that is everything except the given window rectangles (so the far view shows through). */
function wallClip(id: string, span: number, holes: [number, number, number, number][]): string {
  const big = `M-300 -300 H${f(span + 300)} V1400 H-300Z`;
  const hs = holes.map(([x, y, w, h]) => `M${f(x)} ${f(y)} h${f(w)} v${f(h)} h${f(-w)}Z`).join(' ');
  return `<defs><clipPath id="${id}"><path d="${big} ${hs}" clip-rule="evenodd"/></clipPath></defs>`;
}

let glowN = 0;
export function softGlow(x: number, y: number, r: number, col: string, o: number): string {
  const id = `glow${glowN++ % 1000}`;
  return (
    `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${o}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})"/>`
  );
}

export function flake(x: number, y: number, r: number, stroke: string, w = 3): string {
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

export function christmasTree(c: RoomPal, x: number, base: number, top: number): string {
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

export function presents(c: RoomPal, x: number, y: number): string {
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

export function candle(c: RoomPal, t: number, x: number, y: number, h: number, ph = 0): string {
  const sway = 3 * Math.sin(t * 1.6 + ph);
  return (
    softGlow(x, y - h - 16, 46, c.glow, 0.5) +
    `<rect x="${x - 10}" y="${y - h}" width="20" height="${h}" rx="6" fill="${c.frame}" ${ln(c, 2)}/>` +
    `<path d="M${x - 7} ${y - h - 4} Q${f(x - 6 + sway)} ${y - h - 20} ${f(x + sway)} ${y - h - 30} Q${f(x + 6 + sway)} ${y - h - 20} ${x + 7} ${y - h - 4}Z" fill="${c.yellow}"/>`
  );
}

export function adventStar(c: RoomPal, x: number, y: number): string {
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

export function candlestick(c: RoomPal, x: number, y: number): string {
  let out = softGlow(x, y - 50, 150, c.glow, 0.4) + `<path d="M${x - 110} ${y} L${x} ${y - 80} L${x + 110} ${y}Z" fill="${c.wood}" ${ln(c)}/>`;
  for (let i = -3; i <= 3; i++) {
    const bx = x + i * 28;
    const by = y - 80 + Math.abs(i) * (80 / 3.4) - 4;
    out += `<path d="M${bx - 7} ${f(by)} Q${bx} ${f(by - 26)} ${bx + 7} ${f(by)}Z" fill="#FFE9A8" ${ln(c, 2)}/>`;
  }
  return out;
}

export function strawGoat(c: RoomPal, x: number, y: number): string {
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

export function moraClock(c: RoomPal, t: number, x: number): string {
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

export function plateShelf(c: RoomPal, x: number, y: number): string {
  let out = `<g ${ln(c)}><rect x="${x - 200}" y="${y}" width="400" height="20" rx="6" fill="${c.wood}"/>`;
  [c.teal, c.rasp, c.yellow, c.teal].forEach((col, i) => {
    const px = x - 150 + i * 100;
    out += `<circle cx="${px}" cy="${y - 42}" r="42" fill="${c.frame}"/><circle cx="${px}" cy="${y - 42}" r="26" fill="none" stroke="${col}" stroke-width="6"/>`;
  });
  return out + `</g>`;
}

export const TABLE_TOP = 752;

export function christmasTable(c: RoomPal, t: number, x0: number, x1: number): string {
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
