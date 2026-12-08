// Shared pieces for the many smaller rooms and places: a room template (walls, windows, floor, the view out of the
// windows), the views out of the castle's windows on each side (so every room on that side sees the same thing,
// docs/world-design.md §1 rule 8), and small props that turn up in many rooms (shelves, jars, barrels, crates,
// lanterns, portraits, rugs). Places built with these are in places-castle.ts, places-town.ts and places-land.ts.
import type { Background, DepthObject, Surface } from './index';
import { softGlow } from './christmas';
import { aurora, castlePal, clouds, f, hallBlock, hills, line, pineRow, roundTower, sky, snowfall, stars, sunOrMoon, type Pal } from './kit';
import { archHole, boardFloor, clockTower, flame, townFar, windowFrame } from './places';

export type Two = [string, string];
/** Everything a room's own drawing needs: the palette, colours picked for day or evening, and the room's lines. */
export interface Ctx {
  p: Pal;
  n: boolean;
  /** Pick the day or evening colour. */
  c: (pair: Two) => string;
  L: (w?: number) => string;
  wallBot: number;
  floorY: number;
}

export interface RoomSpec {
  width?: number;
  wallBot?: number;
  wall: Two;
  /** A lower panel along the wall (wainscot), drawn up to this height above the floor. */
  panel?: { col: Two; h: number };
  beam?: Two;
  /** Board floor colours (fill, board lines); `stoneFloor` draws flags instead. */
  floor: Two;
  board: Two;
  stoneFloor?: boolean;
  /** Stone blocks drawn over the wall (cellars, towers, the secret stair). */
  stones?: Two;
  /** A vaulted ceiling instead of the flat beam band. */
  vault?: boolean;
  windows?: [number, number][];
  winTop?: number;
  winBot?: number;
  /** Arched windows (default) or square ones. */
  square?: boolean;
  trim?: Two;
  /** What is seen out of the windows (drawn at depth 0.8, close to the wall so it stays in its windows). */
  view?: (p: Pal, t: number, span: number) => string;
  /** The room's own things on the wall layer, behind the characters. */
  wallDecor?: (k: Ctx, t: number, span: number) => string;
  /** Things on the floor at depth 1 (rugs, things standing in the room). */
  floorDecor?: (k: Ctx, t: number, span: number) => string;
  /** Framing in front of the characters. */
  front?: (k: Ctx, t: number, span: number) => string;
  objects?: (k: Ctx) => DepthObject[];
  surfaces?: Record<string, Surface>;
  /** Warm evening light: [x, y, radius] on the wall layer. */
  glow?: [number, number, number][];
  magic?: number;
}

/** A room seen facing one wall: the template used by most of the castle's rooms. */
export function room(p: Pal, id: string, name: string, s: RoomSpec): Background {
  const n = p.night;
  const wallBot = s.wallBot ?? 840, floorY = wallBot + 28;
  const k: Ctx = { p, n, c: (pair) => (n ? pair[1] : pair[0]), L: (w = 3) => line(p, w), wallBot, floorY };
  const winTop = s.winTop ?? 240, winBot = s.winBot ?? 620;
  const wins = s.windows ?? [];
  const hole = ([a, b]: [number, number]) => (s.square ? `M${a} ${winBot} V${winTop} H${b} V${winBot}Z` : archHole(a, b, winTop, winBot));
  const layers: Background['layers'] = [];
  if (wins.length) layers.push({ depth: 0.8, draw: (t, span) => (s.view ?? hillView)(p, t, span) });
  layers.push({
    depth: 0.92,
    draw: (t, span) => {
      const right = span + 200;
      let o = `<path fill-rule="evenodd" d="M-200 -200 H${right} V${wallBot} H-200Z ${wins.map(hole).join(' ')}" fill="${k.c(s.wall)}" ${k.L()}/>`;
      if (s.stones) o += stoneBlocks(k, -200, right, 60, wallBot, s.stones, wins);
      if (s.panel) o += `<rect x="-200" y="${wallBot - s.panel.h}" width="${right + 200}" height="${s.panel.h}" fill="${k.c(s.panel.col)}" ${k.L()}/>`;
      if (s.vault) {
        o += `<path d="M-200 -200 H${right} V140 ${Array.from({ length: Math.ceil((right + 200) / 480) }, (_, i) => { const x1 = right - i * 480, x0 = x1 - 480; return `Q${x1 - 240} -10 ${x0} 140`; }).join(' ')} Z" fill="${k.c(s.beam ?? ['#9A7558', '#3E3452'])}" ${k.L()}/>`;
      } else o += `<rect x="-200" y="-200" width="${right + 200}" height="300" fill="${k.c(s.beam ?? ['#9A7558', '#3E3452'])}" ${k.L()}/>`;
      const trim = k.c(s.trim ?? ['#8A5A3B', '#4A3F5E']);
      for (const [a, b] of wins) {
        if (s.square) {
          o += `<path d="M${(a + b) / 2} ${winTop} V${winBot} M${a} ${(winTop + winBot) / 2} H${b}" stroke="${trim}" stroke-width="12"/><rect x="${a}" y="${winTop}" width="${b - a}" height="${winBot - winTop}" fill="none" stroke="${trim}" stroke-width="12"/><rect x="${a}" y="${winTop}" width="${b - a}" height="${winBot - winTop}" fill="none" ${k.L()}/>` +
            `<rect x="${a - 24}" y="${winBot}" width="${b - a + 48}" height="18" rx="6" fill="${trim}" ${k.L()}/>`;
        } else o += windowFrame(p, a, b, winTop, winBot, trim);
      }
      if (s.wallDecor) o += s.wallDecor(k, t, span);
      if (n) for (const [x, y, r] of s.glow ?? [[960, 360, 560]]) o += softGlow(x, y, r, '#F6C945', 0.22);
      return o;
    },
  });
  layers.push({
    depth: 1,
    draw: (t, span) => (s.stoneFloor ? stoneFloor(k, span, k.c(s.floor), k.c(s.board)) : boardFloor(p, span, wallBot, k.c(s.floor), k.c(s.board))) + (s.floorDecor?.(k, t, span) ?? ''),
  });
  if (s.front) layers.push({ depth: 1.3, front: true, draw: (t, span) => s.front!(k, t, span) });
  return {
    id,
    name,
    ground: 0.9,
    width: s.width ?? 1.2,
    magicLight: s.magic ?? (n ? 1 : 0.6),
    floor: { back: floorY / 1080, scale: 0.7, parallax: 0.92 },
    layers,
    ...(s.objects ? { objects: s.objects(k) } : {}),
    ...(s.surfaces ? { surfaces: s.surfaces } : {}),
  };
}

/** Furniture among the characters (a table, a desk, a bench): a top at `top`, standing at depth z. */
export function furniture(k: Ctx, z: number, draw: (legY: number, t: number) => string): DepthObject {
  return { z, depth: 1 + (0.92 - 1) * z, draw: (t) => draw(972 + (k.floorY - 972) * z, t) };
}
/** A plain table: top from x0 to x1 at `top`, two legs, at depth z. Extra things on it come from `on`. */
export function table(k: Ctx, x0: number, x1: number, top: number, z: number, col: Two, on: (t: number) => string = () => ''): DepthObject {
  return furniture(k, z, (legY, t) =>
    `<g ${k.L()}><rect x="${x0}" y="${top}" width="${x1 - x0}" height="22" rx="6" fill="${k.c(col)}"/>` +
    [x0 + 30, x1 - 50].map((x) => `<rect x="${x}" y="${top + 22}" width="20" height="${f(legY - top - 22)}" fill="${k.c(col)}"/>`).join('') + `</g>` + on(t));
}

// ---------------------------------------------------------------- stone, for cellars, towers and secret stairs
export function stoneBlocks(k: Ctx, x0: number, x1: number, y0: number, y1: number, col: Two, skip: [number, number][] = []): string {
  let o = '';
  for (let y = y0, r = 0; y < y1 - 20; y += 56, r++) for (let x = x0 + (r % 2) * 50; x < x1; x += 100) {
    if (skip.some(([a, b]) => x > a - 100 && x < b)) continue;
    o += `<rect x="${x + 4}" y="${y + 4}" width="92" height="48" rx="12" fill="none" stroke="${k.c(col)}" stroke-width="4"/>`;
  }
  return o;
}
export function stoneFloor(k: Ctx, span: number, fill: string, seam: string): string {
  let o = `<rect x="-200" y="${k.wallBot}" width="${span + 400}" height="${1300 - k.wallBot}" fill="${fill}" ${k.L()}/>`;
  for (let y = k.wallBot + 50, r = 0; y < 1300; y += 50 + r * 14, r++) {
    o += `<path d="M-200 ${y} H${span + 200}" stroke="${seam}" stroke-width="4"/>`;
    for (let x = -200 + (r % 2) * 90; x < span + 200; x += 180 + r * 20) o += `<path d="M${x} ${y} l-10 ${50 + r * 14}" stroke="${seam}" stroke-width="4"/>`;
  }
  return o;
}

// ---------------------------------------------------------------- views out of the castle's windows
/** North: the wooded hillside behind the castle (Kälkbacken's slope is up there). */
export function hillView(p: Pal, t: number, span: number): string {
  return sky(p, 'room-sky-n', span) + (p.night ? stars(t, span, 420, 40) + aurora(t, span) : '') + clouds(p, span, 4) +
    hills(p, span, 470, 30, p.far, 401) + pineRow(p, span, 520, 130, 0.4, 0.6, 402) + hills(p, span, 600, 14, p.snow, 403, 700) + pineRow(p, span, 640, 260, 0.6, 0.8, 404) + snowfall(t, span, 12, 0.8);
}
/** West: the snowy land west of the castle rise. */
export function westView(p: Pal, t: number, span: number): string {
  return sky(p, 'room-sky-w', span) + (p.night ? stars(t, span, 400, 40) : '') + sunOrMoon(p, 1500, 300) +
    hills(p, span, 540, 30, p.far, 341) + pineRow(p, span, 580, 120, 0.35, 0.5, 342) + hills(p, span, 620, 12, p.snow, 343, 700) + snowfall(t, span, 12, 0.8);
}
/** East: the town's roofs and the clock tower below, the fjord beyond (as through Tronsalen's windows). */
export function townView(p: Pal, t: number, span: number): string {
  let o = sky(p, 'room-sky-e', span) + (p.night ? stars(t, span, 380, 40) : '') + sunOrMoon(p, 300, 280) + hills(p, span, 470, 16, p.far, 411) +
    `<rect x="-200" y="480" width="${span + 400}" height="120" fill="${p.water[1]}" ${line(p)}/>`;
  for (let x = -100, i = 0; x < span + 100; x += 90, i++) if (Math.abs(x - 1180) > 60) o += townFar(p, x, 640 + (i % 3) * 8, 0.3 + (i % 2) * 0.04, i);
  return o + clockTower(p, t, 1180, 650, 0.34) + snowfall(t, span, 12, 0.8);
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
/** South from the middle block: the courtyard below with its wall and gatehouse, the town's roofs and the fjord. */
export function southView(p: Pal, t: number, span: number): string {
  const c = castlePal(p);
  let o = sky(p, 'room-sky-s', span) + (p.night ? stars(t, span, 380, 40) + aurora(t, span) : '') + sunOrMoon(p, 1500, 220) + hills(p, span, 430, 14, p.far, 421) +
    `<rect x="-200" y="440" width="${span + 400}" height="140" fill="${p.water[0]}" ${line(p)}/>`;
  for (let x = 1100, i = 0; x < span + 100; x += 90, i++) o += townFar(p, x, 560 + (i % 3) * 8, 0.28, i + 3);
  o += `<rect x="-200" y="600" width="${span + 400}" height="120" fill="${c.stone}" ${line(p)}/><path d="M-200 600 H${span + 200}" stroke="${p.snow}" stroke-width="14"/>` +
    `<rect x="1040" y="500" width="200" height="220" fill="${c.stone}" ${line(p)}/><path d="M1020 500 L1140 400 L1260 500Z" fill="${c.roof}" ${line(p)}/><circle cx="1140" cy="550" r="18" fill="${p.window}" ${line(p, 2)}/>` +
    `<rect x="-200" y="720" width="${span + 400}" height="400" fill="${p.snow}" ${line(p)}/>`;
  return o + snowfall(t, span, 12, 0.8);
}

// ---------------------------------------------------------------- props
export const COLS = ['#D9577A', '#F2C14E', '#5FA8D6', '#78C29A', '#B9A2D8', '#EE9B3A', '#96D4F4'];
export function hangLantern(k: Ctx, x: number, y: number, top = 100): string {
  return (k.n ? softGlow(x, y + 30, 140, '#F6C945', 0.6) : '') +
    `<g ${k.L(2.5)}><path d="M${x} ${top} V${y}" stroke="#5A4A52" stroke-width="4"/><rect x="${x - 20}" y="${y}" width="40" height="52" rx="8" fill="${k.n ? '#F6C945' : '#FFF4E0'}"/><path d="M${x - 24} ${y} h48 l-10 -14 h-28Z M${x - 20} ${y + 52} h40" fill="#5A4A52"/></g>`;
}
export function wallLantern(k: Ctx, x: number, y: number): string {
  return (k.n ? softGlow(x, y, 130, '#F6C945', 0.6) : '') +
    `<g ${k.L(2.5)}><path d="M${x - 30} ${y + 40} h30 v-20" fill="none" stroke="#5A4A52" stroke-width="5"/><rect x="${x - 18}" y="${y - 24}" width="36" height="46" rx="7" fill="${k.n ? '#F6C945' : '#FFF4E0'}"/><path d="M${x - 22} ${y - 24} h44 l-9 -13 h-26Z" fill="#5A4A52"/></g>`;
}
export function candle(k: Ctx, t: number, x: number, y: number, s = 1): string {
  return (k.n ? softGlow(x, y - 56 * s, 70 * s, '#F6C945', 0.7) : '') +
    `<g ${k.L(2)}><rect x="${f(x - 8 * s)}" y="${f(y - 40 * s)}" width="${f(16 * s)}" height="${f(40 * s)}" rx="4" fill="#FFF4E0"/><ellipse cx="${x}" cy="${y}" rx="${f(20 * s)}" ry="${f(6 * s)}" fill="#E0B44A"/></g>` + flame(t, x, y - 40 * s, 0.22 * s, x);
}
export function shelf(k: Ctx, x0: number, x1: number, y: number, col: Two = ['#B08868', '#6E5A70']): string {
  return `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="18" rx="5" fill="${k.c(col)}" ${k.L()}/>`;
}
export function jar(k: Ctx, x: number, y: number, col: string, s = 1): string {
  return `<g ${k.L(2)}><rect x="${f(x - 20 * s)}" y="${f(y - 52 * s)}" width="${f(40 * s)}" height="${f(52 * s)}" rx="${f(10 * s)}" fill="#E8F6FF" opacity="0.85"/><rect x="${f(x - 17 * s)}" y="${f(y - 34 * s)}" width="${f(34 * s)}" height="${f(32 * s)}" rx="${f(8 * s)}" fill="${col}"/>` +
    `<rect x="${f(x - 22 * s)}" y="${f(y - 60 * s)}" width="${f(44 * s)}" height="${f(12 * s)}" rx="4" fill="${COLS[Math.abs(Math.round(x)) % COLS.length]}"/></g>`;
}
export function bottle(k: Ctx, x: number, y: number, col: string, s = 1): string {
  return `<g ${k.L(2)}><path d="M${f(x - 16 * s)} ${y} V${f(y - 50 * s)} Q${f(x - 16 * s)} ${f(y - 64 * s)} ${f(x - 6 * s)} ${f(y - 70 * s)} V${f(y - 90 * s)} H${f(x + 6 * s)} V${f(y - 70 * s)} Q${f(x + 16 * s)} ${f(y - 64 * s)} ${f(x + 16 * s)} ${f(y - 50 * s)} V${y}Z" fill="${col}"/><rect x="${f(x - 12 * s)}" y="${f(y - 44 * s)}" width="${f(24 * s)}" height="${f(20 * s)}" rx="3" fill="#FFF4E0"/></g>`;
}
export function sack(k: Ctx, x: number, y: number, s = 1, col: Two = ['#E8D2A8', '#A89A8E'], label?: string): string {
  return `<g ${k.L(3)}><path d="M${f(x - 60 * s)} ${y} Q${f(x - 70 * s)} ${f(y - 110 * s)} ${f(x - 30 * s)} ${f(y - 130 * s)} Q${x} ${f(y - 150 * s)} ${f(x + 30 * s)} ${f(y - 130 * s)} Q${f(x + 70 * s)} ${f(y - 110 * s)} ${f(x + 60 * s)} ${y}Z" fill="${k.c(col)}"/>` +
    `<path d="M${f(x - 20 * s)} ${f(y - 132 * s)} q${f(20 * s)} ${f(14 * s)} ${f(40 * s)} 0" fill="none"/>${label ?? ''}</g>`;
}
export function crate(k: Ctx, x: number, y: number, w: number, h: number, col: Two = ['#C99A6B', '#6E5A70']): string {
  return `<g ${k.L(3)}><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${k.c(col)}"/><path d="M${x} ${y - h} L${x + w} ${y} M${x + w} ${y - h} L${x} ${y} M${x} ${y - h / 2} H${x + w}" stroke="${k.n ? '#4A3F5E' : '#8A5A3B'}" stroke-width="6"/><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="none"/></g>`;
}
export function barrel(k: Ctx, x: number, y: number, s = 1, col: Two = ['#B08868', '#6E5A70']): string {
  return `<g ${k.L(3)}><path d="M${f(x - 50 * s)} ${y} Q${f(x - 66 * s)} ${f(y - 70 * s)} ${f(x - 50 * s)} ${f(y - 140 * s)} H${f(x + 50 * s)} Q${f(x + 66 * s)} ${f(y - 70 * s)} ${f(x + 50 * s)} ${y}Z" fill="${k.c(col)}"/>` +
    `<path d="M${f(x - 58 * s)} ${f(y - 30 * s)} H${f(x + 58 * s)} M${f(x - 58 * s)} ${f(y - 110 * s)} H${f(x + 58 * s)}" stroke="#5A4A52" stroke-width="${f(7 * s)}"/></g>`;
}
export function chest(k: Ctx, x: number, y: number, w: number, col: string, open = false): string {
  const h = w * 0.55;
  return `<g ${k.L(3)}><rect x="${x}" y="${f(y - h)}" width="${w}" height="${f(h)}" rx="8" fill="${col}"/>` +
    (open ? `<path d="M${x} ${f(y - h)} L${x + 14} ${f(y - h - w * 0.4)} H${x + w + 14} L${x + w} ${f(y - h)}Z" fill="${col}"/>` : `<path d="M${x} ${f(y - h)} Q${x + w / 2} ${f(y - h - w * 0.3)} ${x + w} ${f(y - h)}Z" fill="${col}"/>`) +
    `<path d="M${x + w * 0.2} ${f(y - h - (open ? 0 : w * 0.18))} V${y} M${x + w * 0.8} ${f(y - h - (open ? 0 : w * 0.18))} V${y}" stroke="#B8913A" stroke-width="8"/><rect x="${f(x + w / 2 - 12)}" y="${f(y - h - 4)}" width="24" height="26" rx="4" fill="#F2C14E"/></g>`;
}
/** A framed portrait: a head and shoulders, with an optional hat (`hat` is a path in the head's frame, 0,0 = the head's top). */
export function portrait(k: Ctx, x: number, y: number, w: number, frame: string, coat: string, hair: string, hat = ''): string {
  const h = w * 1.25, cx = x + w / 2, hy = y + h * 0.42;
  return `<g ${k.L(3)}><rect x="${x - 14}" y="${y - 14}" width="${w + 28}" height="${f(h + 28)}" rx="6" fill="${frame}"/><rect x="${x}" y="${y}" width="${w}" height="${f(h)}" fill="${k.n ? '#5E6A9A' : '#CFE3EE'}"/>` +
    `<path d="M${f(x + w * 0.12)} ${f(y + h)} Q${f(x + w * 0.15)} ${f(y + h * 0.66)} ${cx} ${f(y + h * 0.64)} Q${f(x + w * 0.85)} ${f(y + h * 0.66)} ${f(x + w * 0.88)} ${f(y + h)}Z" fill="${coat}"/>` +
    `<circle cx="${cx}" cy="${f(hy)}" r="${f(w * 0.2)}" fill="#FDE7D6"/><path d="M${f(cx - w * 0.21)} ${f(hy)} Q${cx} ${f(hy - w * 0.36)} ${f(cx + w * 0.21)} ${f(hy)} Q${f(cx + w * 0.1)} ${f(hy - w * 0.12)} ${f(cx - w * 0.21)} ${f(hy)}Z" fill="${hair}"/>` +
    `<circle cx="${f(cx - w * 0.07)}" cy="${f(hy + w * 0.02)}" r="${f(w * 0.022)}" fill="#3A3440" stroke="none"/><circle cx="${f(cx + w * 0.07)}" cy="${f(hy + w * 0.02)}" r="${f(w * 0.022)}" fill="#3A3440" stroke="none"/>` +
    `<path d="M${f(cx - w * 0.06)} ${f(hy + w * 0.1)} q${f(w * 0.06)} ${f(w * 0.05)} ${f(w * 0.12)} 0" fill="none" stroke-width="2"/>` +
    (hat ? `<g transform="translate(${cx} ${f(hy - w * 0.2)}) scale(${f(w / 100)})">${hat}</g>` : '') + `</g>`;
}
/** An oval rag rug of coloured rings. */
export function ragRug(k: Ctx, cx: number, cy: number, rx: number, ry: number, cols = ['#F4A6B8', '#96D4F4', '#F2C14E', '#78C29A']): string {
  return cols.map((c, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx * (1 - i * 0.2))}" ry="${f(ry * (1 - i * 0.2))}" fill="${c}" ${i ? 'stroke="none"' : k.L()}/>`).join('');
}
/** A plain wooden door in the back wall (arched), with a handle. */
export function door(k: Ctx, x: number, w: number, top: number, col: Two = ['#B08868', '#6E5A70'], extra = ''): string {
  return `<g ${k.L()}><path d="M${x} ${k.wallBot} V${top + w / 2} Q${x} ${top} ${x + w / 2} ${top} Q${x + w} ${top} ${x + w} ${top + w / 2} V${k.wallBot}Z" fill="${k.c(col)}"/><circle cx="${x + w - 26}" cy="${f((top + k.wallBot) / 2 + 40)}" r="9" fill="#E0B44A"/></g>${extra}`;
}
