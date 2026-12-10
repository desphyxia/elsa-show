// Every game that speaks, with what it says. tools/site-voice.ts records these lines with the narrator and
// tools/voice-review.ts builds the review page from them. A new game with a voice adds one entry here (its logic
// voiceGroups; this file is loaded by Node, so a game module must not touch the page when it is imported).
import { voiceGroups as arstidVoice } from './arstid';
import { voiceGroups as bageriVoice } from './bageri';
import { voiceGroups as clockVoice } from './clock-logic';
import { voiceGroups as commonVoice } from './common';
import { voiceGroups as gardVoice } from './gard';
import { voiceGroups as godisVoice } from './godis';
import { voiceGroups as kladerVoice } from './klader';
import { voiceGroups as musikVoice } from './musik';
import { voiceGroups as skattVoice } from './skatt';
import { voiceGroups as skolaVoice } from './skola';
import { voiceGroups as stjarnVoice } from './stjarn';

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

export const VOICED: VoicedGame[] = [
  { id: 'klockan', title: 'Klockan', groups: clockVoice },
  { id: 'gemensamt', title: 'Alla spel (beröm, nivåer, räkna)', groups: commonVoice },
  { id: 'godis', title: 'Godisbutiken', groups: godisVoice },
  { id: 'bageri', title: 'Bageriet', groups: bageriVoice },
  { id: 'gard', title: 'Storgården', groups: gardVoice },
  { id: 'skola', title: 'Skolan', groups: skolaVoice },
  { id: 'skatt', title: 'Skattjakten', groups: skattVoice },
  { id: 'arstid', title: 'Årstidsländerna', groups: arstidVoice },
  { id: 'musik', title: 'Musikrummet', groups: musikVoice },
  { id: 'stjarn', title: 'Stjärntornet', groups: stjarnVoice },
  { id: 'klader', title: 'Klädkammaren', groups: kladerVoice },
];

/** Every sentence any game says, each once. */
export const allVoiceLines = (): string[] => [...new Set(VOICED.flatMap((g) => g.groups().flatMap((x) => x.lines)))];
