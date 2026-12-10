// Shared bits for the children's games: the characters drawn as in the show, the voice that reads aloud, the
// sounds, and a small memory of how far a child has come (kept in this browser only).
import { CHARACTERS } from '../../../src/characters';
import { expressionState, renderCharacter } from '../../../src/rig/render';
import type { Expression } from '../../../src/rig/types';
import VOICE from '../../../assets/site-voice/manifest.json';

export interface GameCtx {
  /** The element the game fills (full screen). */
  host: HTMLElement;
  /** Leave the game. */
  close(): void;
  /** A still picture of a place (a data: URL), for backdrops. */
  still(id: string): string;
  /** A map level to play on: its drawing (an <svg>) and its places with their map positions. */
  map?(level: string): { svg: string; places: { id: string; name: string; x: number; y: number }[] };
}
export interface Game {
  id: string;
  title: string;
  /** The place on the map the game belongs to. */
  place: string;
  /** Start the game in ctx.host; returns a function that stops it. */
  start(ctx: GameCtx): () => void;
}

let uid = 0;
/** A character from the show as an <svg>, with a face and a pose. */
export function character(id: string, expr: Expression = 'glad', pose = 'idle'): string {
  const rig = CHARACTERS[id];
  if (!rig) return '';
  const [w, h] = rig.size;
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${renderCharacter(rig, expressionState(rig, expr, rig.poses[pose] ? pose : 'idle'), `g${++uid}-`)}</svg>`;
}

// ---------------------------------------------------------------- reading aloud
// Every sentence is a recording by the show's narrator (tools/site-voice.ts), played one after the other.
const recordings: Record<string, string> = VOICE;
const decoded = new Map<string, Promise<AudioBuffer | null>>();
function recording(text: string): Promise<AudioBuffer | null> {
  const file = recordings[text];
  if (!file) console.warn('Ingen inspelning:', text); // every sentence should be in a game's voiceGroups (games/voices.ts)
  const a = audio();
  if (!file || !a) return Promise.resolve(null);
  if (!decoded.has(file)) {
    decoded.set(file, fetch(`voice/${file}`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((buf) => new Promise<AudioBuffer | null>((res) => a.decodeAudioData(buf, res, () => res(null))))
      .catch(() => { decoded.delete(file); return null; }));
  }
  return decoded.get(file)!;
}
let playing: AudioBufferSourceNode[] = [];
let turn = 0;
/** Say these sentences, in order, in the narrator's voice (stopping whatever was being said). */
export async function speak(lines: string[]): Promise<void> {
  hush();
  const mine = turn;
  const a = audio();
  if (!a) return;
  const bufs = await Promise.all(lines.map(recording));
  if (mine !== turn) return;
  let at = a.currentTime + 0.05;
  for (const b of bufs) {
    if (!b) continue;
    const src = a.createBufferSource();
    src.buffer = b;
    src.connect(a.destination);
    src.start(at);
    playing.push(src);
    at += b.duration + 0.25;
  }
}
export const hush = () => { turn++; for (const s of playing) { try { s.stop(); } catch { /* already done */ } } playing = []; };
/** Fetch sentences ahead, so they start without a wait. */
export const preload = (lines: string[]) => { for (const l of lines) void recording(l); };
/** Whether a sentence has a recording. */
export const recorded = (text: string) => !!recordings[text];

// ---------------------------------------------------------------- sounds (made, not loaded)
let ac: AudioContext | null = null;
const audio = () => {
  try {
    ac ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  } catch { return null; }
};
function tone(at: number, freq: number, dur: number, gain: number, partials: [number, number][] = [[1, 1]]) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + at;
  for (const [mul, g] of partials) {
    const o = a.createOscillator(), v = a.createGain();
    o.frequency.value = freq * mul;
    v.gain.setValueAtTime(0.0001, t0);
    v.gain.exponentialRampToValueAtTime(gain * g, t0 + 0.01);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(v).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
}
const BELL: [number, number][] = [[1, 1], [2, 0.5], [2.76, 0.35], [5.4, 0.15]];
export const sfx = {
  /** The tower bell, struck `n` times. */
  bell(n: number) { for (let i = 0; i < n; i++) tone(i * 0.6, 196, 2.2, 0.22, BELL); },
  /** A bright two-note "right!". */
  ding() { tone(0, 784, 0.5, 0.18, BELL); tone(0.14, 1046, 0.8, 0.18, BELL); },
  /** A soft "not quite". */
  hmm() { tone(0, 330, 0.25, 0.08); tone(0.16, 262, 0.35, 0.08); },
  tick() { tone(0, 1800, 0.04, 0.03); },
  /** A little fanfare for a new level. */
  hooray() { [523, 659, 784, 1046].forEach((f, i) => tone(i * 0.13, f, 0.6, 0.14, BELL)); },
  /** A piano-like note. */
  note(freq: number, dur = 0.6, at = 0) { tone(at, freq, dur, 0.2, [[1, 1], [2, 0.3], [3, 0.12]]); },
  /** A drum beat. */
  drum(at = 0) { tone(at, 110, 0.25, 0.35, [[1, 1], [1.6, 0.4]]); tone(at, 2400, 0.03, 0.04); },
  /** A coin on the counter. */
  coin() { tone(0, 2093, 0.18, 0.08, BELL); tone(0.05, 2637, 0.25, 0.06, BELL); },
  /** Something put down. */
  pop() { tone(0, 660, 0.09, 0.08); },
};
/** Wake the sound on the first touch (phones only allow it then). */
export const wakeAudio = () => { audio(); };

// ---------------------------------------------------------------- memory
export function load<T>(key: string, fallback: T): T {
  try { const s = localStorage.getItem(`elsas-varld:${key}`); return s ? { ...fallback, ...JSON.parse(s) } : fallback; } catch { return fallback; }
}
export function save(key: string, value: unknown): void {
  try { localStorage.setItem(`elsas-varld:${key}`, JSON.stringify(value)); } catch { /* private window: no memory */ }
}
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
