// Records everything the children's games say, with the show's narrator (the voice of episode 3: CAST_VOICES.narrator),
// into assets/site-voice/<hash>.mp3 (mono, small) with assets/site-voice/manifest.json mapping each sentence to its
// file. The recordings are committed: the site build (tools/build-site.ts) only copies them, so GitHub Pages needs
// no API key. Only sentences without a recording are billed.
//   npx tsx tools/site-voice.ts            (lists what would be recorded and the cost)
//   npx tsx tools/site-voice.ts --yes      (records; --first=N records only N, to listen first)
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getLine, pendingChars } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import { CAST_VOICES } from '../src/voices';
import { voiceLines as clockLines } from './site/games/clock-logic';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const OUT = path.join(ROOT, 'assets', 'site-voice');
const MANIFEST = path.join(OUT, 'manifest.json');
loadEnv(ROOT);

// the narrator, one sentence at a time (no neighbours as context: the game plays them in many orders)
const { context: _context, ...narrator } = CAST_VOICES.narrator;
const lines = [...new Set([...clockLines()])];
const fileOf = (text: string) => `${crypto.createHash('sha256').update(`${narrator.voiceId}|${narrator.model}|${text}`).digest('hex').slice(0, 16)}.mp3`;

fs.mkdirSync(OUT, { recursive: true });
const manifest: Record<string, string> = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
const first = Number(process.argv.find((a) => a.startsWith('--first='))?.slice(8)) || Infinity; // a trial run
const todo = lines.filter((l) => !manifest[l] || !fs.existsSync(path.join(OUT, manifest[l]))).slice(0, first);
const credits = todo.reduce((n, l) => n + pendingChars(CACHE, l, narrator, false) * (MODEL_COST[narrator.model] ?? 1), 0);
console.log(`${lines.length} sentences, ${todo.length} without a recording, ~${credits} credits (${narrator.name}, ${narrator.model})`);
if (!process.argv.includes('--yes')) process.exit(todo.length ? 2 : 0);

let billed = 0, glitchy = 0, done = 0;
const queue = [...todo];
async function worker() {
  for (let text = queue.shift(); text; text = queue.shift()) {
    const line = await getLine(CACHE, text, narrator, false);
    billed += line.charsBilled;
    if (line.glitchy) { glitchy++; console.log(`  still odd after retakes: ${text}`); }
    const file = fileOf(text);
    // mono, 64 kbit/s, with the silence trimmed at both ends so sentences follow each other closely
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(CACHE, line.audio),
      '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
      '-ac', '1', '-ar', '44100', '-b:a', '64k', path.join(OUT, file)]);
    manifest[text] = file;
    if (++done % 20 === 0) { console.log(`  ${done}/${todo.length}`); save(); }
  }
}
const save = () => fs.writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b, 'sv'))), null, 1) + '\n');
await Promise.all([worker(), worker(), worker()]);
// sentences no game says any more go out of the manifest (their files too)
if (first === Infinity) for (const text of Object.keys(manifest)) if (!lines.includes(text)) { fs.rmSync(path.join(OUT, manifest[text]), { force: true }); delete manifest[text]; }
save();
console.log(`recorded ${done}, billed ${billed} characters${glitchy ? `, ${glitchy} still odd` : ''}`);
