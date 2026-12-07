export interface VoiceSettings {
  stability: number;
  similarity_boost: number;
  style?: number;
  use_speaker_boost?: boolean;
  speed?: number; // 0.7 .. 1.2
}

/** The text around a line (the lines before and after it), so the voice keeps the flow of the scene. */
export interface LineContext {
  previous?: string;
  next?: string;
}

export interface VoiceConfig {
  voiceId: string;
  /** Display name, for logs only. */
  name: string;
  model: string;
  language: string; // ISO 639-1, e.g. "sv"
  settings: VoiceSettings;
  /**
   * Optional post-processing of the generated audio (free: no extra credits).
   * pitch: fixed factor. targetF0: pull each take toward this median pitch (Hz) so the
   * character sounds the same from line to line; `strength` (0..1) and `maxShift` limit it.
   */
  post?: { pitch?: number; targetF0?: number; strength?: number; maxShift?: number };
  /** Voice each line with the lines before and after it in the scene as context (steadier flow; see src/tts/context.ts). */
  context?: boolean;
}

export interface CharTiming {
  char: string;
  start: number; // seconds
  end: number;
}

export interface TtsLine {
  key: string;
  /** Path relative to the cache root (served as Remotion public dir). */
  audio: string;
  durationSec: number;
  timings: CharTiming[];
  fake: boolean;
  cached: boolean;
  /** Characters sent to the API by this call (0 when cached or fake). */
  charsBilled: number;
}
