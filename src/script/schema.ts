// Script (manus) schema. Only characters, backgrounds, actions, gaits, parts and
// expressions that exist in the library are allowed.
import { z } from 'zod';
import { BACKGROUNDS } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { CUES } from '../audio/cues';
import { SFX } from '../audio/sfx-names';
import { SPELLS } from '../fx';
import { PROPS } from '../props';
import { SHOTS } from '../render/shots';
import { ACTIONS, GAITS } from '../motion';
import { EXPRESSIONS } from '../rig/types';

const oneOf = (values: string[], what: string) =>
  z.string().refine((v) => values.includes(v), (v) => ({ message: `Okänd ${what} "${v}". Tillåtna: ${values.join(', ')}` }));

export const NARRATOR = 'narrator';
export const CharacterId = oneOf(Object.keys(CHARACTERS), 'figur');
export const SpeakerId = oneOf([...Object.keys(CHARACTERS), NARRATOR], 'talare');
export const BackgroundId = oneOf(Object.keys(BACKGROUNDS), 'miljö');
export const ActionId = z.enum(ACTIONS);
export const GaitId = z.enum(GAITS);
export const ExpressionId = z.enum(EXPRESSIONS);
/** A direction for gestures: another character, or a side. */
export const Toward = z.union([z.enum(['left', 'right']), CharacterId]);

/** Tempo for 4-year-olds: short lines. Longer lines are an error, not a warning. */
export const MAX_LINE_CHARS = 90;
export const MAX_LINE_WORDS = 15;

const Line = z.object({
  type: z.literal('line'),
  /** A character, or "narrator" (voice-over, not on stage). */
  character: SpeakerId,
  text: z
    .string()
    .min(1)
    .max(MAX_LINE_CHARS, `Repliken är för lång (max ${MAX_LINE_CHARS} tecken). Dela upp den.`)
    .refine((t) => t.trim().split(/\s+/).length <= MAX_LINE_WORDS, `Max ${MAX_LINE_WORDS} ord per replik.`),
  /**
   * How the voice should say it, when it gets a word wrong: the same line respelt for the voice ("Sjärna" for
   * Stjärna, "ko-unge" for kounge). The script, the review page and the screenplay keep `text`.
   */
  say: z.string().min(1).max(MAX_LINE_CHARS + 20).optional(),
  /** Kristoffer talking for Sven in his silly voice. */
  voice: z.enum(['sven-voice']).optional(),
  /** Others who say the same line at the same time ("ALLA: SVEN!"). Each speaks in their own voice. */
  chorus: z.array(CharacterId).max(6).optional(),
  expression: ExpressionId.optional(),
  action: ActionId.optional(),
  toward: Toward.optional(),
  /** Which recorded take to use (0 = the first). Set when the best of several takes was picked (tools/voice-takes.ts). */
  take: z.number().int().min(0).max(30).optional(),
  /** Silence after the line, seconds (default: settings.gapAfterLine). */
  pauseAfter: z.number().min(0).max(5).optional(),
});

const Action = z.object({
  type: z.literal('action'),
  character: CharacterId,
  action: ActionId,
  expression: ExpressionId.optional(),
  /** Who/where the gesture is aimed at (point, hug, holdHand, highFive…). Default: the nearest character. */
  toward: Toward.optional(),
  /** Override the action's length (e.g. hold a thinking pose, stay seated on a sled for a whole ride, or sit up in bed through a scene until lying down again). */
  seconds: z.number().min(0.3).max(120).optional(),
  /** Wait for the action to finish before the next beat (default true). */
  wait: z.boolean().default(true),
  /**
   * Stay in the action's pose until the scene ends (e.g. sitting down to fall asleep at the end of an episode).
   * The action then doesn't make the scene longer, and `seconds` only sets how quickly it starts.
   */
  hold: z.boolean().optional(),
});

const MoveTarget = z.union([
  z.number().min(-0.5).max(3),
  z.enum(['off-left', 'off-right']),
  z.object({ character: CharacterId, side: z.enum(['left', 'right']).optional(), gap: z.number().min(0).max(0.5).optional() }),
]);

const Move = z.object({
  type: z.literal('move'),
  character: CharacterId,
  /** x position (0 = left edge, 1 = right edge), off-stage, or next to another character. */
  to: MoveTarget,
  /**
   * How far into the place: 0 = the front (the ground line), 1 = the back (by the back wall).
   * Default: where they are now, or the depth of the character they go to.
   */
  depth: z.number().min(0).max(1).optional(),
  gait: GaitId.default('walk'),
  /**
   * Walk/slide on an ice structure made by a magic beat (its `id`): the character follows its surface.
   * Or climb onto something in the place that one can stand, sit or lie on (a surface of the background, e.g. a bed).
   * A move without `on` steps down onto the floor again.
   */
  on: z.string().optional(),
  /**
   * How to ride along (fun on slides): arms in the air, backwards, or (Sven) on his back with his legs up.
   */
  pose: z.enum(['armsUp', 'backwards', 'onBack']).optional(),
  /** Take exactly this long (default: from the distance and the gait's speed). */
  seconds: z.number().min(0.3).max(20).optional(),
  wait: z.boolean().default(true),
});

const Magic = z.object({
  type: z.literal('magic'),
  /** The caster (Elsa). She makes the matching pose automatically. */
  character: CharacterId,
  spell: z.enum(SPELLS),
  /** Name it to walk on it later (iceBridge, iceSlide) with move.on. */
  id: z.string().optional(),
  /** Magic follows feelings: worried magic is wobbly and silly (never scary). */
  mood: z.enum(['calm', 'worried']).default('calm'),
  toward: Toward.optional(),
  /** Stage x where the effect starts/ends (bridge, slide, tracks for frostWave, where a snowball rolls). */
  from: z.number().min(-0.5).max(3).optional(),
  to: z.number().min(-0.5).max(3).optional(),
  /** Stage x / height (0 = top, 1 = bottom) for a night light or frost writing, and the top of a slide. */
  at: z.number().min(-0.5).max(3).optional(),
  height: z.number().min(0).max(1).optional(),
  text: z.string().max(40).optional(),
  /** snowCreature: which hidden cast member comes alive (e.g. "snowhare"). */
  creature: CharacterId.optional(),
  seconds: z.number().min(0.5).max(10).optional(),
  wait: z.boolean().default(true),
});

const Face = z.object({ type: z.literal('face'), character: CharacterId, toward: z.union([Toward, z.literal('front')]) });
const SetExpression = z.object({ type: z.literal('expression'), character: CharacterId, expression: ExpressionId });
const Pause = z.object({ type: z.literal('pause'), seconds: z.number().min(0.1).max(10) });
const PartVisibility = z.object({ type: z.literal('part'), character: CharacterId, part: z.string(), visible: z.boolean() });

const CameraBeat = z.object({
  type: z.literal('camera'),
  /** auto (frames everyone), wide, group, medium (one character), close (a face), follow (a walker). */
  shot: z.enum(SHOTS),
  on: z.union([CharacterId, z.array(CharacterId)]).optional(),
});

const PropBeat = z.object({
  type: z.literal('prop'),
  /** Your name for this prop instance, e.g. "korg" (re-use it to move/attach/hide it). */
  id: z.string(),
  /** Which prop (needed the first time an id is used). */
  prop: oneOf(Object.keys(PROPS), 'rekvisita').optional(),
  /** Stage x, height above the ground (fraction of the stage height), size and tilt. */
  x: z.number().min(-0.5).max(3).optional(),
  /** How far into the place it stands (0 = front, 1 = back), like a character's depth. */
  depth: z.number().min(0).max(1).optional(),
  height: z.number().min(-0.2).max(1).optional(),
  scale: z.number().min(0.1).max(5).optional(),
  rot: z.number().optional(),
  /** Behind (default) or in front of the characters. */
  layer: z.enum(['back', 'front']).optional(),
  /** Hold it in/at a body part, e.g. { character: "sven", part: "head", at: [214, 318] } (frame units). */
  attach: z.object({ character: CharacterId, part: z.string(), at: z.tuple([z.number(), z.number()]), rot: z.number().optional() }).optional(),
  /** Ride along on the ground with a character, e.g. a sled under its riders: x = their x + dx; tilts with a slope (default). */
  follow: z.object({ character: CharacterId, dx: z.number().min(-1).max(1).optional(), tilt: z.boolean().optional() }).optional(),
  /** Let go: the prop drops to the ground where it is. */
  drop: z.boolean().optional(),
  hide: z.boolean().optional(),
  /** Glide to the new place/size over this many seconds. */
  tween: z.number().min(0).max(10).optional(),
});

const MusicBeat = z.object({
  type: z.literal('music'),
  /** theme (intro jingle), morning, mystery, magic, lullaby, or none (silence). Plays until the next music beat. */
  cue: z.enum(CUES),
});

const SfxBeat = z.object({
  type: z.literal('sfx'),
  sound: z.enum(SFX),
  /** Who makes it (the sound comes from where they stand). */
  character: CharacterId.optional(),
  volume: z.number().min(0).max(2).optional(),
});

export const Beat = z.discriminatedUnion('type', [Line, Action, Move, Face, SetExpression, Pause, PartVisibility, Magic, CameraBeat, PropBeat, MusicBeat, SfxBeat]);

export const CastMember = z.object({
  character: CharacterId,
  /** Horizontal position of the character's centre, 0 = left edge, 1 = right edge (outside = off-stage). */
  x: z.number().min(-0.5).max(3),
  /** How far into the place: 0 = the front (default), 1 = the back (by the back wall). Further in is smaller and higher up. */
  depth: z.number().min(0).max(1).default(0),
  /** Starts on something in the place (a surface of the background, e.g. in bed). */
  on: z.string().optional(),
  expression: ExpressionId.default('neutral'),
  /** Not visible until something makes them appear (e.g. Elsa's snowCreature magic). */
  hidden: z.boolean().default(false),
});

export const Scene = z
  .object({
    background: BackgroundId,
    /** How this scene begins: a snowflake that grows and opens up (default), a soft fade, or a cut. */
    transition: z.enum(['snowflake', 'fade', 'cut']).default('snowflake'),
    cast: z.array(CastMember).min(1).max(10),
    beats: z.array(Beat).min(1),
  })
  .superRefine((s, ctx) => {
    const inScene = new Set(s.cast.map((c) => c.character));
    const surfaces = Object.keys(BACKGROUNDS[s.background]?.surfaces ?? {});
    s.cast.forEach((c, i) => {
      if (c.on && !surfaces.includes(c.on))
        ctx.addIssue({ code: 'custom', path: ['cast', i, 'on'], message: `Platsen har ingen yta "${c.on}". Finns: ${surfaces.join(', ') || 'inga'}.` });
    });
    s.beats.forEach((b, i) => {
      if ('character' in b && b.character && b.character !== NARRATOR && !inScene.has(b.character))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'character'], message: `${b.character} är inte med i scenens cast.` });
      if (b.type === 'line' && b.character !== NARRATOR && !CHARACTERS[b.character]?.speaks)
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'character'], message: `${b.character} pratar inte. Använd en action (t.ex. "nod") i stället.` });
      if (b.type === 'line')
        for (const c of b.chorus ?? []) {
          if (!inScene.has(c)) ctx.addIssue({ code: 'custom', path: ['beats', i, 'chorus'], message: `${c} är inte med i scenens cast.` });
          else if (!CHARACTERS[c]?.speaks) ctx.addIssue({ code: 'custom', path: ['beats', i, 'chorus'], message: `${c} pratar inte.` });
        }
      if ((b.type === 'action' || b.type === 'line') && b.toward && b.toward !== 'left' && b.toward !== 'right' && !inScene.has(b.toward))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'toward'], message: `${b.toward} är inte med i scenen.` });
      if (b.type === 'part' && !CHARACTERS[b.character]?.parts.some((p) => p.id === b.part))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'part'], message: `${b.character} har ingen del "${b.part}".` });
      if (b.type === 'magic') {
        if (b.spell === 'snowCreature' && (!b.creature || !s.cast.some((c) => c.character === b.creature && c.hidden)))
          ctx.addIssue({ code: 'custom', path: ['beats', i, 'creature'], message: 'snowCreature behöver en "creature" som finns i cast med hidden: true.' });
        if ((b.spell === 'iceBridge' || b.spell === 'iceSlide') && (b.from === undefined || b.to === undefined))
          ctx.addIssue({ code: 'custom', path: ['beats', i], message: `${b.spell} behöver "from" och "to".` });
        if (b.spell === 'frostWriting' && !b.text) ctx.addIssue({ code: 'custom', path: ['beats', i, 'text'], message: 'frostWriting behöver "text".' });
      }
      if (b.type === 'move' && b.on && !surfaces.includes(b.on) && !s.beats.some((x, j) => j < i && x.type === 'magic' && x.id === b.on))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'on'], message: `Ingen tidigare magi med id "${b.on}", och platsen har ingen sådan yta (${surfaces.join(', ') || 'inga ytor'}).` });
      if (b.type === 'magic' && b.spell === 'wobble' && b.id && b.to === undefined)
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'to'], message: 'En snöboll som någon ska åka på behöver "to" (dit den rullar).' });
      if (b.type === 'camera') {
        const on = b.on === undefined ? [] : Array.isArray(b.on) ? b.on : [b.on];
        for (const c of on) if (!inScene.has(c)) ctx.addIssue({ code: 'custom', path: ['beats', i, 'on'], message: `${c} är inte med i scenen.` });
        if ((b.shot === 'medium' || b.shot === 'close' || b.shot === 'follow') && on.length !== 1)
          ctx.addIssue({ code: 'custom', path: ['beats', i, 'on'], message: `${b.shot} behöver en figur i "on".` });
      }
      if (b.type === 'prop') {
        const first = !s.beats.some((x, j) => j < i && x.type === 'prop' && x.id === b.id);
        if (first && !b.prop) ctx.addIssue({ code: 'custom', path: ['beats', i, 'prop'], message: `Första gången "${b.id}" används behövs "prop".` });
        if (b.attach) {
          if (!inScene.has(b.attach.character)) ctx.addIssue({ code: 'custom', path: ['beats', i, 'attach'], message: `${b.attach.character} är inte med i scenen.` });
          else if (!CHARACTERS[b.attach.character].parts.some((q) => q.id === b.attach!.part))
            ctx.addIssue({ code: 'custom', path: ['beats', i, 'attach', 'part'], message: `${b.attach.character} har ingen del "${b.attach.part}".` });
        }
      }
      if (b.type === 'move' && typeof b.to === 'object' && !inScene.has(b.to.character))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'to'], message: `${b.to.character} är inte med i scenen.` });
    });
  });

export const Script = z.object({
  title: z.string().min(1),
  language: z.literal('sv').default('sv'),
  settings: z
    .object({
      fps: z.number().int().default(30),
      width: z.number().int().default(1920),
      height: z.number().int().default(1080),
      /** Pause after each line, seconds. Default is brisk "Peppa tempo"; raise it for calmer scenes (e.g. godnatt). */
      gapAfterLine: z.number().min(0).default(0.25),
      leadIn: z.number().min(0).default(0.5),
      tail: z.number().min(0).default(1.0),
      /** Pause at a scene change. */
      sceneGap: z.number().min(0).default(0.6),
    })
    .default({}),
  scenes: z.array(Scene).min(1),
});

export type Script = z.infer<typeof Script>;
export type Scene = z.infer<typeof Scene>;
export type Beat = z.infer<typeof Beat>;

/** What the voice says for a line: its `say` (a respelling for the voice) or else its text. */
export const spoken = (b: { text: string; say?: string }): string => b.say ?? b.text;
