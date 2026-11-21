// Generate short sample lines for each voice candidate and a listening page.
// Usage: npm run voices [-- anna olof] [-- --yes]   (asks for --yes above 2000 characters)
import fs from 'node:fs';
import path from 'node:path';
import { getLine, logUsage, pendingCharsBatch } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import { CAST_VOICES, VOICE_CANDIDATES, voice } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const OUT = path.join(ROOT, 'out/voices');
const LIMIT = 2000;
loadEnv(ROOT);

// optional role filter: npm run voices -- anna
const roles = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const jobs = Object.entries(VOICE_CANDIDATES)
  .filter(([role]) => !roles.length || roles.includes(role))
  .flatMap(([role, c]) => c.voices.map((x) => (typeof x === 'string' ? { role, text: c.line, v: voice(x), label: x } : { role, text: c.line, v: x.v, label: x.label })));
const pending = pendingCharsBatch(CACHE, jobs.map((j) => ({ text: j.text, voice: j.v })), false);
const credits = pending * (MODEL_COST[jobs[0]?.v.model] ?? 1);
console.log(`Voice samples: ${jobs.length} lines, ${pending} new characters (~${credits} credits).`);
if (pending > LIMIT && !process.argv.includes('--yes')) {
  console.error(`More than ${LIMIT} characters. Re-run with --yes to confirm.`);
  process.exit(2);
}

fs.mkdirSync(OUT, { recursive: true });
let billed = 0;
const rows: string[] = [];
for (const j of jobs) {
  const r = await getLine(CACHE, j.text, j.v, false);
  billed += r.charsBilled;
  const file = `${j.role}-${j.label}.mp3`;
  fs.copyFileSync(path.join(CACHE, r.audio), path.join(OUT, file));
  const current = CAST_VOICES[j.role]?.voiceId === j.v.voiceId;
  rows.push(
    `<tr><td>${j.role}</td><td><b>${j.label}</b>${current ? ' <small>(provisional)</small>' : ''}</td><td><audio controls preload="none" src="${file}"></audio></td><td>${r.durationSec.toFixed(1)} s</td></tr>`
  );
  console.log(`  ${r.cached ? 'cached' : 'new   '} ${j.role.padEnd(10)} ${j.label}`);
}
logUsage(CACHE, { kind: 'voice-samples', charsBilled: billed, credits: billed * 0.5 });
fs.writeFileSync(
  path.join(OUT, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>Voice samples</title><style>body{font:16px system-ui;margin:24px;color:#2B2D5C}td{padding:6px 12px;border-bottom:1px solid #ddd}</style>
<h1>Röstprov</h1><table>${rows.join('')}</table>`
);
console.log(`Billed this run: ${billed} characters (~${billed * 0.5} credits). Listening page: out/voices/index.html`);
