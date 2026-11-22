// Camera shot names (kept separate so the script schema doesn't import the renderer).
export const SHOTS = ['auto', 'wide', 'group', 'medium', 'close', 'follow'] as const;
export type Shot = (typeof SHOTS)[number];
