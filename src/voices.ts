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

/** The steadier model, chosen after the voice A/B test of episode 2: it sounds clearly more Swedish for most voices. */
export const STEADY_MODEL = 'eleven_multilingual_v2';
/** The model the whole cast uses since episode 3, chosen after an A/B test against the models above (tools/model-compare.ts). */
export const CAST_MODEL = 'eleven_v4';
/** Steadier settings on the cast model, each line voiced with its neighbours as context. */
const steady = (name: keyof typeof VOICE_IDS, s: Partial<VoiceSettings> = {}): VoiceConfig => ({
  ...voice(name, { ...s, stability: s.stability ?? 0.7, similarity_boost: 0.8, style: s.style ?? 0 }, CAST_MODEL),
  context: true,
});

/** Kristoffer doing his silly "Sven voice": same voice, livelier delivery (chosen: "livlig"; steadier model since episode 2), pitched up so it is not his own voice (episode 4 feedback, pitch 1.25 chosen by ear). */
export const SVEN_VOICE: VoiceConfig = { ...steady('Chris', { stability: 0.55, style: 0.3, speed: 1.05 }), post: { pitch: 1.25 } };

/** The cast (chosen after the voice tasting). */
export const CAST_VOICES: Record<string, VoiceConfig> = {
  // No pitch or speed processing: shifting pitch moves the voice's formants and makes each line sound like a
  // different person. Consistency comes from a steadier stability setting instead.
  // episode 2's A/B test: Elsa, Olof, Kristoffer, the king and the queen sound more Swedish and steadier on the
  // multilingual model, and so does the narrator; Anna stayed on the draft model, where she sounded better.
  // Episode 3: everyone moved to v4 (CAST_MODEL) after an A/B test, Anna too.
  elsa: steady('Jessica'), // natural speed, unprocessed (chosen after trying Lily)
  anna: voice('Bella', { stability: 0.75 }, CAST_MODEL),
  olof: steady('Charlie', { speed: 1.05 }), // chosen: the slightly faster version
  kristoffer: steady('Chris'),
  mamma: steady('Matilda'), // the queen; chosen after the voice tasting (episode 2)
  pappa: steady('George'), // the king; chosen
  stina: steady('Sarah'), // Stina at Storgården (episode 4): warm and grown-up, unlike the queen's Matilda
  narrator: steady('Will'), // moved to the steadier model too, after listening (episode 2)
};

export type Candidate = keyof typeof VOICE_IDS | { label: string; v: VoiceConfig };

/** Candidates for the voice tasting (provlyssning). */
export const VOICE_CANDIDATES: Record<string, { line: string; voices: Candidate[] }> = {
  elsa: { line: 'Hej! Jag heter Elsa. Vill du se när jag gör en snöflinga?', voices: ['Jessica'] },
  anna: { line: 'Kom igen, Elsa! Vi springer upp på kullen, det blir jättekul!', voices: ['Bella'] },
  olof: { line: 'Hej hej! Jag är Olof, och jag älskar varma kramar!', voices: ['Charlie'] },
  kristoffer: { line: 'Jaha. Det där isblocket bär sig inte själv, Sven.', voices: ['Chris'] },
  mamma: { line: 'Godnatt, mina älsklingar. Sov gott, så ses vi i morgon.', voices: ['Matilda', 'Alice', 'Sarah', 'Laura', 'Lily'] },
  stina: { line: 'Nej men titta! Välkomna till Storgården!', voices: ['Sarah', 'Laura', 'Alice', 'Lily'] },
  pappa: { line: 'Ho ho! Vem vill ha snöbollskrig med kungen?', voices: ['George', 'Daniel', 'Bill', 'Brian'] },
  narrator: {
    line: 'Det här är Olof. Olof är en snögubbe. Och Olof sover fortfarande.',
    // round 1: George, Brian, Bill, Daniel; round 2: the rest
    voices: ['George', 'Brian', 'Bill', 'Daniel', 'Roger', 'Eric', 'River', 'Adam', 'Will', 'Lily', 'Sarah'].map((n) => ({ label: n, v: voice(n as keyof typeof VOICE_IDS, { speed: 0.95 }) })),
  },
  'sven-voice': {
    line: 'Jag luktar morot!',
    voices: [
      { label: 'Chris-livlig', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }) },
      { label: 'Chris-ljus', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }, DRAFT_MODEL, { pitch: 1.3 }) },
      { label: 'Chris-djup', v: voice('Chris', { stability: 0.3, style: 0.5, speed: 1.05 }, DRAFT_MODEL, { pitch: 0.82 }) },
    ],
  },
};
