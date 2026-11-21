// Script (manus) schema. Only characters, backgrounds, actions and expressions
// that exist in the library are allowed.
import { z } from 'zod';
import { BACKGROUNDS } from '../backgrounds';
import { CHARACTERS } from '../characters';
import { ACTIONS } from '../motion';
import { EXPRESSIONS } from '../rig/types';

const oneOf = (values: string[], what: string) =>
  z.string().refine((v) => values.includes(v), (v) => ({ message: `Okänd ${what} "${v}". Tillåtna: ${values.join(', ')}` }));

export const CharacterId = oneOf(Object.keys(CHARACTERS), 'figur');
export const BackgroundId = oneOf(Object.keys(BACKGROUNDS), 'miljö');
export const ActionId = z.enum(ACTIONS);
export const ExpressionId = z.enum(EXPRESSIONS);

/** Tempo for 4-year-olds: short lines. Longer lines are an error, not a warning. */
export const MAX_LINE_CHARS = 90;
export const MAX_LINE_WORDS = 14;

const Line = z.object({
  type: z.literal('line'),
  character: CharacterId,
  text: z
    .string()
    .min(1)
    .max(MAX_LINE_CHARS, `Repliken är för lång (max ${MAX_LINE_CHARS} tecken). Dela upp den.`)
    .refine((t) => t.trim().split(/\s+/).length <= MAX_LINE_WORDS, `Max ${MAX_LINE_WORDS} ord per replik.`),
  expression: ExpressionId.optional(),
  action: ActionId.optional(),
  /** Silence after the line, seconds (default: settings.gapAfterLine). */
  pauseAfter: z.number().min(0).max(5).optional(),
});

const Action = z.object({
  type: z.literal('action'),
  character: CharacterId,
  action: ActionId,
  expression: ExpressionId.optional(),
  /** Wait for the action to finish before the next beat (default true). */
  wait: z.boolean().default(true),
});

const SetExpression = z.object({ type: z.literal('expression'), character: CharacterId, expression: ExpressionId });
const Pause = z.object({ type: z.literal('pause'), seconds: z.number().min(0.1).max(10) });

export const Beat = z.discriminatedUnion('type', [Line, Action, SetExpression, Pause]);

export const CastMember = z.object({
  character: CharacterId,
  /** Horizontal position of the character's centre, 0 = left edge, 1 = right edge. */
  x: z.number().min(0).max(1),
  expression: ExpressionId.default('neutral'),
});

export const Scene = z
  .object({
    background: BackgroundId,
    cast: z.array(CastMember).min(1).max(5),
    beats: z.array(Beat).min(1),
  })
  .superRefine((s, ctx) => {
    const inScene = new Set(s.cast.map((c) => c.character));
    s.beats.forEach((b, i) => {
      if ('character' in b && !inScene.has(b.character))
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'character'], message: `${b.character} är inte med i scenens cast.` });
      if (b.type === 'line' && !CHARACTERS[b.character]?.speaks)
        ctx.addIssue({ code: 'custom', path: ['beats', i, 'character'], message: `${b.character} pratar inte. Använd en action (t.ex. "nod") i stället.` });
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
    })
    .default({}),
  scenes: z.array(Scene).min(1),
});

export type Script = z.infer<typeof Script>;
export type Scene = z.infer<typeof Scene>;
export type Beat = z.infer<typeof Beat>;
