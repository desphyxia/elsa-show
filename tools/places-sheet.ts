// Overview of every place (background), as the camera first sees it:
//   npx tsx tools/places-sheet.ts && node tools/render-sheets.cjs places   -> design/sheets/places.png
import fs from 'node:fs';
import path from 'node:path';
import { BACKGROUNDS, renderFlat } from '../src/backgrounds';

const ROOT = path.resolve(import.meta.dirname, '..');
const figs = Object.values(BACKGROUNDS).map((bg) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">${renderFlat(bg, 3.3, 1920, 1080)}</svg>`;
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  return `<figure style="display:inline-block;margin:3px;width:480px"><img style="width:480px" src="${src}"><figcaption>${bg.name} · <code>${bg.id}</code></figcaption></figure>`;
});
fs.writeFileSync(path.join(ROOT, 'design/sheets/places.html'), `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1470px;font:12px system-ui">${figs.join('')}</body>\n`);
console.log(`wrote design/sheets/places.html (${figs.length} places)`);
