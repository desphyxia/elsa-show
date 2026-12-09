// Shared bits for the children's games: the characters drawn as in the show, the voice that reads aloud, the
// sounds, and a small memory of how far a child has come (kept in this browser only).
import { CHARACTERS } from '../../../src/characters';
import { expressionState, renderCharacter } from '../../../src/rig/render';
import type { Expression } from '../../../src/rig/types';

export interface GameCtx {
  /** The element the game fills (full screen). */
  host: HTMLElement;
  /** Leave the game. */
  close(): void;
  /** A still picture of a place (a data: URL), for backdrops. */
  still(id: string): string;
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
let voice: SpeechSynthesisVoice | null | undefined;
function swedishVoice(): SpeechSynthesisVoice | null {
  if (voice !== undefined && voice) return voice;
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  voice = all.find((v) => /^sv/i.test(v.lang) && /alva|klara|astrid/i.test(v.name)) ?? all.find((v) => /^sv/i.test(v.lang)) ?? null;
  return voice;
}
if (typeof speechSynthesis !== 'undefined') speechSynthesis.addEventListener?.('voiceschanged', () => { voice = undefined; });
/** Read a text aloud in Swedish, if the device can. */
export function speak(text: string): void {
  try {
    if (typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'sv-SE';
    const v = swedishVoice();
    if (v) u.voice = v;
    u.rate = 0.92;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch { /* no voice: the words are on the screen */ }
}
export const hush = () => { try { speechSynthesis.cancel(); } catch { /* ignore */ } };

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
