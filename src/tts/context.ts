// The text around each line, for voices that are generated with context (VoiceConfig.context): the line
// before and after it in the same scene, whoever says them. The same rule everywhere a script is voiced,
// so a line voiced once is found again in the cache.
import type { LineContext, VoiceConfig } from './types';

interface ScriptLike {
  scenes: { beats: ({ type: string; text?: string; say?: unknown } & Record<string, unknown>)[] }[];
}

/** What is said: a line's `say` (respelt for the voice) or its text. */
const said = (b: { text?: string; say?: unknown }): string | undefined => (typeof b.say === 'string' ? b.say : b.text);

/** Context per line beat, keyed "scene:beat". */
export function lineContexts(script: ScriptLike): Map<string, LineContext> {
  const out = new Map<string, LineContext>();
  script.scenes.forEach((sc, si) => {
    const lines = sc.beats.map((b, bi) => ({ b, bi })).filter(({ b }) => b.type === 'line');
    lines.forEach(({ bi }, i) => out.set(`${si}:${bi}`, { previous: lines[i - 1] && said(lines[i - 1].b), next: lines[i + 1] && said(lines[i + 1].b) }));
  });
  return out;
}

/** The context to voice this line with, or undefined for voices that don't use it. */
export const contextFor = (voice: VoiceConfig, contexts: Map<string, LineContext>, si: number, bi: number): LineContext | undefined =>
  voice.context ? contexts.get(`${si}:${bi}`) : undefined;
