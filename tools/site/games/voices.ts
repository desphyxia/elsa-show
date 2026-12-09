// Every game that speaks, with what it says. tools/site-voice.ts records these lines with the narrator and
// tools/voice-review.ts builds the review page from them. A new game with a voice adds one entry here (its logic
// module only: this file is loaded by Node, so it must not touch the page).
import { voiceGroups as clockVoice } from './clock-logic';

export interface VoiceGroup {
  /** What the lines are for in the game, e.g. "Ledtrådar". */
  name: string;
  lines: string[];
}
export interface VoicedGame {
  /** The game's id (as in games/index.ts). */
  id: string;
  title: string;
  groups(): VoiceGroup[];
}

export const VOICED: VoicedGame[] = [{ id: 'klockan', title: 'Klockan', groups: clockVoice }];

/** Every sentence any game says, each once. */
export const allVoiceLines = (): string[] => [...new Set(VOICED.flatMap((g) => g.groups().flatMap((x) => x.lines)))];
