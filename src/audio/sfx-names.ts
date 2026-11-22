// Sound effect names (kept separate so the script schema doesn't pull in the synthesizer).
export const SFX = [
  'crunch', 'hoof', 'pomf', 'bell', 'swish', 'whoosh', 'chime', 'sparkle', 'clink', 'pop', 'boing', 'pling',
  'snort', 'sniff', 'bite', 'clap', 'slap', 'roll', 'wobble', 'scoop', 'creak', 'shimmer', 'snore',
] as const;
export type Sfx = (typeof SFX)[number];
