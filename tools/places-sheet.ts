// Overview sheet of every place, drawn at its full stage width without the camera:
//   npx tsx tools/places-sheet.ts && node tools/render-sheets.cjs places
// Writes design/sheets/places.html (render-sheets turns it into places.png).
import fs from 'node:fs';
import path from 'node:path';
import { BACKGROUNDS, stageWidth } from '../src/backgrounds';

const ROOT = path.resolve(import.meta.dirname, '..');
const T = 2; // a moment into the scene, so snow and fire are mid-motion
const cells = Object.values(BACKGROUNDS)
  .map((bg) => {
    const w = stageWidth(bg);
    const W = 1920 * w;
    let body = '';
    for (const which of ['back', 'front'])
      for (const l of bg.layers) if (!!l.front === (which === 'front')) body += `<g>${l.draw(T, W + 400)}</g>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 1080" width="${W}" height="1080">${body}</svg>`;
    const px = Math.round(480 * w);
    return `<figure style="display:inline-block;margin:3px;width:${px}px;vertical-align:top"><img style="width:${px}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"><figcaption>${bg.id} — ${bg.name}${w > 1 ? ` (${w} skärmar bred)` : ''}</figcaption></figure>`;
  })
  .join('');
const out = path.join(ROOT, 'design/sheets/places.html');
fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1470px;font:12px system-ui">${cells}</body>`);
console.log('wrote', path.relative(ROOT, out));
