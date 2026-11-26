// The 3D action sheet's input: for each character, a timeline doing every action and every gait,
// exported as 3D motion, plus which frame shows each one best.
//   npx tsx tools/action-sheet3d.ts [elsa olof ...]  -> out/3d/actions/<id>.motion3d.json + <id>.sheet.json
//   then: blender -b --factory-startup -P blender/action_sheet3d.py -- <id>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CHARACTERS } from '../src/characters';
import { ACTIONS, GAITS } from '../src/motion';
import { Script } from '../src/script/schema';
import { buildTimeline } from '../src/timeline/build';
import { estimateDuration, fakeTimings } from '../src/tts/fake';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'out', '3d', 'actions');
fs.mkdirSync(OUT, { recursive: true });
const fake = () => ({ audio: 'x.wav', durationSec: estimateDuration('x'), timings: fakeTimings('x', 0.3) });
const PEAK: Partial<Record<string, number>> = { jump: 0.42, sneeze: 0.62, headOff: 0.55, highFive: 0.5, breathe: 0.45, sitDown: 0.5, fallLaugh: 0.5, hug: 0.7 };
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['elsa', 'anna', 'kristoffer', 'olof', 'sven', 'snowhare'];
for (const id of ids) {
  if (!CHARACTERS[id]) throw new Error(`no character ${id}`);
  const beats = [
    ...ACTIONS.map((a) => ({ type: 'action', character: id, action: a })),
    ...GAITS.map((g, i) => ({ type: 'move', character: id, to: i % 2 ? 0.2 : 0.8, gait: g })),
  ];
  const tl = buildTimeline(Script.parse({ title: `sheet3d-${id}`, scenes: [{ background: 'snowy-hill', cast: [{ character: id, x: 0.2 }], beats }] }), fake);
  const items = [
    ...tl.actions.map((a) => ({ label: a.action, f: a.from + Math.round(a.durationInFrames * (PEAK[a.action] ?? 0.5)) })),
    ...tl.moves.map((m) => ({ label: `gait: ${m.gait}`, f: m.from + Math.round(m.durationInFrames * 0.4) })),
  ];
  const tfile = path.join(OUT, `${id}.timeline.json`);
  fs.writeFileSync(tfile, JSON.stringify(tl));
  fs.writeFileSync(path.join(OUT, `${id}.sheet.json`), JSON.stringify(items));
  execFileSync('npx', ['tsx', path.join(ROOT, 'tools/export-motion3d.ts'), tfile], { stdio: 'inherit' });
}
