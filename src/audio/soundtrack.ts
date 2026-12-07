// Timeline -> one stereo soundtrack (music + effects + place sound), mixed under the voices.
// Effects are derived automatically from what happens: footsteps from walking, sounds for
// actions and magic, swooshes for transitions. Music dips under dialogue. Deterministic.
import { BACKGROUNDS } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { ACTION_DURATION } from '../motion';
import { cameraTrack } from '../render/camera';
import { motionTracks } from '../render/motion-cache';
import type { Timeline } from '../timeline/build';
import type { Cue } from './cues';
import { cue as renderCue, themeJingle } from './music';
import { ambience, makeSfx, type Sfx } from './sfx';
import { SR, Stereo, reverb } from './synth/core';

const GAIN = { music: 0.42, ambience: 0.2, sfx: 0.55 };
const CUE_GAIN: Record<Exclude<Cue, 'none'>, number> = { theme: 1.0, morning: 0.85, mystery: 0.95, magic: 0.8, lullaby: 0.7, birthday: 0.42, waltz: 0.6 }; // the two episode 3 cues are denser, so lower

export function buildSoundtrack(tl: Timeline): Stereo {
  const fps = tl.fps;
  const seconds = tl.durationInFrames / fps + 1;
  const music = Stereo.seconds(seconds);
  const amb = Stereo.seconds(seconds);
  const dry = Stereo.seconds(seconds);
  const wet = Stereo.seconds(seconds);
  const tracks = motionTracks(tl);
  const cams = cameraTrack(tl);
  const T = (frame: number) => frame / fps;

  /** Pan from where a character stands relative to the camera (−0.8 … 0.8). */
  const panOf = (id: string | undefined, frame: number) => {
    if (!id) return 0;
    const x = tracks.get(id)?.x[Math.min(frame, tl.durationInFrames - 1)];
    const c = cams[Math.min(frame, cams.length - 1)];
    if (x === undefined || Number.isNaN(x) || !c) return 0;
    const sx = ((x * tl.width - c.cx) * c.zoom) / (tl.width / 2);
    return Math.max(-0.8, Math.min(0.8, sx * 0.7));
  };
  const add = (name: Sfx, frame: number, gain: number, id?: string, opts: { dur?: number; size?: number } = {}, send = 0, seed = frame) => {
    const sig = makeSfx(name, seed * 7 + name.length, opts);
    const pan = panOf(id, frame);
    dry.addMono(sig, T(frame), gain, pan);
    if (send) wet.addMono(sig, T(frame), gain * send, pan);
  };

  // ---- music: the script's cues, or one chosen per place
  const segments: { from: number; cue: Cue }[] = tl.music.length
    ? tl.music
    : tl.scenes.map((s) => ({ from: s.from, cue: (s.background === 'title-night' ? 'theme' : /night/.test(s.background) ? 'lullaby' : /^istornet/.test(s.background) ? 'magic' : 'morning') as Cue }));
  segments.forEach((seg, i) => {
    if (seg.cue === 'none') return;
    const end = segments[i + 1]?.from ?? tl.durationInFrames;
    if (i > 0 && segments[i - 1].cue === seg.cue) return; // same cue keeps playing
    let to = end;
    for (let j = i + 1; j < segments.length && segments[j].cue === seg.cue; j++) to = segments[j + 1]?.from ?? tl.durationInFrames;
    const len = T(to - seg.from) + 1.2;
    const buf = seg.cue === 'theme' ? themeJingle() : renderCue(seg.cue, len, i + 1);
    // fade in/out so cues hand over softly
    const fadeIn = seg.cue === 'theme' ? 0.01 : 0.8;
    for (let k = 0; k < buf.length; k++) {
      const t = k / SR;
      const g = Math.min(1, t / fadeIn) * Math.min(1, Math.max(0, (len - t) / 1.2));
      buf.l[k] *= g;
      buf.r[k] *= g;
    }
    music.addStereo(buf, T(seg.from), CUE_GAIN[seg.cue]);
  });

  // ---- place sound (wind, the stream, the fire)
  for (const s of tl.scenes) {
    if (s.background === 'title-night') continue;
    const len = T(s.durationInFrames) + 0.6;
    const sig = ambience(s.background, len, s.from + 3);
    for (let k = 0; k < sig.length; k++) sig[k] *= Math.min(1, k / SR / 0.5) * Math.min(1, (len - k / SR) / 0.6);
    amb.addMono(sig, T(s.from), 1, 0);
  }

  // ---- footsteps from walking (every gait sounds like the body doing it)
  for (const m of tl.moves) {
    const rig = CHARACTERS[m.character];
    const kind = rig.motion.kind;
    const dur = T(m.durationInFrames);
    if (m.gait === 'slide') {
      add('swish', m.from, 0.5, m.character, { dur });
      continue;
    }
    if (m.gait === 'skate') {
      // a long swish of the blades for every push
      for (let t = 0; t < dur - 0.3; t += 1 / 0.9) add('swish', m.from + Math.round(t * fps), 0.35, m.character, { dur: Math.min(1.1, dur - t) });
      continue;
    }
    const rate = rig.motion.style.stepRate * (m.gait === 'run' ? 1.5 : m.gait === 'tiptoe' ? 0.8 : m.gait === 'gallop' ? 1.4 : 1);
    const vol = m.gait === 'run' || m.gait === 'gallop' ? 0.45 : m.gait === 'tiptoe' ? 0.12 : 0.3;
    for (let k = 1, t = 1 / rate; t < dur - 0.05; k++, t += 1 / rate) {
      const f = m.from + Math.round(t * fps);
      if (kind === 'reindeer') {
        add('hoof', f, vol, m.character, {}, 0, f + k);
        if (k % 2 === 0) add('bell', f, 0.25, m.character, {}, 0.3, f + k);
      } else if (kind === 'snowman' || kind === 'critter') add('pomf', f, vol * 0.6, m.character, { size: kind === 'critter' ? 0.5 : 0.8 }, 0, f + k);
      else add('crunch', f, vol, m.character, { size: rig.sceneScale > 0.9 ? 1.2 : 1 }, 0, f + k);
    }
  }

  // ---- actions
  for (const a of tl.actions) {
    const rig = CHARACTERS[a.character];
    const kind = rig.motion.kind;
    const dur = T(a.durationInFrames);
    const at = (u: number) => a.from + Math.round(u * dur * fps);
    const id = a.character;
    switch (a.action) {
      case 'jump':
        add('whoosh', a.from, 0.25, id, { dur: 0.35 });
        add('pomf', at(0.67), 0.45, id);
        break;
      case 'surprised':
        add('pling', a.from, 0.35, id, {}, 0.3);
        break;
      case 'clap':
        for (let t = 0.05; t < dur - 0.1; t += 1 / 3) add('clap', a.from + Math.round(t * fps), 0.4, id);
        break;
      case 'highFive':
        add('slap', at(0.55), 0.6, id);
        break;
      case 'munch':
        for (let t = 0.3; t < dur - 0.2; t += 0.25) add('bite', a.from + Math.round(t * fps), 0.55, id);
        break;
      case 'sniff':
        for (let t = 0.05; t < Math.min(dur, 1); t += 0.25) add('sniff', a.from + Math.round(t * fps), 0.35, id);
        break;
      case 'sneeze':
        if (kind === 'snowman') {
          add('pop', at(0.5), 0.5, id);
          add('boing', at(0.76), 0.45, id);
        }
        break;
      case 'headOff':
        add('pop', at(0.18), 0.5, id);
        add('roll', at(0.35), 0.35, id, { dur: dur * 0.3 });
        add('pomf', at(0.9), 0.4, id);
        break;
      case 'fallLaugh':
      case 'sitDown':
        // the bump comes when the sit lands (quickly, in a long sit)
        add('pomf', a.from + Math.round(Math.min(0.18 * dur, 0.3) * fps), 0.6, id, { size: 1.3 });
        break;
      case 'dig':
        for (let t = 0.1; t < dur - 0.15; t += 1 / 3) add('scoop', a.from + Math.round(t * fps), 0.4, id);
        break;
      case 'prance':
        for (let t = 0.1; t < dur - 0.1; t += 0.2) add(kind === 'reindeer' ? 'hoof' : 'pomf', a.from + Math.round(t * fps), 0.25, id, { size: 0.6 });
        if (kind === 'reindeer') add('bell', a.from, 0.35, id, {}, 0.3);
        break;
      case 'nod':
      case 'shakeHead':
        if (kind === 'reindeer') add('bell', at(0.2), 0.3, id, {}, 0.3);
        break;
    }
    void ACTION_DURATION;
  }

  // ---- Elsa's magic
  for (const e of tl.fx) {
    const dur = T(e.durationInFrames);
    const at = (u: number) => e.from + Math.round(u * dur * fps);
    const id = e.caster;
    const send = 0.6;
    if (e.mood === 'calm' && e.kind !== 'snowflakes') add('whoosh', e.from, 0.18, id, { dur: 1.2 }, send);
    switch (e.kind) {
      case 'snowflakes':
        add('chime', e.from, 0.4, id, {}, send);
        // the burst high in the air (FOUNTAIN.burst in fx/render.ts), then the flakes twinkling down
        add('sparkle', e.from + Math.round(1.0 * fps), 0.55, id, { dur: 2.2 }, send);
        break;
      case 'frostWave':
        add('chime', e.from, 0.35, id, {}, send);
        add('whoosh', at(0.15), 0.35, id, { dur: 1.4 }, send);
        add('shimmer', at(0.2), 0.4, id, { dur: dur * 0.8 }, send);
        break;
      case 'iceBridge': {
        add('chime', e.from, 0.4, id, {}, send);
        add('creak', at(0.1), 0.3, id, { dur: 0.6 }, send);
        const k = tl.height / 1080;
        const N = Math.max(5, Math.round((Math.abs(e.x1 - e.x0) * tl.width) / (64 * k)));
        for (let i = 0; i < N; i++) add('clink', e.from + Math.round((i / N) * dur * 0.8 * fps), 0.3, id, {}, send, e.from + i);
        break;
      }
      case 'iceSlide':
        add('chime', e.from, 0.4, id, {}, send);
        add('shimmer', at(0.1), 0.4, id, { dur: dur * 0.8 }, send);
        add('creak', at(0.4), 0.3, id, { dur: 0.8 }, send);
        break;
      case 'snowCreature':
        add('chime', e.from, 0.35, id, {}, send);
        add('shimmer', at(0.1), 0.4, id, { dur: dur * 0.6 }, send);
        add('pop', at(0.72), 0.45, e.creature ?? id, {}, 0.3);
        add('pling', at(0.74), 0.35, e.creature ?? id, {}, send);
        break;
      case 'nightLight':
        add('chime', e.from, 0.35, id, {}, send);
        add('shimmer', at(0.2), 0.35, id, { dur: dur * 0.8 }, send);
        break;
      case 'frostWriting':
        add('chime', e.from, 0.3, id, {}, send);
        add('shimmer', e.from, 0.35, id, { dur: dur * 0.85 }, send);
        break;
      case 'wobble':
        add('wobble', e.from, 0.45, id, { dur: dur * 0.42 });
        add('boing', at(0.42), 0.45, id);
        add('roll', at(0.55), 0.6, id, { dur: dur * 0.45 });
        add('pomf', at(1), 0.75, id, { size: 1.6 }); // PUFF! into the snowdrift
        break;
    }
  }

  // ---- scene transitions: a soft magical swoosh
  for (let i = 1; i < tl.scenes.length; i++) {
    const s = tl.scenes[i];
    if (s.transition === 'cut') continue;
    const f = s.from - Math.round(0.45 * fps);
    add('whoosh', f, 0.3, undefined, { dur: 0.9 }, 0.5);
    add('sparkle', f + 5, 0.4, undefined, { dur: 0.6 }, 0.5);
  }

  // ---- effects the script asks for
  for (const s of tl.sfx) add(s.sound, s.from, 0.55 * s.volume, s.character, {}, 0.3);

  // ---- dip music and place sound under dialogue
  const n = music.length;
  const duck = new Float32Array(n).fill(1);
  const ramp = Math.round(0.15 * SR);
  for (const a of tl.audio) {
    const s0 = Math.round(T(a.from) * SR);
    const s1 = Math.round(T(a.from + a.durationInFrames) * SR);
    for (let k = Math.max(0, s0 - ramp); k < Math.min(n, s1 + ramp * 2); k++) {
      const into = Math.min(1, (k - (s0 - ramp)) / ramp);
      const out = Math.min(1, (s1 + ramp * 2 - k) / (ramp * 2));
      duck[k] = Math.min(duck[k], 1 - 0.65 * Math.min(into, out));
    }
  }
  music.applyGain(duck);
  const ambDuck = duck.map((g) => 0.4 + 0.6 * g);
  amb.applyGain(ambDuck);

  // ---- mix
  const out = Stereo.seconds(seconds);
  out.addStereo(music, 0, GAIN.music);
  out.addStereo(amb, 0, GAIN.ambience);
  out.addStereo(dry, 0, GAIN.sfx);
  out.addStereo(reverb(wet, 1.2, 0.35, 0.82), 0, GAIN.sfx * 0.5);
  return out;
}

/** Peak level of a buffer (for checks). */
export function peak(b: Stereo): number {
  let p = 0;
  for (let i = 0; i < b.length; i++) p = Math.max(p, Math.abs(b.l[i]), Math.abs(b.r[i]));
  return p;
}

export const backgroundsUsed = (tl: Timeline) => [...new Set(tl.scenes.map((s) => BACKGROUNDS[s.background]?.id))];
