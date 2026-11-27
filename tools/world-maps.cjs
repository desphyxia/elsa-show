// Draw the show's world maps from design/world/world.json.
//   node tools/world-maps.cjs          -> design/world/maps/*.svg + design/world/atlas.html
//   node tools/world-maps.cjs --png    -> also design/world/maps/*.png (Playwright Chromium)
// Five levels, each a 1000x700 picture-book map in the show's palette (design/style-guide.md):
// 1 world, 2 kingdom, 3 capital, 4 castle and grounds, 5 castle floor plans.
// Everything is deterministic: the same data always draws the same map.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORLD_DIR = path.join(ROOT, 'design/world');
const W = JSON.parse(fs.readFileSync(path.join(WORLD_DIR, 'world.json'), 'utf8'));
const nm = (s) => String(s).replace(/\{(\w+)\}/g, (_, k) => W.names[k] ?? k);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = (n) => (Math.round(n * 10) / 10).toString();

// ---------- palette (style guide) ----------
const C = {
  navy: '#2B2D5C', line: '#8FA8CF', paper: '#FFF9EF',
  sea: '#A9DCF2', seaDeep: '#8CCDEB', wave: '#E3F4FC',
  land: '#FCFEFF', snow: '#FFFFFF', shade: '#DCEBF7',
  tree: '#9ED6B6', treeShade: '#78C29A', treeDark: '#5FA883', trunk: '#8B5E3C',
  rock: '#C9CCE0', rockShade: '#A9ADCB', mountain: '#D9DBF0', mountainShade: '#B8BBE0',
  ice: '#CFEFFC', ice2: '#9BD9F7', ice3: '#5FA8D6', pink: '#FF9FB3',
  red: '#C8453C', rasp: '#D9577A', yellow: '#F2C14E', teal: '#3FB0A8', orange: '#EE9B3A',
  wood: '#8A5A3B', woodDark: '#6B4A33', stone: '#F1EEE6', stoneShade: '#DCD6C8', roof: '#5C6F8F', copper: '#7FBFAE',
  field: '#F6E7B0', field2: '#E9F0C2', sand: '#F7E2B5', road: '#C9A57A',
};
const houseCols = ['#F2C14E', '#D9577A', '#3FB0A8', '#C8453C', '#96D4F4', '#EE9B3A', '#9ED6B6', '#B9A2D8'];

// ---------- helpers ----------
function rng(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
/** Smooth path through points (Catmull-Rom -> cubic Bezier). */
function smooth(pts, closed = true) {
  const n = pts.length; const p = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ol = (w = 2) => `stroke="${C.navy}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P = (d, fill, w = 2, extra = '') => `<path d="${d}" fill="${fill}" ${ol(w)} ${extra}/>`;
const circ = (x, y, r, fill, w = 2, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${w ? ol(w) : ''} ${extra}/>`;
const rect = (x, y, w, h, fill, rx = 3, sw = 2, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${rx}" fill="${fill}" ${sw ? ol(sw) : ''} ${extra}/>`;
const g = (inner, tf = '', extra = '') => `<g${tf ? ` transform="${tf}"` : ''} ${extra}>${inner}</g>`;

// ---------- small picture-book pieces ----------
function spruce(x, y, s = 1, col = C.tree, shade = C.treeShade) {
  const h = 34 * s, w = 22 * s;
  const body = `M${f1(x)} ${f1(y - h)} C${f1(x + w * 0.25)} ${f1(y - h * 0.6)} ${f1(x + w * 0.62)} ${f1(y - h * 0.22)} ${f1(x + w / 2)} ${f1(y - 4 * s)} Q${f1(x)} ${f1(y + 2 * s)} ${f1(x - w / 2)} ${f1(y - 4 * s)} C${f1(x - w * 0.62)} ${f1(y - h * 0.22)} ${f1(x - w * 0.25)} ${f1(y - h * 0.6)} ${f1(x)} ${f1(y - h)} Z`;
  const sh = `M${f1(x + 1)} ${f1(y - h + 4 * s)} C${f1(x + w * 0.25)} ${f1(y - h * 0.6)} ${f1(x + w * 0.55)} ${f1(y - h * 0.22)} ${f1(x + w * 0.45)} ${f1(y - 5 * s)} Q${f1(x + w * 0.2)} ${f1(y - 2 * s)} ${f1(x + 2)} ${f1(y - 3 * s)} Z`;
  return rect(x - 2.5 * s, y - 5 * s, 5 * s, 8 * s, C.trunk, 1, 1.5 * Math.min(1, s)) + P(body, col, 1.8 * Math.min(1.2, s)) + `<path d="${sh}" fill="${shade}"/>` +
    `<path d="M${f1(x - w * 0.18)} ${f1(y - h * 0.5)} q${f1(w * 0.18)} ${f1(5 * s)} ${f1(w * 0.36)} 0" fill="none" stroke="#fff" stroke-width="${f1(2.4 * s)}" stroke-linecap="round" opacity="0.85"/>`;
}
function roundTree(x, y, s = 1, col = C.tree, shade = C.treeShade) {
  const r = 11 * s;
  return rect(x - 2.5 * s, y - 8 * s, 5 * s, 10 * s, C.trunk, 1, 1.5) + circ(x, y - 8 * s - r * 0.8, r, col, 1.8) +
    `<path d="M${f1(x + r * 0.2)} ${f1(y - 8 * s - r * 1.6)} a${f1(r)} ${f1(r)} 0 0 1 0 ${f1(r * 1.6)}" fill="${shade}" opacity="0.7"/>`;
}
function mountain(x, y, w, h, cap = true) {
  const body = `M${f1(x - w / 2)} ${f1(y)} C${f1(x - w * 0.3)} ${f1(y - h * 0.45)} ${f1(x - w * 0.12)} ${f1(y - h)} ${f1(x)} ${f1(y - h)} C${f1(x + w * 0.12)} ${f1(y - h)} ${f1(x + w * 0.3)} ${f1(y - h * 0.45)} ${f1(x + w / 2)} ${f1(y)} Z`;
  const shadeD = `M${f1(x)} ${f1(y - h)} C${f1(x + w * 0.12)} ${f1(y - h)} ${f1(x + w * 0.3)} ${f1(y - h * 0.45)} ${f1(x + w / 2)} ${f1(y)} L${f1(x + w * 0.08)} ${f1(y)} C${f1(x + w * 0.12)} ${f1(y - h * 0.5)} ${f1(x + w * 0.05)} ${f1(y - h * 0.8)} ${f1(x)} ${f1(y - h)} Z`;
  const capD = `M${f1(x - w * 0.19)} ${f1(y - h * 0.55)} C${f1(x - w * 0.12)} ${f1(y - h * 0.9)} ${f1(x - w * 0.06)} ${f1(y - h)} ${f1(x)} ${f1(y - h)} C${f1(x + w * 0.06)} ${f1(y - h)} ${f1(x + w * 0.12)} ${f1(y - h * 0.9)} ${f1(x + w * 0.19)} ${f1(y - h * 0.55)} Q${f1(x + w * 0.1)} ${f1(y - h * 0.47)} ${f1(x + w * 0.04)} ${f1(y - h * 0.58)} Q${f1(x - w * 0.04)} ${f1(y - h * 0.46)} ${f1(x - w * 0.1)} ${f1(y - h * 0.56)} Q${f1(x - w * 0.15)} ${f1(y - h * 0.5)} ${f1(x - w * 0.19)} ${f1(y - h * 0.55)} Z`;
  return P(body, C.mountain, 2) + `<path d="${shadeD}" fill="${C.mountainShade}" opacity="0.8"/>` + (cap ? P(capD, C.snow, 1.6) : '') + P(body, 'none', 2);
}
function house(x, y, col, s = 1, roofCol = C.roof, opts = {}) {
  const w = 16 * s, h = 12 * s, rh = 10 * s;
  let out = '';
  if (opts.chimney) out += rect(x + w * 0.15, y - h - rh * 0.9, 4 * s, 8 * s, C.stoneShade, 1, 1.4);
  out += rect(x - w / 2, y - h, w, h, col, 1.5, 1.8);
  out += P(`M${f1(x - w / 2 - 2 * s)} ${f1(y - h)} L${f1(x)} ${f1(y - h - rh)} L${f1(x + w / 2 + 2 * s)} ${f1(y - h)} Z`, roofCol, 1.8);
  out += rect(x - 2 * s, y - 6 * s, 4 * s, 6 * s, opts.door ?? C.woodDark, 1, 1.2);
  if (opts.snow !== false) out += `<path d="M${f1(x - w / 2 - 1 * s)} ${f1(y - h - 1)} L${f1(x)} ${f1(y - h - rh + 1)} L${f1(x + w / 2 + 1 * s)} ${f1(y - h - 1)}" fill="none" stroke="#fff" stroke-width="${f1(2.2 * s)}" stroke-linecap="round" opacity="0.9"/>`;
  return out;
}
function smoke(x, y, s = 1) {
  return `<path d="M${f1(x)} ${f1(y)} c${f1(-5 * s)} ${f1(-5 * s)} ${f1(5 * s)} ${f1(-9 * s)} 0 ${f1(-15 * s)} c${f1(-5 * s)} ${f1(-6 * s)} ${f1(5 * s)} ${f1(-9 * s)} 0 ${f1(-15 * s)}" fill="none" stroke="${C.line}" stroke-width="${f1(2.5 * s)}" stroke-linecap="round" opacity="0.7"/>`;
}
function boat(x, y, s = 1, col = C.red, sail = true) {
  let out = P(`M${f1(x - 13 * s)} ${f1(y - 5 * s)} L${f1(x + 13 * s)} ${f1(y - 5 * s)} Q${f1(x + 10 * s)} ${f1(y + 3 * s)} ${f1(x)} ${f1(y + 3 * s)} Q${f1(x - 10 * s)} ${f1(y + 3 * s)} ${f1(x - 13 * s)} ${f1(y - 5 * s)} Z`, col, 1.6);
  if (sail) out += `<line x1="${f1(x)}" y1="${f1(y - 5 * s)}" x2="${f1(x)}" y2="${f1(y - 26 * s)}" ${ol(1.6)}/>` + P(`M${f1(x + 1.5 * s)} ${f1(y - 24 * s)} L${f1(x + 12 * s)} ${f1(y - 8 * s)} L${f1(x + 1.5 * s)} ${f1(y - 8 * s)} Z`, '#FFF9EF', 1.5);
  return out;
}
function ship(x, y, s = 1) {
  let out = P(`M${f1(x - 26 * s)} ${f1(y - 8 * s)} L${f1(x + 28 * s)} ${f1(y - 8 * s)} Q${f1(x + 22 * s)} ${f1(y + 5 * s)} ${f1(x)} ${f1(y + 5 * s)} Q${f1(x - 20 * s)} ${f1(y + 5 * s)} ${f1(x - 26 * s)} ${f1(y - 8 * s)} Z`, C.wood, 1.8);
  for (const [mx, mh] of [[-10, 40], [8, 46]]) {
    out += `<line x1="${f1(x + mx * s)}" y1="${f1(y - 8 * s)}" x2="${f1(x + mx * s)}" y2="${f1(y - mh * s)}" ${ol(1.6)}/>`;
    out += P(`M${f1(x + (mx - 9) * s)} ${f1(y - (mh - 6) * s)} Q${f1(x + mx * s)} ${f1(y - (mh - 9) * s)} ${f1(x + (mx + 9) * s)} ${f1(y - (mh - 6) * s)} L${f1(x + (mx + 8) * s)} ${f1(y - 14 * s)} Q${f1(x + mx * s)} ${f1(y - 11 * s)} ${f1(x + (mx - 8) * s)} ${f1(y - 14 * s)} Z`, '#FFF9EF', 1.4);
  }
  out += P(`M${f1(x + 8 * s)} ${f1(y - 46 * s)} l${f1(8 * s)} ${f1(3 * s)} l${f1(-8 * s)} ${f1(3 * s)} Z`, C.rasp, 1.2);
  return out;
}
function waves(r, n, box, avoid) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = box[0] + r() * box[2], y = box[1] + r() * box[3];
    if (avoid && avoid(x, y)) continue;
    out += `<path d="M${f1(x)} ${f1(y)} q5 -5 10 0 q5 5 10 0" fill="none" stroke="${C.wave}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  return out;
}
function compass(x, y, s = 1) {
  const pt = (a, r) => [x + Math.sin(a) * r * s, y - Math.cos(a) * r * s];
  let star = '';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2; const tip = pt(a, 34), l = pt(a - Math.PI / 4, 9), rr = pt(a + Math.PI / 4, 9);
    star += P(`M${f1(x)} ${f1(y)} L${f1(l[0])} ${f1(l[1])} L${f1(tip[0])} ${f1(tip[1])} Z`, i === 0 ? C.rasp : C.ice, 1.6);
    star += P(`M${f1(x)} ${f1(y)} L${f1(rr[0])} ${f1(rr[1])} L${f1(tip[0])} ${f1(tip[1])} Z`, i === 0 ? '#B8405F' : C.ice2, 1.6);
  }
  return circ(x, y, 22 * s, C.paper, 1.6, 'opacity="0.9"') + star + circ(x, y, 4 * s, C.yellow, 1.4) +
    `<text x="${f1(x)}" y="${f1(y - 40 * s)}" text-anchor="middle" class="m-cmp">N</text>`;
}
function snowflake(x, y, r, col = '#fff') {
  let d = '';
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; d += `M${f1(x)} ${f1(y)} L${f1(x + Math.cos(a) * r)} ${f1(y + Math.sin(a) * r)} `; }
  return `<path d="${d}" stroke="${C.ice3}" stroke-width="3.4" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`;
}

// ---------- the castle (used on several levels, always the same silhouette) ----------
// A pale stone hall with dark carved wood, slender towers with steep pointed roofs,
// and Elsa's ice tower on the left: the one silhouette viewers learn to look for.
function castle(x, y, s = 1, opts = {}) {
  const S = (v) => v * s;
  let out = '';
  const tower = (tx, ty, w, h, roofH, col = C.stone, roofCol = C.roof, ice = false) => {
    let t = '';
    if (ice) {
      t += `<ellipse cx="${f1(tx)}" cy="${f1(ty - h * 0.6)}" rx="${f1(w * 1.6)}" ry="${f1(h * 0.9)}" fill="${C.ice}" opacity="0.55"/>`;
      t += P(`M${f1(tx - w / 2)} ${f1(ty)} L${f1(tx - w * 0.42)} ${f1(ty - h)} L${f1(tx + w * 0.42)} ${f1(ty - h)} L${f1(tx + w / 2)} ${f1(ty)} Z`, C.ice, 1.8);
      t += `<path d="M${f1(tx - w * 0.18)} ${f1(ty - 4)} L${f1(tx - w * 0.1)} ${f1(ty - h + 4)} M${f1(tx + w * 0.16)} ${f1(ty - h * 0.3)} L${f1(tx + w * 0.22)} ${f1(ty - h * 0.8)}" stroke="#fff" stroke-width="${f1(S(2))}" stroke-linecap="round"/>`;
      t += P(`M${f1(tx - w * 0.55)} ${f1(ty - h)} L${f1(tx)} ${f1(ty - h - roofH * 1.25)} L${f1(tx + w * 0.55)} ${f1(ty - h)} Z`, C.ice2, 1.8);
      t += `<path d="M${f1(tx)} ${f1(ty - h - roofH * 1.25)} l0 ${f1(-S(7))}" ${ol(1.6)}/>` + snowflake(tx, ty - h - roofH * 1.25 - S(10), S(5));
      t += rect(tx - S(3), ty - h * 0.62, S(6), S(9), C.ice3, S(3), 1.4);
    } else {
      t += rect(tx - w / 2, ty - h, w, h, col, 1, 1.8);
      t += rect(tx + w * 0.05, ty - h, w * 0.45, h, C.stoneShade, 0, 0);
      t += rect(tx - w / 2, ty - h, w, h, 'none', 1, 1.8);
      t += P(`M${f1(tx - w * 0.62)} ${f1(ty - h)} L${f1(tx)} ${f1(ty - h - roofH)} L${f1(tx + w * 0.62)} ${f1(ty - h)} Z`, roofCol, 1.8);
      t += `<path d="M${f1(tx)} ${f1(ty - h - roofH)} l0 ${f1(-S(8))}" ${ol(1.5)}/>` + P(`M${f1(tx)} ${f1(ty - h - roofH - S(8))} l${f1(S(8))} ${f1(S(3))} l${f1(-S(8))} ${f1(S(3))} Z`, C.rasp, 1.2);
      t += rect(tx - S(2.5), ty - h * 0.7, S(5), S(8), C.woodDark, S(2.5), 1.2);
    }
    return t;
  };
  // rock rise
  if (opts.rock !== false) out += P(`M${f1(x - S(70))} ${f1(y + S(14))} Q${f1(x - S(60))} ${f1(y - S(6))} ${f1(x - S(30))} ${f1(y - S(4))} L${f1(x + S(40))} ${f1(y - S(4))} Q${f1(x + S(66))} ${f1(y - S(4))} ${f1(x + S(72))} ${f1(y + S(14))} Z`, C.rock, 1.8);
  // back towers
  out += tower(x + S(30), y - S(4), S(14), S(58), S(26));
  // main hall
  out += rect(x - S(36), y - S(40), S(72), S(36), C.stone, 2, 2);
  out += rect(x + S(4), y - S(40), S(32), S(36), C.stoneShade, 0, 0) + rect(x - S(36), y - S(40), S(72), S(36), 'none', 2, 2);
  out += P(`M${f1(x - S(40))} ${f1(y - S(40))} L${f1(x - S(26))} ${f1(y - S(60))} L${f1(x + S(26))} ${f1(y - S(60))} L${f1(x + S(40))} ${f1(y - S(40))} Z`, C.roof, 2);
  out += `<path d="M${f1(x - S(38))} ${f1(y - S(41))} L${f1(x + S(38))} ${f1(y - S(41))}" stroke="${C.woodDark}" stroke-width="${f1(S(3))}"/>`;
  for (const wx of [-26, -14, 14, 26]) out += rect(x + S(wx) - S(3), y - S(30), S(6), S(11), C.yellow, S(3), 1.3);
  out += P(`M${f1(x - S(8))} ${f1(y - S(4))} L${f1(x - S(8))} ${f1(y - S(16))} Q${f1(x)} ${f1(y - S(26))} ${f1(x + S(8))} ${f1(y - S(16))} L${f1(x + S(8))} ${f1(y - S(4))} Z`, C.woodDark, 1.6);
  // centre tower and right tower in front, ice tower left
  out += tower(x, y - S(56), S(16), S(22), S(30));
  out += tower(x + S(48), y - S(2), S(16), S(46), S(24));
  out += tower(x - S(50), y - S(2), S(18), S(60), S(26), C.ice, C.ice2, true);
  return out;
}

// ---------- icons per place kind ----------
function icon(kind, x, y, p = {}) {
  const r = rng(Math.round(x * 31 + y * 17));
  switch (kind) {
    case 'kingdom': return castle(x, y + 8, 0.42);
    case 'capital': return house(x - 26, y + 14, C.rasp, 0.9) + house(x + 26, y + 16, C.yellow, 0.9) + house(x + 40, y + 6, C.teal, 0.8) + castle(x - 2, y + 6, 0.48);
    case 'castle': return castle(x, y + 40, 1.25);
    case 'cabin': return smoke(x + 7, y - 22) + house(x, y + 8, C.wood, 1.2, C.woodDark, { chimney: true, door: C.woodDark }) + rect(x + 12, y + 2, 7, 6, '#CFEFFC', 1, 1.2);
    case 'hill': return P(`M${x - 26} ${y + 12} Q${x - 10} ${y - 16} ${x + 4} ${y - 14} Q${x + 18} ${y - 12} ${x + 28} ${y + 12} Z`, C.snow, 2) + `<path d="M${x + 6} ${y - 12} Q${x + 20} ${y - 6} ${x + 28} ${y + 12} L${x + 10} ${y + 12} Q${x + 14} ${y} ${x + 6} ${y - 12} Z" fill="${C.shade}"/>` + P(`M${x - 26} ${y + 12} Q${x - 10} ${y - 16} ${x + 4} ${y - 14} Q${x + 18} ${y - 12} ${x + 28} ${y + 12} Z`, 'none', 2);
    case 'forest': return spruce(x - 14, y + 6, 0.8) + spruce(x + 14, y + 8, 0.85) + spruce(x, y + 12, 1);
    case 'slope': return P(`M${x - 30} ${y - 14} Q${x - 20} ${y - 18} ${x} ${y} Q${x + 16} ${y + 12} ${x + 30} ${y + 12} L${x - 30} ${y + 12} Z`, C.snow, 2) + `<path d="M${x - 24} ${y - 12} Q${x - 4} ${y - 4} ${x + 6} ${y + 6}" fill="none" stroke="${C.ice2}" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>` + rect(x + 6, y + 2, 12, 4, C.red, 2, 1.4);
    case 'stream': return `<path d="M${x - 24} ${y - 8} q8 8 16 0 t16 0 t16 0" fill="none" stroke="${C.ice3}" stroke-width="6" stroke-linecap="round"/><path d="M${x - 24} ${y - 8} q8 8 16 0 t16 0 t16 0" fill="none" stroke="${C.ice}" stroke-width="2.5" stroke-linecap="round"/>` + spruce(x - 22, y + 10, 0.55) + spruce(x + 22, y + 8, 0.55);
    case 'spruce': return spruce(x, y + 14, 1.5, C.treeShade, C.treeDark);
    case 'meadow': return P(`M${x - 24} ${y + 10} Q${x} ${y - 8} ${x + 24} ${y + 10} Z`, C.snow, 1.8) + hare(x - 4, y + 4) + hare(x + 10, y + 6, 0.8);
    case 'icelake': return `<ellipse cx="${x}" cy="${y}" rx="24" ry="12" fill="${C.ice}" ${ol(2)}/>` + rect(x - 10, y - 6, 9, 8, '#fff', 1.5, 1.4) + rect(x + 2, y - 3, 9, 8, C.ice2, 1.5, 1.4) + `<path d="M${x - 16} ${y + 3} l6 -2 M${x + 14} ${y - 5} l5 2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    case 'waterfall': return P(`M${x - 20} ${y + 12} L${x - 16} ${y - 20} L${x + 16} ${y - 20} L${x + 20} ${y + 12} Z`, C.rock, 2) + P(`M${x - 8} ${y - 20} L${x + 8} ${y - 20} L${x + 8} ${y + 4} Q${x + 4} ${y + 12} ${x} ${y + 4} Q${x - 4} ${y + 12} ${x - 8} ${y + 4} Z`, C.ice, 1.8) + `<path d="M${x - 3} ${y - 16} l0 14 M${x + 3} ${y - 14} l0 10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
    case 'aurora': return `<path d="M${x - 34} ${y - 30} Q${x - 10} ${y - 50} ${x + 6} ${y - 34} T${x + 36} ${y - 40}" fill="none" stroke="${C.tree}" stroke-width="7" stroke-linecap="round" opacity="0.8"/><path d="M${x - 30} ${y - 22} Q${x - 6} ${y - 40} ${x + 10} ${y - 26} T${x + 36} ${y - 30}" fill="none" stroke="${C.pink}" stroke-width="5" stroke-linecap="round" opacity="0.7"/>` + mountain(x, y + 16, 64, 46);
    case 'pass': return mountain(x - 16, y + 14, 40, 34) + mountain(x + 18, y + 14, 40, 38) + house(x, y + 16, C.stoneShade, 0.7, C.roof, { snow: true });
    case 'lake': return boat(x + 4, y + 2, 0.7, C.yellow);
    case 'oldforest': return roundTree(x - 16, y + 10, 1.1, C.treeDark, '#4C8E6D') + roundTree(x + 16, y + 12, 1.15, C.treeDark, '#4C8E6D') + roundTree(x, y + 16, 1.35, C.treeShade, C.treeDark) + `<ellipse cx="${x + 24}" cy="${y + 14}" rx="7" ry="5" fill="${C.rock}" ${ol(1.5)}/>`;
    case 'fishvillage': return boathouse(x - 12, y + 8, C.red) + boathouse(x + 12, y + 10, C.red) + boat(x + 30, y + 16, 0.55, C.yellow, false);
    case 'lighthouse': return lighthouse(x, y + 16);
    case 'seals': return `<ellipse cx="${x}" cy="${y + 8}" rx="22" ry="9" fill="${C.rock}" ${ol(2)}/>` + P(`M${x - 12} ${y + 2} Q${x - 10} ${y - 10} ${x} ${y - 8} Q${x + 6} ${y - 14} ${x + 10} ${y - 10} Q${x + 4} ${y - 4} ${x + 12} ${y + 2} Z`, '#9AA3B8', 1.6) + circ(x + 7, y - 10, 1.2, C.navy, 0);
    case 'cave': return P(`M${x - 24} ${y + 12} Q${x - 22} ${y - 20} ${x} ${y - 20} Q${x + 22} ${y - 20} ${x + 24} ${y + 12} Z`, C.rock, 2) + P(`M${x - 10} ${y + 12} Q${x - 10} ${y - 6} ${x} ${y - 6} Q${x + 10} ${y - 6} ${x + 10} ${y + 12} Z`, '#4A4F8C', 1.6) + `<circle cx="${x - 3}" cy="${y + 2}" r="1.6" fill="#fff"/><circle cx="${x + 4}" cy="${y - 1}" r="1.2" fill="${C.ice}"/>`;
    case 'beach': return P(`M${x - 26} ${y + 12} Q${x} ${y - 4} ${x + 26} ${y + 12} Z`, C.sand, 1.8) + `<line x1="${x + 6}" y1="${y + 6}" x2="${x + 4}" y2="${y - 18}" ${ol(1.6)}/>` + P(`M${x - 10} ${y - 14} Q${x + 4} ${y - 30} ${x + 18} ${y - 14} Z`, C.rasp, 1.6) + P(`M${x - 18} ${y + 8} l6 -8 l6 8 Z`, C.yellow, 1.4);
    case 'farm': return barn(x - 6, y + 12) + house(x + 22, y + 14, C.red, 0.8);
    case 'windmill': return windmill(x, y + 16);
    case 'pasture': return house(x - 10, y + 12, '#B5B0A6', 0.75, C.woodDark) + house(x + 12, y + 14, '#B5B0A6', 0.75, C.woodDark) + bell(x + 26, y + 4);
    case 'village': return house(x - 18, y + 12, C.red, 0.8) + house(x, y + 8, C.yellow, 0.9) + house(x + 18, y + 13, C.teal, 0.8);
    case 'maypole': return maypole(x, y + 16);
    case 'sun': return sun(x, y - 6) + P(`M${x - 30} ${y + 20} Q${x} ${y + 4} ${x + 30} ${y + 20} Z`, C.sand, 1.6);
    case 'flowers': return windmill(x - 14, y + 14, 0.8) + tulips(x + 16, y + 16);
    case 'autumn': return roundTree(x - 14, y + 12, 1, C.orange, '#D9822E') + roundTree(x + 14, y + 14, 1.1, C.yellow, '#E0A93A') + roundTree(x, y + 18, 0.9, C.red, '#A93A33');
    case 'steam': return P(`M${x - 22} ${y + 14} L${x - 6} ${y - 10} L${x + 6} ${y - 10} L${x + 22} ${y + 14} Z`, C.treeShade, 2) + smoke(x - 2, y - 14, 0.9) + `<ellipse cx="${x + 10}" cy="${y + 10}" rx="7" ry="3" fill="${C.ice2}" ${ol(1.3)}/>`;
    case 'ice': return P(`M${x - 26} ${y + 12} L${x - 16} ${y - 10} L${x - 6} ${y - 4} L${x + 4} ${y - 22} L${x + 16} ${y - 2} L${x + 26} ${y + 12} Z`, '#fff', 2) + `<path d="M${x + 4} ${y - 22} L${x + 16} ${y - 2} L${x + 26} ${y + 12} L${x + 6} ${y + 12} Z" fill="${C.ice}"/>` + P(`M${x - 26} ${y + 12} L${x - 16} ${y - 10} L${x - 6} ${y - 4} L${x + 4} ${y - 22} L${x + 16} ${y - 2} L${x + 26} ${y + 12} Z`, 'none', 2);
    case 'square': return circ(x, y, 13, C.ice, 2) + circ(x, y, 6, C.stone, 1.6) + `<path d="M${x} ${y - 6} q-3 -8 0 -12 q3 4 0 12" fill="${C.ice2}" ${ol(1.2)}/>` + stall(x - 34, y + 6, C.rasp) + stall(x + 34, y + 6, C.teal);
    case 'clocktower': return clocktower(x, y + 26);
    case 'harbour': return ship(x - 30, y + 6, 0.9) + boat(x + 30, y + 8, 0.8, C.yellow) + boat(x + 60, y + 14, 0.7, C.teal);
    case 'stall': return stall(x - 10, y + 10, C.teal) + stall(x + 14, y + 12, C.yellow);
    case 'warehouse': return warehouse(x - 12, y + 14, C.red) + warehouse(x + 12, y + 14, C.yellow);
    case 'inn': return house(x, y + 14, C.orange, 1.3, C.roof, { chimney: true }) + `<line x1="${x + 14}" y1="${y - 6}" x2="${x + 24}" y2="${y - 6}" ${ol(1.4)}/>` + rect(x + 19, y - 4, 9, 7, C.yellow, 1.5, 1.2);
    case 'jetty': return rect(x - 18, y - 2, 30, 6, C.wood, 1, 1.6) + boat(x + 16, y + 10, 0.6, C.ice3);
    case 'church': return stavechurch(x, y + 20);
    case 'school': return house(x, y + 14, C.yellow, 1.4) + bell(x, y - 18, 0.8);
    case 'shop': return house(x, y + 10, p.color || C.rasp, 1.05, C.roof) + P(`M${x - 9} ${y - 2} l18 0 l-2 5 l-14 0 Z`, '#fff', 1.2);
    case 'watermill': return house(x + 6, y + 12, C.red, 1.1) + circ(x - 12, y + 4, 10, C.wood, 1.8) + `<path d="M${x - 12} ${y - 6} L${x - 12} ${y + 14} M${x - 22} ${y + 4} L${x - 2} ${y + 4} M${x - 19} ${y - 3} L${x - 5} ${y + 11} M${x - 5} ${y - 3} L${x - 19} ${y + 11}" ${ol(1.4)}/>`;
    case 'smithy': return smoke(x + 6, y - 14, 0.8) + house(x, y + 12, '#9AA3B8', 1.2, C.woodDark, { chimney: true }) + `<circle cx="${x - 2}" cy="${y + 5}" r="2" fill="${C.orange}"/>`;
    case 'park': return roundTree(x - 18, y + 12, 0.9) + roundTree(x + 18, y + 14, 1) + bandstand(x, y + 14);
    case 'boatyard': return P(`M${x - 24} ${y + 14} L${x + 24} ${y + 4}`, 'none', 3) + boat(x, y + 4, 0.9, C.teal, false) + rect(x - 22, y - 16, 4, 28, C.wood, 1, 1.4);
    case 'mainhall': case 'icetower': case 'tower': case 'courtyard': case 'gate': case 'garden': case 'vegpatch': case 'stables': case 'sledhill': case 'lookout': case 'stairs': case 'street':
      return ''; // drawn as part of the level art
    default: return '';
  }
}
function hare(x, y, s = 1) {
  return P(`M${f1(x - 6 * s)} ${f1(y)} Q${f1(x - 7 * s)} ${f1(y - 8 * s)} ${f1(x)} ${f1(y - 8 * s)} Q${f1(x + 7 * s)} ${f1(y - 8 * s)} ${f1(x + 6 * s)} ${f1(y)} Z`, '#fff', 1.4) +
    P(`M${f1(x - 2 * s)} ${f1(y - 7 * s)} q-2 -9 1 -10 q2 2 1 10 M${f1(x + 2 * s)} ${f1(y - 7 * s)} q1 -9 4 -9 q1 3 -2 9`, '#fff', 1.3);
}
function boathouse(x, y, col) {
  return `<path d="M${x - 8} ${y} l0 6 M${x + 8} ${y} l0 6" ${ol(1.4)}/>` + house(x, y, col, 1, C.woodDark, { door: '#fff' });
}
function lighthouse(x, y, s = 1) {
  const S = (v) => f1(v * s);
  let o = P(`M${S(-8) * 1 + x} ${y} L${x - 5 * s} ${y - 34 * s} L${x + 5 * s} ${y - 34 * s} L${x + 8 * s} ${y} Z`, '#fff', 1.8);
  o += `<path d="M${x - 7.2 * s} ${y - 10 * s} L${x + 7.2 * s} ${y - 10 * s} L${x + 6.5 * s} ${y - 17 * s} L${x - 6.5 * s} ${y - 17 * s} Z M${x - 6 * s} ${y - 24 * s} L${x + 6 * s} ${y - 24 * s} L${x + 5.4 * s} ${y - 30 * s} L${x - 5.4 * s} ${y - 30 * s} Z" fill="${C.red}"/>`;
  o += P(`M${S(-8) * 1 + x} ${y} L${x - 5 * s} ${y - 34 * s} L${x + 5 * s} ${y - 34 * s} L${x + 8 * s} ${y} Z`, 'none', 1.8);
  o += rect(x - 5 * s, y - 42 * s, 10 * s, 8 * s, C.yellow, 1, 1.6) + P(`M${x - 7 * s} ${y - 42 * s} L${x} ${y - 50 * s} L${x + 7 * s} ${y - 42 * s} Z`, C.red, 1.6);
  return `<circle cx="${x}" cy="${y - 38 * s}" r="${14 * s}" fill="${C.yellow}" opacity="0.25"/>` + o;
}
function barn(x, y) {
  return rect(x - 14, y - 16, 28, 16, C.red, 1.5, 1.8) + P(`M${x - 17} ${y - 16} L${x - 10} ${y - 26} L${x + 10} ${y - 26} L${x + 17} ${y - 16} Z`, C.roof, 1.8) +
    `<path d="M${x - 5} ${y} l0 -10 l10 0 l0 10 M${x - 5} ${y - 10} l10 10 M${x + 5} ${y - 10} l-10 10" fill="none" stroke="#fff" stroke-width="1.6"/>`;
}
function windmill(x, y, s = 1) {
  let o = P(`M${x - 9 * s} ${y} L${x - 6 * s} ${y - 26 * s} L${x + 6 * s} ${y - 26 * s} L${x + 9 * s} ${y} Z`, C.stone, 1.8) + P(`M${x - 7 * s} ${y - 26 * s} L${x} ${y - 33 * s} L${x + 7 * s} ${y - 26 * s} Z`, C.red, 1.6);
  const cx = x, cy = y - 27 * s;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, ex = cx + Math.cos(a) * 22 * s, ey = cy + Math.sin(a) * 22 * s;
    const nx = -Math.sin(a) * 4 * s, ny = Math.cos(a) * 4 * s;
    o += P(`M${f1(cx + Math.cos(a) * 5 * s)} ${f1(cy + Math.sin(a) * 5 * s)} L${f1(ex)} ${f1(ey)} L${f1(ex + nx)} ${f1(ey + ny)} L${f1(cx + Math.cos(a) * 5 * s + nx)} ${f1(cy + Math.sin(a) * 5 * s + ny)} Z`, '#FFF9EF', 1.3);
  }
  return o + circ(cx, cy, 2.5 * s, C.woodDark, 1.2);
}
function bell(x, y, s = 1) { return P(`M${x - 5 * s} ${y + 4 * s} Q${x - 5 * s} ${y - 6 * s} ${x} ${y - 6 * s} Q${x + 5 * s} ${y - 6 * s} ${x + 5 * s} ${y + 4 * s} Z`, C.yellow, 1.4); }
function maypole(x, y) {
  let o = `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 40}" ${ol(2.4)}/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 40}" stroke="${C.tree}" stroke-width="1.2"/>`;
  o += `<path d="M${x - 14} ${y - 30} L${x + 14} ${y - 30}" ${ol(2.4)}/>` + circ(x - 14, y - 24, 5, 'none', 2) + circ(x + 14, y - 24, 5, 'none', 2);
  o += `<path d="M${x - 14} ${y - 24} m-5 0 a5 5 0 0 0 10 0 M${x + 14} ${y - 24} m-5 0 a5 5 0 0 0 10 0" fill="none" stroke="${C.tree}" stroke-width="2"/>`;
  for (const [dx, c] of [[-22, C.rasp], [-10, C.yellow], [10, C.teal], [22, C.ice3]]) o += circ(x + dx, y + 2, 3, c, 1.2);
  return o;
}
function sun(x, y) {
  let o = '';
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; o += `<line x1="${f1(x + Math.cos(a) * 16)}" y1="${f1(y + Math.sin(a) * 16)}" x2="${f1(x + Math.cos(a) * 22)}" y2="${f1(y + Math.sin(a) * 22)}" ${ol(2.2)}/>`; }
  return o + circ(x, y, 12, C.yellow, 2);
}
function tulips(x, y) {
  let o = '';
  for (const [dx, c] of [[-10, C.rasp], [0, C.yellow], [10, C.red]]) {
    o += `<line x1="${x + dx}" y1="${y}" x2="${x + dx}" y2="${y - 14}" stroke="${C.treeDark}" stroke-width="2"/>` + P(`M${x + dx - 4} ${y - 14} L${x + dx - 4} ${y - 20} L${x + dx - 1.5} ${y - 17} L${x + dx} ${y - 21} L${x + dx + 1.5} ${y - 17} L${x + dx + 4} ${y - 20} L${x + dx + 4} ${y - 14} Q${x + dx} ${y - 11} ${x + dx - 4} ${y - 14} Z`, c, 1.3);
  }
  return o;
}
function stall(x, y, col) {
  return rect(x - 10, y - 8, 20, 8, C.wood, 1, 1.4) + `<path d="M${x - 9} ${y - 8} l0 -8 M${x + 9} ${y - 8} l0 -8" ${ol(1.4)}/>` +
    P(`M${x - 12} ${y - 16} L${x + 12} ${y - 16} L${x + 10} ${y - 22} L${x - 10} ${y - 22} Z`, col, 1.4) + `<path d="M${x - 4} ${y - 22} L${x - 5} ${y - 16} M${x + 4} ${y - 22} L${x + 5} ${y - 16}" stroke="#fff" stroke-width="2"/>`;
}
function clocktower(x, y) {
  return rect(x - 9, y - 50, 18, 50, C.stone, 1.5, 2) + rect(x + 1, y - 50, 8, 50, C.stoneShade, 0, 0) + rect(x - 9, y - 50, 18, 50, 'none', 1.5, 2) +
    P(`M${x - 12} ${y - 50} L${x} ${y - 72} L${x + 12} ${y - 50} Z`, C.copper, 2) + circ(x, y - 40, 6.5, '#fff', 1.6) + `<path d="M${x} ${y - 40} l0 -4 M${x} ${y - 40} l3 1" ${ol(1.3)}/>` +
    rect(x - 3, y - 8, 6, 8, C.woodDark, 1, 1.2);
}
function warehouse(x, y, col) {
  return rect(x - 9, y - 26, 18, 26, col, 1, 1.8) + P(`M${x - 10} ${y - 26} L${x} ${y - 36} L${x + 10} ${y - 26} Z`, col, 1.8) + rect(x - 3, y - 22, 6, 6, '#fff', 1, 1.2) + rect(x - 3, y - 10, 6, 10, C.woodDark, 1, 1.2);
}
function stavechurch(x, y) {
  let o = rect(x - 16, y - 16, 32, 16, C.wood, 1, 1.8);
  o += P(`M${x - 20} ${y - 16} L${x - 12} ${y - 24} L${x + 12} ${y - 24} L${x + 20} ${y - 16} Z`, C.woodDark, 1.8);
  o += rect(x - 10, y - 32, 20, 8, C.wood, 1, 1.6) + P(`M${x - 14} ${y - 32} L${x - 6} ${y - 38} L${x + 6} ${y - 38} L${x + 14} ${y - 32} Z`, C.woodDark, 1.6);
  o += rect(x - 5, y - 44, 10, 6, C.wood, 1, 1.4) + P(`M${x - 7} ${y - 44} L${x} ${y - 60} L${x + 7} ${y - 44} Z`, C.woodDark, 1.6);
  o += `<path d="M${x - 20} ${y - 16} q-3 -4 -1 -7 M${x + 20} ${y - 16} q3 -4 1 -7 M${x - 14} ${y - 32} q-3 -4 -1 -6 M${x + 14} ${y - 32} q3 -4 1 -6" fill="none" ${ol(1.6)}/>`;
  return o + P(`M${x - 4} ${y} L${x - 4} ${y - 8} Q${x} ${y - 13} ${x + 4} ${y - 8} L${x + 4} ${y} Z`, C.yellow, 1.3);
}
function bandstand(x, y) {
  return rect(x - 12, y - 4, 24, 4, C.stone, 1, 1.4) + `<path d="M${x - 10} ${y - 4} l0 -12 M${x + 10} ${y - 4} l0 -12 M${x} ${y - 4} l0 -12" ${ol(1.3)}/>` + P(`M${x - 15} ${y - 16} Q${x} ${y - 30} ${x + 15} ${y - 16} Z`, C.rasp, 1.6);
}

// ---------- labels ----------
const labels = [];
function label(text, x, y, opts = {}) {
  const size = opts.size || 15;
  const w = text.length * size * 0.56 + 18, h = size + 11;
  const fill = opts.fill || '#FFFFFF', col = opts.color || C.navy;
  return `<g class="m-lbl"><rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h / 2)}" fill="${fill}" stroke="${opts.stroke || C.line}" stroke-width="1.6" opacity="${opts.opacity ?? 0.95}"/>` +
    `<text x="${f1(x)}" y="${f1(y + size * 0.36)}" text-anchor="middle" font-size="${size}" fill="${col}">${esc(text)}</text></g>`;
}
function bigLabel(text, x, y, size = 30, col = C.navy, extra = '') {
  const cls = /class="([^"]*)"/.exec(extra); extra = extra.replace(/class="[^"]*"/, '');
  return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" class="m-big${cls ? ' ' + cls[1] : ''}" font-size="${size}" fill="${col}" stroke="#FFFFFF" stroke-width="5" stroke-linejoin="round" paint-order="stroke" ${extra}>${esc(text)}</text>`;
}

function placesOf(level) { return W.places.filter((p) => p.level === level); }

// Space kept clear of scattered decoration (trees, houses, mountains, fields):
// every place's label and icon, plus each level's own extras (region names, compass…).
function labelBox(text, x, y, size) { const w = text.length * size * 0.56 + 18, h = size + 11; return [x - w / 2, y - h / 2, w, h]; }
function reservedFor(level, extra = []) {
  const rs = [];
  for (const p of placesOf(level)) {
    if (p.rect) continue;
    const size = p.zoom ? 17 : 14;
    const b = labelBox(nm(p.name), p.x + (p.lx ?? 0), p.y + (p.ly ?? 30), size);
    if (p.zoom) b[2] += 30;
    rs.push(b, [p.x - 30, p.y - 30, 60, 52]);
  }
  return rs.concat(extra);
}
const hits = (rs, x, y, pad = 0) => rs.some(([rx, ry, rw, rh]) => x > rx - pad && x < rx + rw + pad && y > ry - pad && y < ry + rh + pad);
const textBox = (text, x, y, size, spacing = 3) => { const w = text.length * (size * 0.62 + spacing); return [x - w / 2, y - size, w, size * 1.2]; };
function drawPlaces(level) {
  let out = '';
  const regions = Object.fromEntries(W.regions.map((r) => [r.id, r]));
  for (const p of placesOf(level)) {
    if (p.rect) continue;
    const ic = icon(p.kind, p.x, p.y, p);
    const lx = p.x + (p.lx ?? 0), ly = p.y + (p.ly ?? 30);
    const reg = regions[p.region];
    out += `<g class="place${p.zoom ? ' zoomable' : ''}" data-id="${p.id}"${p.zoom ? ` data-zoom="${p.zoom}"` : ''}>` +
      `<circle class="hit" cx="${p.x}" cy="${p.y}" r="34" fill="transparent"/>` + ic +
      label(nm(p.name), lx, ly, { stroke: reg ? reg.accent : C.line, size: p.zoom ? 17 : 14 }) +
      (p.zoom ? `<g class="zoomhint">${circ(lx + nm(p.name).length * 17 * 0.28 + 18, ly, 9, C.yellow, 1.4)}<path d="M${f1(lx + nm(p.name).length * 17 * 0.28 + 14)} ${f1(ly)} l8 0 M${f1(lx + nm(p.name).length * 17 * 0.28 + 18)} ${f1(ly - 4)} l0 8" ${ol(1.6)}/></g>` : '') +
      `</g>`;
  }
  return out;
}

// ---------- frame and title ----------
function frame(title, sub, n) {
  let stripes = '';
  const cols = [C.rasp, C.yellow, C.teal];
  stripes += `<rect x="5" y="5" width="990" height="690" rx="18" fill="none" stroke="${C.navy}" stroke-width="3"/>`;
  stripes += `<rect x="11" y="11" width="978" height="678" rx="14" fill="none" stroke="${C.rasp}" stroke-width="4" stroke-dasharray="14 8"/>`;
  stripes += `<rect x="11" y="11" width="978" height="678" rx="14" fill="none" stroke="${C.yellow}" stroke-width="4" stroke-dasharray="6 16" stroke-dashoffset="-14"/>`;
  void cols;
  const tw = Math.max(title.length * 19 + 60, sub.length * 8.2 + 60);
  const card = `<g class="cartouche"><rect x="26" y="24" width="${f1(tw)}" height="72" rx="16" fill="${C.paper}" ${ol(2.4)}/>` +
    `<rect x="32" y="30" width="${f1(tw - 12)}" height="60" rx="11" fill="none" stroke="${C.teal}" stroke-width="1.6" stroke-dasharray="3 5"/>` +
    `<text x="${f1(26 + tw / 2)}" y="62" text-anchor="middle" class="m-big" font-size="32" fill="${C.navy}">${esc(title)}</text>` +
    `<text x="${f1(26 + tw / 2)}" y="84" text-anchor="middle" font-size="13" fill="#5A5E8C">${esc(sub)} · nivå ${n} av 5</text></g>`;
  return `<rect x="0" y="0" width="1000" height="700" fill="none" stroke="${C.paper}" stroke-width="22"/>` + stripes + card;
}
function svgDoc(id, inner, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" width="1000" height="700" id="map-${id}" role="img" aria-label="${esc(title)}">` +
    `<style>@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&amp;display=swap');` +
    `text{font-family:Fredoka,'Trebuchet MS','DejaVu Sans',sans-serif;font-weight:600}.m-big{font-weight:600;letter-spacing:.5px}.m-cmp{font-size:16px;fill:${C.navy}}.m-region{font-weight:600;letter-spacing:3px;opacity:.75}</style>` +
    `<defs><clipPath id="clip-${id}"><rect x="8" y="8" width="984" height="684" rx="16"/></clipPath>` +
    `<pattern id="dots-${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#fff" opacity=".6"/></pattern></defs>` +
    inner + `</svg>`;
}

// ================= LEVEL 1: THE WORLD =================
function levelWorld() {
  const r = rng(11);
  let o = `<g clip-path="url(#clip-world)"><rect width="1000" height="700" fill="${C.sea}"/>`;
  // ice wilds across the top
  const icePts = [[-20, -20], [1020, -20], [1020, 70], [900, 96], [800, 80], [700, 104], [600, 88], [500, 110], [400, 86], [300, 100], [200, 80], [100, 96], [-20, 80]];
  o += P(smooth(icePts), C.snow, 2.4) + `<path d="${smooth(icePts)}" fill="url(#dots-world)"/>`;
  for (let i = 0; i < 9; i++) { const x = 60 + i * 110 + r() * 40; o += `<path d="M${f1(x)} ${f1(40 + r() * 30)} l12 10 l-6 12" fill="none" stroke="${C.ice2}" stroke-width="2" stroke-linecap="round"/>`; }
  // aurora over the ice
  o += `<path d="M120 40 Q300 0 470 34 T860 26" fill="none" stroke="${C.tree}" stroke-width="10" stroke-linecap="round" opacity="0.55"/><path d="M160 54 Q340 16 500 48 T880 40" fill="none" stroke="${C.pink}" stroke-width="6" stroke-linecap="round" opacity="0.45"/>`;
  // the northern continent: kingdom (west) + tree land (east)
  const cont = [[330, 140], [420, 128], [520, 140], [610, 130], [700, 150], [800, 140], [900, 160], [1020, 150], [1020, 430], [940, 420], [860, 400], [760, 410], [680, 390], [620, 420], [560, 430], [500, 410], [470, 380], [430, 400], [380, 380], [350, 330], [372, 300], [340, 260], [360, 220], [320, 190]];
  o += P(smooth(cont), C.land, 2.4);
  // kingdom highlight
  const king = [[340, 150], [420, 132], [520, 142], [600, 136], [640, 200], [630, 300], [610, 400], [560, 428], [500, 410], [470, 380], [430, 400], [380, 378], [352, 330], [372, 300], [342, 258], [362, 220], [328, 188]];
  o += `<path d="${smooth(king)}" fill="${C.rasp}" opacity="0.13"/><path d="${smooth(king)}" fill="none" stroke="${C.rasp}" stroke-width="2.6" stroke-dasharray="8 6"/>`;
  // fjord into the kingdom
  o += `<path d="M352 318 Q400 304 440 300 Q458 298 466 292" fill="none" stroke="${C.sea}" stroke-width="7" stroke-linecap="round"/>`;
  // mountains along the kingdom's north and east (the border range)
  const mts = [[400, 186], [450, 176], [505, 186], [560, 176], [610, 196], [628, 240], [622, 290], [470, 206], [535, 210]];
  for (const [x, y] of mts) o += mountain(x, y + 18, 54, 40);
  // tree land autumn forest
  for (let i = 0; i < 26; i++) {
    const x = 680 + r() * 300, y = 190 + r() * 200;
    if (inPoly(x, y, cont) && !hits(reservedFor('world'), x, y - 12, 14)) o += roundTree(x, y, 0.75, [C.orange, C.yellow, C.red][i % 3], '#D9822E');
  }
  // forests in the kingdom
  for (const [x, y] of [[420, 240], [440, 262], [530, 260], [560, 300], [600, 340]]) o += spruce(x, y, 0.75);
  // flower plains (southeast)
  const flow = [[600, 500], [700, 470], [820, 480], [940, 470], [1020, 480], [1020, 720], [600, 720], [570, 620]];
  o += P(smooth(flow), C.field2, 2.4);
  for (let i = 0; i < 7; i++) { const x = 630 + i * 50 + r() * 10; o += `<path d="M${f1(x)} ${f1(600 + r() * 60)} l30 0" stroke="${[C.rasp, C.yellow, C.red][i % 3]}" stroke-width="6" stroke-linecap="round" opacity="0.8"/>`; }
  o += windmill(680, 650, 0.8) + windmill(900, 620, 0.7);
  // sun island
  const sol = [[250, 540], [330, 520], [420, 540], [440, 600], [380, 640], [280, 640], [240, 600]];
  o += P(smooth(sol), C.sand, 2.4) + roundTree(270, 590, 0.7, C.tree) + roundTree(410, 600, 0.65, C.tree) + tulips(380, 630);
  // steam isles
  for (const [x, y, s] of [[120, 270, 1.1], [180, 330, 0.8], [90, 360, 0.6], [200, 250, 0.55]]) {
    o += P(smooth([[x - 45 * s, y], [x - 20 * s, y - 25 * s], [x + 25 * s, y - 22 * s], [x + 50 * s, y + 4 * s], [x + 20 * s, y + 26 * s], [x - 30 * s, y + 22 * s]]), '#D7F0DF', 2.2);
  }
  // sea routes
  const route = (d) => `<path d="${d}" fill="none" stroke="${C.navy}" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity="0.6"/>`;
  o += route('M352 322 Q300 420 330 540') + route('M352 322 Q480 470 720 520') + route('M352 322 Q260 300 190 300') + route('M610 230 Q700 220 780 240') + route('M470 140 Q500 110 540 70');
  o += ship(300, 440, 0.6) + ship(520, 486, 0.55) + boat(240, 300, 0.6, C.yellow);
  // a friendly whale (sea life, not a monster)
  o += `<g transform="translate(0 70)">` + P('M120 560 Q140 530 180 540 Q205 546 210 560 Q190 580 150 578 Q125 576 120 560 Z', '#9FB7E0', 2) + `<path d="M120 560 q-14 -10 -12 -20 M120 560 q-16 2 -20 10" fill="none" ${ol(2)}/>` + circ(190, 556, 1.8, C.navy, 0) + `<path d="M170 534 q-2 -12 4 -16 M170 534 q4 -10 10 -10" fill="none" stroke="${C.ice2}" stroke-width="2" stroke-linecap="round"/></g>`;
  o += waves(r, 40, [20, 120, 960, 560], (x, y) => inPoly(x, y, cont) || inPoly(x, y, flow) || inPoly(x, y, sol) || y < 115);
  o += bigLabel('STORA HAVET', 215, 520, 22, '#4F7FA8', 'class="m-region"') + bigLabel('NORRHAVET', 820, 128, 16, '#4F7FA8', 'class="m-region"') + bigLabel('SUNDET', 650, 455, 14, '#4F7FA8', 'class="m-region"');
  o += drawPlaces('world');
  o += compass(80, 430, 0.8) + `</g>`;
  return o + frame('Världen', 'The world', 1);
}

// ================= LEVEL 2: THE KINGDOM =================
const K = {
  land: [[250, -20], [228, 60], [258, 130], [222, 200], [246, 262], [214, 330], [200, 368], [190, 392],
    [240, 388], [300, 394], [360, 400], [420, 396], [462, 398], [470, 410], [464, 420], [420, 424], [360, 428], [300, 428], [240, 430], [196, 424],
    [214, 470], [186, 520], [212, 580], [196, 626], [236, 668], [220, 720], [1020, 720], [1020, -20]],
  mtn: [[260, -20], [1020, -20], [1020, 240], [960, 250], [880, 230], [800, 226], [740, 210], [680, 200], [600, 214], [520, 204], [440, 200], [360, 180], [270, 150]],
};
function levelKingdom() {
  const r = rng(22);
  const reg = Object.fromEntries(W.regions.map((x) => [x.id, x]));
  let o = `<g clip-path="url(#clip-kingdom)"><rect width="1000" height="700" fill="${C.sea}"/>`;
  o += P(smooth(K.land), C.land, 2.6);
  // region tints
  const tint = (pts, id) => `<path d="${smooth(pts)}" fill="${reg[id].color}" opacity="0.85"/>`;
  o += tint(K.mtn, 'fjallen');
  o += tint([[250, 150], [360, 186], [440, 204], [520, 210], [600, 220], [680, 206], [740, 216], [800, 232], [880, 236], [990, 250], [990, 450], [880, 460], [760, 450], [640, 470], [560, 450], [500, 330], [420, 290], [330, 250], [258, 200]], 'skogen');
  o += tint([[520, 460], [640, 480], [760, 460], [990, 460], [990, 690], [300, 690], [260, 640], [330, 560], [420, 480]], 'bygden');
  o += tint([[0, 0], [250, -20], [228, 60], [258, 130], [222, 200], [246, 262], [214, 330], [200, 368], [190, 392], [196, 424], [214, 470], [186, 520], [212, 580], [196, 626], [236, 668], [220, 720], [0, 720]], 'kusten').replace('opacity="0.85"', 'opacity="0.0"');
  o += `<path d="${smooth([[200, 270], [260, 250], [330, 270], [360, 330], [300, 370], [220, 360]])}" fill="${reg.kusten.color}" opacity="0.9"/>`;
  o += `<path d="${smooth([[440, 340], [500, 360], [540, 400], [520, 450], [450, 450], [410, 420], [420, 370]])}" fill="${reg.staden.color}" opacity="0.95"/>`;
  o += P(smooth(K.land), 'none', 2.6);
  // islands of the archipelago
  for (const [x, y, s] of [[90, 330, 1], [140, 250, 0.7], [60, 420, 0.8], [130, 470, 1.1], [80, 540, 0.7], [150, 600, 0.9], [40, 260, 0.6], [100, 650, 0.6], [160, 180, 0.6], [60, 160, 0.8]]) {
    o += P(smooth([[x - 26 * s, y], [x - 10 * s, y - 15 * s], [x + 18 * s, y - 13 * s], [x + 28 * s, y + 3 * s], [x + 8 * s, y + 15 * s], [x - 18 * s, y + 12 * s]]), C.land, 2);
    if (s > 0.75) o += spruce(x - 4 * s, y + 4, 0.55);
  }
  // lakes and rivers
  o += P(smooth([[715, 380], [760, 358], [820, 366], [840, 396], [800, 420], [740, 418]]), C.sea, 2.2);
  o += P(smooth([[572, 162], [600, 150], [632, 160], [628, 182], [596, 188], [570, 178]]), C.ice, 2);
  const river = (pts, w = 7) => `<path d="${smooth(pts, false)}" fill="none" stroke="${C.line}" stroke-width="${w + 4}" stroke-linecap="round"/><path d="${smooth(pts, false)}" fill="none" stroke="${C.sea}" stroke-width="${w}" stroke-linecap="round"/>`;
  o += river([[724, 410], [680, 460], [600, 486], [500, 520], [430, 560], [340, 600], [250, 630], [214, 640]], 8); // Älven
  o += river([[612, 184], [560, 230], [520, 300], [490, 360], [476, 400]], 5); // Kvarnån
  o += river([[740, 176], [700, 210], [660, 250], [620, 280], [585, 296], [548, 270]], 4); // falls -> Bäcken -> Kvarnån
  // roads
  const road = (pts) => `<path d="${smooth(pts, false)}" fill="none" stroke="${C.road}" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>`;
  o += road([[490, 416], [520, 360], [525, 300], [538, 250], [570, 200], [598, 178]]);
  o += road([[470, 404], [400, 380], [330, 340], [268, 306]]);
  o += road([[490, 420], [560, 470], [590, 518], [690, 570], [850, 500]]);
  o += road([[590, 518], [500, 560], [420, 572], [330, 610], [262, 640]]);
  o += road([[690, 470], [760, 440], [860, 420], [920, 330], [935, 210], [1000, 180]]);
  // what decoration must leave clear: labels, region names, edge signs, compass, scale
  const regionLabels = [
    ['FJÄLLEN', 420, 70, 26, reg.fjallen.accent], ['SKOGEN', 650, 448, 22, reg.skogen.accent], ['KUSTEN', 115, 142, 22, reg.kusten.accent],
    ['BYGDEN', 770, 670, 24, '#C08A22'], ['SKÄRGÅRDEN', 62, 597, 13, '#4F7FA8'], ['FJORDEN', 330, 418, 11, '#4F7FA8'],
  ];
  const edges = [[960, 160, 'Trädlandet', '→'], [700, 30, 'Isvidderna', '↑'], [130, 680, 'Solön · Blomsterslätten', '↓'], [75, 212, 'Ångöarna', '←']];
  const RS = reservedFor('kingdom', [
    ...regionLabels.map(([t, x, y, sz]) => textBox(t, x, y, sz)),
    ...edges.map(([x, y, t, a]) => edgeBox(x, y, `${a} ${t}`)),
    [875, 495, 120, 120], [330, 645, 150, 40], [20, 20, 270, 90],
  ]);
  // mountains
  const mts = [];
  for (let y = 40; y < 250; y += 34) for (let x = 270 + ((y / 34) % 2) * 30; x < 1000; x += 62) {
    const px = x + (r() - 0.5) * 26, py = y + (r() - 0.5) * 14;
    if (!inPoly(px, py + 10, K.mtn)) continue;
    if (hits(RS, px, py - 6, 26)) continue;
    if (dist([px, py], [600, 168]) < 60) continue;
    mts.push([px, py, 50 + r() * 24, 36 + r() * 24]);
  }
  mts.sort((a, b) => a[1] - b[1]).forEach(([x, y, w, h]) => (o += mountain(x, y + 14, w, h)));
  // forests
  const forestAt = (cx, cy, rx, ry, n, dark = false) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      if (!inPoly(x, y, K.land) || hits(RS, x, y - 12, 12)) continue;
      if (x > 705 && x < 850 && y > 350 && y < 432) continue; // the lake
      pts.push([x, y]);
    }
    pts.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => (o += dark ? roundTree(x, y, 0.75, C.treeDark, '#4C8E6D') : spruce(x, y, 0.7)));
  };
  forestAt(600, 310, 70, 40, 34); forestAt(880, 310, 70, 60, 44, true); forestAt(330, 240, 60, 40, 18); forestAt(690, 330, 30, 30, 8);
  forestAt(940, 470, 50, 50, 14); forestAt(370, 500, 40, 40, 10); forestAt(400, 300, 40, 30, 10);
  // fields: a patchwork that never overlaps itself
  const fields = [];
  for (let i = 0; i < 160 && fields.length < 30; i++) {
    const x = 440 + r() * 500, y = 490 + r() * 180;
    if (hits(RS, x + 18, y + 9, 16) || hits(fields, x + 18, y + 9, 18) || !inPoly(x, y, K.land) || y < 470 + (x - 440) * -0.05) continue;
    fields.push([x, y, 40, 20]);
    o += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(26 + r() * 20)}" height="${f1(14 + r() * 8)}" rx="3" fill="${[C.field, C.field2, '#F4D9A8'][i % 3]}" stroke="${C.line}" stroke-width="1.4" transform="rotate(${f1((r() - 0.5) * 14)} ${f1(x)} ${f1(y)})"/>`;
  }
  // waves, boats
  o += waves(r, 50, [10, 0, 260, 700], (x, y) => inPoly(x, y, K.land) || x > 240 || hits(RS, x + 10, y, 8));
  o += boat(160, 400, 0.6, C.yellow) + ship(300, 404, 0.42);
  o += regionLabels.map(([t, x, y, sz, col]) => bigLabel(t, x, y, sz, col, 'class="m-region"')).join('');
  o += drawPlaces('kingdom');
  o += edges.map(([x, y, t, a]) => edgeArrow(x, y, t, a)).join('');
  o += compass(935, 565, 0.85) + scaleBar(345, 676, 'en dags slädfärd');
  o += `</g>`;
  return o + frame(nm('{kingdom}'), 'The kingdom', 2);
}
// Signs at the map's edge pointing to the next place over; kept fully inside the frame.
function edgeX(x, text) { const w = text.length * 13 * 0.56 + 18; return Math.min(975 - w / 2, Math.max(25 + w / 2, x)); }
function edgeBox(x, y, text) { return labelBox(text, edgeX(x, text), y, 13); }
function edgeArrow(x, y, text, arrow) { const t = `${arrow} ${text}`; return label(t, edgeX(x, t), y, { size: 13, fill: C.paper, stroke: C.navy, opacity: 0.92 }); }
function scaleBar(x, y, text) {
  return `<g><path d="M${x} ${y} l120 0" ${ol(3)}/><path d="M${x} ${y - 6} l0 12 M${x + 120} ${y - 6} l0 12 M${x + 60} ${y - 4} l0 8" ${ol(2)}/>` +
    `<text x="${x + 60}" y="${y - 10}" text-anchor="middle" font-size="12" fill="${C.navy}">${esc(text)}</text></g>`;
}

// ================= LEVEL 3: THE CAPITAL =================
const T = {
  water: [[-20, 400], [100, 410], [180, 448], [240, 480], [300, 500], [400, 510], [520, 512], [660, 508], [760, 520], [820, 580], [850, 640], [870, 720], [-20, 720]],
  head: [[60, 90], [180, 70], [330, 90], [380, 160], [370, 260], [330, 360], [260, 420], [180, 430], [110, 380], [70, 280], [40, 180]],
};
function levelCapital() {
  const r = rng(33);
  let o = `<g clip-path="url(#clip-capital)"><rect width="1000" height="700" fill="#FBFAF4"/>`;
  // hills behind (north) with forest
  o += `<path d="${smooth([[-20, -20], [1020, -20], [1020, 70], [880, 90], [700, 60], [560, 90], [420, 60], [300, 70], [140, 50], [-20, 80]])}" fill="${C.tree}" opacity="0.35"/>`;
  for (let i = 0; i < 26; i++) { const x = 380 + i * 24 + r() * 10, y = 40 + r() * 30; if (x < 1000 && Math.abs(x - 600) > 150) o += spruce(x, y, 0.55); }
  // the water
  o += P(smooth(T.water), C.sea, 2.6);
  // rocky headland with the castle
  o += P(smooth(T.head), C.rock, 2.4);
  o += `<path d="${smooth([[120, 120], [220, 100], [320, 130], [340, 220], [300, 300], [200, 330], [130, 280], [100, 190]])}" fill="#E4E6F2"/>`;
  for (const [x, y] of [[100, 360], [150, 400], [320, 330], [80, 250], [340, 120]]) o += `<path d="M${x} ${y} l10 -6 l8 6" fill="none" stroke="${C.rockShade}" stroke-width="2" stroke-linecap="round"/>`;
  // the river Kvarnån and its bridges
  const riv = [[900, -20], [860, 110], [800, 240], [770, 360], [745, 515]];
  o += `<path d="${smooth(riv, false)}" fill="none" stroke="${C.line}" stroke-width="20" stroke-linecap="round"/><path d="${smooth(riv, false)}" fill="none" stroke="${C.sea}" stroke-width="15" stroke-linecap="round"/>`;
  // streets
  const street = (pts, w = 14) => `<path d="${smooth(pts, false)}" fill="none" stroke="${C.stoneShade}" stroke-width="${w + 3}" stroke-linecap="round" stroke-linejoin="round"/><path d="${smooth(pts, false)}" fill="none" stroke="${C.stone}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const quay = [[300, 492], [420, 496], [540, 498], [660, 494], [760, 506]];
  o += street([[330, 480], [440, 486], [560, 488], [680, 484], [790, 500], [880, 560], [960, 600], [1020, 610]], 22); // waterfront
  o += street([[545, 372], [560, 300], [570, 220], [580, 120], [600, -20]]); // north road
  o += street([[545, 372], [640, 380], [720, 360], [790, 330], [890, 330], [1020, 360]]); // east street
  o += street([[545, 372], [520, 430], [520, 488]]); // square to harbour
  o += street([[545, 372], [470, 350], [430, 330], [410, 290], [380, 300], [360, 250], [330, 236]], 12); // Slottsbacken (zigzag)
  o += street([[560, 250], [500, 210], [460, 180]], 10);
  o += street([[575, 210], [640, 220], [700, 270], [760, 300]], 10);
  // bridges
  for (const [x, y] of [[790, 330], [772, 360], [858, 120]]) o += rect(x - 16, y - 7, 32, 14, C.wood, 3, 1.8);
  // square
  o += `<ellipse cx="545" cy="372" rx="62" ry="34" fill="${C.stone}" stroke="${C.stoneShade}" stroke-width="3"/>`;
  // quays and piers
  o += `<path d="${smooth(quay, false)}" fill="none" stroke="${C.wood}" stroke-width="6" stroke-linecap="round"/>`;
  for (const x of [400, 520, 640]) o += rect(x - 6, 496, 12, 46, C.wood, 2, 1.8);
  // breakwater
  o += `<path d="M180 460 Q250 560 320 620" fill="none" stroke="${C.rockShade}" stroke-width="14" stroke-linecap="round"/><path d="M180 460 Q250 560 320 620" fill="none" stroke="${C.rock}" stroke-width="9" stroke-linecap="round"/>`;
  // houses along the streets
  const capEdges = [[600, 30, 'Backen · Kristoffers stuga', '↑'], [930, 640, 'Bygden', '→'], [110, 680, 'ut till havet', '←']];
  const RS = reservedFor('capital', [
    textBox('GAMLA STAN', 600, 136, 14), textBox('FJORDEN', 120, 600, 22), [20, 20, 360, 90], [870, 450, 120, 120],
    ...capEdges.map(([x, y, t, a]) => edgeBox(x, y, `${a} ${t}`)),
  ]);
  const houses = [];
  const pathPts = [
    [[440, 470], [700, 470]], [[600, 395], [740, 395]], [[620, 330], [740, 340]], [[460, 300], [520, 280]],
    [[420, 250], [540, 260]], [[590, 160], [700, 160]], [[600, 250], [700, 250]], [[820, 360], [990, 380]],
    [[820, 280], [990, 290]], [[810, 440], [960, 470]], [[680, 120], [820, 100]], [[880, 200], [990, 220]], [[400, 420], [480, 430]],
    [[640, 300], [700, 300]], [[380, 200], [440, 180]],
  ];
  for (const [[x0, y0], [x1, y1]] of pathPts) {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 22);
    for (let i = 0; i <= n; i++) {
      const t = i / Math.max(1, n), x = x0 + (x1 - x0) * t + (r() - 0.5) * 6, y = y0 + (y1 - y0) * t + (r() - 0.5) * 6;
      if (inPoly(x, y, T.water) || inPoly(x, y, T.head)) continue;
      if (hits(RS, x, y - 8, 12) || hits(houses.map(([hx, hy]) => [hx - 9, hy - 22, 18, 22]), x, y - 10, 1)) continue;
      if (Math.abs(x - (800 - (y - 240) * 0.25)) < 22 && y < 520) continue; // river
      houses.push([x, y]);
    }
  }
  houses.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => (o += house(x, y, houseCols[(i * 5) % houseCols.length], 1.05, i % 4 === 0 ? C.woodDark : C.roof)));
  // trees on the hill edges
  for (const [x, y] of [[930, 420], [960, 300], [440, 120], [400, 150], [700, 200], [970, 520]]) o += roundTree(x, y, 0.8);
  // boats in the harbour
  o += boat(420, 560, 0.7, C.yellow) + boat(470, 600, 0.6, C.teal) + boat(690, 570, 0.7, C.red) + boat(250, 640, 0.6, C.rasp);
  o += waves(r, 30, [20, 520, 820, 170], (x, y) => !inPoly(x, y, T.water));
  o += bigLabel('GAMLA STAN', 600, 136, 14, '#B8405F', 'class="m-region"') + bigLabel('FJORDEN', 120, 600, 22, '#4F7FA8', 'class="m-region"') + bigLabel('KVARNÅN', 848, 178, 12, '#4F7FA8', 'class="m-region" transform="rotate(-68 848 178)"');
  o += drawPlaces('capital');
  o += capEdges.map(([x, y, t, a]) => edgeArrow(x, y, t, a)).join('');
  o += compass(930, 520, 0.85) + `</g>`;
  return o + frame(nm('{capital}'), 'The capital and its surroundings', 3);
}

// ================= LEVEL 4: THE CASTLE AND GROUNDS =================
function levelCastle() {
  const r = rng(44);
  let o = `<g clip-path="url(#clip-castle)"><rect width="1000" height="700" fill="${C.sea}"/>`;
  const rock = [[60, 40], [400, 20], [760, 40], [1020, 80], [1020, 470], [880, 520], [780, 640], [600, 680], [400, 650], [260, 640], [180, 600], [90, 520], [40, 380], [30, 200]];
  o += P(smooth(rock), C.rock, 2.6);
  const top = [[90, 70], [400, 50], [760, 70], [1020, 100], [1020, 440], [870, 480], [760, 590], [600, 630], [420, 600], [280, 580], [190, 540], [110, 470], [70, 330], [70, 180]];
  o += `<path d="${smooth(top)}" fill="${C.snow}"/><path d="${smooth(top)}" fill="url(#dots-castle)" opacity="0.4"/>`;
  // the town edge on the right
  for (let i = 0; i < 6; i++) o += house(940 + (i % 2) * 34, 140 + i * 50, houseCols[i % houseCols.length], 1.1);
  // Slottsbacken arriving
  o += `<path d="M1020 400 Q940 400 880 384" fill="none" stroke="${C.stoneShade}" stroke-width="26" stroke-linecap="round"/><path d="M1020 400 Q940 400 880 384" fill="none" stroke="${C.stone}" stroke-width="22" stroke-linecap="round"/>`;
  // garden walls
  o += `<path d="${smooth([[120, 120], [520, 100], [900, 120], [900, 440], [780, 560], [560, 590], [300, 560], [150, 470], [110, 300]])}" fill="none" stroke="${C.stoneShade}" stroke-width="10"/>`;
  o += `<path d="${smooth([[120, 120], [520, 100], [900, 120], [900, 440], [780, 560], [560, 590], [300, 560], [150, 470], [110, 300]])}" fill="none" stroke="${C.stone}" stroke-width="6"/>`;
  // garden: hedges, pond, apple trees, rose arches
  o += `<ellipse cx="400" cy="505" rx="58" ry="26" fill="${C.ice}" ${ol(2)}/>` + `<path d="M370 500 q10 -4 20 0 M410 512 q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  for (const [x, y, w] of [[250, 470, 60], [530, 470, 50], [280, 560, 70], [470, 560, 80]]) o += rect(x - w / 2, y - 8, w, 16, C.treeShade, 8, 1.8);
  for (const [x, y] of [[310, 470], [330, 545], [480, 480], [520, 540], [260, 420], [600, 520]]) o += roundTree(x, y, 0.85, C.tree) + circ(x - 4, y - 18, 2.2, C.red, 0) + circ(x + 5, y - 22, 2.2, C.red, 0);
  for (const [x, y] of [[340, 440], [460, 440]]) o += `<path d="M${x - 12} ${y} q12 -22 24 0" fill="none" stroke="${C.rasp}" stroke-width="4"/><path d="M${x - 12} ${y} q12 -22 24 0" fill="none" ${ol(1.2)}/>`;
  // kitchen garden beds
  for (let i = 0; i < 3; i++) o += rect(160 + i * 28, 300, 20, 50, '#C9A57A', 3, 1.6) + `<path d="M${168 + i * 28} 310 l0 30 M${176 + i * 28} 310 l0 30" stroke="${C.treeShade}" stroke-width="3" stroke-dasharray="3 5"/>`;
  // sledging slope (north-west, outside the wall)
  o += P('M62 236 Q84 150 150 136 Q214 128 246 236 Z', C.snow, 2) + `<path d="M150 136 Q214 128 246 236 L196 236 Q196 170 150 136 Z" fill="${C.shade}"/>` + P('M62 236 Q84 150 150 136 Q214 128 246 236 Z', 'none', 2) +
    `<path d="M140 142 Q112 180 92 228" fill="none" stroke="${C.ice2}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>` + rect(96, 214, 16, 6, C.red, 2, 1.4);
  // courtyard
  o += `<path d="M420 300 L690 300 L720 430 L390 430 Z" fill="${C.stone}" ${ol(2)}/><path d="M420 300 L690 300 L720 430 L390 430 Z" fill="url(#dots-castle)" opacity="0.5"/>`;
  o += circ(545, 400, 12, C.stoneShade, 2) + circ(545, 400, 6, '#4A4F8C', 1.4);
  // wings
  o += rect(350, 250, 70, 190, C.stone, 3, 2.2) + P('M346 250 L385 226 L424 250 Z', C.roof, 2) + rect(690, 250, 70, 190, C.stone, 3, 2.2) + P('M686 250 L725 226 L764 250 Z', C.roof, 2);
  for (let i = 0; i < 5; i++) o += rect(362, 268 + i * 34, 10, 14, C.yellow, 4, 1.3) + rect(738, 268 + i * 34, 10, 14, C.yellow, 4, 1.3);
  // south wall with balcony and gatehouse to the east
  o += `<path d="M390 440 L720 440" ${ol(8)}/><path d="M390 440 L720 440" stroke="${C.stone}" stroke-width="5"/>`;
  o += rect(800, 330, 80, 90, C.stone, 4, 2.2) + P('M796 330 L840 296 L884 330 Z', C.roof, 2) + P('M824 420 L824 386 Q840 368 856 386 L856 420 Z', C.woodDark, 1.8) + `<path d="M760 384 L800 384" ${ol(8)}/><path d="M760 384 L800 384" stroke="${C.stone}" stroke-width="5"/>`;
  // stables
  o += rect(680, 480, 110, 50, C.red, 3, 2.2) + P('M676 480 L700 456 L770 456 L794 480 Z', C.roof, 2) + [690, 718, 746].map((x) => P(`M${x} 530 L${x} 506 Q${x + 9} 498 ${x + 18} 506 L${x + 18} 530 Z`, C.woodDark, 1.4)).join('');
  // the main building with towers (the same silhouette as everywhere)
  o += castle(545, 300, 2.1, { rock: false });
  // lookout terrace
  o += P('M530 600 Q590 640 650 600 L640 590 Q590 620 540 590 Z', C.stone, 1.8) + `<path d="M536 596 Q590 630 646 596" fill="none" stroke="${C.woodDark}" stroke-width="2" stroke-dasharray="2 4"/>`;
  // cliff stairs and jetty
  o += `<path d="M300 560 L250 580 L280 600 L220 620 L250 640 L180 662" fill="none" stroke="${C.stoneShade}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M300 560 L250 580 L280 600 L220 620 L250 640 L180 662" fill="none" stroke="${C.stone}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 3"/>`;
  o += rect(60, 650, 130, 12, C.wood, 2, 2) + house(70, 650, C.red, 1.1, C.woodDark) + boat(150, 684, 0.8, C.ice3);
  // secret passage
  o += `<path d="M470 330 Q360 470 300 560 Q240 620 190 655" fill="none" stroke="${C.rasp}" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" opacity="0.8"/>`;
  o += waves(r, 18, [20, 560, 980, 140], (x, y) => inPoly(x, y, rock));
  o += drawPlaces('castle');
  o += label('… hemliga gången', 212, 452, { size: 11, stroke: C.rasp, opacity: 0.85 });
  o += edgeArrow(940, 470, 'ner till Stortorget', '→') + compass(930, 580, 0.75) + `</g>`;
  return o + frame(nm('{castle}'), 'The castle and its grounds', 4);
}

// ================= LEVEL 5: FLOOR PLANS =================
function levelFloors() {
  let o = `<rect width="1000" height="700" fill="${C.paper}"/>`;
  const panels = { kallaren: [66, 106], botten: [511, 106], over: [66, 396], torn: [511, 396] }; // 470x312 panels drawn at 90 %
  const tint = { kallaren: '#E6E6F7', botten: '#FBF1D6', over: '#FBE3EA', torn: '#D8F1EF' };
  for (const fl of W.floors) {
    const [px, py] = panels[fl.id];
    o += `<g transform="translate(${px} ${py}) scale(0.9)">`;
    o += rect(0, 0, 470, 312, '#fff', 14, 2.4) + rect(0, 0, 470, 44, tint[fl.id], 14, 0) + `<path d="M0 44 L470 44" ${ol(1.6)}/>` + rect(0, 0, 470, 312, 'none', 14, 2.4);
    o += `<text x="18" y="30" font-size="20" fill="${C.navy}" class="m-big">${esc(fl.name)}</text><text x="452" y="30" text-anchor="end" font-size="12" fill="#5A5E8C">${esc(fl.en)}</text>`;
    for (const p of W.places.filter((q) => q.floor === fl.id)) {
      const [x, y, w, h] = p.rect;
      const fill = p.secret ? '#FFF0F4' : p.id === 'istornet' ? C.ice : tint[fl.id];
      o += `<g class="place" data-id="${p.id}">` + rect(x, y + 4, w, h - 8, fill, 8, 2, p.secret ? `stroke-dasharray="6 5"` : '');
      // Short rooms: the furniture shrinks and sits below the room's name.
      const art = roomArt(p.id, x, y + 4, w, h - 8), ax = x + w / 2, ay = y + 4 + (h - 8) / 2 + 10;
      o += h >= 60 && h < 100 ? `<g transform="translate(${f1(ax)} ${f1(y + h - 18)}) scale(0.62) translate(${f1(-ax)} ${f1(-ay - 8)})">${art}</g>` : art;
      const fs = w < 120 ? 13 : 15, thin = h < 60;
      o += thin ? `<text x="${f1(x + 14)}" y="${f1(y + h / 2 + 5)}" font-size="${fs}" fill="${C.navy}">${esc(nm(p.name))}</text></g>`
        : `<text x="${f1(x + w / 2)}" y="${f1(y + 28)}" text-anchor="middle" font-size="${fs}" fill="${C.navy}">${esc(nm(p.name))}</text></g>`;
    }
    o += `</g>`;
  }
  o += `<text x="975" y="90" text-anchor="end" font-size="12" fill="#5A5E8C">streckad = hemlig · dashed = secret</text>`;
  return o + frame(nm('Inne i {castle}'), 'Inside the castle', 5);
}
// little furniture so each room reads at a glance
function roomArt(id, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2 + 10;
  switch (id) {
    case 'iskallaren': return rect(cx - 30, cy - 4, 18, 16, '#fff', 2, 1.4) + rect(cx - 8, cy - 4, 18, 16, C.ice, 2, 1.4) + rect(cx + 14, cy - 4, 18, 16, '#fff', 2, 1.4) + rect(cx - 18, cy - 20, 18, 16, C.ice, 2, 1.4);
    case 'matkallaren': return [0, 1, 2].map((i) => circ(cx - 30 + i * 30, cy + 4, 10, C.wood, 1.6)).join('') + `<path d="M${cx - 40} ${cy - 16} l80 0" ${ol(2)}/>` + [0, 1, 2, 3].map((i) => rect(cx - 36 + i * 20, cy - 26, 10, 10, [C.rasp, C.yellow, C.orange, C.red][i], 2, 1.2)).join('');
    case 'gamla-forradet': return rect(cx - 34, cy - 6, 30, 20, C.wood, 3, 1.6) + rect(cx + 2, cy - 2, 34, 6, C.red, 2, 1.4) + `<path d="M${cx + 2} ${cy + 4} q-4 8 4 10 M${cx + 36} ${cy + 4} q4 8 -4 10" fill="none" ${ol(1.4)}/>`;
    case 'hemliga-gangen': return `<path d="M${x + 150} ${y + h / 2} L${x + w - 130} ${y + h / 2}" stroke="${C.rasp}" stroke-width="2" stroke-dasharray="3 6"/>` + circ(x + 170, y + h / 2, 4, C.yellow, 1.2) + circ(x + w - 150, y + h / 2, 4, C.yellow, 1.2) + `<text x="${x + w - 14}" y="${y + h / 2 + 4}" text-anchor="end" font-size="11" fill="#B8405F">→ Slottsbryggan</text>`;
    case 'entrehallen': return `<path d="M${cx - 30} ${cy + 24} Q${cx - 40} ${cy - 6} ${cx} ${cy - 10} Q${cx + 40} ${cy - 6} ${cx + 30} ${cy + 24}" fill="none" stroke="${C.wood}" stroke-width="8"/>` + `<path d="M${cx - 10} ${cy + 26} l20 0" ${ol(3)}/>`;
    case 'tronsalen': return `<path d="M${cx} ${cy + 60} L${cx} ${cy - 10}" stroke="${C.rasp}" stroke-width="16" opacity="0.5"/>` + P(`M${cx - 14} ${cy - 14} L${cx - 14} ${cy - 40} Q${cx} ${cy - 52} ${cx + 14} ${cy - 40} L${cx + 14} ${cy - 14} Z`, C.ice2, 1.8) + snowflake(cx, cy - 36, 6) + rect(cx - 16, cy - 16, 32, 8, C.yellow, 2, 1.6);
    case 'stora-salen': return rect(cx - 14, cy - 40, 28, 110, C.wood, 6, 1.8) + [0, 1, 2, 3, 4].map((i) => circ(cx - 22, cy - 30 + i * 22, 5, C.stoneShade, 1.2) + circ(cx + 22, cy - 30 + i * 22, 5, C.stoneShade, 1.2)).join('');
    case 'koket': return rect(x + 12, y + 30, 36, 24, C.roof, 3, 1.6) + circ(x + 22, y + 36, 3, C.orange, 0) + circ(x + 38, y + 36, 3, C.orange, 0) + rect(cx + 6, y + 34, 40, 16, C.wood, 3, 1.4) + circ(cx + 26, y + 30, 6, '#D9822E', 1.3);
    case 'portrattgalleriet': return [0, 1, 2, 3, 4, 5].map((i) => rect(x + 170 + i * 44, y + h / 2 - 8, 16, 16, [C.ice2, C.rasp, C.yellow, C.teal][i % 4], 2, 1.3)).join('');
    case 'balsalen': return circ(cx, cy - 4, 26, 'none', 2) + [0, 1, 2, 3, 4, 5].map((i) => circ(cx + Math.cos(i) * 26, cy - 4 + Math.sin(i) * 26, 4, C.yellow, 1.2)).join('') + circ(cx, cy - 4, 8, C.ice, 1.6) + `<path d="M${x + 14} ${y + h - 14} L${x + w - 14} ${y + h - 14}" stroke="${C.wood}" stroke-width="3" stroke-dasharray="10 6"/>`;
    case 'balkongen': return `<path d="M${x + 100} ${y + h / 2} L${x + w - 16} ${y + h / 2}" stroke="${C.woodDark}" stroke-width="2" stroke-dasharray="2 4"/>`;
    case 'biblioteket': return [0, 1, 2, 3, 4].map((i) => rect(x + 12 + i * 8, y + 32, 6, 22, [C.rasp, C.teal, C.yellow, C.ice3, C.red][i], 1, 1)).join('') + rect(cx + 6, cy + 10, 36, 16, C.pink, 6, 1.4);
    case 'familjerummet': return P(`M${cx - 18} ${y + h - 6} L${cx - 18} ${cy + 6} Q${cx} ${cy - 10} ${cx + 18} ${cy + 6} L${cx + 18} ${y + h - 6} Z`, C.stoneShade, 1.8) + P(`M${cx - 6} ${y + h - 10} q6 -18 12 0 Z`, C.orange, 1.2) + `<ellipse cx="${cx}" cy="${cy - 18}" rx="30" ry="8" fill="${C.rasp}" opacity="0.35"/>`;
    case 'systrarnas-rum': return rect(cx - 62, cy - 14, 34, 22, C.ice2, 6, 1.6) + snowflake(cx - 45, cy - 24, 6) + `<ellipse cx="${cx}" cy="${cy}" rx="18" ry="8" fill="${C.yellow}" opacity="0.6"/>` +
      rect(cx + 28, cy - 14, 34, 22, C.rasp, 6, 1.6) + `<path d="M${cx + 32} ${cy + 2} q10 -8 26 -2" fill="none" stroke="${C.yellow}" stroke-width="3"/>`;
    case 'foraldrarnas-rum': return rect(cx - 30, cy - 12, 44, 26, C.rasp, 6, 1.6) + rect(cx - 30, cy - 12, 44, 8, '#fff', 4, 1.4) + P(`M${cx - 34} ${cy - 14} Q${cx - 8} ${cy - 30} ${cx + 18} ${cy - 14}`, 'none', 2) + rect(cx + 34, cy - 10, 30, 20, C.ice, 4, 1.4);
    case 'brunnskammaren': return circ(x + w - 80, y + h / 2, 14, C.stoneShade, 1.8) + circ(x + w - 80, y + h / 2, 7, '#4A4F8C', 1.4) + `<path d="M${x + w - 80} ${y + h / 2 - 7} l0 -14" ${ol(1.4)}/>`;
    case 'gastrummet': return rect(x + w - 70, y + h / 2 - 7, 30, 14, C.tree, 4, 1.4);
    case 'istornet': return `<ellipse cx="${cx}" cy="${cy}" rx="44" ry="70" fill="#fff" opacity="0.5"/>` + `<path d="M${cx} ${cy + 60} q-30 -20 0 -40 q30 -20 0 -40 q-30 -20 0 -40" fill="none" stroke="${C.ice3}" stroke-width="4" stroke-linecap="round"/>` + snowflake(cx + 26, cy - 40, 9) + snowflake(cx - 28, cy + 20, 7);
    case 'vinden': return P(`M${x + 12} ${y + h - 6} L${cx} ${y + 34} L${x + w - 12} ${y + h - 6}`, 'none', 2) + rect(cx - 40, cy + 20, 28, 18, C.wood, 3, 1.4) + circ(cx + 26, cy + 26, 10, C.red, 1.4) + circ(cx, cy - 18, 12, C.ice, 1.6);
    case 'stjarntornet': return `<path d="M${cx - 20} ${cy + 30} L${cx + 14} ${cy - 20}" ${ol(6)}/><path d="M${cx - 20} ${cy + 30} L${cx + 14} ${cy - 20}" stroke="${C.yellow}" stroke-width="3"/>` + [0, 1, 2].map((i) => `<path d="M${cx - 30 + i * 28} ${y + 44 + (i % 2) * 10} l0 8 M${cx - 34 + i * 28} ${y + 48 + (i % 2) * 10} l8 0" stroke="${C.yellow}" stroke-width="2.4" stroke-linecap="round"/>`).join('');
    case 'hemliga-trappan': return `<path d="M${x + 150} ${y + h / 2 + 6} l20 0 l0 -6 l20 0 l0 -6 l20 0" fill="none" stroke="${C.rasp}" stroke-width="2" stroke-dasharray="3 4"/><text x="${x + w - 14}" y="${y + h / 2 + 4}" text-anchor="end" font-size="11" fill="#B8405F">vinden → familjerummet</text>`;
    default: return '';
  }
}

// ---------- build ----------
const LEVELS = [
  ['world', levelWorld], ['kingdom', levelKingdom], ['capital', levelCapital], ['castle', levelCastle], ['floors', levelFloors],
];
const outDir = path.join(WORLD_DIR, 'maps');
fs.mkdirSync(outDir, { recursive: true });
const svgs = {};
for (const [id, fn] of LEVELS) {
  const lv = W.levels.find((l) => l.id === id);
  const svg = svgDoc(id, fn(), `${nm(lv.name)} – ${lv.en}`);
  svgs[id] = svg;
  const file = path.join(outDir, `${lv.n}-${id}.svg`);
  fs.writeFileSync(file, svg);
  console.log('wrote', path.relative(ROOT, file));
}

// The atlas page: every map, clickable, with the place data (design/world/atlas.html).
const template = fs.readFileSync(path.join(__dirname, 'world-atlas.template.html'), 'utf8');
const data = {
  names: W.names, regions: W.regions, floors: W.floors,
  levels: W.levels.map((l) => ({ ...l, title: nm(l.name) })),
  places: W.places.map((p) => ({ ...p, title: nm(p.name) })),
};
const atlas = template.replace('/*DATA*/', () => `const WORLD = ${JSON.stringify(data)};`)
  .replace('<!--MAPS-->', () => LEVELS.map(([id]) => `<div class="map" data-level="${id}" hidden>${svgs[id].replace(/<style>@import url\('[^']*'\);/, '<style>')}</div>`).join('\n'));
fs.writeFileSync(path.join(WORLD_DIR, 'atlas.html'), atlas);
console.log('wrote design/world/atlas.html');

if (process.argv.includes('--png')) {
  const { chromium } = require('playwright');
  (async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2 });
    for (const [id] of LEVELS) {
      const lv = W.levels.find((l) => l.id === id);
      await page.setContent(`<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&display=swap" rel="stylesheet"></head><body style="margin:0">${svgs[id]}</body></html>`);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const file = path.join(outDir, `${lv.n}-${id}.png`);
      await (await page.$('svg')).screenshot({ path: file });
      console.log('wrote', path.relative(ROOT, file));
    }
    await browser.close();
  })();
}
