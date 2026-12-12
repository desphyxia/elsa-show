// Every voiced line in a script, with the audio take the episode actually uses (cached only: bills nothing).
//   npx tsx tools/voice-manifest.ts scripts/ep02.json out/ep02-voices.json   (then: python tools/voice-check.py …)
import fs from 'node:fs';
import { Script, spoken } from '../src/script/schema';
import { getLine, pendingChars } from '../src/tts';
import { contextFor, lineContexts } from '../src/tts/context';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';
const CACHE = new URL('../cache', import.meta.url).pathname;
const s = Script.parse(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
const contexts = lineContexts(s);
const out: any[] = [];
const seen = new Set<string>();
for (const [si, sc] of s.scenes.entries()) for (const [bi, b] of sc.beats.entries()) {
  if (b.type !== 'line') continue;
  for (const w of [b.character, ...(b.chorus ?? [])]) {
    const sven = w === b.character && b.voice === 'sven-voice';
    const v = sven ? SVEN_VOICE : CAST_VOICES[w];
    const key = `${w}|${sven}|${b.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ctx = contextFor(v, contexts, si, bi);
    if (pendingChars(CACHE, spoken(b), v, false, ctx, b.take)) throw new Error('not cached: ' + key);
    const r = await getLine(CACHE, spoken(b), v, false, ctx, b.take);
    if (r.charsBilled) throw new Error('billed!');
    out.push({ character: sven ? 'kristoffer (Sven-röst)' : w, voice: v.name, scene: si, text: b.text, audio: `${CACHE}/${r.audio}`, dur: r.durationSec, retakes: r.retakes, chorus: (b.chorus ?? []).length > 0 });
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
const by: Record<string, number> = {};
for (const o of out) by[o.character] = (by[o.character] ?? 0) + 1;
console.log(out.length, 'lines', JSON.stringify(by));
