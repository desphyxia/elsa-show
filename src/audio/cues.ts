// Music cue names (kept separate so the script schema doesn't pull in the synthesizer).
export const CUES = ['theme', 'morning', 'mystery', 'magic', 'lullaby', 'birthday', 'waltz', 'none'] as const;
export type Cue = (typeof CUES)[number];
