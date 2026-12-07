// The show's music, composed in code (original). F major, bright and gentle.
// The theme ("Elsas Vinterland"), and background cues built on its motif.
import { SR, Stereo, reverb } from './synth/core';
import { celesta, glock, musicBox, pad, pizz, shaker, sleigh, woodblock } from './synth/instruments';

import type { Cue } from './cues';
export { CUES, type Cue } from './cues';

// MIDI notes
const F2 = 41, G2 = 43, A2 = 45, Bb2 = 46, C3 = 48, D3 = 50, E3 = 52, F3 = 53;
const G4 = 67, A4 = 69, Bb4 = 70, C5 = 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79, A5 = 81, Bb5 = 82, C6 = 84;
const C4 = 60, E4 = 64, F4 = 65;

/** [beat, note, length in beats] — the theme melody (5 bars of 4/4). */
const THEME: [number, number, number][] = [
  [0, C5, 1], [1, A4, 0.5], [1.5, C5, 0.5], [2, F5, 1], [3, E5, 0.5], [3.5, D5, 0.5],
  [4, C5, 1], [5, A4, 1], [6, G4, 1.5],
  [8, Bb4, 1], [9, D5, 0.5], [9.5, Bb4, 0.5], [10, G5, 1], [11, F5, 0.5], [11.5, E5, 0.5],
  [12, F5, 2], [14, A5, 1], [15, G5, 1],
  [16, F5, 4],
];
/** Chord roots per bar (bass) and pad chords. */
const THEME_BARS: { bass: number[]; chord: number[] }[] = [
  { bass: [F2, C3], chord: [F3 + 12, A4, C5] },
  { bass: [F2, C3], chord: [F3 + 12, A4, C5] },
  { bass: [Bb2, F2], chord: [Bb4 - 12, D5 - 12, F5 - 12] },
  { bass: [C3, G2], chord: [C5 - 12, E5 - 12, Bb4] },
  { bass: [F2], chord: [F3 + 12, A4, C5] },
];

interface Track {
  dry: Stereo;
  wet: Stereo; // sent to reverb
}

const place = (tr: Track, sig: Float32Array, t: number, gain: number, pan = 0, send = 0.35) => {
  tr.dry.addMono(sig, t, gain, pan);
  if (send) tr.wet.addMono(sig, t, gain * send, pan);
};

/** The intro jingle: a rising shimmer, the theme on glockenspiel with bass, bells and a final sparkle. ~12 s. */
export function themeJingle(): Stereo {
  const bpm = 120;
  const beat = 60 / bpm;
  const t0 = 1.0; // shimmer first (lines up with Elsa's frost writing)
  const len = t0 + 20 * beat + 2.5;
  const tr: Track = { dry: Stereo.seconds(len), wet: Stereo.seconds(len) };
  // magical rising shimmer
  [F5, A5, C6, F5 + 12, A5 + 12].forEach((n, i) => place(tr, celesta(n, 0.6), 0.1 + i * 0.16, 0.7, -0.4 + i * 0.2, 0.6));
  for (const [b, n, l] of THEME) {
    place(tr, glock(n, 1), t0 + b * beat, 0.95, 0.1, 0.4);
    if (l >= 1) place(tr, celesta(n - 12, 0.5), t0 + b * beat, 0.35, -0.2, 0.4);
  }
  THEME_BARS.forEach((bar, i) => {
    const tb = t0 + i * 4 * beat;
    bar.bass.forEach((n, k) => place(tr, pizz(n, 1), tb + k * 2 * beat, 0.9, 0, 0.1));
    place(tr, pad(bar.chord, i === 4 ? 3 : 4 * beat + 0.3), tb, 1, 0, 0.5);
    for (let k = 0; k < (i === 4 ? 1 : 4); k++) {
      if (k % 2 === 1) place(tr, sleigh(i * 10 + k, 0.9), tb + k * beat, 1, 0.5, 0.2);
      place(tr, shaker(i * 20 + k, 0.8), tb + (k + 0.5) * beat, 1, -0.4, 0);
    }
  });
  // final sparkle
  [F5, A5, C6, F5 + 12, A5 + 12, C6 + 12].forEach((n, i) => place(tr, glock(n, 0.6), t0 + 16 * beat + 0.15 + i * 0.07, 0.5, -0.5 + i * 0.2, 0.7));
  return finish(tr, 0.32);
}

/** Background cues: loopable bars built from the theme's motif. Rendered to the requested length. */
export function cue(name: Exclude<Cue, 'none' | 'theme'>, seconds: number, seed = 1): Stereo {
  const tr: Track = { dry: Stereo.seconds(seconds + 3), wet: Stereo.seconds(seconds + 3) };
  if (name === 'morning') {
    // bright and bouncy: pizz bass root–fifth, sparse glockenspiel motif, soft shaker and bells
    const beat = 60 / 112;
    const bars = [
      { b: [F2, C3], m: [[0, C5], [1, A4], [2, F5], [3.5, E5]] },
      { b: [D3, A2], m: [[0, D5], [2, A4], [3, C5]] },
      { b: [Bb2, F2], m: [[0, Bb4], [1, D5], [2, F5]] },
      { b: [C3, G2], m: [[0, E5], [2, G5], [3, E5]] },
    ];
    loop(seconds, 4 * beat, (i, t) => {
      const bar = bars[i % 4];
      bar.b.forEach((n, k) => place(tr, pizz(n, 0.9), t + k * 2 * beat, 0.8, 0, 0.1));
      bar.b.forEach((n, k) => place(tr, pizz(n + 12, 0.5), t + (k * 2 + 1) * beat, 0.45, 0.1, 0.1));
      if (i % 2 === 0 || i % 8 === 7) bar.m.forEach(([b, n]) => place(tr, glock(n, 0.7), t + b * beat, 0.6, 0.15, 0.45));
      for (let k = 0; k < 8; k++) place(tr, shaker(seed * 100 + i * 8 + k, k % 2 ? 0.5 : 0.8), t + k * 0.5 * beat, 0.7, -0.3, 0);
      place(tr, sleigh(seed + i, 0.5), t + 3 * beat, 0.6, 0.4, 0.2);
    });
  } else if (name === 'mystery') {
    // playful sneaking (searching for the nose): staccato walking bass, wood-block ticks, plinks
    const beat = 60 / 100;
    const walk = [D3, F3, G2 + 12, A2 + 12, C3 + 12, A2 + 12, G2 + 12, F3, Bb2 + 12, A2 + 12, G2 + 12, E3, C3 + 12, D3, E3, C3 + 12];
    loop(seconds, 4 * beat, (i, t) => {
      for (let k = 0; k < 4; k++) place(tr, pizz(walk[(i * 4 + k) % walk.length] - 12, 0.9, 0.35), t + k * beat, 0.85, 0, 0.1);
      for (let k = 0; k < 4; k++) place(tr, woodblock(k % 2 ? 88 : 84, 0.5), t + (k + 0.5) * beat, 0.4, 0.5, 0.15);
      if (i % 2 === 1) [[0, D5], [0.5, F5], [1.5, A5]].forEach(([b, n]) => place(tr, glock(n, 0.5), t + (2 + b) * beat, 0.5, -0.3, 0.5));
    });
  } else if (name === 'magic') {
    // shimmering: slow pad and rippling celesta arpeggios
    const beat = 60 / 80;
    const chords = [[F3 + 12, A4, C5, E5], [Bb2 + 24, D5, F5, A5], [D3 + 24, F5, A5, C6], [C3 + 24, E5, G5, Bb5]];
    loop(seconds, 4 * beat, (i, t) => {
      const ch = chords[i % 4];
      place(tr, pad(ch.slice(0, 3), 4 * beat + 0.6, 1.2), t, 1, 0, 0.6);
      for (let k = 0; k < 8; k++) place(tr, celesta(ch[k % 4] + (k >= 4 ? 12 : 0), 0.45), t + k * 0.5 * beat, 0.45, -0.6 + k * 0.15, 0.7);
    });
  } else if (name === 'birthday') {
    // a birthday fanfare (episode 3): a bright, bouncy tune of our own on glockenspiel, doubled an octave down,
    // over a root–fifth bass, sleigh bells on the off-beats and a shaker
    const beat = 60 / 120;
    const tune: [number, number, number][] = [
      [0, C5, 0.5], [0.5, C5, 0.5], [1, F5, 1], [2, A5, 1], [3, F5, 1],
      [4, G5, 0.5], [4.5, G5, 0.5], [5, Bb5, 1], [6, A5, 1], [7, G5, 1],
      [8, A5, 0.5], [8.5, A5, 0.5], [9, C6, 1], [10, A5, 1], [11, F5, 1],
      [12, G5, 1], [13, E5, 1], [14, F5, 2],
    ];
    const bars = [
      { b: [F2, C3], ch: [F3 + 12, A4, C5] },
      { b: [C3, G2], ch: [E4, G4, Bb4] },
      { b: [F2, C3], ch: [F3 + 12, A4, C5] },
      { b: [C3, F2], ch: [E4, G4, C5] },
    ];
    loop(seconds, 16 * beat, (i, t) => {
      for (const [b, n, l] of tune) {
        place(tr, glock(n, 0.9), t + b * beat, 0.8, 0.1, 0.4);
        if (l >= 1) place(tr, celesta(n - 12, 0.5), t + b * beat, 0.35, -0.2, 0.4);
      }
      bars.forEach((bar, k) => {
        const tb = t + k * 4 * beat;
        bar.b.forEach((n, j) => place(tr, pizz(n, 0.95), tb + j * 2 * beat, 0.85, 0, 0.1));
        place(tr, pad(bar.ch, 4 * beat + 0.2, 0.6), tb, 0.6, 0, 0.5);
        for (let j = 0; j < 4; j++) {
          if (j % 2 === 1) place(tr, sleigh(seed * 50 + i * 8 + k * 2 + j, 0.8), tb + j * beat, 0.9, 0.5, 0.2);
          place(tr, shaker(seed * 70 + i * 16 + k * 4 + j, 0.8), tb + (j + 0.5) * beat, 0.9, -0.4, 0);
        }
      });
      // a little sparkle at the end of each round
      if (i % 2 === 1) [F5, A5, C6].forEach((n, k) => place(tr, glock(n + 12, 0.5), t + 15 * beat + k * 0.08, 0.4, -0.3 + k * 0.3, 0.7));
    });
  } else if (name === 'waltz') {
    // a skating waltz (episode 3): 3/4, the bass on one, soft chords on two and three, a gliding celesta tune
    const beat = 60 / 150;
    const tune: [number, number, number][] = [
      [0, A4, 2], [2, C5, 1], [3, F5, 3], [6, E5, 2], [8, D5, 1], [9, C5, 3],
      [12, D5, 2], [14, F5, 1], [15, A5, 2], [17, G5, 1], [18, E5, 1], [19, G5, 1], [20, Bb5, 1], [21, A5, 3],
    ];
    const bars: { b: number; ch: number[] }[] = [
      { b: F2, ch: [A4 - 12, C4, F4] }, { b: F2, ch: [A4 - 12, C4, F4] }, { b: C3, ch: [G4 - 12, Bb4 - 12, E4] }, { b: C3, ch: [G4 - 12, Bb4 - 12, E4] },
      { b: Bb2, ch: [Bb4 - 12, D5 - 12, F4] }, { b: F2, ch: [A4 - 12, C4, F4] }, { b: C3, ch: [G4 - 12, Bb4 - 12, E4] }, { b: F2, ch: [A4 - 12, C4, F4] },
    ];
    loop(seconds, 24 * beat, (i, t) => {
      for (const [b, n] of tune) place(tr, celesta(n, 0.75), t + b * beat, 0.75, 0.15, 0.55);
      if (i % 2 === 1) for (const [b, n] of tune) place(tr, musicBox(n + 12, 0.35), t + b * beat, 0.3, -0.3, 0.6);
      bars.forEach((bar, k) => {
        const tb = t + k * 3 * beat;
        place(tr, pizz(bar.b, 0.95), tb, 0.85, 0, 0.15);
        for (const j of [1, 2]) bar.ch.forEach((n, m) => place(tr, pizz(n, 0.4, 0.3), tb + j * beat, 0.35, -0.2 + m * 0.2, 0.2));
        place(tr, pad(bar.ch.map((n) => n + 12), 3 * beat + 0.3, 0.5), tb, 0.45, 0, 0.6);
      });
      if (i === 0) place(tr, sleigh(seed, 0.5), t, 0.5, 0.4, 0.3);
    });
  } else {
    // lullaby: the theme, slowly, on a music box over a soft pad
    const beat = 60 / 72;
    const barLen = 4 * beat;
    loop(seconds, 5 * barLen, (_i, t) => {
      for (const [b, n] of THEME) place(tr, musicBox(n, 0.8), t + b * beat, 0.8, 0.1, 0.55);
      THEME_BARS.forEach((bar, k) => place(tr, pad(bar.chord, barLen + 0.6, 1), t + k * barLen, 0.9, 0, 0.6));
    });
  }
  return finish(tr, name === 'magic' ? 0.4 : name === 'waltz' ? 0.38 : 0.3);
}

function loop(seconds: number, barSec: number, fn: (i: number, t: number) => void) {
  for (let i = 0, t = 0; t < seconds; i++, t += barSec) fn(i, t);
}

function finish(tr: Track, wetGain: number): Stereo {
  const wet = reverb(tr.wet, 1.1, 0.4, 0.82);
  tr.dry.addStereo(wet, 0, wetGain);
  return tr.dry;
}

export const MUSIC_SR = SR;
