// Script + audio lengths -> timeline. No hand-placed frame numbers anywhere:
// every start frame is derived from line durations, pauses, action lengths and
// walking distances.
import { BACKGROUNDS, stageWidth } from '../backgrounds';
import { CHARACTERS } from '../characters';
import type { Shot } from '../render/shots';
import type { Cue } from '../audio/cues';
import type { Sfx } from '../audio/sfx-names';
import { PERSISTS, SPELL_DURATION, SPELL_POSE, type FxEvent } from '../fx';
import { mouthTrack } from '../lipsync';
import { ACTION_DURATION, gaitSpeed, resolveGait, type Action, type Gait } from '../motion';
import type { Expression, LipShape } from '../rig/types';
import { NARRATOR, type Script } from '../script/schema';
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
  scenes: {
    from: number;
    durationInFrames: number;
    background: string;
    /** depth: 0 = front … 1 = back; on: starts on a surface of the place (a bed). */
    cast: { character: string; x: number; depth?: number; on?: string }[];
    /** How this scene begins. */
    transition: 'snowflake' | 'fade' | 'cut';
  }[];
  /** Camera shots asked for by the script (otherwise the camera frames everyone automatically). */
  cameras: { from: number; shot: Shot; on: string[] }[];
  /** Music changes asked for by the script (otherwise chosen per place). */
  music: { from: number; cue: Cue }[];
  /** Sound effects asked for by the script (most effects are added automatically). */
  sfx: { from: number; sound: Sfx; character?: string; volume: number }[];
  /** Mixed music + effects + place sound (path in the public dir), added by the episode tool. */
  soundtrack?: string;
  /** Props per scene, with their changes over time. */
  props: { id: string; prop: string; scene: number; events: PropState[] }[];
  audio: { src: string; from: number; durationInFrames: number; character: string; text: string; volume?: number }[];
  /** Mouth track and stressed-word accents (frames into the line). */
  speech: { character: string; from: number; mouth: LipShape[]; accents: number[] }[];
  /** hold: stays in its pose until the scene ends (durationInFrames then reaches the scene's end). */
  actions: { character: string; action: Action; from: number; durationInFrames: number; dir: number; hold?: boolean }[];
  /** z0/z1: depth from/to (0 = front, 1 = back; missing = 0). */
  moves: { character: string; from: number; durationInFrames: number; x0: number; x1: number; z0?: number; z1?: number; gait: Gait; on?: string; pose?: MovePose }[];
  /** Magic effects (Elsa's spells). */
  fx: FxEvent[];
  /** Characters appearing (hidden cast members brought to life). */
  presence: { character: string; from: number; visible: boolean; style: 'magic' | 'cut' }[];
  faces: { character: string; from: number; dir: number }[];
  parts: { character: string; from: number; part: string; visible: boolean }[];
  expressions: { character: string; from: number; expression: Expression }[];
}

/** Riding styles for a move. */
export type MovePose = 'armsUp' | 'backwards' | 'onBack';

export interface PropState {
  from: number;
  x: number;
  /** Depth (0 = front, 1 = back). */
  z?: number;
  /** Height above the ground (fraction of stage height). */
  y: number;
  scale: number;
  rot: number;
  layer: 'back' | 'front';
  visible: boolean;
  attach?: { character: string; part: string; at: [number, number]; rot?: number };
  /** Ride along on the ground with a character (a sled under its riders): x = their x + dx, tilted with the slope. */
  follow?: { character: string; dx: number; tilt: boolean };
  /** Frames to glide from the previous state. */
  tween: number;
}

export const OFF_LEFT = -0.25;
/** Walking from the front to the back of a place is about as far as this much of the screen width. */
export const DEPTH_DISTANCE = 0.4;
/** Off-stage right depends on how wide the place is. */
export const offRight = (width: number) => width + 0.25;

/** Frames (into a line) where a stressed word starts: longer words and exclamations, at least 0.35 s apart. */
export function accentsFor(timings: CharTiming[], fps: number): number[] {
  const out: number[] = [];
  let i = 0;
  let last = -1;
  while (i < timings.length) {
    while (i < timings.length && !/\p{L}/u.test(timings[i].char)) i++;
    const start = i;
    while (i < timings.length && /\p{L}/u.test(timings[i].char)) i++;
    if (start >= timings.length) break;
    const len = i - start;
    const shout = /[!?]/.test(timings[i]?.char ?? '');
    const t = timings[start].start;
    if ((len >= 4 || shout) && t - last >= 0.35) {
      out.push(Math.round(t * fps));
      last = t;
    }
  }
  return out;
}

/** Half-width of each body type on the ground, in frame units (Sven's long body needs more room). */
const FOOTPRINT = { human: 100, snowman: 80, reindeer: 185, critter: 90 } as const;
const STAGE = 1.6; // keep in sync with render/motion-cache STAGE_SCALE

/** Comfortable "standing next to" distance (stage fraction) for two characters. */
export function defaultGap(a: string, b: string, width: number, height: number): number {
  const px = (id: string) => {
    const r = CHARACTERS[id];
    return FOOTPRINT[r.motion.kind] * r.sceneScale * STAGE * (height / 1080);
  };
  return (px(a) + px(b)) / width + 0.01;
}

/** Volume of each voice in a chorus line, so the sum stays clear of clipping. */
export const CHORUS_VOLUME = 0.5;

/**
 * `audioFor(sceneIndex, beatIndex, speaker)` returns the synthesized audio of a line beat
 * (for chorus lines it is asked once per speaker).
 */
export function buildTimeline(script: Script, audioFor: (scene: number, beat: number, speaker: string) => LineAudio): Timeline {
  const { fps, width, height, gapAfterLine, leadIn, tail, sceneGap } = script.settings;
  const sec = (s: number) => Math.round(s * fps);
  const tl: Timeline = {
    title: script.title, fps, width, height, durationInFrames: 0,
    scenes: [], audio: [], speech: [], actions: [], moves: [], faces: [], parts: [], expressions: [], fx: [], presence: [], cameras: [], props: [], music: [], sfx: [],
  };
  let cursor = sec(leadIn);
  const fxByScene: FxEvent[][] = [];
  script.scenes.forEach((scene, si) => {
    if (si > 0) cursor += sec(sceneGap);
    const sceneFrom = si === 0 ? 0 : cursor;
    // where everyone stands (updated by moves, used to aim gestures and resolve "next to")
    const pos = new Map(scene.cast.map((c) => [c.character, c.x]));
    const depth = new Map(scene.cast.map((c) => [c.character, c.depth ?? 0]));
    for (const c of scene.cast) tl.expressions.push({ character: c.character, from: sceneFrom, expression: c.expression });
    for (const c of scene.cast) tl.presence.push({ character: c.character, from: sceneFrom, visible: !c.hidden, style: 'cut' });
    const sceneFx: FxEvent[] = [];
    const stageW = stageWidth(BACKGROUNDS[scene.background]);
    const propState = new Map<string, { prop: string; cur: PropState; events: PropState[] }>();
    const dirTo = (self: string, toward?: string): number => {
      const x = pos.get(self) ?? 0.5;
      if (toward === 'left') return -1;
      if (toward === 'right') return 1;
      if (toward && pos.has(toward)) return Math.sign(pos.get(toward)! - x) || 1;
      // default: the nearest other character on stage
      let best = 0;
      let bd = Infinity;
      for (const [id, ox] of pos) {
        if (id === self || ox < 0 || ox > 1) continue;
        const d = Math.abs(ox - x);
        if (d < bd) {
          bd = d;
          best = Math.sign(ox - x);
        }
      }
      return best || 1;
    };
    const addAction = (character: string, action: Action, from: number, toward?: string, seconds?: number, hold?: boolean) => {
      const d = sec(seconds ?? ACTION_DURATION[action]);
      tl.actions.push({ character, action, from, durationInFrames: d, dir: dirTo(character, toward), ...(hold ? { hold: true } : {}) });
      return d;
    };
    scene.beats.forEach((b, bi) => {
      switch (b.type) {
        case 'line': {
          const speakers = [b.character, ...(b.chorus ?? []).filter((c) => c !== b.character)];
          let longest = 0;
          for (const who of speakers) {
            const a = audioFor(si, bi, who);
            const frames = Math.ceil(a.durationSec * fps);
            longest = Math.max(longest, frames);
            if (who !== NARRATOR) {
              if (b.expression) tl.expressions.push({ character: who, from: cursor, expression: b.expression });
              if (b.action) addAction(who, b.action, cursor, b.toward);
              tl.speech.push({ character: who, from: cursor, mouth: mouthTrack(a.timings, fps, frames), accents: accentsFor(a.timings, fps) });
            }
            tl.audio.push({
              src: a.audio, from: cursor, durationInFrames: frames, character: who, text: b.text,
              ...(speakers.length > 1 ? { volume: CHORUS_VOLUME } : {}),
            });
          }
          cursor += longest + sec(b.pauseAfter ?? gapAfterLine);
          break;
        }
        case 'action': {
          if (b.expression) tl.expressions.push({ character: b.character, from: cursor, expression: b.expression });
          const d = addAction(b.character, b.action, cursor, b.toward, b.seconds, b.hold);
          if (b.wait && !b.hold) cursor += d;
          break;
        }
        case 'move': {
          const rig = CHARACTERS[b.character];
          const x0 = pos.get(b.character) ?? 0.5;
          let x1: number;
          if (typeof b.to === 'number') x1 = b.to;
          else if (b.to === 'off-left') x1 = OFF_LEFT;
          else if (b.to === 'off-right') x1 = offRight(stageW);
          else {
            const ox = pos.get(b.to.character) ?? 0.5;
            const side = b.to.side === 'left' ? -1 : b.to.side === 'right' ? 1 : Math.sign(x0 - ox) || -1;
            x1 = ox + side * (b.to.gap ?? defaultGap(b.character, b.to.character, width, height));
          }
          const z0 = depth.get(b.character) ?? 0;
          const z1 = b.depth ?? (typeof b.to === 'object' ? (depth.get(b.to.character) ?? z0) : z0);
          const gait = resolveGait(rig, b.gait);
          const dist = Math.hypot(x1 - x0, (z1 - z0) * DEPTH_DISTANCE);
          const d = b.seconds !== undefined ? sec(b.seconds) : Math.max(sec(0.5), sec(dist / gaitSpeed(rig, gait, b.gait)));
          tl.moves.push({
            character: b.character, from: cursor, durationInFrames: d, x0, x1, gait, on: b.on,
            ...(z0 || z1 ? { z0, z1 } : {}), ...(b.pose ? { pose: b.pose } : {}),
          });
          pos.set(b.character, x1);
          depth.set(b.character, z1);
          if (b.wait) cursor += d;
          break;
        }
        case 'face':
          tl.faces.push({ character: b.character, from: cursor, dir: b.toward === 'front' ? 0 : dirTo(b.character, b.toward) });
          break;
        case 'expression':
          tl.expressions.push({ character: b.character, from: cursor, expression: b.expression });
          break;
        case 'part':
          // before anything has happened in the scene, the part is like that from its first frame
          tl.parts.push({ character: b.character, from: cursor <= sceneFrom + sec(leadIn) ? sceneFrom : cursor, part: b.part, visible: b.visible });
          break;
        case 'pause':
          cursor += sec(b.seconds);
          break;
        case 'music':
          tl.music.push({ from: cursor, cue: b.cue });
          break;
        case 'sfx':
          tl.sfx.push({ from: cursor, sound: b.sound, character: b.character, volume: b.volume ?? 1 });
          break;
        case 'camera':
          tl.cameras.push({ from: cursor, shot: b.shot, on: b.on === undefined ? [] : Array.isArray(b.on) ? b.on : [b.on] });
          break;
        case 'prop': {
          const prev = propState.get(b.id);
          const base: PropState = prev?.cur ?? { from: cursor, x: 0.5, y: 0, scale: 1, rot: 0, layer: 'back', visible: true, tween: 0 };
          const next: PropState = {
            ...base,
            from: cursor,
            tween: sec(b.tween ?? 0),
            visible: !b.hide,
            ...(b.x !== undefined ? { x: b.x } : {}),
            ...(b.depth !== undefined ? { z: b.depth } : {}),
            ...(b.height !== undefined ? { y: b.height } : {}),
            ...(b.scale !== undefined ? { scale: b.scale } : {}),
            ...(b.rot !== undefined ? { rot: b.rot } : {}),
            ...(b.layer ? { layer: b.layer } : {}),
          };
          if (b.follow) {
            next.follow = { character: b.follow.character, dx: b.follow.dx ?? 0, tilt: b.follow.tilt ?? true };
            next.attach = undefined;
          } else if (b.x !== undefined || b.attach || b.drop) next.follow = undefined;
          if (b.attach) next.attach = { ...b.attach, at: [b.attach.at[0], b.attach.at[1]] };
          // given a place on the ground: it is put down there (no longer held)
          else if (!b.drop && (b.x !== undefined || b.height !== undefined)) next.attach = undefined;
          if (b.drop && base.attach) {
            next.x = pos.get(base.attach.character) ?? next.x;
            next.z = depth.get(base.attach.character) ?? next.z;
            next.y = 0;
            next.rot = 0;
            next.attach = undefined;
          }
          const entry = prev ?? { prop: b.prop!, cur: next, events: [] };
          entry.cur = next;
          entry.events.push(next);
          propState.set(b.id, entry);
          break;
        }
        case 'magic': {
          const x = pos.get(b.character) ?? 0.5;
          const dir = dirTo(b.character, b.toward);
          const d = sec(b.seconds ?? SPELL_DURATION[b.spell]);
          const target = b.at ?? (b.creature ? pos.get(b.creature) : undefined) ?? x + dir * 0.18;
          const fx: FxEvent = {
            id: b.id,
            kind: b.spell,
            caster: b.character,
            from: cursor,
            durationInFrames: d,
            until: Number.MAX_SAFE_INTEGER, // set at the end of the scene
            mood: b.spell === 'wobble' ? 'worried' : b.mood,
            dir,
            cx: x,
            x0: b.from ?? (b.spell === 'frostWave' ? x : x + dir * 0.08),
            x1: b.to ?? (b.spell === 'wobble' ? x + dir * 0.9 : b.spell === 'frostWave' ? x : target),
            y: b.height ?? (b.spell === 'iceSlide' ? 0.45 : b.spell === 'frostWriting' ? 0.45 : 0.35),
            text: b.text,
            creature: b.creature,
          };
          if (['nightLight', 'frostWriting', 'frostStar', 'iceStar', 'frostBreath'].includes(b.spell)) fx.x1 = target;
          sceneFx.push(fx);
          tl.fx.push(fx);
          // the caster's pose, timed to the spell
          addAction(b.character, SPELL_POSE[b.spell], cursor, b.toward, Math.max(1, (d / fps) * 0.85));
          if (b.spell === 'snowCreature' && b.creature)
            tl.presence.push({ character: b.creature, from: cursor + Math.round(d * 0.72), visible: true, style: 'magic' });
          if (b.wait) cursor += d;
          break;
        }
      }
    });
    // let the last action/move finish before the scene ends
    const ends = [...tl.actions.filter((a) => !a.hold), ...tl.moves, ...sceneFx].filter((a) => a.from >= sceneFrom).map((a) => a.from + a.durationInFrames);
    cursor = Math.max(cursor, ...ends);
    fxByScene.push(sceneFx);
    for (const [id, e] of propState) tl.props.push({ id, prop: e.prop, scene: si, events: e.events });
    tl.scenes.push({ from: sceneFrom, durationInFrames: 0, background: scene.background, cast: scene.cast.map((c) => ({ character: c.character, x: c.x, ...(c.depth ? { depth: c.depth } : {}), ...(c.on ? { on: c.on } : {}) })), transition: scene.transition });
  });
  tl.durationInFrames = cursor + sec(tail);
  tl.expressions.sort((a, b) => a.from - b.from);
  tl.scenes.forEach((s, i) => {
    const next = tl.scenes[i + 1]?.from ?? tl.durationInFrames;
    s.durationInFrames = next - s.from;
    // held actions last until the scene ends
    for (const a of tl.actions) if (a.hold && a.from >= s.from && a.from < next) a.durationInFrames = Math.max(1, next - a.from);
    // persistent magic (bridge, slide, night light…) stays until the scene really ends
    for (const f of fxByScene[i] ?? []) f.until = PERSISTS[f.kind] ? s.from + s.durationInFrames - 1 : f.from + f.durationInFrames + sec(2);
  });
  return tl;
}
