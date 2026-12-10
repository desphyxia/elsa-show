// Build rig assets from the character definitions in src/characters:
//   assets/characters/<id>/parts/*.svg   every part / variant as its own SVG (character frame)
//   assets/characters/<id>/rig.json      pivots, parents, draw order, poses, expressions
//   design/sheets/<id>.html              character sheet (rendered to PNG by render-sheets.cjs)
//   design/sheets/lineup.html            the whole cast
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTERS } from '../src/characters';
import { renderEye, renderMouth } from '../src/rig/face';
import { expressionState, renderCharacter, renderPartContent, svgDoc } from '../src/rig/render';
import { EXPRESSIONS, EXTRA_MOUTHS, MOUTH_SHAPES, type CharacterRig, type Expression, type Part } from '../src/rig/types';

const ROOT = path.resolve(import.meta.dirname, '..');
const outlineWrap = (rig: CharacterRig, inner: string) =>
  `<g stroke="${rig.outline.color}" stroke-width="${rig.outline.width}" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;

const EXPR_LABEL: Record<Expression, string> = {
  neutral: 'neutral',
  glad: 'glad',
  ledsen: 'ledsen',
  forvanad: 'förvånad',
  fundersam: 'fundersam',
  skrattar: 'skrattar',
  blyg: 'blyg',
  stolt: 'stolt',
  somnig: 'sömnig',
  sover: 'sover',
  frustrerad: 'frustrerad',
};
const DESIGN_POSE: Record<string, string> = { elsa: 'magic', anna: 'wave', olof: 'hello', kristoffer: 'idle', sven: 'happy', mamma: 'idle', pappa: 'wave', stina: 'wave', stjarna: 'happy' };

function writeParts(rig: CharacterRig) {
  const dir = path.join(ROOT, 'assets/characters', rig.id, 'parts');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const [w, h] = rig.size;
  const files: Record<string, string[]> = {};
  const put = (name: string, inner: string) => {
    fs.writeFileSync(path.join(dir, `${name}.svg`), svgDoc(outlineWrap(rig, inner), w, h) + '\n');
    return `parts/${name}.svg`;
  };
  for (const p of rig.parts) {
    if (p.kind === 'static') files[p.id] = [put(p.id, renderPartContent(rig, p, {}, ''))];
    else if (p.kind === 'eye') {
      files[p.id] = [
        put(`${p.id}-open`, renderEye(p.spec, { closed: false, lid: 0, look: [0, 0], scale: 1 }, rig.outline, `${p.id}-c`)),
        put(`${p.id}-half`, renderEye(p.spec, { closed: false, lid: 0.45, look: [0, 0], scale: 1 }, rig.outline, `${p.id}-c`)),
        put(`${p.id}-closed`, renderEye(p.spec, { closed: true, lid: 0, look: [0, 0], scale: 1 }, rig.outline, `${p.id}-c`)),
      ];
    } else {
      files[p.id] = [...MOUTH_SHAPES, ...EXTRA_MOUTHS].map((s) => put(`${p.id}-${s}`, renderMouth(p.spec, s, rig.outline)));
    }
  }
  const rigJson = {
    id: rig.id,
    name: rig.name,
    size: rig.size,
    ground: rig.ground,
    faceBox: rig.faceBox,
    speaks: rig.speaks,
    outline: rig.outline,
    drawOrder: rig.parts.map((p) => p.id),
    parts: rig.parts.map((p) => ({ id: p.id, kind: p.kind, parent: p.parent ?? null, pivot: p.pivot, files: files[p.id] })),
    poses: rig.poses,
    expressions: rig.expressions,
    palette: rig.palette,
  };
  fs.writeFileSync(path.join(ROOT, 'assets/characters', rig.id, 'rig.json'), JSON.stringify(rigJson, null, 2) + '\n');
}

// ---------- character sheet ----------
const svgBox = (inner: string, vb: string, cls = '', h = 0) =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="${vb}"${h ? ` style="height:${h}px"` : ''}>${inner}</svg>`;

function pivotOverlay(rig: CharacterRig): string {
  const byId = new Map(rig.parts.map((p) => [p.id, p]));
  let bones = '';
  let dots = '';
  for (const p of rig.parts) {
    const par = p.parent ? byId.get(p.parent) : undefined;
    if (par) bones += `<line x1="${par.pivot[0]}" y1="${par.pivot[1]}" x2="${p.pivot[0]}" y2="${p.pivot[1]}" stroke="#E5484D" stroke-width="2" stroke-dasharray="5 4" opacity="0.8"/>`;
    dots += `<circle cx="${p.pivot[0]}" cy="${p.pivot[1]}" r="5" fill="#E5484D" stroke="#FFFFFF" stroke-width="2"/>`;
  }
  return `<g>${bones}${dots}</g>`;
}

function partCell(rig: CharacterRig, p: Part): string {
  const inner = outlineWrap(rig, renderPartContent(rig, p, {}, `cell-${p.id}-`));
  const marker = `<circle class="pivot" cx="${p.pivot[0]}" cy="${p.pivot[1]}" r="6" fill="#E5484D" stroke="#fff" stroke-width="2"/>`;
  return `<figure class="part">${svgBox(`<g class="content">${inner}</g>${marker}`, `0 0 ${rig.size[0]} ${rig.size[1]}`, 'fit')}<figcaption>${p.id}</figcaption></figure>`;
}

function sheetHtml(rig: CharacterRig): string {
  const [w, h] = rig.size;
  const full = `0 0 ${w} ${h}`;
  const fb = rig.faceBox.join(' ');
  const pose = DESIGN_POSE[rig.id] ?? 'idle';
  const figures = [
    { label: 'idle · neutral', svg: renderCharacter(rig, expressionState(rig, 'neutral'), 'f1-') },
    { label: `${pose} · glad`, svg: renderCharacter(rig, expressionState(rig, 'glad', pose), 'f2-') },
    { label: 'rigg: leder och föräldrar', svg: renderCharacter(rig, { pose: {} }, 'f3-') + pivotOverlay(rig), dim: true },
  ];
  const mouths = rig.parts.find((p) => p.kind === 'mouth');
  const mouthCells = MOUTH_SHAPES.map(
    (m) => `<figure>${svgBox(renderCharacter(rig, { ...expressionState(rig, 'neutral'), mouth: m }, `m-${m}-`), fb, '', 150)}<figcaption>${m}</figcaption></figure>`
  ).join('');
  const eyeStates: [string, object][] = [
    ['öppna', {}],
    ['halvslutna', { lid: 0.45 }],
    ['blink', { blink: true }],
    ['tittar vänster', { look: [-1, 0] }],
    ['tittar höger', { look: [1, 0] }],
    ['tittar upp', { look: [0, -1] }],
  ];
  const eyeCells = eyeStates
    .map(([l, st], i) => `<figure>${svgBox(renderCharacter(rig, { ...expressionState(rig, 'neutral'), ...st }, `e${i}-`), fb, '', 150)}<figcaption>${l}</figcaption></figure>`)
    .join('');
  const exprCells = EXPRESSIONS.map(
    (e) => `<figure>${svgBox(renderCharacter(rig, expressionState(rig, e), `x-${e}-`), fb, '', 190)}<figcaption>${EXPR_LABEL[e]}</figcaption></figure>`
  ).join('');
  const parts = rig.parts.filter((p) => p.kind === 'static').map((p) => partCell(rig, p)).join('');
  return `<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>${rig.name} – karaktärsark</title>
<style>
  body{margin:0;background:#F4FBFF;color:#2B2D5C;font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}
  main{width:1500px;padding:28px 32px 36px;box-sizing:border-box}
  h1{font-size:34px;margin:0 0 2px} .sub{margin:0 0 18px;color:#5A6080}
  h2{font-size:18px;margin:22px 0 8px;letter-spacing:.02em}
  .row{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}
  figure{margin:0;background:#fff;border:1px solid #D6E6F2;border-radius:12px;padding:8px 10px 6px;text-align:center}
  figcaption{font-size:13px;color:#5A6080;margin-top:2px}
  .figs figure svg{height:420px}
  .figs figure.dim svg{background:repeating-conic-gradient(#F2F5F9 0 25%,#fff 0 50%) 0 0/24px 24px;border-radius:8px}
  .part svg{height:120px;max-width:200px}
</style></head><body><main>
<h1>${rig.name}</h1><p class="sub">Karaktärsark · stil B “Mjuk &amp; rund” · genererat från <code>src/characters/${rig.id}.ts</code>${rig.speaks ? '' : ' · pratar inte (fnyser, nickar, gör miner)'}</p>
<div class="row figs">${figures.map((f) => `<figure class="${f.dim ? 'dim' : ''}">${svgBox(f.svg, full)}<figcaption>${f.label}</figcaption></figure>`).join('')}</div>
<h2>Uttryck</h2><div class="row">${exprCells}</div>
${mouths ? `<h2>Munformer för läppsynk</h2><div class="row">${mouthCells}</div>` : ''}
<h2>Ögon och blinkning</h2><div class="row">${eyeCells}</div>
<h2>Delar (röd prick = ledpunkt)</h2><div class="row">${parts}</div>
</main>
<script>
for (const s of document.querySelectorAll('svg.fit')) {
  // fit the part plus its pivot; marker size follows the part size
  const b = s.querySelector('.content').getBBox(); const m = s.querySelector('.pivot');
  const px = +m.getAttribute('cx'), py = +m.getAttribute('cy');
  const x0 = Math.min(b.x, px), y0 = Math.min(b.y, py), x1 = Math.max(b.x + b.width, px), y1 = Math.max(b.y + b.height, py);
  const size = Math.max(x1 - x0, y1 - y0), p = 6 + size * 0.06;
  m.setAttribute('r', (size * 0.035).toFixed(1)); m.setAttribute('stroke-width', (size * 0.012).toFixed(1));
  s.setAttribute('viewBox', [x0 - p, y0 - p, x1 - x0 + 2*p, y1 - y0 + 2*p].join(' '));
}
</script></body></html>`;
}

function lineupHtml(): string {
  const order = ['olof', 'anna', 'elsa', 'mamma', 'pappa', 'kristoffer', 'sven'];
  const G = 640;
  let x = 30;
  let body = '';
  let labels = '';
  for (const id of order) {
    const rig = CHARACTERS[id];
    const s = rig.sceneScale;
    const pose = DESIGN_POSE[id];
    const y = G - rig.ground * s;
    body += `<g transform="translate(${x} ${y}) scale(${s})">${renderCharacter(rig, expressionState(rig, 'glad', pose), `l-${id}-`)}</g>`;
    labels += `<text x="${x + (rig.size[0] * s) / 2}" y="${G + 52}" text-anchor="middle">${rig.name}</text>`;
    x += rig.size[0] * s + 14;
  }
  const W = Math.ceil(x + 16);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lineup</title><style>body{margin:0}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 720" width="${W}" height="720">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDEBFA"/><stop offset="1" stop-color="#F4FBFF"/></linearGradient></defs>
<rect width="${W}" height="720" fill="url(#sky)"/>
<path d="M-10 ${G - 20} Q${W / 4} ${G - 60} ${W / 2} ${G - 25} Q${(3 * W) / 4} ${G - 55} ${W + 10} ${G - 20} V730 H-10Z" fill="#FFFFFF" stroke="#8FA8CF" stroke-width="3"/>
${body}
<g font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#2B2D5C">${labels}</g>
</svg></body></html>`;
}

const sheets = path.join(ROOT, 'design/sheets');
fs.mkdirSync(sheets, { recursive: true });
for (const rig of Object.values(CHARACTERS)) {
  writeParts(rig);
  fs.writeFileSync(path.join(sheets, `${rig.id}.html`), sheetHtml(rig));
  console.log(`rig ${rig.id}: ${rig.parts.length} parts`);
}
fs.writeFileSync(path.join(sheets, 'lineup.html'), lineupHtml());
