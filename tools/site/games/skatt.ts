// Skattjakten: Kristoffer and Sven hunt for treasure on the map of the kingdom. From where they stand, a clue says
// which way to go (right, left, up, down; later north, south, east, west; last two steps) and the child taps the
// first place that way. Played on the real map, so the places are the ones she knows from the scenes.
import WORLD from '../../../design/world/world.json';
import { esc, pick, shellGame, sfx, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Höger och vänster' },
  { id: 2, name: 'Upp och ner' },
  { id: 3, name: 'Väderstreck' },
  { id: 4, name: 'Två steg' },
];
const nm = (s: string) => s.replace(/\{(\w+)\}/g, (_, k) => (WORLD.names as Record<string, string>)[k] ?? k);
export interface Spot { id: string; name: string; x: number; y: number }
export const SPOTS: Spot[] = WORLD.places.filter((p) => p.level === 'kingdom' && p.x != null).map((p) => ({ id: p.id, name: nm(p.name), x: p.x as number, y: p.y as number }));

export const DIRS = {
  hoger: { dx: 1, dy: 0, go: 'Gå till höger.', way: 'Höger', edge: 'HÖGER' },
  vanster: { dx: -1, dy: 0, go: 'Gå till vänster.', way: 'Vänster', edge: 'VÄNSTER' },
  upp: { dx: 0, dy: -1, go: 'Gå uppåt.', way: 'Uppåt', edge: 'UPP' },
  ner: { dx: 0, dy: 1, go: 'Gå nedåt.', way: 'Nedåt', edge: 'NER' },
  norr: { dx: 0, dy: -1, go: 'Gå norrut.', way: 'Norr', edge: 'N' },
  soder: { dx: 0, dy: 1, go: 'Gå söderut.', way: 'Söder', edge: 'S' },
  oster: { dx: 1, dy: 0, go: 'Gå österut.', way: 'Öster', edge: 'Ö' },
  vaster: { dx: -1, dy: 0, go: 'Gå västerut.', way: 'Väster', edge: 'V' },
};
export type Dir = keyof typeof DIRS;
const COMPASS: Dir[] = ['norr', 'soder', 'oster', 'vaster'];
const RUT: Record<string, string> = { norr: 'norrut', soder: 'söderut', oster: 'österut', vaster: 'västerut' };
export const hereLine = (s: Spot) => `Vi är vid ${s.name}.`;
export const ASK = 'Var hittar du skatten? Tryck på platsen.';
export const twoLine = (a: Dir, b: Dir) => `Gå ${RUT[a]} och sedan ${RUT[b]}.`;
export const foundLine = (s: Spot) => `Skatten låg vid ${s.name}!`;
export const wayLine = (d: Dir) => `${DIRS[d].way} är åt det här hållet.`;

/** The first place in a direction from a place: the nearest within 38° of it, and clearly nearer than the next. */
export function step(from: Spot, d: Dir, spots = SPOTS): Spot | null {
  const { dx, dy } = DIRS[d];
  const c = spots.filter((p) => p !== from).map((p) => {
    const vx = p.x - from.x, vy = p.y - from.y, len = Math.hypot(vx, vy);
    return { p, len, cos: (vx * dx + vy * dy) / len };
  }).filter((o) => o.cos >= 0.79 && o.len <= 300).sort((a, b) => a.len - b.len);
  if (!c.length || (c[1] && c[1].len < c[0].len * 1.3)) return null;
  return c[0].p;
}
export interface Hunt { from: Spot; dirs: Dir[]; to: Spot }
export function hunts(level: number): Hunt[] {
  const out: Hunt[] = [];
  const dirs: Dir[] = level === 1 ? ['hoger', 'vanster'] : level === 2 ? ['hoger', 'vanster', 'upp', 'ner'] : COMPASS;
  for (const from of SPOTS) {
    if (level < 4) { for (const d of dirs) { const to = step(from, d); if (to) out.push({ from, dirs: [d], to }); } continue; }
    for (const a of COMPASS) for (const b of COMPASS) {
      if (DIRS[a].dx === 0 === (DIRS[b].dx === 0)) continue; // the second step turns
      const mid = step(from, a), to = mid && step(mid, b);
      if (to && to !== from) out.push({ from, dirs: [a, b], to });
    }
  }
  return out;
}

const CSS = `
.g-skatt .gmain { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); }
.g-skatt .gstage { width: 100%; max-width: none; }
.g-skatt .gwho .figure { width: clamp(90px, 11vw, 170px); }
.hunt { position: relative; width: 100%; aspect-ratio: 1000 / 700; border-radius: 18px; overflow: hidden; box-shadow: 0 10px 24px rgba(0,0,0,.25); background: #FFFFFF; }
.hunt > svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.hunt .over { cursor: pointer; }
.hunt .over text { font: 600 34px Fredoka, 'Trebuchet MS', sans-serif; fill: #2B2D5C; paint-order: stroke; stroke: #FFFFFF; stroke-width: 7px; }
.hunt .over .tap { fill: #F2C14E; opacity: .0; }
@media (prefers-reduced-motion: no-preference) { .hunt .over .pin { animation: bob 1.6s ease-in-out infinite; transform-box: fill-box; } }
@keyframes bob { 50% { transform: translateY(-6px); } }
@media (max-aspect-ratio: 1/1) { .g-skatt .gmain { grid-template-columns: minmax(0, 1fr); } .g-skatt .gstage { width: min(96vw, 90dvh); } }
@media (max-height: 520px) { .game.g-skatt .gmain .gstage { width: min(100%, calc((100dvh - 110px) * 10 / 7)); } }
`;
// The bobbing (a CSS transform) goes on an inner group, so it does not replace the position.
const PIN = (x: number, y: number) => `<g transform="translate(${x} ${y})"><g class="pin"><path d="M0 0 C-16 -22 -20 -34 -20 -42 A20 20 0 1 1 20 -42 C20 -34 16 -22 0 0Z" fill="#D9577A" stroke="#2B2D5C" stroke-width="4"/><circle cy="-42" r="8" fill="#FFFFFF"/></g></g>`;
const CHEST = (x: number, y: number) => `<g transform="translate(${x - 30} ${y - 58})"><rect x="0" y="22" width="60" height="34" rx="4" fill="#A8683A" stroke="#2B2D5C" stroke-width="4"/><path d="M0 26 Q30 -6 60 26Z" fill="#C98B5A" stroke="#2B2D5C" stroke-width="4"/><rect x="25" y="26" width="10" height="12" fill="#F2C14E" stroke="#2B2D5C" stroke-width="3"/><path d="M8 18 l-6 -10 M30 8 v-12 M52 18 l6 -10" stroke="#F2C14E" stroke-width="5" stroke-linecap="round"/></g>`;
const ARROW = (s: Spot, d: Dir) => {
  const { dx, dy } = DIRS[d], x2 = s.x + dx * 120, y2 = s.y + dy * 120;
  return `<g stroke="#D9577A" stroke-width="12" stroke-linecap="round" fill="none"><path d="M${s.x + dx * 24} ${s.y + dy * 24} L${x2} ${y2}"/><path d="M${x2 - dx * 28 - dy * 22} ${y2 - dy * 28 + dx * 22} L${x2} ${y2} L${x2 - dx * 28 + dy * 22} ${y2 - dy * 28 - dx * 22}"/></g>`;
};

export const skattGame = shellGame({
  id: 'skatt',
  title: 'Skattjakten',
  place: 'kristoffers-stuga',
  levels: LEVELS,
  css: CSS,
  round(level, _n, ctx): Round {
    const h = pick(hunts(level));
    const compass = level >= 3;
    const edges = compass ? ['norr', 'soder', 'oster', 'vaster'] as Dir[] : level === 1 ? ['hoger', 'vanster'] as Dir[] : ['hoger', 'vanster', 'upp', 'ner'] as Dir[];
    const go = h.dirs.length === 2 ? twoLine(h.dirs[0], h.dirs[1]) : DIRS[h.dirs[0]].go;
    let extra = '';
    const overlay = () => {
      const lab = edges.map((d) => {
        const { dx, dy } = DIRS[d];
        return `<text x="${500 + dx * 455}" y="${350 + dy * 305 + 12}" text-anchor="${dx > 0 ? 'end' : dx < 0 ? 'start' : 'middle'}">${DIRS[d].edge}</text>`;
      }).join('');
      return `<svg class="over" viewBox="0 0 1000 700">${lab}${extra}${PIN(h.from.x, h.from.y)}</svg>`;
    };
    return {
      who: 'kristoffer', place: 'cabin', where: 'Kristoffers stuga',
      html: `Vi är vid <b>${esc(h.from.name)}</b>. ${esc(go)}<br><small>${ASK}</small>`,
      lines: [hereLine(h.from), go, ASK],
      preload: [foundLine(h.to), wayLine(h.dirs[0])],
      mount(stage, _actions, api) {
        const map = ctx.map?.('kingdom');
        stage.innerHTML = `<div class="hunt">${map?.svg ?? ''}${overlay()}</div>`;
        stage.addEventListener('click', (e) => {
          if (api.done()) return;
          const box = stage.querySelector('.hunt')!.getBoundingClientRect();
          const x = ((e.clientX - box.left) / box.width) * 1000, y = ((e.clientY - box.top) / box.height) * 700;
          const near = SPOTS.map((p) => ({ p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d)[0];
          if (!near || near.d > 55 || near.p === h.from) return;
          if (near.p === h.to) {
            extra = CHEST(h.to.x, h.to.y);
            stage.querySelector('.over')!.outerHTML = overlay();
            sfx.hooray();
            api.right({ html: `Skatten låg vid <b>${esc(h.to.name)}</b>!`, lines: [foundLine(h.to)] });
          } else {
            extra = ARROW(h.from, h.dirs[0]);
            stage.querySelector('.over')!.outerHTML = overlay();
            api.wrong({ html: esc(wayLine(h.dirs[0])), lines: [wayLine(h.dirs[0])] });
          }
        }, { signal: api.signal });
      },
      reveal(stage) {
        extra = ARROW(h.from, h.dirs[0]) + CHEST(h.to.x, h.to.y);
        stage.querySelector('.over')!.outerHTML = overlay();
        return { html: `Skatten låg vid <b>${esc(h.to.name)}</b>.`, lines: [foundLine(h.to)] };
      },
    };
  },
});

export function voiceGroups() {
  const all = [1, 2, 3, 4].flatMap(hunts);
  const used = (k: 'from' | 'to') => SPOTS.filter((s) => all.some((h) => h[k] === s));
  return [
    { name: 'Var vi är', lines: used('from').map(hereLine) },
    { name: 'Vart vi går', lines: [...Object.values(DIRS).map((d) => d.go), ...[...new Set(all.filter((h) => h.dirs.length === 2).map((h) => twoLine(h.dirs[0], h.dirs[1])))], ASK] },
    { name: 'Åt det här hållet', lines: (Object.keys(DIRS) as Dir[]).map(wayLine) },
    { name: 'Skatten', lines: used('to').map(foundLine) },
  ];
}
