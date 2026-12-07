// A/B test of a newer ElevenLabs model against the cast's current voices: the same lines, the same voice and
// settings, only the model differs. Each role gets one file where every line comes twice, first as now (A),
// then on the new model (B), so they are easy to compare line by line.
//   npx tsx tools/model-compare.ts [--model eleven_v4] [--yes]   -> out/voices/compare-<model>/<role>.mp3
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from '../src/audio/ffmpeg';
import { getLine, logUsage, pendingCharsBatch } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import type { VoiceConfig } from '../src/tts/types';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
loadEnv(ROOT);
const args = process.argv.slice(2);
const MODEL = args[args.indexOf('--model') + 1] && args.includes('--model') ? args[args.indexOf('--model') + 1] : 'eleven_v4';
const OUT = path.join(ROOT, `out/voices/compare-${MODEL.replace(/^eleven_/, '')}`);

/** Lines from episode 3, a calm one, a lively one and one in between for each voice. */
const LINES: Record<string, string[]> = {
  elsa: ['Mitt paket går inte att slå in. Du får det i eftermiddag.', 'Grattis, lillasyster.', 'Is? Den ringen hade jag gärna gjort själv.'],
  anna: ['Det är ju min födelsedag!', 'Hjälp! Isen rör sig!', 'Elsa? Det här var den bästa födelsedagen någonsin.'],
  olof: ['Var tysta, allihop! Hon får inte vakna!', 'Nej, nej, det är en snöboll! Eller… det var en snöboll.', 'Då flyttar jag dit på sommaren!'],
  kristoffer: ['Olof. Det är ju meningen att hon ska vakna.', 'Små steg. Lite böjda knän. Som en pingvin.', 'Det blir en lång promenad.'],
  'sven-voice': ['Det är jättelätt! Fråga mig!'],
  mamma: ['Blås ut ljusen, hjärtat. Och önska dig något tyst.', 'Den som inte blinkar är ingen stjärna. Det är en planet.', 'Planeterna är kvar i morgon också, hjärtat.'],
  pappa: ['Jag tror att kungen är lite tung.', 'Det är Jupiter, den största planeten av alla.', 'Igen! Igen!'],
  narrator: ['Det är tidigt på morgonen, och Anna sover fortfarande.', 'Vad tror du? Något som bara fungerar när det är mörkt…', 'Titta upp mot himlen i kväll. Ser du en stjärna som inte blinkar?'],
};
const current = (role: string): VoiceConfig => (role === 'sven-voice' ? SVEN_VOICE : CAST_VOICES[role]);
// the new model at the same price class: Anna is on a half-price model now, so she is also tried on the turbo
// version of the new model
const variantsOf = (role: string): { label: string; v: VoiceConfig }[] => {
  const now = current(role);
  const out = [{ label: 'nu', v: now }, { label: MODEL, v: { ...now, model: MODEL } }];
  if ((MODEL_COST[now.model] ?? 1) < 1 && MODEL === 'eleven_v4') out.push({ label: 'eleven_v4_turbo', v: { ...now, model: 'eleven_v4_turbo' } });
  return out;
};

const jobs = Object.keys(LINES).flatMap((role) => variantsOf(role).flatMap(({ v }) => LINES[role].map((text) => ({ text, voice: v }))));
const pending = pendingCharsBatch(CACHE, jobs, false);
const credits = jobs.reduce((n, j) => n + pendingCharsBatch(CACHE, [j], false) * (MODEL_COST[j.voice.model] ?? 1), 0);
console.log(`Jämförelse ${MODEL}: ${pending} nya tecken (~${credits} krediter)`);
if (credits > 2000 && !args.includes('--yes')) {
  console.error('  Stopp: mer än 2000 krediter. Kör igen med --yes för att godkänna.');
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
let billed = 0;
let billedCredits = 0;
for (const role of Object.keys(LINES)) {
  const variants = variantsOf(role);
  const parts: { file: string; at: number }[] = [];
  let t = 0.3;
  for (const text of LINES[role]) {
    for (const { v } of variants) {
      const r = await getLine(CACHE, text, v, false);
      billed += r.charsBilled;
      billedCredits += r.charsBilled * (MODEL_COST[v.model] ?? 1);
      parts.push({ file: path.join(CACHE, r.audio), at: t });
      t += r.durationSec + 0.7;
    }
    t += 0.8; // a longer pause before the next line
  }
  const filter =
    parts.map((p, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${Math.round(p.at * 1000)}[a${i}]`).join(';') +
    ';' + parts.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${parts.length}:normalize=0,volume=0.95`;
  const out = path.join(OUT, `${role}.mp3`);
  ffmpeg([...parts.flatMap((p) => ['-i', p.file]), '-filter_complex', filter, '-c:a', 'libmp3lame', '-b:a', '128k', out]);
  console.log(`  ${path.relative(ROOT, out)}  (${variants.map((x) => x.label).join(' → ')} för varje replik)`);
}
logUsage(CACHE, { kind: 'model-compare', charsBilled: billed, credits: billedCredits });
console.log(`Förbrukat: ${billed} tecken (~${billedCredits} krediter)`);
