// One fixed voice per character. Candidates are ElevenLabs premade voices
// (the API key can read voices but not add library voices).
import type { VoiceConfig, VoiceSettings } from './tts/types';

export const DRAFT_MODEL = 'eleven_turbo_v2_5'; // supports Swedish, 0.5 credits/char
const LANG = 'sv';

/** Lively, clear delivery at normal speed ("Peppa tempo"). */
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
};

export function voice(name: keyof typeof VOICE_IDS, settings: Partial<VoiceSettings> = {}, model = DRAFT_MODEL): VoiceConfig {
  return { voiceId: VOICE_IDS[name], name, model, language: LANG, settings: { ...BASE, ...settings } };
}

/** The cast (chosen after the voice tasting). Anna is still provisional. */
export const CAST_VOICES: Record<string, VoiceConfig> = {
  elsa: voice('Jessica'),
  anna: voice('Bella'), // PROVISIONAL
  olof: voice('Charlie', { speed: 1.05 }),
  kristoffer: voice('Chris'),
};

/** Candidates for the voice tasting (provlyssning). */
export const VOICE_CANDIDATES: Record<string, { line: string; voices: (keyof typeof VOICE_IDS)[] }> = {
  elsa: { line: 'Hej! Jag heter Elsa. Vill du se när jag gör en snöflinga?', voices: ['Jessica', 'Sarah', 'Lily', 'Matilda'] },
  anna: { line: 'Kom igen, Elsa! Vi springer upp på kullen, det blir jättekul!', voices: ['Bella', 'River'] }, // round 1 (Laura, Jessica, Alice) rejected
  olof: { line: 'Hej hej! Jag är Olof, och jag älskar varma kramar!', voices: ['Will', 'Liam', 'Charlie', 'Callum'] },
  kristoffer: { line: 'Jaha. Det där isblocket bär sig inte själv, Sven.', voices: ['Chris', 'Eric', 'Roger', 'Brian'] },
};
