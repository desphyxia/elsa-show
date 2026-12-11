// Record several takes of chosen lines, to pick the one that sounds most like the character:
//   npx tsx tools/voice-takes.ts scripts/ep02.json out/takes.json 4 "Typiskt." "Igen! Igen!" [--yes]
// Every take of every matching line (speaker and chorus) goes into the manifest; analyse them with
// tools/voice-check.py and put the chosen take in the script as the line's "take".
import fs from 'node:fs';
import path from 'node:path';
import { Script, spoken } from '../src/script/schema';
import { getLine, pendingChars } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import { contextFor, lineContexts } from '../src/tts/context';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const LIMIT = 2000;
const args = process.argv.slice(2).filter((a) => a !== '--yes');
const [scriptPath, outPath, nArg, ...texts] = args;
const N = Number(nArg);
if (!scriptPath || !outPath || !N || !texts.length) throw new Error('usage: tsx tools/voice-takes.ts <script.json> <out.json> <takes> "<line text>" …');
loadEnv(ROOT);
const s = Script.parse(JSON.parse(fs.readFileSync(scriptPath, 'utf8')));
const contexts = lineContexts(s);
const jobs: { who: string; label: string; text: string; v: (typeof CAST_VOICES)[string]; ctx: ReturnType<typeof contextFor>; take: number }[] = [];
const seen = new Set<string>();
for (const [si, sc] of s.scenes.entries())
  for (const [bi, b] of sc.beats.entries()) {
    if (b.type !== 'line' || !texts.includes(b.text)) continue;
    for (const who of [b.character, ...(b.chorus ?? [])]) {
      const sven = who === b.character && b.voice === 'sven-voice';
      const v = sven ? SVEN_VOICE : CAST_VOICES[who];
      const ctx = contextFor(v, contexts, si, bi);
      const label = sven ? 'kristoffer (Sven-röst)' : who;
      if (seen.has(label + b.text)) continue;
      seen.add(label + b.text);
      for (let take = 0; take < N; take++) jobs.push({ who, label, text: spoken(b), v, ctx, take });
    }
  }
const credits = jobs.reduce((n, j) => n + pendingChars(CACHE, j.text, j.v, false, j.ctx, j.take) * (MODEL_COST[j.v.model] ?? 1), 0);
console.log(`${jobs.length} takes, ~${credits} credits`);
if (credits > LIMIT && !process.argv.includes('--yes')) process.exit(2);
const out = [];
for (const j of jobs) {
  // a glitchy take is retaken from take+1, exactly as the episode will when the script says "take": N
  const r = await getLine(CACHE, j.text, { ...j.v }, false, j.ctx, j.take);
  out.push({ character: j.label, voice: j.v.name, text: j.text, take: j.take, audio: path.join(CACHE, r.audio), dur: r.durationSec, glitchy: r.glitchy, scene: 0 });
}
fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
console.log('wrote', outPath);
