// Build the voice review page's files: every sentence the children's games say (tools/site/games/voices.ts), in
// the games' own groups, each with its recording from assets/site-voice/ (tools/site-voice.ts).
//
//   npx tsx tools/voice-review.ts        # -> out/voice-review/ (index.html, lines.json, voice/*.mp3)
//
// out/voice-review/ is published as a claude.ai artifact. Feedback is kept in its database, collection `voice`, one
// doc per sentence (doc id = the line's `key`), with the recording it was given for, so a new take asks for a new
// listen. Fixes go into assets/site-voice/fixes.json (a new take, or a respelling the narrator says instead).
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CAST_VOICES } from '../src/voices';
import { VOICED } from './site/games/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const VOICE = path.join(ROOT, 'assets', 'site-voice');
const OUT = path.join(ROOT, 'out', 'voice-review');
const read = <T>(f: string, empty: T): T => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : empty);
const manifest = read<Record<string, string>>(path.join(VOICE, 'manifest.json'), {});
const fixes = read<Record<string, { take?: number; say?: string }>>(path.join(VOICE, 'fixes.json'), {});

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'voice'), { recursive: true });

const seconds = (file: string) =>
  Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' })) * 100) / 100;
const durations = new Map<string, number>();
let missing = 0;
const games = VOICED.map((g) => {
  let n = 0;
  return {
    id: g.id,
    title: g.title,
    groups: g.groups().map((grp) => ({
      name: grp.name,
      items: grp.lines.map((text) => {
        const file = manifest[text];
        const src = file && path.join(VOICE, file);
        if (!src || !fs.existsSync(src)) missing++;
        else if (!durations.has(file)) { fs.copyFileSync(src, path.join(OUT, 'voice', file)); durations.set(file, seconds(src)); }
        return {
          n: ++n,
          key: crypto.createHash('sha256').update(text).digest('hex').slice(0, 16),
          text,
          file: file ?? '',
          dur: (file && durations.get(file)) ?? 0,
          ...(fixes[text]?.say ? { say: fixes[text].say } : {}),
          ...(fixes[text]?.take ? { take: fixes[text].take } : {}),
        };
      }),
    })),
  };
});

const n = CAST_VOICES.narrator;
fs.writeFileSync(path.join(OUT, 'lines.json'), JSON.stringify({ built: new Date().toISOString(), voice: `Berättaren (${n.name}, ${n.model})`, games }));
fs.copyFileSync(path.join(ROOT, 'tools', 'voice-review', 'index.html'), path.join(OUT, 'index.html'));
const lines = games.reduce((k, g) => k + g.groups.reduce((m, x) => m + x.items.length, 0), 0);
const mb = [...durations.keys()].reduce((k, f) => k + fs.statSync(path.join(OUT, 'voice', f)).size, 0) / 1e6;
console.log(`✔ out/voice-review: ${games.length} games, ${lines} lines, ${durations.size} recordings (${mb.toFixed(1)} MB)${missing ? `, ${missing} without a recording` : ''}`);
