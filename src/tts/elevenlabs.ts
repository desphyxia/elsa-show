// Minimal ElevenLabs client: text-to-speech with per-character timestamps.
// The API key is read from the environment (or .env) and never logged.
import fs from 'node:fs';
import path from 'node:path';
import type { CharTiming, LineContext, VoiceConfig } from './types';

const API = 'https://api.elevenlabs.io/v1';

/** Credit cost per character for the models we use (see GET /v1/models). */
export const MODEL_COST: Record<string, number> = {
  eleven_turbo_v2_5: 0.5,
  eleven_flash_v2_5: 0.5,
  eleven_multilingual_v2: 1,
  eleven_v3: 1,
  eleven_v4: 1,
  eleven_v4_turbo: 0.5,
};

export function loadEnv(root: string) {
  const f = path.join(root, '.env');
  if (!fs.existsSync(f)) return;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

function apiKey(): string {
  const k = process.env.ELEVENLABS_API_KEY;
  if (!k) throw new Error('ELEVENLABS_API_KEY is not set (environment or .env). Use --fake to run without it.');
  return k;
}

/** Models that accept language_code (enforcing the language); the others refuse a request that sends it. */
const LANGUAGE_CODE_MODELS = new Set(['eleven_turbo_v2_5', 'eleven_flash_v2_5', 'eleven_v4', 'eleven_v4_turbo']);

export async function synthesizeWithTimestamps(
  text: string,
  voice: VoiceConfig,
  seed?: number,
  context?: LineContext
): Promise<{ audio: Buffer; timings: CharTiming[] }> {
  const body = {
    text,
    model_id: voice.model,
    ...(LANGUAGE_CODE_MODELS.has(voice.model) ? { language_code: voice.language } : {}),
    voice_settings: voice.settings,
    ...(seed ? { seed } : {}),
    ...(context?.previous ? { previous_text: context.previous } : {}),
    ...(context?.next ? { next_text: context.next } : {}),
  };
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${API}/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey(), 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const j = (await res.json()) as {
        audio_base64: string;
        alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
      };
      const a = j.alignment;
      const timings = a.characters.map((c, i) => ({
        char: c,
        start: a.character_start_times_seconds[i],
        end: a.character_end_times_seconds[i],
      }));
      return { audio: Buffer.from(j.audio_base64, 'base64'), timings };
    }
    const msg = (await res.text()).slice(0, 300);
    lastErr = new Error(`ElevenLabs ${res.status}: ${msg}`);
    if (res.status < 500 && res.status !== 429) break; // client errors don't get better
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
  throw lastErr;
}
