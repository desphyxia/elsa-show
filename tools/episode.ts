// Script in, MP4 out.
//   npm run episode -- scripts/proto.json [--fake] [--yes] [--out out/x.mp4]
//   --fake  silent audio with estimated lengths (no credits used)
//   --yes   allow runs that would bill more than 2000 characters
//   --no-sound  skip music and sound effects (voices only)
//   --draft     half resolution, about twice as fast (for checking timing and staging) -> out/<name>-draft.mp4
//   --scene N   render only scene N (0 = the first), e.g. to check a fix -> out/<name>-scene-N.mp4
//   --timeline-only  stop after the voices and the timeline (out/<name>.timeline.json): for checking timings
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import crypto from 'node:crypto';
import { buildSoundtrack } from '../src/audio/soundtrack';
import { toWav } from '../src/audio/synth/core';
import { Script, spoken } from '../src/script/schema';
import { buildTimeline, type LineAudio } from '../src/timeline/build';
import { getLine, logUsage, pendingCharsBatch } from '../src/tts';
import { contextFor, lineContexts } from '../src/tts/context';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const CHAR_LIMIT = 2000;

const args = process.argv.slice(2);
const flag = (f: string) => args.includes(f);
const opt = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const scriptPath = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--out' && args[i - 1] !== '--scene');
if (!scriptPath) {
  console.error('usage: npm run episode -- <script.json> [--fake] [--yes] [--out file.mp4]');
  process.exit(1);
}
const fake = flag('--fake');
loadEnv(ROOT);

// 1. read + validate
const raw = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const parsed = Script.safeParse(raw);
if (!parsed.success) {
  console.error(`Manuset är ogiltigt (${scriptPath}):`);
  for (const i of parsed.error.issues) console.error(`  - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
const script = parsed.data;
const name = path.basename(scriptPath, '.json');
const draft = flag('--draft');
const sceneOnly = opt('--scene') !== undefined ? Number(opt('--scene')) : undefined;
const suffix = `${sceneOnly !== undefined ? `-scene-${sceneOnly}` : ''}${draft ? '-draft' : ''}`;
const outFile = path.resolve(opt('--out') ?? path.join(ROOT, 'out', `${name}${suffix}.mp4`));
console.log(`▶ ${script.title}  (${fake ? 'FAKE TTS' : 'ElevenLabs'})`);

// 2. voices: budget check before any API call
const lines = script.scenes.flatMap((s, si) => s.beats.map((b, bi) => ({ b, si, bi }))).filter((x) => x.b.type === 'line');
const voiceOf = (character: string, special?: string) => {
  if (special === 'sven-voice') return SVEN_VOICE;
  const v = CAST_VOICES[character];
  if (!v) throw new Error(`Ingen röst för ${character} i src/voices.ts`);
  return v;
};
/** Everyone who says a line: the speaker, plus any chorus (each in their own voice). */
const speakersOf = (b: { character: string; chorus?: string[] }) => [b.character, ...(b.chorus ?? []).filter((c) => c !== b.character)];
const contexts = lineContexts(script);
const batch = lines.flatMap(({ b, si, bi }) =>
  b.type === 'line'
    ? speakersOf(b).map((who) => {
        const voice = voiceOf(who, who === b.character ? b.voice : undefined);
        return { text: spoken(b), voice, context: contextFor(voice, contexts, si, bi), take: b.take };
      })
    : [],
);
const toBill = pendingCharsBatch(CACHE, batch, fake);
// each voice bills at its own model's rate
const credits = batch.reduce((n, j) => n + pendingCharsBatch(CACHE, [j], fake) * (MODEL_COST[j.voice.model] ?? 1), 0);
console.log(`  ${lines.length} repliker · ${toBill} nya tecken att generera (~${credits} krediter)`);
if (toBill > CHAR_LIMIT && !flag('--yes')) {
  console.error(`  Stopp: mer än ${CHAR_LIMIT} tecken. Kör igen med --yes för att godkänna.`);
  process.exit(2);
}

// 3. TTS (cached per line)
const audio = new Map<string, LineAudio>();
let billed = 0;
for (const { b, si, bi } of lines) {
  if (b.type !== 'line') continue;
  for (const who of speakersOf(b)) {
    const voice = voiceOf(who, who === b.character ? b.voice : undefined);
    const r = await getLine(CACHE, spoken(b), voice, fake, contextFor(voice, contexts, si, bi), b.take);
    billed += r.charsBilled;
    if (r.retakes && r.charsBilled) console.log(`  (omtagning ×${r.retakes}: en utdragen ljudglitch spelades in igen)`);
    audio.set(`${si}:${bi}:${who}`, r);
    console.log(`  ${r.cached ? 'cache' : 'ny   '} ${who.padEnd(10)} ${r.durationSec.toFixed(2)}s  ${b.text}`);
  }
}
logUsage(CACHE, { kind: 'episode', script: scriptPath, fake, charsBilled: billed });
console.log(`  Förbrukat denna körning: ${billed} tecken`);

// 4. timeline
const timeline = buildTimeline(script, (si, bi, who) => audio.get(`${si}:${bi}:${who}`)!);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
// 4b. soundtrack: music + effects + place sound, cached by the timeline's content
if (!flag('--no-sound')) {
  const t0 = Date.now();
  const key = crypto.createHash('sha256').update(JSON.stringify({ v: 1, timeline })).digest('hex').slice(0, 20);
  const rel = `sound/${key}.wav`;
  const abs = path.join(CACHE, rel);
  if (!fs.existsSync(abs)) {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, toWav(buildSoundtrack(timeline)));
  }
  timeline.soundtrack = rel;
  console.log(`  Ljud: musik, effekter och miljöljud (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
fs.writeFileSync(outFile.replace(/\.mp4$/, '.timeline.json'), JSON.stringify(timeline));
console.log(`  Tidslinje: ${timeline.durationInFrames} frames = ${(timeline.durationInFrames / timeline.fps).toFixed(1)} s`);
if (flag('--timeline-only')) process.exit(0);

// 5. render
const browserExecutable =
  process.env.REMOTION_BROWSER ??
  ['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'].find((p) => fs.existsSync(p)) ??
  null;
const serveUrl = await bundle({ entryPoint: path.join(ROOT, 'src/remotion/index.ts'), publicDir: CACHE });
const inputProps = { timeline };
const composition = await selectComposition({ serveUrl, id: 'Episode', inputProps, browserExecutable, logLevel: 'error' });
let frameRange: [number, number] | undefined;
if (sceneOnly !== undefined) {
  const sc = timeline.scenes[sceneOnly];
  if (!sc) {
    console.error(`Det finns ingen scen ${sceneOnly} (0–${timeline.scenes.length - 1}).`);
    process.exit(1);
  }
  frameRange = [sc.from, sc.from + sc.durationInFrames - 1];
}
let lastPct = -10;
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  // drawing the SVG frames is the slow part: use every core; a leaner encode keeps the file small
  concurrency: os.cpus().length,
  crf: draft ? 24 : 20,
  x264Preset: 'fast',
  ...(draft ? { scale: 0.5 } : {}),
  ...(frameRange ? { frameRange } : {}),
  outputLocation: outFile,
  inputProps,
  browserExecutable,
  logLevel: 'error',
  onProgress: ({ progress }) => {
    const pct = Math.floor(progress * 100);
    if (pct >= lastPct + 10) {
      lastPct = pct;
      console.log(`  rendering ${pct}%`);
    }
  },
});
console.log(`✔ ${path.relative(process.cwd(), outFile)}`);
