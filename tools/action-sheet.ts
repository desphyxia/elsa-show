// Action sheet: every character in the middle of every action (and every gait), as one HTML page.
//   npx tsx tools/action-sheet.ts && node tools/render-sheets.cjs actions
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTERS } from '../src/characters';
import { ACTIONS, GAITS } from '../src/motion';
import { characterFrame } from '../src/render/frame';
import { bodyAt, seedFor } from '../src/render/motion-cache';
import { renderCharacter } from '../src/rig/render';
import { Script } from '../src/script/schema';
import { buildTimeline } from '../src/timeline/build';
import { estimateDuration, fakeTimings } from '../src/tts/fake';

const ROOT = path.resolve(import.meta.dirname, '..');
const fake = () => ({ audio: 'x.wav', durationSec: estimateDuration('x'), timings: fakeTimings('x', 0.3) });
/** Where in each action the most telling pose is (fraction of its length). */
const PEAK: Partial<Record<string, number>> = { jump: 0.42, sneeze: 0.62, headOff: 0.55, highFive: 0.5, breathe: 0.45, sitDown: 0.5, fallLaugh: 0.5, hug: 0.7 };

const cell = (svg: string, w: number, h: number, label: string) =>
  `<figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 ${w + 80} ${h + 60}">${svg}</svg><figcaption>${label}</figcaption></figure>`;

let rows = '';
for (const id of Object.keys(CHARACTERS)) {
  const rig = CHARACTERS[id];
  const beats = [
    ...ACTIONS.map((a) => ({ type: 'action', character: id, action: a })),
    ...GAITS.map((g, i) => ({ type: 'move', character: id, to: i % 2 ? 0.2 : 0.8, gait: g })),
  ];
  const tl = buildTimeline(Script.parse({ title: `sheet-${id}`, scenes: [{ background: 'snowy-hill', cast: [{ character: id, x: 0.2 }], beats }] }), fake);
  const seed = seedFor(tl, id);
  const items = [
    ...tl.actions.map((a) => ({ label: a.action, f: a.from + Math.round(a.durationInFrames * (PEAK[a.action] ?? 0.5)) })),
    ...tl.moves.map((m) => ({ label: `gång: ${m.gait}`, f: m.from + Math.round(m.durationInFrames * 0.4) })),
  ];
  const [w, h] = rig.size;
  const cells = items
    .map(({ label, f }) => {
      const { state, body, mirror } = characterFrame(tl, rig, f);
      const b = bodyAt(tl, rig, seed, f);
      const fx = w / 2;
      const [px, py] = b.pivot ?? [fx, rig.ground];
      const tf =
        `translate(0 ${b.lift.toFixed(1)})` +
        (mirror ? ` translate(${fx} 0) scale(-1 1) translate(${-fx} 0)` : '') +
        ` translate(${px} ${py}) rotate(${b.rot.toFixed(2)}) scale(${b.sx.toFixed(3)} ${b.sy.toFixed(3)}) translate(${-px} ${-py})`;
      const parts = body.particles.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="#fff" stroke="#B9D3EA" stroke-width="2"/>`).join('');
      return cell(`<line x1="-40" y1="${rig.ground}" x2="${w + 40}" y2="${rig.ground}" stroke="#C9DCEB" stroke-width="3"/><g transform="${tf}">${renderCharacter(rig, state, `${id}-${f}-`)}${parts}</g>`, w, h, label);
    })
    .join('');
  rows += `<h2>${rig.name}</h2><div class="row">${cells}</div>`;
}
const out = path.join(ROOT, 'design/sheets/actions.html');
fs.writeFileSync(
  out,
  `<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>Actions</title><style>
body{margin:0;background:#F4FBFF;color:#2B2D5C;font:14px system-ui,sans-serif}main{width:1500px;padding:20px 28px;box-sizing:border-box}
h1{margin:0 0 4px}h2{margin:18px 0 6px}.row{display:flex;flex-wrap:wrap;gap:8px}
figure{margin:0;background:#fff;border:1px solid #D6E6F2;border-radius:10px;padding:4px;text-align:center;width:128px}
svg{width:120px;height:170px}figcaption{font-size:12px;color:#5A6080}</style></head><body><main>
<h1>Rörelsebibliotek</h1><p>Varje figur mitt i varje action och gångart (genererat från <code>src/motion</code>).</p>${rows}</main></body></html>`
);
console.log('wrote', path.relative(ROOT, out));
