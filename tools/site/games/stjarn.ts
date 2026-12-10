// Stjärntornet: three parts in the king's star tower. Planeterna: the eight planets by name, in order from the sun,
// and riddles about them. Stjärnbilderna: join the numbered stars to draw a constellation of the winter sky, then
// know it by its shape. Formerna: the hard shapes by their proper names (hexagon, parallellogram …), counting
// corners, and the solids (kub, klot, kon …).
import { numberWord, count } from './common';
import { cap, choose, esc, markAnswer, pick, shellGame, some, sfx, speak, type Level, type Round } from './shell';

export const LEVELS: Level[] = [
  { id: 1, name: 'Planeternas namn', part: 'Planeterna' },
  { id: 2, name: 'I ordning från solen', part: 'Planeterna' },
  { id: 3, name: 'Planetgåtor', part: 'Planeterna' },
  { id: 4, name: 'Dra mellan stjärnorna', part: 'Stjärnbilderna' },
  { id: 5, name: 'Vilken stjärnbild?', part: 'Stjärnbilderna' },
  { id: 6, name: 'Hitta formen', part: 'Formerna' },
  { id: 7, name: 'Räkna hörnen', part: 'Formerna' },
  { id: 8, name: 'Kroppar', part: 'Formerna' },
];

// ---------------------------------------------------------------- planets
export const PLANETS = [
  { id: 'merkurius', name: 'Merkurius', r: 12, c: '#A7A3A0', fact: 'Merkurius är närmast solen.', riddle: 'Vilken planet är närmast solen?' },
  { id: 'venus', name: 'Venus', r: 18, c: '#E8C27A', fact: 'Venus är den varmaste planeten.', riddle: 'Vilken planet är varmast?' },
  { id: 'jorden', name: 'Jorden', r: 19, c: '#3B82C4', fact: 'Jorden är där vi bor. Månen snurrar runt den.', riddle: 'Vilken planet bor vi på?' },
  { id: 'mars', name: 'Mars', r: 15, c: '#C1440E', fact: 'Mars är röd av rostigt damm.', riddle: 'Vilken planet är röd?' },
  { id: 'jupiter', name: 'Jupiter', r: 46, c: '#D9A066', fact: 'Jupiter är störst av alla planeter.', riddle: 'Vilken planet är störst?' },
  { id: 'saturnus', name: 'Saturnus', r: 36, c: '#E8D29A', fact: 'Saturnus har ringar av is och sten.', riddle: 'Vilken planet har ringar?' },
  { id: 'uranus', name: 'Uranus', r: 25, c: '#8FD3E0', fact: 'Uranus rullar fram på sidan.', riddle: 'Vilken planet rullar på sidan?' },
  { id: 'neptunus', name: 'Neptunus', r: 24, c: '#3E64D6', fact: 'Neptunus är längst bort. Den är blå och blåsig.', riddle: 'Vilken planet är längst bort från solen?' },
];
type Planet = (typeof PLANETS)[number];
export const whereQ = (p: Planet) => `Var är ${p.name}?`;
export const afterQ = (p: Planet) => `Vilken planet kommer efter ${p.name}?`;
export const nameLine = (s: string) => `${s}.`;
function planet(p: Planet, cx: number, cy: number, r = p.r): string {
  let o = '';
  if (p.id === 'saturnus') o += `<ellipse cx="${cx}" cy="${cy}" rx="${r * 1.9}" ry="${r * 0.55}" fill="none" stroke="#C9B27A" stroke-width="${r * 0.22}"/>`;
  o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.c}" stroke="#0E1030" stroke-width="2"/>`;
  if (p.id === 'jupiter') o += [-0.45, -0.1, 0.3].map((k, i) => `<path d="M${cx - r * Math.sqrt(1 - k * k)} ${cy + r * k} H${cx + r * Math.sqrt(1 - k * k)}" stroke="${i === 1 ? '#B5643A' : '#C98B5A'}" stroke-width="${r * 0.14}"/>`).join('') + `<ellipse cx="${cx + r * 0.35}" cy="${cy + r * 0.45}" rx="${r * 0.2}" ry="${r * 0.11}" fill="#B5643A"/>`;
  if (p.id === 'jorden') o += `<path d="M${cx - r * 0.5} ${cy - r * 0.4} q${r * 0.4} -${r * 0.3} ${r * 0.6} ${r * 0.1} q-${r * 0.1} ${r * 0.5} -${r * 0.5} ${r * 0.4}Z M${cx + r * 0.2} ${cy + r * 0.2} q${r * 0.5} -${r * 0.1} ${r * 0.5} ${r * 0.4} q-${r * 0.3} ${r * 0.3} -${r * 0.5} 0Z" fill="#5BBF7A"/>`;
  if (p.id === 'mars') o += `<circle cx="${cx - r * 0.3}" cy="${cy - r * 0.2}" r="${r * 0.2}" fill="#9E3509"/>`;
  if (p.id === 'saturnus') o += `<path d="M${cx - r * 1.9} ${cy} A${r * 1.9} ${r * 0.55} 0 0 0 ${cx + r * 1.9} ${cy}" fill="none" stroke="#C9B27A" stroke-width="${r * 0.22}"/>`;
  if (p.id === 'uranus') o += `<ellipse cx="${cx}" cy="${cy}" rx="${r * 0.3}" ry="${r * 1.5}" fill="none" stroke="#CFEFF5" stroke-width="2.5" opacity=".8"/>`;
  return o;
}
const XS = [150, 222, 298, 372, 482, 640, 785, 900];
/** The sun and the planets in a row; tappable when `tap`, the one at `mark` ringed, names under those in `named`. */
function system(opts: { tap?: boolean; mark?: string; named?: string[] } = {}): string {
  const stars = Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 197) % 1000}" cy="${(i * 83) % 300}" r="${i % 3 ? 1.2 : 2}" fill="#FFFFFF" opacity=".7"/>`).join('');
  return `<svg class="solar" viewBox="0 0 1000 300" role="img" aria-label="Solen och planeterna"><rect width="1000" height="300" rx="24" fill="#0E1030"/>${stars}` +
    `<circle cx="-70" cy="150" r="170" fill="#F2C14E"/><circle cx="-70" cy="150" r="185" fill="#F2C14E" opacity=".25"/>` +
    PLANETS.map((p, i) => `<g class="pl${opts.tap ? ' tap' : ''}" data-key="${p.id}">${opts.mark === p.id ? `<circle cx="${XS[i]}" cy="150" r="${p.r + 12}" fill="none" stroke="#F2C14E" stroke-width="4" stroke-dasharray="6 6"/>` : ''}${planet(p, XS[i], 150)}<circle cx="${XS[i]}" cy="150" r="${Math.max(p.r + 8, 30)}" fill="transparent"/>${opts.named?.includes(p.id) ? `<text x="${XS[i]}" y="${i % 2 ? 150 - Math.max(p.r, 14) - 18 : 150 + Math.max(p.r, 14) + 34}" text-anchor="middle">${p.name}</text>` : ''}</g>`).join('') + '</svg>';
}
const planetPic = (p: Planet) => `<svg viewBox="-100 -60 200 120" aria-hidden="true">${planet(p, 0, 0, Math.min(44, p.r * 1.25 + 12))}</svg>`;

// ---------------------------------------------------------------- constellations (stars in a 100×100 box)
export const SKY = [
  { id: 'karlavagnen', name: 'Karlavagnen', stars: [[5, 22], [20, 15], [33, 18], [46, 26], [50, 46], [74, 50], [76, 24]], path: [0, 1, 2, 3, 4, 5, 6], extra: [[6, 3]], fact: 'Karlavagnen ser ut som en vagn med ett långt handtag.' },
  { id: 'lillabjornen', name: 'Lilla björnen', stars: [[10, 12], [24, 22], [36, 32], [48, 42], [58, 60], [80, 54], [72, 36]], path: [0, 1, 2, 3, 4, 5, 6], extra: [[6, 3]], fact: 'Längst ut på Lilla björnen sitter Polstjärnan. Den visar var norr är.' },
  { id: 'kassiopeja', name: 'Kassiopeja', stars: [[6, 34], [26, 62], [46, 40], [66, 66], [90, 36]], path: [0, 1, 2, 3, 4], extra: [], fact: 'Kassiopeja ser ut som ett W.' },
  { id: 'orion', name: 'Orion', stars: [[28, 14], [70, 20], [58, 50], [49, 53], [40, 56], [32, 90], [72, 86]], path: [0, 1, 2, 3, 4, 5, 6], extra: [[4, 0], [6, 2]], fact: 'Orion är en jägare. Han har tre stjärnor i bältet.' },
  { id: 'svanen', name: 'Svanen', stars: [[50, 6], [50, 36], [50, 62], [50, 94], [12, 28], [88, 44]], path: [0, 1, 2, 3], extra: [[4, 1], [1, 5]], fact: 'Svanen flyger med långa vingar över himlen.' },
  { id: 'tvillingarna', name: 'Tvillingarna', stars: [[18, 94], [22, 68], [28, 40], [30, 8], [64, 12], [62, 42], [66, 70], [72, 94]], path: [0, 1, 2, 3, 4, 5, 6, 7], extra: [[2, 5]], fact: 'Tvillingarna är två bröder som håller varandra i handen.' },
];
type Sky = (typeof SKY)[number];
export const skyName = (s: Sky) => `Det är ${s.name}.`;
export const DOTS_Q = 'Tryck på stjärnorna i ordning: ett, två, tre.';
export const DOTS_HINT = 'Leta efter nästa siffra.';
export const WHICH_SKY = 'Vilken stjärnbild är det här?';
const P = (s: Sky, i: number) => [60 + s.stars[i][0] * 5.2, 40 + s.stars[i][1] * 4.2];
function skySvg(s: Sky, done: number, opts: { numbers?: boolean; all?: boolean } = {}): string {
  const bg = Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 137) % 640}" cy="${(i * 71) % 500}" r="${i % 4 ? 1 : 1.8}" fill="#FFFFFF" opacity=".55"/>`).join('');
  const seg = (a: number, b: number) => { const [x1, y1] = P(s, a), [x2, y2] = P(s, b); return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#9FD8F7" stroke-width="5" stroke-linecap="round"/>`; };
  let lines = '';
  for (let i = 1; i < done; i++) lines += seg(s.path[i - 1], s.path[i]);
  if (opts.all) lines += s.extra.map(([a, b]) => seg(a, b)).join('');
  const stars = s.stars.map((_, i) => {
    const [x, y] = P(s, i), k = s.path.indexOf(i);
    const lit = opts.all || (k >= 0 && k < done);
    return `<g class="st" data-i="${i}"><circle cx="${x}" cy="${y}" r="26" fill="transparent"/><circle cx="${x}" cy="${y}" r="${lit ? 10 : 8}" fill="${lit ? '#FFF4C2' : '#FFFFFF'}"/>${opts.numbers && k >= 0 ? `<text x="${x + 14}" y="${y - 12}">${k + 1}</text>` : ''}</g>`;
  }).join('');
  return `<svg class="sky" viewBox="0 0 640 500" role="img" aria-label="Natthimlen"><rect width="640" height="500" rx="24" fill="#0E1030"/>${bg}${lines}${stars}</svg>`;
}

// ---------------------------------------------------------------- shapes
const poly = (n: number, r = 40, rot = -90) => Array.from({ length: n }, (_, i) => { const a = ((rot + (i * 360) / n) * Math.PI) / 180; return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r]; });
export const SHAPES = [
  { id: 'pentagon', name: 'pentagon', the: 'pentagonen', corners: 5, pts: poly(5), c: '#E5484D' },
  { id: 'hexagon', name: 'hexagon', the: 'hexagonen', corners: 6, pts: poly(6, 40, 0), c: '#3B82C4' },
  { id: 'heptagon', name: 'heptagon', the: 'heptagonen', corners: 7, pts: poly(7), c: '#9B5DE5' },
  { id: 'oktagon', name: 'oktagon', the: 'oktagonen', corners: 8, pts: poly(8, 40, -67.5), c: '#3FA56F' },
  { id: 'romb', name: 'romb', the: 'romben', corners: 4, pts: [[50, 8], [80, 52], [50, 96], [20, 52]], c: '#F28C28' },
  { id: 'parallellogram', name: 'parallellogram', the: 'parallellogrammen', corners: 4, pts: [[28, 28], [94, 28], [72, 76], [6, 76]], c: '#F2C14E' },
  { id: 'parallelltrapets', name: 'parallelltrapets', the: 'parallelltrapetsen', corners: 4, pts: [[32, 28], [68, 28], [94, 76], [6, 76]], c: '#D9577A' },
  { id: 'halvcirkel', name: 'halvcirkel', the: 'halvcirkeln', corners: 2, pts: [], c: '#5BA8D8' },
  { id: 'ellips', name: 'ellips', the: 'ellipsen', corners: 0, pts: [], c: '#5BBF7A' },
];
type Shape = (typeof SHAPES)[number];
export const findShapeQ = (s: Shape) => `Var är ${s.the}?`;
export const shapeFact = (s: Shape) =>
  s.id === 'halvcirkel' ? 'En halvcirkel är en halv cirkel.' : s.id === 'ellips' ? 'En ellips är som en tillplattad cirkel.' : `En ${s.name} har ${numberWord(s.corners)} hörn.`;
export const cornersQ = (s: Shape) => `Hur många hörn har en ${s.name}?`;
export const CORNER_HINT = 'Tryck på hörnen och räkna dem.';
function shapeSvg(s: Shape, dots = false, marked: number[] = []): string {
  const O = 'stroke="#2B2D5C" stroke-width="3.5" stroke-linejoin="round"';
  const body = s.id === 'halvcirkel' ? `<path d="M8 70 A42 42 0 0 1 92 70Z" fill="${s.c}" ${O}/>` : s.id === 'ellips' ? `<ellipse cx="50" cy="52" rx="44" ry="26" fill="${s.c}" ${O}/>`
    : `<path d="M${s.pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L')}Z" fill="${s.c}" ${O}/>`;
  const d = dots ? s.pts.map(([x, y], i) => `<g class="corner" data-i="${i}"><circle cx="${x}" cy="${y}" r="9" fill="transparent"/><circle cx="${x}" cy="${y}" r="${marked.includes(i) ? 5.5 : 4}" fill="${marked.includes(i) ? '#FFFFFF' : '#2B2D5C'}" stroke="#2B2D5C" stroke-width="2"/>${marked.includes(i) ? `<text x="${x}" y="${y - 9}" text-anchor="middle">${marked.indexOf(i) + 1}</text>` : ''}</g>`).join('') : '';
  return `<svg viewBox="-4 -4 108 108" role="img" aria-label="${s.name}">${body}${d}</svg>`;
}
export const SOLIDS = [
  { id: 'kub', the: 'kuben', fact: 'En kub har sex lika stora sidor.' },
  { id: 'ratblock', the: 'rätblocket', fact: 'Ett rätblock ser ut som en låda.' },
  { id: 'klot', the: 'klotet', fact: 'Ett klot är runt som en boll.' },
  { id: 'cylinder', the: 'cylindern', fact: 'En cylinder ser ut som en burk.' },
  { id: 'kon', the: 'konen', fact: 'En kon ser ut som en glasstrut.' },
  { id: 'pyramid', the: 'pyramiden', fact: 'En pyramid har en spets högst upp.' },
];
type Solid = (typeof SOLIDS)[number];
export const findSolidQ = (s: Solid) => `Var är ${s.the}?`;
function solidSvg(id: string): string {
  const O = 'stroke="#2B2D5C" stroke-width="3" stroke-linejoin="round"';
  const box = (x: number, y: number, w: number, h: number, dx: number, dy: number, c: string, l: string, d: string) =>
    `<path d="M${x} ${y} h${w} v${h} h-${w}Z" fill="${c}" ${O}/><path d="M${x} ${y} l${dx} -${dy} h${w} l-${dx} ${dy}Z" fill="${l}" ${O}/><path d="M${x + w} ${y} l${dx} -${dy} v${h} l-${dx} ${dy}Z" fill="${d}" ${O}/>`;
  const S: Record<string, string> = {
    kub: box(18, 34, 50, 50, 16, 16, '#E5484D', '#F28A8D', '#B8333A'),
    ratblock: box(8, 46, 64, 36, 18, 18, '#3B82C4', '#7FB3E0', '#2A5F94'),
    klot: `<defs><radialGradient id="kg" cx=".35" cy=".35"><stop offset="0" stop-color="#C9F0D8"/><stop offset="1" stop-color="#3FA56F"/></radialGradient></defs><circle cx="50" cy="52" r="38" fill="url(#kg)" ${O}/>`,
    cylinder: `<path d="M24 26 V78 A26 9 0 0 0 76 78 V26" fill="#F2C14E" ${O}/><ellipse cx="50" cy="26" rx="26" ry="9" fill="#F7DD8A" ${O}/>`,
    kon: `<path d="M50 10 L80 78 A30 10 0 0 1 20 78Z" fill="#9B5DE5" ${O}/><path d="M20 78 A30 10 0 0 0 80 78" fill="none" ${O}/>`,
    pyramid: `<path d="M50 12 L14 80 L58 90Z" fill="#F28C28" ${O}/><path d="M50 12 L58 90 L88 72Z" fill="#C0642A" ${O}/>`,
  };
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${S[id]}</svg>`;
}

const CSS = `
.g-stjarn .gstage { width: min(80dvh, 52vw); }
.g-stjarn .solar { width: 100%; border-radius: 18px; box-shadow: 0 10px 24px rgba(0,0,0,.3); }
.g-stjarn .solar text, .g-stjarn .sky text { font: 600 24px Fredoka, 'Trebuchet MS', sans-serif; fill: #FFFFFF; }
.g-stjarn .sky text { font-size: 26px; fill: #F2C14E; }
.g-stjarn .solar .tap, .g-stjarn .sky .st { cursor: pointer; }
.g-stjarn .sky { width: min(100%, 64dvh); border-radius: 18px; box-shadow: 0 10px 24px rgba(0,0,0,.3); }
.g-stjarn .gchoices.planets .gchoice { background: #0E1030; color: #FFFFFF; padding: 6px 12px; }
.g-stjarn .gchoices.planets .gchoice.yes { background: #3FA56F; }
.g-stjarn .gchoices.planets .gchoice svg { width: clamp(90px, 12vw, 140px); }
.g-stjarn .gchoices.shapes .gchoice svg { width: clamp(84px, 11vw, 130px); }
.g-stjarn .big svg { width: clamp(170px, 26vw, 300px); }
.g-stjarn .big text { font: 600 9px Fredoka, sans-serif; fill: #2B2D5C; }
.g-stjarn .big .corner { cursor: pointer; }
`;

export const stjarnGame = shellGame({
  id: 'stjarn',
  title: 'Stjärntornet',
  place: 'stjarntornet',
  levels: LEVELS,
  css: CSS,
  round(level): Round {
    const night = level <= 5;
    const base = { who: 'pappa', place: night ? 'stjarntornet-night' : 'stjarntornet', night, where: 'Stjärntornet' };
    const tapPlanet = (stage: HTMLElement, answer: string, api: Parameters<Round['mount']>[2], after: { html: string; lines: string[] }) => {
      stage.addEventListener('click', (e) => {
        const g = (e.target as Element).closest<SVGGElement>('.pl');
        if (!g || api.done()) return;
        if (g.dataset.key === answer) api.right(after);
        else { const p = PLANETS.find((x) => x.id === g.dataset.key)!; api.wrong({ html: `Det där är ${p.name}.`, lines: [nameLine(p.name)] }); }
      }, { signal: api.signal });
    };
    if (level === 1 || level === 3) {
      const p = pick(PLANETS);
      const q = level === 1 ? whereQ(p) : p.riddle;
      const fact = { html: esc(p.fact), lines: [p.fact] };
      return {
        ...base,
        html: level === 1 ? `Var är <b>${p.name}</b>?` : esc(q),
        lines: [q],
        preload: [p.fact],
        mount(stage, _a, api) { stage.innerHTML = system({ tap: true }); tapPlanet(stage, p.id, api, fact); },
        reveal(stage) { stage.innerHTML = system({ mark: p.id, named: [p.id] }); return fact; },
      };
    }
    if (level === 2) {
      const i = Math.floor(Math.random() * 7), p = PLANETS[i], nx = PLANETS[i + 1];
      const opts = some(PLANETS.filter((x) => x !== p), 3, [nx]);
      return {
        ...base,
        html: `Vilken planet kommer efter <b>${p.name}</b>?`,
        lines: [afterQ(p)],
        mount(stage, actions, api) {
          stage.innerHTML = system({ mark: p.id, named: PLANETS.slice(0, i + 1).map((x) => x.id) });
          choose(actions, opts.map((o) => ({ key: o.id, html: `${planetPic(o)}<small>${o.name}</small>` })), nx.id, api, { cls: 'planets', after: { html: `<b>${nx.name}</b>`, lines: [nameLine(nx.name)] } });
        },
        reveal(stage, actions) { stage.innerHTML = system({ mark: nx.id, named: PLANETS.slice(0, i + 2).map((x) => x.id) }); markAnswer(actions, nx.id); return { html: `<b>${nx.name}</b>`, lines: [nameLine(nx.name)] }; },
      };
    }
    if (level === 4) {
      const s = pick(SKY);
      let done = 0;
      const said = { html: `Det är <b>${esc(s.name)}</b>. ${esc(s.fact)}`, lines: [skyName(s), s.fact] };
      return {
        ...base,
        html: DOTS_Q,
        lines: [DOTS_Q],
        tries: 4,
        preload: [skyName(s), s.fact, ...Array.from({ length: 9 }, (_, i) => count(i))],
        mount(stage, _a, api) {
          stage.innerHTML = skySvg(s, done, { numbers: true });
          stage.addEventListener('click', (e) => {
            const g = (e.target as Element).closest<SVGGElement>('.st');
            if (!g || api.done()) return;
            const i = +g.dataset.i!;
            if (s.path.indexOf(i) < done) return;
            if (i === s.path[done]) {
              done++; sfx.note(392 + done * 40, 0.3); speak([count(done)]);
              stage.innerHTML = skySvg(s, done, { numbers: true, all: done === s.path.length });
              if (done === s.path.length) api.right(said);
            } else if (s.path.includes(i)) api.wrong({ html: DOTS_HINT, lines: [DOTS_HINT] });
          }, { signal: api.signal });
        },
        reveal(stage) { stage.innerHTML = skySvg(s, s.path.length, { numbers: true, all: true }); return said; },
      };
    }
    if (level === 5) {
      const s = pick(SKY), opts = some(SKY, 3, [s]);
      return {
        ...base,
        html: WHICH_SKY,
        lines: [WHICH_SKY],
        mount(stage, actions, api) {
          stage.innerHTML = skySvg(s, s.path.length, { all: true });
          choose(actions, opts.map((o) => ({ key: o.id, html: esc(o.name) })), s.id, api, { after: { html: esc(s.fact), lines: [skyName(s), s.fact] } });
        },
        reveal(_s, actions) { markAnswer(actions, s.id); return { html: `Det är <b>${esc(s.name)}</b>.`, lines: [skyName(s), s.fact] }; },
      };
    }
    if (level === 6) {
      const s = pick(SHAPES), opts = some(SHAPES, 3, [s]);
      return {
        ...base,
        html: `Var är <b>${s.the}</b>?`,
        lines: [findShapeQ(s)],
        mount(_stage, actions, api) {
          choose(actions, opts.map((o) => ({ key: o.id, html: shapeSvg(o), label: o.name })), s.id, api, { cls: 'shapes pics', after: { html: esc(shapeFact(s)), lines: [shapeFact(s)] } });
        },
        reveal(_s, actions) { markAnswer(actions, s.id); return { html: esc(shapeFact(s)), lines: [shapeFact(s)] }; },
      };
    }
    if (level === 7) {
      const s = pick(SHAPES.filter((x) => x.corners >= 4));
      const marked: number[] = [];
      const opts = [s.corners - 1, s.corners, s.corners + 1];
      return {
        ...base,
        html: `Hur många hörn har en <b>${s.name}</b>?`,
        lines: [cornersQ(s)],
        preload: Array.from({ length: 9 }, (_, i) => count(i)),
        mount(stage, actions, api) {
          stage.innerHTML = `<div class="big">${shapeSvg(s, true, marked)}</div>`;
          stage.addEventListener('click', (e) => {
            const c = (e.target as Element).closest<SVGGElement>('.corner');
            if (!c || api.done()) return;
            const i = +c.dataset.i!;
            if (marked.includes(i)) marked.splice(marked.indexOf(i), 1); else { marked.push(i); sfx.pop(); speak([count(marked.length)]); }
            stage.innerHTML = `<div class="big">${shapeSvg(s, true, marked)}</div>`;
          }, { signal: api.signal });
          choose(actions, opts.map((n) => ({ key: String(n), html: String(n) })), String(s.corners), api, { cls: 'big', after: { html: esc(shapeFact(s)), lines: [shapeFact(s)] }, hint: () => ({ html: CORNER_HINT, lines: [CORNER_HINT] }) });
        },
        reveal(stage, actions) {
          stage.innerHTML = `<div class="big">${shapeSvg(s, true, s.pts.map((_, i) => i))}</div>`;
          markAnswer(actions, String(s.corners));
          return { html: esc(shapeFact(s)), lines: [shapeFact(s)] };
        },
      };
    }
    const s = pick(SOLIDS), opts = some(SOLIDS, 3, [s]);
    return {
      ...base,
      html: `Var är <b>${s.the}</b>?`,
      lines: [findSolidQ(s)],
      mount(_stage, actions, api) {
        choose(actions, opts.map((o) => ({ key: o.id, html: solidSvg(o.id), label: o.the })), s.id, api, { cls: 'shapes pics', after: { html: esc(s.fact), lines: [s.fact] } });
      },
      reveal(_s, actions) { markAnswer(actions, s.id); return { html: esc(s.fact), lines: [s.fact] }; },
    };
  },
});

export function voiceGroups() {
  return [
    { name: 'Planeterna', lines: [...PLANETS.map(whereQ), ...PLANETS.map((p) => nameLine(p.name)), ...PLANETS.map((p) => p.fact)] },
    { name: 'Planeternas ordning och gåtor', lines: [...PLANETS.slice(0, 7).map(afterQ), ...PLANETS.map((p) => p.riddle)] },
    { name: 'Stjärnbilderna', lines: [DOTS_Q, DOTS_HINT, WHICH_SKY, ...SKY.map(skyName), ...SKY.map((s) => s.fact)] },
    { name: 'Formerna', lines: [...SHAPES.map(findShapeQ), ...SHAPES.map(shapeFact), ...SHAPES.filter((s) => s.corners >= 4).map(cornersQ), CORNER_HINT] },
    { name: 'Kroppar', lines: [...SOLIDS.map(findSolidQ), ...SOLIDS.map((s) => s.fact)] },
  ];
}
void cap;
