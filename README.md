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
| **Drottningen** (Hiduna, id `mamma`) | the queen: kind, gentle and patient, especially with Elsa |
| **Kungen** (Agnarr, id `pappa`) | the king: responsible and protective, with a big surprising laugh. The girls say "kungen" and "drottningen" to their parents. |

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
| characters | `elsa`, `anna`, `olof`, `kristoffer`, `sven` (Sven doesn't talk), `mamma`, `pappa`; `narrator` for voice-over lines |
| backgrounds | `snowy-hill` (Snökullen) |
| gaits (`move`) | `walk`, `run`, `tiptoe`, `hop`, `slide`, `trot`, `gallop`. Each body type does its own version: Olof hops, Sven trots and gallops. |
| actions | `wave` `jump` `surprised` `nod` `point` `clap` `hug` `holdHand` `laugh` `fallLaugh` `think` `shrug` `crossArms` `dig` `sniff` `lookAround` `shiver` `dance` `sneeze` `breathe` `shakeHead` `highFive` `munch` `prance` `sitDown` `headOff` `tailWag` `crossEyes` (looking at your own nose), and from episode 2 `bounce` (on a bed) `flopBack` (falls back into bed) `unwrap` `holdUp` (shows what is in the hands) `shakeGlobe` `sledRide` (seated on a sled, arms up; give it `seconds` up to 20) `headHop` (Olof's head hops over to the side and back). If a character can't do one, they do the closest thing instead. |
| expressions | `neutral` `glad` `ledsen` `forvanad` `fundersam` `skrattar` `blyg` `stolt` `somnig` (sleepy, still blinks) `sover` (asleep: eyes shut, no blinking) `frustrerad` |
| magic (`magic` beat) | `snowflakes` `frostWave` `iceBridge` `iceSlide` `snowCreature` `nightLight` `frostWriting` `wobble`, and from episode 2 `frostStar` (a frost star breathed onto a window at `at`/`height`; stays), `iceStar` (shaped in her hands, floats up to `at`/`height` and stays glowing), `frostBreath` (frosty breath onto something, e.g. warm porridge) and `globeSnow` (snow swirling in the snow globe the caster holds) |
| places (`background`) | `snowy-hill`, `snowy-hill-night`, `cabin` (Kristoffers stuga), `cabin-night` (Kvällsstugan), `forest` (Granskogen, wide), `stream` (Bäcken), `big-spruce` (Stora granen), `hill` (Backen: hilltop + slope), `snowy-hill-slope` (Snökullen's sledding slope, 1.7 wide), `systrarnas-rum` / `systrarnas-rum-natt` (Elsas och Annas rum: two box beds whose quilts cover the sleeper), `familjerummet` (1.6 wide: tree, fireplace, Mora clock) / `familjerummet-julbord` (the same room with a long Christmas table in front of everyone), `title-night` |
| camera shots (`camera` beat) | `auto` (frames everyone), `wide`, `group` (+`on: [..]`), `medium`/`close`/`follow` (+`on: "anna"`) |
| props (`prop` beat) | `carrot`, `christmas-carrot`, `carrot-basket`, `pine-cone`, `mitten`, `hat`, `sled`, `lantern`, `cocoa`, `hare-snowman`, `drake-med-paraply`; Christmas (`src/props/christmas.ts`): `old-sled`, `old-sled-broken`, `new-sled`, `santa-hat`, `bell-hat`, `gloves`, `snow-globe`, `present-soft`, `present-small`, `present-hat`, `present-long`, `present-giant` (use `scale: 1.5`–`2`), `ham`, `porridge`, `porridge-big`, `ice-porridge`, `almond`, `snow-pile`; plus any you add (see `docs/prop-generator.md`) |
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
  - Ride along: `{ "type": "prop", "id": "pulka", "follow": { "character": "kristoffer", "dx": -0.23 }, "layer": "front" }` keeps a sled under its riders, on the ground and tilted with the slope.
  - Move, drop or hide: use `x`/`height`/`tween`, `drop: true` or `hide: true`.
- **Furniture in front:** in the bedrooms and at the Christmas table, the quilts and the tablecloth are drawn in front of the characters, so a character standing at a bed's x (`SISTERS_BEDS` in `src/backgrounds/rooms.ts`) reads as sitting up in bed, and one behind the table as sitting at it. Dishes go on the table at `TABLE_TOP`.
- **Example:** `scripts/reels/world-reel.json`. Overview sheets: `design/sheets/places.png` (`npx tsx tools/places-sheet.ts && node tools/render-sheets.cjs places`) and `design/sheets/props.png` (`npx tsx tools/props-sheet.ts && node tools/render-sheets.cjs props`).
- **The world:** every place the show can go (castle, capital, kingdom, neighbour lands) is designed in `docs/world-design.md`, with five map levels drawn from `design/world/world.json` (`node tools/world-maps.cjs --png`; clickable atlas: `design/world/atlas.html`).

Sound, made in code (free; `src/audio`):
- **Music:** cues are `theme` (the intro jingle), `morning`, `mystery`, `magic` and `lullaby`, all original and in F major. Change music with `{ "type": "music", "cue": "mystery" }`; it plays until the next music beat. Without music beats, a cue is chosen per place.
- **Effects, automatically:** footsteps for every gait (Sven's hooves jingle his collar bell), sounds for actions (munching, sniffing, landings in the snow, claps), magic (chimes, a glassy clink per bridge block, swishes) and scene transitions.
- **Place sound:** wind, the trickling stream, birds in the forest, the crackle at the evening cabin.
- **Extra effects** when the script wants them: `{ "type": "sfx", "sound": "snort", "character": "sven" }`. Available sounds are in `src/audio/sfx-names.ts`.
- **The mix:** sounds come from where the character stands, and music and place sound dip under dialogue (about 19 dB below the voices).
- **Caching:** the soundtrack is cached by the timeline's content. `--no-sound` gives voices only.
- **The intro:** `npm run episode -- scripts/intro.json`.
- **Episode 1:** `npm run episode -- scripts/ep01.json` (intro, title card and all 11 scenes of "Var är Olofs morot?", about 6½ minutes).
- **Episode 2:** `npm run episode -- scripts/ep02.json` ("Äntligen julafton!", about 5 minutes; screenplay in `docs/episode-2-script.md`).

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

There is one fixed voice per character, set in `src/voices.ts`: Elsa = Jessica, Anna = Bella (stability 0.75), Olof = Charlie, Kristoffer = Chris, narrator = Will, the king (`pappa`) = George, the queen (`mamma`) = Matilda. Since episode 2, Elsa, Olof, Kristoffer (and his Sven voice), the king and the queen use `eleven_multilingual_v2` with steadier settings, and each of their lines is voiced with the lines before and after it in the scene as context (`src/tts/context.ts`): they sounded clearly more Swedish that way (`docs/audio/ep02/rösttest-ab.html`). Anna and the narrator stay on `eleven_turbo_v2_5`. That model costs 1 credit per character instead of 0.5. No audio processing; Olof and the Sven voice are 5% faster, everyone else at natural speed. To check how Swedish and how steady the voices sound, run `tools/voice-manifest.ts` and `tools/voice-check.py` (see their headers).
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

## 3D

The same scripts, voices, music and sound, rendered in 3D with Blender (look: Film + painterly world).
The 2D motion engine stays the single source of every movement; the 3D version follows it frame by frame.
Details, decisions and status: `docs/3d-plan.md`.

**From script to 3D video**
```bash
npx tsx tools/timeline.ts scripts/ep01.json           # timeline from the cached voices (no credits)
npx tsx tools/export-motion3d.ts out/ep01.timeline.json   # -> out/ep01.motion3d.json (every frame, every character)
python3 tools/check3d.py out/ep01.motion3d.json       # 3D problems: characters inside each other, in the stream, off screen
blender -b --factory-startup -P blender/occlusion3d.py -- out/ep01.motion3d.json --every 15
                                                      # line of sight: faces or held things hidden behind trees, the cabin, each other
blender -b --factory-startup -P blender/animate3d.py -- out/ep01.motion3d.json --mode preview --every 2 --size 960x540
npx tsx tools/frames3d-to-mp4.ts out/ep01.timeline.json --every 2   # -> out/3d/ep01.mp4 with sound
```
- `--mode preview` renders on this machine's CPU (slow; for checks). `--frames 100,200` renders just those frames.
- Rendering keeps frames already done, so it can be stopped and started again (`--redo` to start over).

**The final episode on a graphics card** (the family computer's RTX 2060 Super):
1. Install Blender 5.2 LTS and get this repository (it contains everything needed: `blender/episodes/ep01/`
   holds the episode's motion and its mixed sound, so no Node, voices or API keys are needed there).
2. First a quick check: run `blender\render-ep01-3d.bat test` (or `blender/render-ep01-3d.sh test`). It renders
   the first 11 seconds in full quality to `out/3d/ep01-test.mp4` and prints the seconds per frame
   (× about 11900 frames = the time for the whole episode).
3. Double-click `blender/render-ep01-3d.bat` (or run `blender/render-ep01-3d.sh`). It renders with Eevee
   (`eevee`, fast, about a second a frame) or, given `cycles`, path traced on the card (slower, the preview look),
   then puts frames and sound together into `out/3d/elsas-vinterland-ep01-3d.mp4`.
4. To refresh the package after changing the script: run the first two commands above, then
   `npx tsx tools/frames3d-to-mp4.ts out/ep01.timeline.json --audio-only blender/episodes/ep01/audio.m4a`
   and `gzip -9 -c out/ep01.motion3d.json > blender/episodes/ep01/motion3d.json.gz`.

**What is where** (`blender/`):

| File | What it does |
|---|---|
| `lib/kit.py` | shapes, materials and looks (Film + painterly), sky, lights, camera |
| `lib/human3d.py` | the human builder: shaped head, eyes and lids, brows, real mouth, arms, hands, legs, skeleton |
| `lib/elsa3d.py`, `anna3d.py`, `kristoffer3d.py`, `olof3d.py`, `sven3d.py`, `hare3d.py` | the characters |
| `lib/motion3d.py` | the 2D engine's per-frame motion -> 3D bone rotations, faces, camera |
| `lib/lanes.py` | depth lanes: characters step apart front to back instead of standing inside each other |
| `lib/places3d.py` | the nine places, laid out like 2D (same ground height along the walking line) |
| `lib/fx3d.py` | Elsa's 8 spells, timed like 2D, each with its own light |
| `lib/props3d.py` | carrots, basket, hat, mitten, pine cone, the hares' snowman and more |
| `lib/render_setup.py` | preview / Eevee / Cycles-on-GPU settings, glow |
| `animate3d.py`, `encode3d.py` | render a timeline; frames + sound -> MP4 (inside Blender) |
| `sheets3d.py`, `lineup3d.py`, `action_sheet3d.py`, `places_test.py`, `look_test.py` | approval sheets |
| `tests3d.py` | checks: every character builds, every expression and mouth works, poses move the hands |

## Extending (later steps)

- **New background:** add a file in `src/backgrounds/` and register it in `index.ts`. It's then allowed in scripts automatically.
- **New action:** add a case in `src/motion/index.ts` (`ACTIONS`, `ACTION_DURATION`, `actionFrame`).
- **New character:** add `src/characters/<id>.ts`, register it in `index.ts`, add a voice in `src/voices.ts`, then run `npm run sheets`.
- **4-minute episodes:** a script already holds several `scenes`. The episode template (intro → problem → three tries → solution → godnatt) becomes a script generator on top of the same schema.
- **Props, music and an LLM script agent** plug in on top of the timeline. None of them requires changing the renderer.
