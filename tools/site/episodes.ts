// The episodes on the children's site (Sagorummet): one small file per episode in episodes/ (episodes/ep04.json, so
// sessions publishing different episodes never touch the same file) and the subtitles made from an episode's timeline.
// Used by tools/publish-episode.ts and tools/build-site.ts.
import type { Timeline } from '../../src/timeline/build';

export interface Episode {
  /** The script's name, e.g. ep04; also the name of its files (ep04.mp4, ep04.jpg, ep04.vtt). */
  id: string;
  /** Its number in the series, shown as "Avsnitt 4". */
  n: number;
  title: string;
  /** Length in seconds. */
  seconds: number;
  /** Size of the web video in bytes. */
  bytes: number;
  /** When it was last published (YYYY-MM-DD). */
  published: string;
  /** Whether it has subtitles (<id>.vtt, made from the timeline). */
  subtitles: boolean;
  /** The web video's public address (Cloudflare R2), once uploaded. */
  video?: string;
  /** Its name in the bucket, so the next version can replace it. */
  key?: string;
}

/** The title as the shelf shows it: without the series' name in front ("Elsas Vinterland: Var är Olofs morot?"). */
export const shelfTitle = (title: string) => title.replace(/^Elsas Vinterland:\s*/i, '').trim();

/** The episode's number from its id (ep04 → 4). */
export const numberOf = (id: string) => Number(/(\d+)/.exec(id)?.[1] ?? 0);

/** The episodes in the order of the series. */
export const inOrder = (list: Episode[]): Episode[] => [...list].sort((a, b) => a.n - b.n || a.id.localeCompare(b.id));

const stamp = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
};

/** Break a line into at most two rows of about `width` letters, at a space near the middle. */
export function wrap(text: string, width = 38): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= width) return t;
  const mid = t.length / 2;
  let best = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? t : `${t.slice(0, best)}\n${t.slice(best + 1)}`;
}

/**
 * WebVTT subtitles from the timeline: one cue per line as it is shown on screen (a chorus is one cue), from when it
 * is said until a little after, never running into the next one.
 */
export function subtitles(tl: Pick<Timeline, 'fps' | 'audio'>): string {
  const byStart = new Map<number, Timeline['audio'][number]>();
  for (const a of tl.audio) {
    const had = byStart.get(a.from);
    if (!had || a.durationInFrames > had.durationInFrames) byStart.set(a.from, had ? { ...a, text: had.text } : a);
  }
  const cues = [...byStart.values()].sort((a, b) => a.from - b.from);
  const out = ['WEBVTT', ''];
  cues.forEach((a, i) => {
    const t0 = a.from / tl.fps;
    const next = cues[i + 1] ? cues[i + 1].from / tl.fps - 0.05 : Infinity;
    const t1 = Math.min(next, (a.from + a.durationInFrames) / tl.fps + 0.6);
    out.push(String(i + 1), `${stamp(t0)} --> ${stamp(Math.max(t0 + 0.5, t1))}`, wrap(a.text), '');
  });
  return out.join('\n');
}
