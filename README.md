# Elsa-showen

An animated children's show (in Swedish) made with coded 2D cut-out animation. You write a script, the pipeline produces a finished MP4.
The characters are rigged SVG puppets controlled by a JSON script. That gives the same characters and the same style in every episode, and the same result on every run.

![Lineup](design/sheets/lineup.png)

| | |
|---|---|
| **Elsa** | the main character: kind and careful, with gentle ice magic |
| **Anna** | the younger sister: brave, curious and always on the go |
| **Olof** | the snowman: happy, wonders about everything, longs for summer |
| **Kristoffer** | the ice harvester: practical, dry humour, warm-hearted |
| **Sven** | the reindeer: loyal and a bit greedy; he doesn't talk but makes faces |

## From idea to MP4

1. **Idea.** Elsa decides what happens ("Olof vill fånga snöflingor").
2. **Script.** Write it as JSON in `scripts/<name>.json` (format below). Later an LLM agent will turn the idea into this JSON.
3. **Run:**
   ```bash
   npm run episode -- scripts/proto.json          # real voices (ElevenLabs)
   npm run episode -- scripts/proto.json --fake   # silent audio, no credits
   ```
   The run then does everything by itself:
   1. It validates the script against the library: only existing characters, backgrounds, actions and expressions; short lines; only speaking characters get lines.
   2. It generates the voices. Each line is cached under a hash of text + voice + model + settings, so **only changed lines are generated again**.
   3. It builds the timeline from the audio lengths, pauses and action lengths. There are no hand-placed frame numbers.
   4. It renders the MP4 with Remotion: 1920×1080, 30 fps, H.264 + AAC.
4. **Result:** `out/<name>.mp4`, plus `out/<name>.timeline.json`.

To change a line, edit the text in the JSON and run the same command again. You get an updated film, and only that line costs credits.

### Credits and safety

- The API key is read from the `ELEVENLABS_API_KEY` environment variable, or from `.env` (which is git-ignored). It is never printed.
- Before calling the API, each run prints how many **new** characters it will send and the estimated credits. It stops if that is more than **2000 characters**, unless you pass `--yes`.
- Every run is logged to `cache/usage-log.jsonl`.
- Draft model: `eleven_turbo_v2_5`, which supports Swedish and costs 0.5 credits per character.
- Only the account's built-in voices work: on the free plan, Voice Library voices (including native Swedish ones) are blocked in the API.

## Script format

```jsonc
{
  "title": "Prototyp: Det snöar!",
  "settings": { "gapAfterLine": 0.8, "leadIn": 1.2, "tail": 2.0 },   // optional (seconds)
  "scenes": [{
    "background": "snowy-hill",
    "cast": [ { "character": "elsa", "x": 0.34, "expression": "glad" },   // x: 0 = left, 1 = right
              { "character": "olof", "x": 0.66 } ],
    "beats": [
      { "type": "line", "character": "olof", "text": "Hej Elsa!", "expression": "glad", "action": "wave", "pauseAfter": 0.5 },
      { "type": "action", "character": "elsa", "action": "jump" },            // "wait": false = runs alongside the next beat
      { "type": "expression", "character": "olof", "expression": "fundersam" },
      { "type": "pause", "seconds": 1.5 }
    ]
  }]
}
```

| Kind | Allowed values |
|---|---|
| characters | `elsa`, `anna`, `olof`, `kristoffer`, `sven` (Sven doesn't talk) |
| backgrounds | `snowy-hill` (Snökullen) |
| actions | `wave` (vinka), `jump` (hoppa), `surprised` (bli förvånad), `nod` (nicka) |
| expressions | `neutral`, `glad`, `ledsen`, `forvanad`, `fundersam` |

These always happen automatically: breathing, blinking, lip sync, a small head movement while talking, and listeners looking at whoever is speaking.

Tempo ("Peppa tempo"): voices at normal speed, 0.25 s between lines and short actions that can run during a line.
Lines are capped at 90 characters and 14 words. For calmer moments (godnatt), raise `gapAfterLine` or use `pause` beats.

## Voices

There is one fixed voice per character, set in `src/voices.ts`: Elsa = Jessica, Olof = Charlie, Kristoffer = Chris, Anna = Bella.
`npm run voices -- anna` generates short test lines for that character's candidates and writes `out/voices/index.html`.

## Other commands

```bash
npm run tableread -- docs/episode-1-script.md [--fake] [--yes]  # voice a screenplay -> out/*-tableread.mp3 + transcript
npm test                 # schema, lip sync, timeline, rendering
npm run typecheck
npm run sheets           # rebuild the rig parts + character sheets (design/sheets/*.png)
npx tsx tools/preview.ts out/proto.timeline.json 12   # quick frame strip -> out/proto.preview.html
npx remotion studio src/remotion/index.ts             # interactive preview (Remotion Studio)
```

## Structure

```
scripts/                  episode scripts (JSON, Swedish lines)
src/script/schema.ts      zod schema: only library content is allowed
src/tts/                  ElevenLabs with timestamps, cache, fake mode
src/voices.ts             voice per character + candidates
src/lipsync.ts            character timestamps -> mouth shape per frame
src/timeline/build.ts     script + audio lengths -> timeline (frames)
src/motion/               motion library (idle, blink, wave, jump, surprised, nod)
src/render/frame.ts       timeline + frame -> SVG (pure; used by Remotion and previews)
src/remotion/             the Remotion composition
src/rig/, src/characters/ the rig system and the five characters
src/backgrounds/          backgrounds
design/                   style guide, character sheets, design-round drafts
assets/characters/        generated parts (SVG) + rig.json per character
tools/                    episode, voices, rig/sheet builders, preview
```

## Extending (later steps)

- **New background:** add a file in `src/backgrounds/` and register it in `index.ts`. It's then allowed in scripts automatically.
- **New action:** add a case in `src/motion/index.ts` (`ACTIONS`, `ACTION_DURATION`, `actionFrame`).
- **New character:** add `src/characters/<id>.ts`, register it in `index.ts`, add a voice in `src/voices.ts`, then run `npm run sheets`.
- **4-minute episodes:** a script already holds several `scenes`. The episode template (intro → problem → three tries → solution → godnatt) becomes a script generator on top of the same schema.
- **Props, music and an LLM script agent** plug in on top of the timeline. None of them requires changing the renderer.
