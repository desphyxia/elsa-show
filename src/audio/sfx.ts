// Sound effects, synthesised (style: soft, cosy, cartoon-gentle; nothing harsh or scary).
import { SR, adEnv, bandpass, highpass, lowpass, midiHz, noiseBurst, noiseGen, partials } from './synth/core';
import { celesta, glock, mix, scale, sleigh } from './synth/instruments';

import type { Sfx } from './sfx-names';
export { SFX, type Sfx } from './sfx-names';

/** A footstep in snow: a short grainy crunch. `size` 0.5 (hare) … 1.5 (Sven). */
export function crunch(seed: number, size = 1): Float32Array {
  const rnd = noiseGen(seed);
  const dur = 0.12 + 0.05 * size;
  const out = noiseBurst(seed, dur, (t) => adEnv(t, 0.006, 0.035 * size), (x) => {
    // grains: sparse clicks make it "crunchy"
    for (let i = 0; i < x.length; i++) x[i] *= Math.abs(rnd()) > 0.55 ? 1.6 : 0.35;
    bandpass(x, 1800 / Math.sqrt(size), 0.9);
  });
  return scale(out, 0.9);
}

/** A hoof step in snow: crunch plus a soft low thud. */
export function hoof(seed: number): Float32Array {
  const thud = partials(95, 0.15, [[1, 1, 0.04], [1.6, 0.4, 0.03]], 0.002);
  return mix(crunch(seed, 1.4), scale(thud, 0.6));
}

/** Landing in snow: a soft muffled "pomf". */
export function pomf(seed: number, size = 1): Float32Array {
  const body = noiseBurst(seed, 0.35, (t) => adEnv(t, 0.01, 0.09 * size), (x) => lowpass(x, 700 / Math.sqrt(size)));
  const thump = partials(70 / Math.sqrt(size), 0.3, [[1, 1, 0.07]], 0.004);
  return mix(scale(body, 1.6), scale(thump, 0.7 * size));
}

/** Sven's collar bell: a small brass jingle. */
export const bell = (seed: number, vel = 1) =>
  scale(partials(midiHz(88 + (seed % 3)), 0.8, [[1, 1, 0.25], [2.4, 0.5, 0.12], [3.9, 0.3, 0.07], [5.5, 0.15, 0.04]], 0.001, seed), 0.35 * vel);

/** Sliding on snow/ice: a long smooth swish. */
export const swish = (seed: number, dur: number) =>
  scale(noiseBurst(seed, dur, (t) => Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.3) * (0.7 + 0.3 * Math.sin(t * 9)), (x) => bandpass(x, 2400, 0.7)), 0.5);

/** Air whoosh (jumps, magic sweeps, transitions). */
export function whoosh(seed: number, dur = 0.6, rising = true): Float32Array {
  const n = Math.ceil(dur * SR);
  const rnd = noiseGen(seed);
  const out = new Float32Array(n);
  // a band-pass whose centre glides: done in short blocks
  const block = 512;
  for (let s = 0; s < n; s += block) {
    const u = s / n;
    const hz = rising ? 500 + 3500 * u : 4000 - 3500 * u;
    const seg = new Float32Array(Math.min(block, n - s));
    for (let i = 0; i < seg.length; i++) seg[i] = rnd();
    bandpass(seg, hz, 1.2);
    for (let i = 0; i < seg.length; i++) out[s + i] = seg[i] * Math.sin(Math.PI * ((s + i) / n));
  }
  return scale(out, 0.9);
}

/** A rising magical chime (arpeggio) — the sound of Elsa's magic starting. */
export function chime(seed: number, notes = [77, 81, 84, 89, 93], step = 0.07): Float32Array {
  let out = new Float32Array(0);
  notes.forEach((n, i) => {
    const c = celesta(n, 0.8 - i * 0.05);
    const pad = new Float32Array(Math.round(i * step * SR) + c.length);
    pad.set(c, Math.round(i * step * SR));
    out = mix(out, pad);
  });
  return scale(mix(out, sparkle(seed, 0.8)), 0.8);
}

/** A cloud of tiny high twinkles. */
export function sparkle(seed: number, dur = 0.8, density = 14): Float32Array {
  const rnd = noiseGen(seed);
  const out = new Float32Array(Math.ceil((dur + 0.4) * SR));
  for (let k = 0; k < density * dur; k++) {
    const t = Math.abs(rnd()) * dur;
    const p = partials(3000 + Math.abs(rnd()) * 5000, 0.3, [[1, 1, 0.05], [2.7, 0.3, 0.02]], 0.0008, k);
    const o = Math.round(t * SR);
    for (let i = 0; i < p.length && o + i < out.length; i++) out[o + i] += p[i] * 0.12;
  }
  return out;
}

/** Glassy ice clink (a bridge block appearing). */
export const clink = (seed: number, note = 96) =>
  scale(partials(midiHz(note + (seed % 4) * 2), 0.6, [[1, 1, 0.12], [2.32, 0.6, 0.07], [4.25, 0.35, 0.04], [6.8, 0.2, 0.02]], 0.0006, seed), 0.32);

/** A soft cartoon pop. */
export function pop(seed: number): Float32Array {
  const n = Math.ceil(0.12 * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = Math.sin(2 * Math.PI * (900 * t - 2500 * t * t)) * adEnv(t, 0.001, 0.025);
  }
  return mix(scale(out, 0.6), scale(noiseBurst(seed, 0.04, (t) => adEnv(t, 0.0005, 0.008), (x) => highpass(x, 2000)), 0.3));
}

/** A gentle springy "boing" (silly, never loud). */
export function boing(_seed: number, dur = 0.6): Float32Array {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 220 + 160 * Math.sin(2 * Math.PI * 9 * t) * Math.exp(-t * 4) + 80 * t;
    ph += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(ph) * adEnv(t, 0.004, 0.22);
  }
  return scale(out, 0.45);
}

/** A bright little "pling" (surprise). */
export const pling = (_seed: number) => scale(mix(glock(96, 0.9), glock(103, 0.5)), 0.7);

/** Sven's snort: a low, breathy, friendly huff. */
export function snort(seed: number): Float32Array {
  const air = noiseBurst(seed, 0.4, (t) => adEnv(t, 0.02, 0.09) * (1 + 0.6 * Math.sin(2 * Math.PI * 28 * t)), (x) => bandpass(x, 450, 1.4));
  const grunt = partials(110, 0.35, [[1, 1, 0.08], [2, 0.5, 0.06], [3, 0.25, 0.05]], 0.01);
  return mix(scale(air, 1.8), scale(grunt, 0.35));
}

/** A short sniff. */
export const sniff = (seed: number) => scale(noiseBurst(seed, 0.16, (t) => Math.sin(Math.PI * Math.min(1, t / 0.16)) ** 2, (x) => bandpass(x, 3000, 1.2)), 0.9);

/** A crunchy carrot bite. */
export function bite(seed: number): Float32Array {
  const rnd = noiseGen(seed);
  return scale(noiseBurst(seed, 0.18, (t) => adEnv(t, 0.002, 0.04), (x) => {
    for (let i = 0; i < x.length; i++) x[i] *= Math.abs(rnd()) > 0.7 ? 2 : 0.2;
    bandpass(x, 2600, 1.1);
  }), 1.1);
}

export const clap = (seed: number) => scale(noiseBurst(seed, 0.1, (t) => adEnv(t, 0.001, 0.018), (x) => bandpass(x, 1500, 1.1)), 1.1);
export const slap = (seed: number) => scale(noiseBurst(seed, 0.12, (t) => adEnv(t, 0.001, 0.025), (x) => bandpass(x, 1100, 0.9)), 1.2);

/** A big snowball rolling: a soft rumble. */
export const roll = (seed: number, dur: number) =>
  scale(noiseBurst(seed, dur, (t) => Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 0.4) * (0.8 + 0.2 * Math.sin(t * 14)), (x) => lowpass(x, 260)), 2.2);

/** Worried, wobbly magic: a warbling whistle (silly, not scary). */
export function wobble(_seed: number, dur = 1.6): Float32Array {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 700 + 250 * Math.sin(2 * Math.PI * 5 * t) + 150 * Math.sin(2 * Math.PI * 1.3 * t);
    ph += (2 * Math.PI * f) / SR;
    out[i] = (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * Math.min(1, t / 0.1) * Math.min(1, (dur - t) / 0.3);
  }
  return scale(out, 0.16);
}

/** Digging: a quick snow scoop. */
export const scoop = (seed: number) => scale(noiseBurst(seed, 0.22, (t) => Math.sin(Math.PI * Math.min(1, t / 0.22)), (x) => bandpass(x, 1300, 0.8)), 0.8);

/** Ice creaking as it forms. */
export function creak(seed: number, dur = 0.5): Float32Array {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const rnd = noiseGen(seed);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    ph += (2 * Math.PI * (180 + 60 * Math.sin(t * 7))) / SR;
    out[i] = (Math.sign(Math.sin(ph)) * 0.3 + rnd() * 0.2) * Math.sin(Math.PI * (t / dur));
  }
  bandpass(out, 1200, 2);
  return scale(out, 0.35);
}

/** A sustained magical shimmer bed (under big spells). */
export const shimmer = (seed: number, dur: number) => mix(sparkle(seed, dur, 24), scale(whoosh(seed + 1, dur, true), 0.25));

/** A gentle, cartoon snore: a soft rumbling breath in, then a little whistle out. ~2.6 s. */
export function snore(seed: number): Float32Array {
  const inn = noiseBurst(seed, 1.3, (t) => Math.sin(Math.PI * Math.min(1, t / 1.3)) ** 2 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 24 * t)), (x) => {
    lowpass(x, 520);
    bandpass(x, 260, 0.8);
  });
  const rumble = partials(72, 1.3, [[1, 1, 0.9], [2, 0.4, 0.7]], 0.4);
  for (let i = 0; i < rumble.length; i++) rumble[i] *= Math.sin(Math.PI * Math.min(1, i / rumble.length)) * (0.7 + 0.3 * Math.sin((2 * Math.PI * 22 * i) / SR));
  const n = Math.ceil(2.6 * SR);
  const out = new Float32Array(n);
  const a = mix(scale(inn, 1.6), scale(rumble, 0.25));
  out.set(a.subarray(0, Math.min(a.length, n)));
  // the whistle out: a soft falling sine
  const w0 = Math.floor(1.45 * SR);
  let ph = 0;
  for (let i = 0; w0 + i < n; i++) {
    const t = i / SR;
    const hz = 1100 - 350 * Math.min(1, t / 0.9);
    ph += (2 * Math.PI * hz) / SR;
    out[w0 + i] += 0.07 * Math.sin(ph) * Math.sin(Math.PI * Math.min(1, t / 1.0)) ** 2;
  }
  return out;
}

/** A goat's bleat: a wavering, nasal "mää-ää" (a small kid bleats higher and shorter). Friendly, never loud. */
export function bleat(seed: number, size = 1): Float32Array {
  const dur = 0.5 + 0.35 * size;
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const f0 = 380 / Math.sqrt(size);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    // the pitch rises a little, then falls; the bleat's flutter is a fast tremolo
    const hz = f0 * (1 + 0.08 * Math.sin(Math.PI * Math.min(1, t / dur)) - 0.06 * (t / dur));
    ph += (2 * Math.PI * hz) / SR;
    let v = 0;
    for (let k = 1; k <= 10; k++) v += Math.sin(k * ph) / k;
    const trem = 0.55 + 0.45 * Math.sin(2 * Math.PI * (8 + (seed % 3)) * t);
    out[i] = v * trem * adEnv(t, 0.04, dur * 0.5) * Math.min(1, (dur - t) / 0.12);
  }
  const nasal = out.slice();
  bandpass(out, 1000 * Math.sqrt(1 / size), 1.4);
  bandpass(nasal, 2400, 2);
  return scale(mix(out, scale(nasal, 0.6)), 0.5);
}

/** Sleigh bells on the long sled, jingling along for `dur` seconds. */
export function jingle(seed: number, dur = 2): Float32Array {
  const n = Math.ceil((dur + 0.4) * SR);
  const out = new Float32Array(n);
  const rnd = noiseGen(seed);
  for (let t = 0, k = 0; t < dur; t += 0.11 + 0.05 * Math.abs(rnd()), k++) {
    const hit = sleigh(seed + k, 0.6 + 0.4 * Math.abs(rnd()));
    const o = Math.round(t * SR);
    const g = Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 0.5);
    for (let i = 0; i < hit.length && o + i < n; i++) out[o + i] += hit[i] * g;
  }
  return out;
}

/** Landing in hay: a dry, scratchy rustle with a soft thump. */
export function rustle(seed: number, dur = 0.7): Float32Array {
  const rnd = noiseGen(seed);
  const straw = noiseBurst(seed, dur, (t) => adEnv(t, 0.01, dur * 0.35), (x) => {
    for (let i = 0; i < x.length; i++) x[i] *= Math.abs(rnd()) > 0.8 ? 2.2 : 0.4;
    bandpass(x, 3400, 0.8);
  });
  return mix(scale(straw, 0.9), scale(pomf(seed + 1, 1.2), 0.5));
}

export function makeSfx(name: Sfx, seed: number, opts: { dur?: number; size?: number } = {}): Float32Array {
  switch (name) {
    case 'crunch': return crunch(seed, opts.size ?? 1);
    case 'hoof': return hoof(seed);
    case 'pomf': return pomf(seed, opts.size ?? 1);
    case 'bell': return bell(seed);
    case 'swish': return swish(seed, opts.dur ?? 1);
    case 'whoosh': return whoosh(seed, opts.dur ?? 0.6);
    case 'chime': return chime(seed);
    case 'sparkle': return sparkle(seed, opts.dur ?? 0.8);
    case 'clink': return clink(seed);
    case 'pop': return pop(seed);
    case 'boing': return boing(seed);
    case 'pling': return pling(seed);
    case 'snort': return snort(seed);
    case 'sniff': return sniff(seed);
    case 'bite': return bite(seed);
    case 'clap': return clap(seed);
    case 'slap': return slap(seed);
    case 'roll': return roll(seed, opts.dur ?? 1.5);
    case 'wobble': return wobble(seed, opts.dur ?? 1.6);
    case 'scoop': return scoop(seed);
    case 'creak': return creak(seed, opts.dur ?? 0.5);
    case 'shimmer': return shimmer(seed, opts.dur ?? 1.5);
    case 'snore': return snore(seed);
    case 'bleat': return bleat(seed, opts.size ?? 1);
    case 'bleatSmall': return bleat(seed, 0.55);
    case 'jingle': return jingle(seed, opts.dur ?? 2.5);
    case 'rustle': return rustle(seed, opts.dur ?? 0.7);
  }
}

/** Background sound for each place: very soft and slowly changing. */
export function ambience(place: string, seconds: number, seed = 5): Float32Array {
  const n = Math.ceil(seconds * SR);
  const wind = noiseBurst(seed, seconds, (t) => 0.5 + 0.35 * Math.sin(t * 0.37) + 0.15 * Math.sin(t * 0.13 + 1), (x) => {
    lowpass(x, 500);
    lowpass(x, 500);
  });
  // indoors the wind is only a faint murmur outside the windows
  const indoors = /^(systrarnas-rum|koket|familjerummet|stjarntornet|istornet|tronsalen|stora-salen|matsalen|entrehallen|biblioteket|stallet|bageriet|vardshuset|lekrummet|kapprummet|arbetsrummet|portrattgalleriet|skafferiet|vinden|hemliga-trappan|foraldrarnas-rum|gastrummet|langa-korridoren|trapphallen|balsalen|badrummet|pysselrummet|musikrummet|sagorummet|kladkammaren|syrummet|gamla-forradet|matkallaren|vedboden|kallargangen|saftkallaren|iskallaren|potatiskallaren|julforradet|sommarforradet|skidforradet|brunnskammaren|hemliga-gangen|verkstaden|klocktornet|leksaksboden|godisbutiken|smedjan|havsgrottan)/.test(place);
  let out = scale(wind, place === 'hill' || /^(issjon|frusna-forsen|norrskensfjallet|fjallpasset|isvidderna)/.test(place) ? 0.9 : indoors ? 0.12 : 0.55);
  if (place === 'stream') {
    // a trickling stream: band-passed noise with gentle random gurgles
    const water = noiseBurst(seed + 1, seconds, (t) => 0.6 + 0.4 * Math.abs(Math.sin(t * 3.1) * Math.sin(t * 1.7)), (x) => bandpass(x, 1100, 0.6));
    out = mix(out, scale(water, 0.55));
    const rnd = noiseGen(seed + 2);
    for (let k = 0; k < seconds * 2.5; k++) {
      const t = Math.abs(rnd()) * seconds;
      const drop = partials(900 + Math.abs(rnd()) * 900, 0.12, [[1, 1, 0.025]], 0.001, k);
      const o = Math.round(t * SR);
      for (let i = 0; i < drop.length && o + i < n; i++) out[o + i] += drop[i] * 0.06;
    }
  }
  if (place === 'cabin-night' || /^(familjerummet|koket|stora-salen|matsalen|bageriet|vardshuset|smedjan|sagorummet|foraldrarnas-rum|arbetsrummet)/.test(place)) {
    // a warm crackle from the fire inside
    const rnd = noiseGen(seed + 3);
    for (let k = 0; k < seconds * 5; k++) {
      const t = Math.abs(rnd()) * seconds;
      const c = noiseBurst(seed + k, 0.03, (tt) => adEnv(tt, 0.0005, 0.006), (x) => bandpass(x, 2500, 1));
      const o = Math.round(t * SR);
      for (let i = 0; i < c.length && o + i < n; i++) out[o + i] += c[i] * 0.2;
    }
  }
  if (/^(slottet|borggarden|stortorget|hamnen|bageriet|stavkyrkan|slottsbacken|vardshuset|porten|utsikten|klocktornet|fisktorget|packhusen|fyren|skolan|leksaksboden|godisbutiken|smedjan|parken|batvarvet|balkongen)/.test(place)) {
    // the town's clock tower chiming far away now and then: the capital's sound (docs/world-design.md §4)
    for (let t = 4; t < seconds; t += 18) {
      [349.23, 440, 523.25].forEach((hz, k) => {
        const bell = partials(hz, 2.4, [[1, 1, 1.1], [2.76, 0.35, 0.45], [5.4, 0.15, 0.2]], 0.004, k);
        const o = Math.round((t + k * 0.7) * SR);
        for (let i = 0; i < bell.length && o + i < n; i++) out[o + i] += bell[i] * 0.03;
      });
    }
  }
  if (/^(hamnen|fisktorget|packhusen|fyren|batvarvet|slottsbryggan|klipptrappan|fiskelaget|fyrudden|salskaren|sandviken|solon|angoarna)/.test(place)) {
    // water lapping at the quay, and a gull now and then
    const lap = noiseBurst(seed + 7, seconds, (t) => 0.5 + 0.5 * Math.abs(Math.sin(t * 0.9)), (x) => bandpass(x, 500, 0.7));
    out = mix(out, scale(lap, 0.35));
    const rnd = noiseGen(seed + 8);
    for (let t = 3 + Math.abs(rnd()) * 3; t < seconds; t += 7 + Math.abs(rnd()) * 6) {
      for (let k = 0; k < 2; k++) {
        const call = partials(1500 + Math.abs(rnd()) * 300, 0.32, [[1, 1, 0.12], [2, 0.4, 0.08]], 0.02, k);
        const o = Math.round((t + k * 0.38) * SR);
        for (let i = 0; i < call.length && o + i < n; i++) out[o + i] += call[i] * 0.03 * (1 - i / call.length);
      }
    }
  }
  if (/^(istornet|frusna-forsen|iskallaren|havsgrottan|isvidderna)/.test(place)) {
    // icicles chiming softly now and then, high and glassy (at the falls: the organ of icicles)
    const rnd = noiseGen(seed + 6);
    for (let t = 1.5; t < seconds; t += 4 + Math.abs(rnd()) * 5) {
      const hz = [1396.9, 1760, 2093][Math.floor(Math.abs(rnd()) * 3) % 3];
      const ding = partials(hz, 1.6, [[1, 1, 0.6], [2.76, 0.3, 0.25]], 0.002, Math.round(t));
      const o = Math.round(t * SR);
      for (let i = 0; i < ding.length && o + i < n; i++) out[o + i] += ding[i] * 0.025;
    }
  }
  if (place.startsWith('stavkyrkan')) {
    // the church's own bell in the bell tower beside it: one deep, slow stroke now and then
    for (let t = 9; t < seconds; t += 24) {
      for (let k = 0; k < 3; k++) {
        const bell = partials(196, 3.2, [[1, 1, 1.6], [2.0, 0.5, 0.9], [2.76, 0.3, 0.5], [5.4, 0.1, 0.2]], 0.004, k);
        const o = Math.round((t + k * 2.2) * SR);
        for (let i = 0; i < bell.length && o + i < n; i++) out[o + i] += bell[i] * 0.045;
      }
    }
  }
  if (place.startsWith('storgarden') || place.startsWith('faboden')) {
    // the farm: a cowbell clonking now and then, and the hens clucking
    const rnd = noiseGen(seed + 11);
    for (let t = 2 + Math.abs(rnd()) * 2; t < seconds; t += 5 + Math.abs(rnd()) * 5) {
      for (let k = 0; k < 2; k++) {
        const bell = partials(620 + Math.abs(rnd()) * 40, 0.5, [[1, 1, 0.3], [2.4, 0.5, 0.15], [3.9, 0.25, 0.08]], 0.002, k);
        const o = Math.round((t + k * 0.32) * SR);
        for (let i = 0; i < bell.length && o + i < n; i++) out[o + i] += bell[i] * 0.03;
      }
    }
    for (let t = 1 + Math.abs(rnd()) * 3; t < seconds; t += 4 + Math.abs(rnd()) * 4) {
      for (let k = 0; k < 3; k++) {
        const cluck = noiseBurst(seed + Math.round(t * 10) + k, 0.07, (tt) => adEnv(tt, 0.005, 0.04), (x) => bandpass(x, 900, 1.2));
        const o = Math.round((t + k * 0.16) * SR);
        for (let i = 0; i < cluck.length && o + i < n; i++) out[o + i] += cluck[i] * 0.3;
      }
    }
  }
  if (place.startsWith('stallet')) {
    // a horse snorting softly in its stall now and then
    const rnd = noiseGen(seed + 10);
    for (let t = 3 + Math.abs(rnd()) * 3; t < seconds; t += 8 + Math.abs(rnd()) * 7) {
      const snort = noiseBurst(seed + Math.round(t), 0.5, (tt) => adEnv(tt, 0.02, 0.35), (x) => {
        lowpass(x, 700);
        lowpass(x, 700);
      });
      const o = Math.round(t * SR);
      for (let i = 0; i < snort.length && o + i < n; i++) out[o + i] += snort[i] * 0.25;
    }
  }
  if (place.startsWith('issjon') || place.startsWith('storsjon')) {
    // the lake ice creaking now and then, deep and soft
    const rnd = noiseGen(seed + 9);
    for (let t = 2 + Math.abs(rnd()) * 4; t < seconds; t += 6 + Math.abs(rnd()) * 7) {
      const creak = partials(90 + Math.abs(rnd()) * 60, 1.2, [[1, 1, 0.5], [2.3, 0.5, 0.3], [3.7, 0.25, 0.2]], 0.08, Math.round(t));
      const o = Math.round(t * SR);
      for (let i = 0; i < creak.length && o + i < n; i++) out[o + i] += creak[i] * 0.05;
    }
  }
  if (place === 'forest' || place === 'big-spruce' || place === 'slottstradgarden' || /^(harangen|kokstradgarden|parken|urskogen|tradlandet|blomsterslatten|midsommarangen|vaderkvarnen|alvby)/.test(place)) {
    // a small winter bird now and then: "tsi-tsi"
    const rnd = noiseGen(seed + 4);
    for (let t = 2 + Math.abs(rnd()) * 3; t < seconds; t += 5 + Math.abs(rnd()) * 6) {
      for (let k = 0; k < 2; k++) {
        const chirp = partials(6200 + Math.abs(rnd()) * 800, 0.09, [[1, 1, 0.025]], 0.003, k);
        const o = Math.round((t + k * 0.13) * SR);
        for (let i = 0; i < chirp.length && o + i < n; i++) out[o + i] += chirp[i] * 0.05;
      }
    }
  }
  return out;
}

export const SLEIGH = sleigh;
