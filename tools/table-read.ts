// Table read: voice a screenplay (docs/*.md) into one audio file + timestamped transcript.
//   npx tsx tools/table-read.ts docs/episode-1-script.md [--fake] [--yes]
// Uses the same TTS cache as `episode`, so lines voiced here are free when animating later.
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg } from '../src/audio/ffmpeg';
import { getLine, logUsage, pendingCharsBatch } from '../src/tts';
import { MODEL_COST, loadEnv } from '../src/tts/elevenlabs';
import type { VoiceConfig } from '../src/tts/types';
import { CAST_VOICES, SVEN_VOICE } from '../src/voices';

const ROOT = path.resolve(import.meta.dirname, '..');
const CACHE = path.join(ROOT, 'cache');
const LIMIT = 2000;
const GAP = 0.3; // between lines ("Peppa tempo")
const SCENE_GAP = 1.0;

const SPEAKERS: Record<string, string[]> = {
  BERÄTTARE: ['narrator'],
  ELSA: ['elsa'],
  ANNA: ['anna'],
  OLOF: ['olof'],
  KRISTOFFER: ['kristoffer'],
  KUNGEN: ['pappa'], // the girls say "kungen"; the rig id is pappa
  DROTTNINGEN: ['mamma'],
  ALLA: ['elsa', 'anna', 'olof', 'kristoffer'],
};

export interface ScreenplayLine {
  scene: number;
  speaker: string;
  roles: string[];
  text: string;
  svenVoice: boolean;
}

/** Parse `**NAME:** *(direction)* text` lines; `## ` headings start scenes. */
export function parseScreenplay(md: string): ScreenplayLine[] {
  const out: ScreenplayLine[] = [];
  let scene = 0;
  for (const raw of md.split('\n')) {
    if (raw.startsWith('## ')) {
      scene++;
      continue;
    }
    const m = raw.match(/^\*\*([A-ZÅÄÖ]+):\*\*\s*(.*)$/);
    if (!m || !SPEAKERS[m[1]]) continue;
    const dirs = [...m[2].matchAll(/\*\(([^)]*)\)\*/g)].map((d) => d[1]);
    const text = m[2]
      .replace(/\*\([^)]*\)\*/g, '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/[*"”“]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) continue;
    out.push({ scene, speaker: m[1], roles: SPEAKERS[m[1]], text, svenVoice: dirs.some((d) => /sven-röst/i.test(d)) });
  }
  return out;
}

const voiceFor = (role: string, sven: boolean): VoiceConfig => (sven ? SVEN_VOICE : CAST_VOICES[role]);

if (process.argv[1]?.endsWith('table-read.ts')) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) throw new Error('usage: tsx tools/table-read.ts <screenplay.md> [--fake] [--yes]');
  const fake = args.includes('--fake');
  loadEnv(ROOT);
  const lines = parseScreenplay(fs.readFileSync(file, 'utf8'));
  const jobs = lines.flatMap((l) => l.roles.map((r) => ({ text: l.text, voice: voiceFor(r, l.svenVoice) })));
  const pending = pendingCharsBatch(CACHE, jobs, fake);
  console.log(`Table read: ${lines.length} lines, ${pending} new characters (~${pending * (MODEL_COST[jobs[0].voice.model] ?? 1)} credits)${fake ? ' [FAKE]' : ''}`);
  if (pending > LIMIT && !args.includes('--yes')) {
    console.error(`More than ${LIMIT} characters. Re-run with --yes to confirm.`);
    process.exit(2);
  }

  let t = 0.5;
  let scene = lines[0]?.scene ?? 0;
  let billed = 0;
  const inputs: { file: string; at: number; vol: number }[] = [];
  let retakes = 0;
  const transcript: string[] = [];
  for (const l of lines) {
    if (l.scene !== scene) {
      t += SCENE_GAP;
      scene = l.scene;
      transcript.push('');
    }
    let dur = 0;
    for (const role of l.roles) {
      const r = await getLine(CACHE, l.text, voiceFor(role, l.svenVoice), fake);
      billed += r.charsBilled;
      retakes += r.retakes;
      if (r.retakes && r.charsBilled) console.log(`  retake ×${r.retakes}${r.glitchy ? ' (STILL ODD: consider rephrasing)' : ''}: ${l.speaker}: ${l.text}`);
      // layered voices (ALLA) are turned down so the sum doesn't clip
      inputs.push({ file: path.join(CACHE, r.audio), at: t, vol: l.roles.length > 1 ? 0.45 : 1 });
      dur = Math.max(dur, r.durationSec);
    }
    const mm = Math.floor(t / 60);
    const ss = (t % 60).toFixed(1).padStart(4, '0');
    transcript.push(`${mm}:${ss}  ${l.speaker}${l.svenVoice ? ' (Sven-röst)' : ''}: ${l.text}`);
    t += dur + GAP;
  }
  logUsage(CACHE, { kind: 'table-read', script: file, fake, charsBilled: billed, credits: billed * 0.5 });

  const name = path.basename(file, '.md');
  const out = path.join(ROOT, 'out', `${name}-tableread.mp3`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // mix all takes at their offsets (ALLA lines overlap on purpose)
  const filter =
    inputs.map((x, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,volume=${x.vol},adelay=${Math.round(x.at * 1000)}[a${i}]`).join(';') +
    ';' +
    inputs.map((_, i) => `[a${i}]`).join('') +
    `amix=inputs=${inputs.length}:normalize=0:dropout_transition=0,volume=0.9,apad=pad_dur=1`;
  const filterFile = path.join(CACHE, 'tableread-filter.txt');
  fs.writeFileSync(filterFile, filter);
  ffmpeg([...inputs.flatMap((x) => ['-i', x.file]), '-filter_complex_script', filterFile, '-c:a', 'libmp3lame', '-b:a', '128k', out]);
  fs.writeFileSync(out.replace(/\.mp3$/, '.txt'), transcript.join('\n') + '\n');
  console.log(`Billed: ${billed} characters (~${billed * 0.5} credits), ${retakes} automatic retakes. Length ${Math.floor(t / 60)}:${(t % 60).toFixed(0).padStart(2, '0')}`);
  console.log(`Wrote ${path.relative(ROOT, out)} + transcript`);
}
