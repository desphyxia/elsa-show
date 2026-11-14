// Script + audio lengths -> timeline. No hand-placed frame numbers anywhere:
// every start frame is derived from line durations, pauses and action lengths.
import { mouthTrack } from '../lipsync';
import { ACTION_DURATION, type Action } from '../motion';
import type { Expression, LipShape } from '../rig/types';
import type { Script } from '../script/schema';
import type { CharTiming } from '../tts/types';

export interface LineAudio {
  audio: string; // path relative to the public (cache) dir
  durationSec: number;
  timings: CharTiming[];
}

export interface Timeline {
  title: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  scenes: { from: number; durationInFrames: number; background: string; cast: { character: string; x: number }[] }[];
  audio: { src: string; from: number; durationInFrames: number; character: string; text: string }[];
  speech: { character: string; from: number; mouth: LipShape[] }[];
  actions: { character: string; action: Action; from: number; durationInFrames: number }[];
  expressions: { character: string; from: number; expression: Expression }[];
}

/** `audioFor(sceneIndex, beatIndex)` returns the synthesized audio of a line beat. */
export function buildTimeline(script: Script, audioFor: (scene: number, beat: number) => LineAudio): Timeline {
  const { fps, width, height, gapAfterLine, leadIn, tail } = script.settings;
  const sec = (s: number) => Math.round(s * fps);
  const tl: Timeline = { title: script.title, fps, width, height, durationInFrames: 0, scenes: [], audio: [], speech: [], actions: [], expressions: [] };
  let cursor = sec(leadIn);
  script.scenes.forEach((scene, si) => {
    const sceneFrom = si === 0 ? 0 : cursor;
    for (const c of scene.cast) tl.expressions.push({ character: c.character, from: sceneFrom, expression: c.expression });
    const addAction = (character: string, action: Action, from: number) => {
      const d = sec(ACTION_DURATION[action]);
      tl.actions.push({ character, action, from, durationInFrames: d });
      return d;
    };
    scene.beats.forEach((b, bi) => {
      switch (b.type) {
        case 'line': {
          const a = audioFor(si, bi);
          const frames = Math.ceil(a.durationSec * fps);
          if (b.expression) tl.expressions.push({ character: b.character, from: cursor, expression: b.expression });
          if (b.action) addAction(b.character, b.action, cursor);
          tl.audio.push({ src: a.audio, from: cursor, durationInFrames: frames, character: b.character, text: b.text });
          tl.speech.push({ character: b.character, from: cursor, mouth: mouthTrack(a.timings, fps, frames) });
          cursor += frames + sec(b.pauseAfter ?? gapAfterLine);
          break;
        }
        case 'action': {
          if (b.expression) tl.expressions.push({ character: b.character, from: cursor, expression: b.expression });
          const d = addAction(b.character, b.action, cursor);
          if (b.wait) cursor += d;
          break;
        }
        case 'expression':
          tl.expressions.push({ character: b.character, from: cursor, expression: b.expression });
          break;
        case 'pause':
          cursor += sec(b.seconds);
          break;
      }
    });
    // let the last action finish before the scene ends
    const lastActionEnd = Math.max(0, ...tl.actions.map((a) => a.from + a.durationInFrames));
    cursor = Math.max(cursor, lastActionEnd);
    tl.scenes.push({ from: sceneFrom, durationInFrames: 0, background: scene.background, cast: scene.cast.map((c) => ({ character: c.character, x: c.x })) });
  });
  tl.durationInFrames = cursor + sec(tail);
  tl.expressions.sort((a, b) => a.from - b.from);
  tl.scenes.forEach((s, i) => {
    const next = tl.scenes[i + 1]?.from ?? tl.durationInFrames;
    s.durationInFrames = next - s.from;
  });
  return tl;
}
