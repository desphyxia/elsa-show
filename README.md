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
   npm run episode -- scripts/ep01.json --draft   # half resolution, about twice as fast, for checking
   npm run episode -- scripts/ep01.json --scene 7 # just one scene (0 = the first), e.g. after a fix
   ```
   A full 6½-minute episode takes about 15 minutes to render on 4 cores (drawing the frames is the slow part); a draft about 6.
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
  "title": "Rörelserulle",
  "settings": { "gapAfterLine": 0.25, "leadIn": 0.5, "tail": 1.0, "sceneGap": 0.6 },   // optional (seconds)
  "scenes": [{
    "background": "snowy-hill",
    "cast": [ { "character": "elsa", "x": -0.2, "expression": "glad" },   // x: 0 = left, 1 = right, outside = off-stage
              { "character": "anna", "x": 0.7 } ],
    "beats": [
      { "type": "move", "character": "elsa", "to": 0.38 },                                  // walk in
      { "type": "move", "character": "anna", "to": { "character": "elsa", "side": "right" }, "gait": "run" },
      { "type": "line", "character": "anna", "text": "Elsa. Andas med mig. In…", "action": "holdHand", "toward": "elsa" },
      { "type": "line", "character": "narrator", "text": "Och så andades de." },          // voice-over
      { "type": "line", "character": "kristoffer", "text": "Jag luktar morot!", "voice": "sven-voice" },
      { "type": "line", "character": "anna", "text": "SVEN!", "chorus": ["elsa", "olof", "kristoffer"] },  // ALLA: everyone at once, each in their own voice
      { "type": "action", "character": "elsa", "action": "think", "seconds": 2.5, "wait": false },  // runs alongside the next beat
      { "type": "face", "character": "elsa", "toward": "anna" },
      { "type": "part", "character": "olof", "part": "nose", "visible": false },
      { "type": "expression", "character": "elsa", "expression": "skrattar" },
      { "type": "pause", "seconds": 1 },
      { "type": "move", "character": "elsa", "to": "off-left", "seconds": 2 }        // seconds: fixed length (default: from distance and gait)
    ]
  }]
}
```

| Kind | Allowed values |
|---|---|
| characters | `elsa`, `anna`, `olof`, `kristoffer`, `sven` (Sven doesn't talk); `narrator` for voice-over lines |
| backgrounds | `snowy-hill` (Snökullen) |
| gaits (`move`) | `walk`, `run`, `tiptoe`, `hop`, `slide`, `trot`, `gallop`. Each body type does its own version: Olof hops, Sven trots and gallops. |
| actions | `wave` `jump` `surprised` `nod` `point` `clap` `hug` `holdHand` `laugh` `fallLaugh` `think` `shrug` `crossArms` `dig` `sniff` `lookAround` `shiver` `dance` `sneeze` `breathe` `shakeHead` `highFive` `munch` `prance` `sitDown` `headOff` `tailWag` `crossEyes` (looking at your own nose). If a character can't do one, they do the closest thing instead. |
| expressions | `neutral` `glad` `ledsen` `forvanad` `fundersam` `skrattar` `blyg` `stolt` `somnig` (sleepy, still blinks) `sover` (asleep: eyes shut, no blinking) `frustrerad` |
| magic (`magic` beat) | `snowflakes` `frostWave` `iceBridge` `iceSlide` `snowCreature` `nightLight` `frostWriting` `wobble` |
| places (`background`) | `snowy-hill`, `snowy-hill-night`, `cabin` (Kristoffers stuga), `cabin-night` (Kvällsstugan), `forest` (Granskogen, wide), `stream` (Bäcken), `big-spruce` (Stora granen), `hill` (Backen: hilltop + slope), `title-night` |
| camera shots (`camera` beat) | `auto` (frames everyone), `wide`, `group` (+`on: [..]`), `medium`/`close`/`follow` (+`on: "anna"`) |
| props (`prop` beat) | `carrot`, `christmas-carrot`, `carrot-basket`, `pine-cone`, `mitten`, `hat`, `sled`, `lantern`, `cocoa`, `hare-snowman`, `drake-med-paraply`, plus any you add (see `docs/prop-generator.md`) |
| more characters | `snowhare` (made by magic), `harunge1`–`harunge3` (the hare kids) |

Magic: `{ "type": "magic", "character": "elsa", "spell": "iceBridge", "id": "bro", "from": 0.32, "to": 0.78 }`.
- Elsa automatically makes the matching casting pose, and the magic flows from her actual hands.
- `mood: "worried"` makes it wobbly and silly; `wobble` is always worried, and its flurry balls up into a rolling snowball.
- `frostWave` with `from`/`to` reveals glowing tracks.
- `snowCreature` brings a hidden cast member to life (for example `{ "character": "snowhare", "x": 0.68, "hidden": true }`).
- `nightLight` and `frostWriting` take `at`/`height`.
- Name a bridge or slide with `id`, then walk or slide on it with `{ "type": "move", …, "on": "bro" }`.
- Ride the worried snowball the same way: give the `wobble` an `id` and a `to`, stand the rider just in front of Elsa (about 0.11 to her side), and start a move with `"on"` when the ball forms (after about 35 % of the spell). The rider is lifted onto the ball, rolls along on top, and lands in a snowdrift with only their head sticking up. Their next move without `on` climbs out.
- See `scripts/reels/magic-reel.json`.

Places, camera and props:
- **Places** have layers that move with parallax when the camera moves, including foreground details in front of the characters.
- **Wide places** let the camera pan: `forest` is 1.7 screens wide, and characters' x positions go up to the place's width.
- **Terrain:** on `hill`, characters stand on the hilltop and follow the slope.
- **Transitions:** each scene opens with a snowflake transition (`"transition": "snowflake" | "fade" | "cut"`).
- **Camera:** the camera frames everyone automatically and follows walkers. It never crops the scene much: it pushes in at most 15 % (`MAX_ZOOM` in `src/render/camera.ts`), and everyone on stage stays in the picture. `group`, `medium` and `close` (`{ "type": "camera", "shot": "close", "on": "sven" }`) lean the framing toward that character; `auto` leans toward whoever is talking when not everyone fits; `wide` shows the whole screen width; `follow` tracks a walker.
- **Props:**
  - Place one: `{ "type": "prop", "id": "korg", "prop": "carrot-basket", "x": 0.5 }`.
  - Hold one: `{ "type": "prop", "id": "julmorot", "prop": "christmas-carrot", "attach": { "character": "sven", "part": "head", "at": [222, 322] } }`.
  - Move, drop or hide: use `x`/`height`/`tween`, `drop: true` or `hide: true`.
- **Example:** `scripts/reels/world-reel.json`. Overview sheets: `design/sheets/places.png` and `design/sheets/props.png`.

Sound, made in code (free; `src/audio`):
- **Music:** cues are `theme` (the intro jingle), `morning`, `mystery`, `magic` and `lullaby`, all original and in F major. Change music with `{ "type": "music", "cue": "mystery" }`; it plays until the next music beat. Without music beats, a cue is chosen per place.
- **Effects, automatically:** footsteps for every gait (Sven's hooves jingle his collar bell), sounds for actions (munching, sniffing, landings in the snow, claps), magic (chimes, a glassy clink per bridge block, swishes) and scene transitions.
- **Place sound:** wind, the trickling stream, birds in the forest, the crackle at the evening cabin.
- **Extra effects** when the script wants them: `{ "type": "sfx", "sound": "snort", "character": "sven" }`. Available sounds are in `src/audio/sfx-names.ts`.
- **The mix:** sounds come from where the character stands, and music and place sound dip under dialogue (about 19 dB below the voices).
- **Caching:** the soundtrack is cached by the timeline's content. `--no-sound` gives voices only.
- **The intro:** `npm run episode -- scripts/intro.json`.
- **Episode 1:** `npm run episode -- scripts/ep01.json` (intro, title card and all 11 scenes of "Var är Olofs morot?", about 6½ minutes).

Move targets:
- a number (an x position)
- `off-left` or `off-right`
- `{ "character": …, "side": "left"|"right", "gap": … }`, where the default gap depends on both characters' widths

Riding styles (`"pose"` on a move, best on slides): `armsUp` (arms in the air), `backwards`, and `onBack` (Sven rolls onto his back with his legs up).

Gestures such as `point`, `hug`, `holdHand` and `highFive` aim at `toward`, or at the nearest character if `toward` is left out.

These happen automatically:
- breathing and blinking
- lip sync, with head nods on stressed words
- listeners looking at whoever is speaking and nodding along
- turning toward the direction of travel; Sven mirrors when he walks right
- follow-through on braids, the cape, Olof's twigs, and Sven's ears and tail
- each character's own idle: Elsa clasps her hands, Anna bounces on her toes, Olof sways, Sven flicks his ears

The action sheet (`npx tsx tools/action-sheet.ts && node tools/render-sheets.cjs actions`, output in `design/sheets/actions.png`) shows every character in every action.

Tempo ("Peppa tempo"): voices at normal speed, 0.25 s between lines, and short actions that can run during a line.
Lines are capped at 90 characters and 15 words. For calmer moments (godnatt), raise `gapAfterLine` or use `pause` beats.

## Voices

There is one fixed voice per character, set in `src/voices.ts`: Elsa = Jessica, Anna = Bella (stability 0.75), Olof = Charlie, Kristoffer = Chris, narrator = Will. No audio processing; Olof and the Sven voice are 5% faster, everyone else at natural speed.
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

## 3D (in progress)

A 3D version made in Blender from the same scripts: see `docs/3d-plan.md`. The code is in `blender/`
(`blender/lib/kit.py` for shapes, materials and looks; `olof3d.py`, `places3d.py`), and
`blender/look_test.py` renders the look examples to `out/3d/`.

## Extending (later steps)

- **New background:** add a file in `src/backgrounds/` and register it in `index.ts`. It's then allowed in scripts automatically.
- **New action:** add a case in `src/motion/index.ts` (`ACTIONS`, `ACTION_DURATION`, `actionFrame`).
- **New character:** add `src/characters/<id>.ts`, register it in `index.ts`, add a voice in `src/voices.ts`, then run `npm run sheets`.
- **4-minute episodes:** a script already holds several `scenes`. The episode template (intro → problem → three tries → solution → godnatt) becomes a script generator on top of the same schema.
- **Props, music and an LLM script agent** plug in on top of the timeline. None of them requires changing the renderer.
