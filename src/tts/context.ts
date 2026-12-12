// The text around each line, for voices that are generated with context (VoiceConfig.context): the line
// before and after it in the same scene, whoever says them. The same rule everywhere a script is voiced,
// so a line voiced once is found again in the cache.
import type { LineContext, VoiceConfig } from './types';

interface ScriptLike {
  scenes: { beats: ({ type: string; text?: string } & Record<string, unknown>)[] }[];
}

/** Context per line beat, keyed "scene:beat". The neighbours' written text, not their `say`, so a respelling re-records only its own line. */
export function lineContexts(script: ScriptLike): Map<string, LineContext> {
  const out = new Map<string, LineContext>();
  script.scenes.forEach((sc, si) => {
    const lines = sc.beats.map((b, bi) => ({ b, bi })).filter(({ b }) => b.type === 'line');
    lines.forEach(({ bi }, i) => out.set(`${si}:${bi}`, { previous: lines[i - 1]?.b.text, next: lines[i + 1]?.b.text }));
  });
  return out;
}

/** The context to voice this line with, or undefined for voices that don't use it. */
export const contextFor = (voice: VoiceConfig, contexts: Map<string, LineContext>, si: number, bi: number): LineContext | undefined =>
  voice.context ? contexts.get(`${si}:${bi}`) : undefined;
