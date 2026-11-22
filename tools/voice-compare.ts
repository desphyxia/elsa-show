// A/B comparison of voice settings for a character: the same lines, concatenated per variant.
//   npx tsx tools/voice-compare.ts
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from '../src/audio/ffmpeg';
import { getLine, logUsage, pendingCharsBatch } from '../src/tts';
import { loadEnv } from '../src/tts/elevenlabs';
import type { VoiceConfig } from '../src/tts/types';
import { voice } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const OUT = path.join(ROOT, 'out/voices/compare');
loadEnv(ROOT);

const LINES: Record<string, string[]> = {
  elsa: ['Hej! Jag heter Elsa. Vill du se när jag gör en snöflinga?', 'God morgon, solen.', 'Förlåt, Olof. Min magi blir så konstig när jag är orolig.', 'Tack, Anna. Nu känns det bättre.', 'Jag vet ett snabbare sätt.'],
  anna: ['Ingen fara! Vi hittar den. Kom igen, vi kör!', 'Lite.', 'Ja! Gör snö-grejen!', 'Vilken dag.', 'Vad berättar de då?'],
};
// optional filter: npx tsx tools/voice-compare.ts elsa:Lily
const only = process.argv.slice(2);
const VARIANTS_ALL: Record<string, Record<string, VoiceConfig>> = {
  elsa: {
    nu: voice('Jessica'),
    A: voice('Jessica', {}, undefined, { targetF0: 265, strength: 0.9, maxShift: 1.25 }),
    B: voice('Jessica', { stability: 0.75, speed: 0.92 }, undefined, { targetF0: 265, strength: 0.9, maxShift: 1.25 }),
    Lily: voice('Lily', { stability: 0.75 }),
    'Lily-matchad': voice('Lily', { stability: 0.75 }, undefined, { targetF0: 250, strength: 0.75, maxShift: 1.2 }),
  },
  anna: {
    nu: voice('Bella'),
    A: voice('Bella', {}, undefined, { targetF0: 285, strength: 0.75 }),
    B: voice('Bella', { stability: 0.75 }, undefined, { targetF0: 285, strength: 0.75 }),
  },
};

const VARIANTS: Record<string, Record<string, VoiceConfig>> = Object.fromEntries(
  Object.entries(VARIANTS_ALL)
    .map(([r, vs]) => [r, Object.fromEntries(Object.entries(vs).filter(([n]) => !only.length || only.includes(`${r}:${n}`)))])
    .filter(([, vs]) => Object.keys(vs as object).length)
);
const jobs = Object.entries(VARIANTS).flatMap(([role, vs]) => Object.values(vs).flatMap((v) => LINES[role].map((text) => ({ text, voice: v }))));
const pending = pendingCharsBatch(CACHE, jobs, false);
console.log(`Compare: ${pending} new characters (~${pending * 0.5} credits)`);
if (pending > 2000) throw new Error('over 2000 characters');
fs.mkdirSync(OUT, { recursive: true });
let billed = 0;
for (const [role, vs] of Object.entries(VARIANTS)) {
  for (const [name, v] of Object.entries(vs)) {
    const parts: { file: string; at: number }[] = [];
    let t = 0.3;
    for (const text of LINES[role]) {
      const r = await getLine(CACHE, text, v, false);
      billed += r.charsBilled;
      parts.push({ file: path.join(CACHE, r.audio), at: t });
      t += r.durationSec + 0.6;
    }
    const filter =
      parts.map((p, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,adelay=${Math.round(p.at * 1000)}[a${i}]`).join(';') +
      ';' + parts.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${parts.length}:normalize=0,volume=0.95`;
    const out = path.join(OUT, `${role}-${name}.mp3`);
    ffmpeg([...parts.flatMap((p) => ['-i', p.file]), '-filter_complex', filter, '-c:a', 'libmp3lame', '-b:a', '128k', out]);
    console.log('  wrote', path.relative(ROOT, out));
  }
}
logUsage(CACHE, { kind: 'voice-compare', charsBilled: billed, credits: billed * 0.5 });
console.log(`Billed: ${billed} characters (~${billed * 0.5} credits)`);
