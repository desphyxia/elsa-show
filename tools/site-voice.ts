// Records everything the children's games say (tools/site/games/voices.ts), with the show's narrator (the voice of
// episode 3: CAST_VOICES.narrator), into assets/site-voice/<hash>.mp3 (mono, small) with
// assets/site-voice/manifest.json mapping each sentence to its file. The recordings are committed: the site build
// (tools/build-site.ts) only copies them, so GitHub Pages needs no API key. Only sentences without a recording are
// billed.
//
// assets/site-voice/fixes.json holds what the voice review asked for, per sentence:
//   "take": N     record from take N (a new take, when the review says the voice sounds wrong)
//   "say": "…"    what the narrator is given to say instead of the written sentence (a respelling for a word
//                 said wrongly); the game still shows and looks up the written sentence
// A sentence's file name comes from what is said and the take, so a fix gives it a new file and the old one goes.
//
//   npx tsx tools/site-voice.ts                         lists what would be recorded and the cost
//   npx tsx tools/site-voice.ts --yes                   records; --first=N records only N, to listen first
//   npx tsx tools/site-voice.ts --retake=list.json      a new take for each sentence in list.json (an array of
//                                                       sentences), then as above (add --yes to record)
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { getLine, pendingChars } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import { CAST_VOICES } from '../src/voices';
import { allVoiceLines } from './site/games/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const OUT = path.join(ROOT, 'assets', 'site-voice');
const MANIFEST = path.join(OUT, 'manifest.json');
const FIXES = path.join(OUT, 'fixes.json');
/** getLine retakes a glitchy take up to four times, from take+1: a new take starts past those. */
const TAKE_STEP = 5;
loadEnv(ROOT);

interface Fix {
  take?: number;
  say?: string;
}
// the narrator, one sentence at a time (no neighbours as context: the games play them in many orders)
const { context: _context, ...narrator } = CAST_VOICES.narrator;
const lines = allVoiceLines();
const readJson = <T>(f: string, empty: T): T => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : empty);
const sorted = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b, 'sv')));
const manifest = readJson<Record<string, string>>(MANIFEST, {});
const fixes = readJson<Record<string, Fix>>(FIXES, {});
const spoken = (text: string) => fixes[text]?.say ?? text;
const take = (text: string) => fixes[text]?.take ?? 0;
// the same name as before fixes existed when nothing is fixed
const fileOf = (text: string) =>
  `${crypto.createHash('sha256').update(`${narrator.voiceId}|${narrator.model}|${spoken(text)}${take(text) ? `|take${take(text)}` : ''}`).digest('hex').slice(0, 16)}.mp3`;

const retake = process.argv.find((a) => a.startsWith('--retake='))?.slice(9);
if (retake) {
  const asked: string[] = JSON.parse(fs.readFileSync(retake, 'utf8'));
  for (const text of asked) {
    if (!lines.includes(text)) { console.log(`  no game says: ${text}`); continue; }
    fixes[text] = { ...fixes[text], take: take(text) + TAKE_STEP };
  }
  fs.writeFileSync(FIXES, JSON.stringify(sorted(fixes), null, 1) + '\n');
  console.log(`new takes asked for ${asked.length} sentences (assets/site-voice/fixes.json)`);
}
for (const text of Object.keys(fixes)) if (!lines.includes(text)) console.log(`  fixes.json names a sentence no game says: ${text}`);

fs.mkdirSync(OUT, { recursive: true });
const first = Number(process.argv.find((a) => a.startsWith('--first='))?.slice(8)) || Infinity; // a trial run
const todo = lines.filter((l) => manifest[l] !== fileOf(l) || !fs.existsSync(path.join(OUT, fileOf(l)))).slice(0, first);
const credits = todo.reduce((n, l) => n + pendingChars(CACHE, spoken(l), narrator, false, undefined, take(l)) * (MODEL_COST[narrator.model] ?? 1), 0);
console.log(`${lines.length} sentences, ${todo.length} without a recording, ~${credits} credits (${narrator.name}, ${narrator.model})`);
if (!process.argv.includes('--yes')) process.exit(todo.length ? 2 : 0);

let billed = 0, glitchy = 0, done = 0;
const queue = [...todo];
async function worker() {
  for (let text = queue.shift(); text; text = queue.shift()) {
    const line = await getLine(CACHE, spoken(text), narrator, false, undefined, take(text));
    billed += line.charsBilled;
    if (line.glitchy) { glitchy++; console.log(`  still odd after retakes: ${text}`); }
    const file = fileOf(text);
    // mono, 64 kbit/s, with the silence trimmed at both ends so sentences follow each other closely
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(CACHE, line.audio),
      '-af', 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
      '-ac', '1', '-ar', '44100', '-b:a', '64k', path.join(OUT, file)]);
    if (manifest[text] && manifest[text] !== file) fs.rmSync(path.join(OUT, manifest[text]), { force: true });
    manifest[text] = file;
    if (++done % 20 === 0) { console.log(`  ${done}/${todo.length}`); save(); }
  }
}
const save = () => fs.writeFileSync(MANIFEST, JSON.stringify(sorted(manifest), null, 1) + '\n');
await Promise.all([worker(), worker(), worker()]);
// sentences no game says any more go out of the manifest, and files nothing points at go too
if (first === Infinity) {
  for (const text of Object.keys(manifest)) if (!lines.includes(text)) delete manifest[text];
  const used = new Set(Object.values(manifest));
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.mp3') && !used.has(f)) fs.rmSync(path.join(OUT, f));
}
save();
console.log(`recorded ${done}, billed ${billed} characters${glitchy ? `, ${glitchy} still odd` : ''}`);
