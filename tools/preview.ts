// Quick contact sheet of frames from a timeline (no Remotion render needed).
//   npx tsx tools/preview.ts out/proto.timeline.json [count=12]
import fs from 'node:fs';
import { renderFrame } from '../src/render/frame';
import type { Timeline } from '../src/timeline/build';

const [file, countArg] = process.argv.slice(2);
const tl = JSON.parse(fs.readFileSync(file, 'utf8')) as Timeline;
const n = Number(countArg ?? 12);
const cells = Array.from({ length: n }, (_, i) => Math.round((i / (n - 1)) * (tl.durationInFrames - 1)))
  .map((f) => {
    const svg = renderFrame(tl, f);
    const line = tl.audio.find((a) => f >= a.from && f < a.from + a.durationInFrames);
    const label = `${(f / tl.fps).toFixed(1)} s${line ? ` · ${line.character}: ${line.text}` : ''}`;
    return `<figure><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"><figcaption>${label}</figcaption></figure>`;
  })
  .join('');
const out = file.replace(/\.timeline\.json$/, '.preview.html');
fs.writeFileSync(
  out,
  `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:12px;background:#fff;font:13px system-ui;color:#2B2D5C;width:1476px}
figure{display:inline-block;margin:4px;width:480px}img{width:480px;border-radius:6px}figcaption{height:2.6em}</style>${cells}`
);
console.log('wrote', out);
