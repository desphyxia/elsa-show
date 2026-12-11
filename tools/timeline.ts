// Script in, timeline out (no rendering): uses the cached voices, or silent estimates with --fake.
//   npx tsx tools/timeline.ts scripts/ep01.json [--fake] [--out out/ep01.timeline.json]
// Never calls the voice API: lines that aren't cached yet are an error (run `npm run episode` for those).
import fs from 'node:fs';
import path from 'node:path';
import { Script, spoken } from '../src/script/schema';
import { buildTimeline, type LineAudio } from '../src/timeline/build';
import { getLine, pendingCharsBatch } from '../src/tts';
import { contextFor, lineContexts } from '../src/tts/context';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const args = process.argv.slice(2);
const opt = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const scriptPath = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
if (!scriptPath) {
  console.error('usage: npx tsx tools/timeline.ts <script.json> [--fake] [--out file.timeline.json]');
  process.exit(1);
}
const fake = args.includes('--fake');
const parsed = Script.safeParse(JSON.parse(fs.readFileSync(scriptPath, 'utf8')));
if (!parsed.success) {
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const script = parsed.data;
const voiceOf = (who: string, b: { character: string; voice?: string }) => (who === b.character && b.voice === 'sven-voice' ? SVEN_VOICE : CAST_VOICES[who]);
const speakers = (b: { character: string; chorus?: string[] }) => [b.character, ...(b.chorus ?? []).filter((c) => c !== b.character)];
const lines = script.scenes.flatMap((s, si) => s.beats.map((b, bi) => ({ b, si, bi })));
const contexts = lineContexts(script);
const batch = lines.flatMap(({ b, si, bi }) =>
  b.type === 'line' ? speakers(b).map((w) => ({ text: spoken(b), voice: voiceOf(w, b), context: contextFor(voiceOf(w, b), contexts, si, bi), take: b.take })) : [],
);
if (!fake && pendingCharsBatch(CACHE, batch, false) > 0) {
  console.error('Some lines have no recorded voice yet. Use --fake, or run `npm run episode` for this script first.');
  process.exit(2);
}
const audio = new Map<string, LineAudio>();
for (const { b, si, bi } of lines) {
  if (b.type !== 'line') continue;
  for (const w of speakers(b)) audio.set(`${si}:${bi}:${w}`, await getLine(CACHE, spoken(b), voiceOf(w, b), fake, contextFor(voiceOf(w, b), contexts, si, bi), b.take));
}
const tl = buildTimeline(script, (si, bi, w) => audio.get(`${si}:${bi}:${w}`)!);
const out = path.resolve(opt('--out') ?? path.join(ROOT, 'out', `${path.basename(scriptPath, '.json')}.timeline.json`));
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(tl));
console.log(`${path.relative(process.cwd(), out)}: ${tl.durationInFrames} frames (${(tl.durationInFrames / tl.fps).toFixed(1)} s)`);
