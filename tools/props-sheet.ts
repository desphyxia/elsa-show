// Overview sheet of every prop, each scaled to fit its own cell, with its id and Swedish name:
//   npx tsx tools/props-sheet.ts && node tools/render-sheets.cjs props
import fs from 'node:fs';
import path from 'node:path';
import { PROPS } from '../src/props';

const ROOT = path.resolve(import.meta.dirname, '..');
const cells = Object.values(PROPS)
  .map((p) => {
    // a generous box around the prop (props rest on y = 0 and are centred on x = 0)
    const nums = [...p.svg.replace(/#[0-9a-fA-F]{3,8}\b/g, '').matchAll(/-?\d+(\.\d+)?/g)].map((m) => Math.abs(+m[0]));
    const r = Math.min(460, Math.max(80, ...nums.filter((v) => v < 600)) + 30);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-r} ${-r * 1.3} ${2 * r} ${r * 1.5}" width="220" height="165"><rect x="${-r}" y="0" width="${2 * r}" height="${r * 0.2}" fill="#EAF6FD"/>${p.svg}</svg>`;
    return `<figure style="display:inline-block;margin:4px;width:220px;vertical-align:top;text-align:center"><div style="background:#F4FBFF;border-radius:10px">${svg}</div><figcaption><b>${p.id}</b><br>${p.name}</figcaption></figure>`;
  })
  .join('');
const out = path.join(ROOT, 'design/sheets/props.html');
fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><body style="margin:0;padding:8px;width:1440px;font:12px system-ui;color:#2B2D5C">${cells}</body>`);
console.log('wrote', path.relative(ROOT, out));
