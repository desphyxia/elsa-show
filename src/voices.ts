// One fixed voice per character. Candidates are ElevenLabs premade voices
// (the API key can read voices but not add library voices).
import type { VoiceConfig, VoiceSettings } from './tts/types';

export const DRAFT_MODEL = 'eleven_turbo_v2_5'; // supports Swedish, 0.5 credits/char
const LANG = 'sv';

/** Natural speed for everyone: no tempo adjustments on the voices (tempo comes from what happens on screen). */
const BASE: VoiceSettings = { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1.0 };

export const VOICE_IDS: Record<string, string> = {
  Sarah: 'EXAVITQu4vr4xnSDxMaL',
  Laura: 'FGY2WhTYpPnrIDTdsKH5',
  Charlie: 'IKne3meq5aSn9XLyUdCD',
  George: 'JBFqnCBsd6RMkjVDRZzb',
  Callum: 'N2lVS1w4EtoT3dr4eOWO',
  River: 'SAz9YHcvj6GT2YYXdXww',
  Liam: 'TX3LPaxmHKxFdv7VOQHJ',
  Alice: 'Xb7hH8MSUJpSbSDYk0k2',
  Matilda: 'XrExE9yKIg1WjnnlVkGX',
  Will: 'bIHbv24MWmeRgasZH58o',
  Jessica: 'cgSgspJ2msm6clMCkdW9',
  Eric: 'cjVigY5qzO86Huf0OWal',
  Chris: 'iP95p4xoKVk53GoZ742B',
  Brian: 'nPczCjzI2devNBz1zQrb',
  Lily: 'pFZP5JQG7iQjIQuC4Bku',
  Bella: 'hpp4J3VqNfWAUOO0d1Us',
  Roger: 'CwhRBWXzGAHq8TQ4Fs17',
  Daniel: 'onwK4e9ZLuTAKqWW03F9',
  Bill: 'pqHfZKP75CvOlQylNhV4',
  Adam: 'pNInz6obpgDQGcFmaJgB',
};

export function voice(
  name: keyof typeof VOICE_IDS,
  settings: Partial<VoiceSettings> = {},
  model = DRAFT_MODEL,
  post?: VoiceConfig['post']
): VoiceConfig {
  return { voiceId: VOICE_IDS[name], name, model, language: LANG, settings: { ...BASE, ...settings }, ...(post ? { post } : {}) };
}

/** Kristoffer doing his silly "Sven voice": same voice, livelier delivery (chosen: "livlig"). */
export const SVEN_VOICE = voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }); // chosen: the slightly faster version

/** The cast (chosen after the voice tasting). */
export const CAST_VOICES: Record<string, VoiceConfig> = {
  // No pitch or speed processing: shifting pitch moves the voice's formants and makes each line sound like a
  // different person. Consistency comes from a steadier stability setting instead.
  elsa: voice('Jessica'), // natural speed, unprocessed (chosen after trying Lily)
  anna: voice('Bella', { stability: 0.75 }),
  olof: voice('Charlie', { speed: 1.05 }), // chosen: the slightly faster version
  kristoffer: voice('Chris'),
  narrator: voice('Will'),
  // provisional until the voice tasting picks (episode 2)
  kungen: voice('George'),
  drottningen: voice('Matilda'),
};

export type Candidate = keyof typeof VOICE_IDS | { label: string; v: VoiceConfig };

/** Candidates for the voice tasting (provlyssning). */
export const VOICE_CANDIDATES: Record<string, { line: string; voices: Candidate[] }> = {
  elsa: { line: 'Hej! Jag heter Elsa. Vill du se när jag gör en snöflinga?', voices: ['Jessica'] },
  anna: { line: 'Kom igen, Elsa! Vi springer upp på kullen, det blir jättekul!', voices: ['Bella'] },
  olof: { line: 'Hej hej! Jag är Olof, och jag älskar varma kramar!', voices: ['Charlie'] },
  kristoffer: { line: 'Jaha. Det där isblocket bär sig inte själv, Sven.', voices: ['Chris'] },
  narrator: {
    line: 'Det här är Olof. Olof är en snögubbe. Och Olof sover fortfarande.',
    // round 1: George, Brian, Bill, Daniel; round 2: the rest
    voices: ['George', 'Brian', 'Bill', 'Daniel', 'Roger', 'Eric', 'River', 'Adam', 'Will', 'Lily', 'Sarah'].map((n) => ({ label: n, v: voice(n as keyof typeof VOICE_IDS, { speed: 0.95 }) })),
  },
  // episode 2: the girls' parents. Kungen: warm, a little serious, with a big laugh. Drottningen: kind, gentle, calm.
  kungen: { line: 'Granen är nästan klar. Det saknas bara en sak. Elsa, vill du?', voices: ['George', 'Daniel', 'Bill', 'Brian'] },
  drottningen: { line: 'God jul, mina hjärtan. Någonstans i gröten finns en mandel.', voices: ['Matilda', 'Sarah', 'Alice', 'Laura'] },
  'sven-voice': {
    line: 'Jag luktar morot!',
    voices: [
      { label: 'Chris-livlig', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }) },
      { label: 'Chris-ljus', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }, DRAFT_MODEL, { pitch: 1.3 }) },
      { label: 'Chris-djup', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }, DRAFT_MODEL, { pitch: 0.82 }) },
    ],
  },
};
