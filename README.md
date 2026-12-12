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
   npm run episode -- scripts/ep04.json --timeline-only --yes  # voices + timeline only (out/ep04.timeline.json), no video
   ```
   A full 6½-minute episode takes about 15 minutes to render on 4 cores (drawing the frames is the slow part); a draft about 6.
   The run then does everything by itself:
   1. It validates the script against the library: only existing characters, backgrounds, actions and expressions; short lines; only speaking characters get lines.
   2. It generates the voices. Each line is cached under a hash of text + voice + model + settings, so **only changed lines are generated again**. The recorded takes (`cache/tts/<key>.json` + `.mp3`) are committed, so a fresh checkout renders with the same takes and no credits; `cache/` is otherwise ignored, so add new takes with `git add -f` (fake `.wav` takes and pitched or joined copies are rebuilt and stay out).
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
              { "character": "anna", "x": 0.7, "depth": 0.5 } ],            // depth: 0 = front (default) … 1 = at the back
    "beats": [
      { "type": "move", "character": "elsa", "to": 0.38 },                                  // walk in
      { "type": "move", "character": "elsa", "to": 0.45, "depth": 0.8 },                    // further into the place
      { "type": "move", "character": "anna", "to": { "character": "elsa", "side": "right" }, "gait": "run" },
      { "type": "line", "character": "anna", "text": "Elsa. Andas med mig. In…", "action": "holdHand", "toward": "elsa" },
      { "type": "line", "character": "narrator", "text": "Och så andades de." },          // voice-over
      { "type": "line", "character": "kristoffer", "text": "Jag luktar morot!", "voice": "sven-voice" },
      { "type": "line", "character": "anna", "text": "Godnatt, Stjärna.", "say": "Godnatt, Sjärna." },  // say: respelt for the voice only; the screen keeps text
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
| gaits (`move`) | `walk`, `run`, `tiptoe`, `hop`, `slide`, `trot`, `gallop`, `skate`. Each body type does its own version: Olof hops, Sven trots and gallops, and on skates Olof and Sven just slide. |
| actions | `wave` `jump` `surprised` `nod` `point` `clap` `hug` `holdHand` `laugh` `fallLaugh` `think` `shrug` `crossArms` `dig` `sniff` `lookAround` `shiver` `dance` `sneeze` `breathe` `shakeHead` `highFive` `munch` `prance` `sitDown` (with `"hold": true` the character stays seated until the scene ends, e.g. falling asleep at the end of an episode; `hold` works for any action) `headOff` `tailWag` `crossEyes` (looking at your own nose) `bounce` `flopBack` `unwrap` `holdUp` `shakeGlobe` `sledRide` (sit on a sled; give it `seconds` for the whole ride) `headHop` `teeter` (wobbling for balance on new skates) `lieDown` (lies on the back, the head toward `toward`; in a bed: start the character `on` it; a long one ends by sitting up with a start) `sitUp` (sitting up in bed under the quilt: sinks a little, leans back, legs hidden; give it `seconds` to sit through a scene until the next `lieDown`, up to 120 s). If a character can't do one, they do the closest thing instead. |
| expressions | `neutral` `glad` `ledsen` `forvanad` `fundersam` `skrattar` `blyg` `stolt` `somnig` (sleepy, still blinks) `sover` (asleep: eyes shut, no blinking) `frustrerad` |
| magic (`magic` beat) | `snowflakes` `frostWave` `iceBridge` `iceSlide` `snowCreature` `nightLight` `frostWriting` `wobble`, and from episode 2 `frostStar` (a frost star breathed onto a window at `at`/`height`; stays), `iceStar` (shaped in her hands, floats up to `at`/`height` and stays glowing), `frostBreath` (frosty breath onto something, e.g. warm porridge) and `globeSnow` (snow swirling in the snow globe the caster holds) |
| places (`background`) | `snowy-hill`, `snowy-hill-night`, `cabin` (Kristoffers stuga), `cabin-night` (Kvällsstugan), `forest` (Granskogen, wide), `stream` (Bäcken), `big-spruce` (Stora granen), `hill` (Backen: hilltop + slope), `backen` (Backen: the whole long sledging slope, from the top far above the screen down to the flat; 3.6 screens wide), `slottet` (Slottet, from the garden in front of the gate; wide), `slottet-night` (Slottet på kvällen), `systrarnas-rum` (Elsas och Annas rum; wide, indoors), `systrarnas-rum-night` (the same at bedtime), `koket` / `koket-night` (Köket), `familjerummet` / `familjerummet-night` (Familjerummet, with the fire), `istornet` / `istornet-night` (Istornet, Elsa's ice workshop; the magic cue by day), `tronsalen` / `tronsalen-night` (Tronsalen: 1.6 screens wide, the doors at the left, the thrones at the right), `stortorget` / `stortorget-night` (Stortorget, with the ice rink and the clock tower), `hamnen` / `hamnen-night` (Hamnen, on the quay), `issjon` / `issjon-night` (Issjön, Kristoffer's ice lake; characters stand on the ice), `slottstradgarden` / `slottstradgarden-night` (Slottsträdgården, with the castle behind and the frozen pond in front to skate on; wide), `stjarntornet` / `stjarntornet-night` (Stjärntornet, the observatory with the roof hatch; one screen wide so the view through the telescope is centred), `stora-salen` / `stora-salen-night` (Stora salen, the feast hall: 1.8 screens wide, the fire and the king's chair at the left, the doors at the right; characters further in than depth 0.45 are at the long table), `matsalen` / `matsalen-night` (Matsalen, the everyday dining room; characters further in than depth 0.4 are at the table), `borggarden` / `borggarden-night` (Borggården, the castle courtyard from inside the gate, with the well and the royal sleigh), `harangen` / `harangen-night` (Harängen, the hare kids' meadow, with Stora granen far off and the stump to stand on: `on: "stubben"`; wide), `frusna-forsen` / `frusna-forsen-night` (Frusna forsen, the frozen falls, with the frozen river to stand on; wide), `entrehallen` / `entrehallen-night` (Entréhallen, the castle's entrance hall with the grand stair), `biblioteket` / `biblioteket-night` (Biblioteket, the castle library; characters further in than depth 0.4 are at the lesson table), `stallet` / `stallet-night` (Stallet, the castle stable with the horses, Sven's stall and the royal sleigh; wide), `bageriet` / `bageriet-night` (Bageriet, inside the bakery on Stortorget; characters further in than depth 0.35 are behind the counter), `stavkyrkan` / `stavkyrkan-night` (Stavkyrkan, the stave church on its hill above town), `slottsbacken` / `slottsbacken-night` (Slottsbacken, a landing on the winding street up to the castle), `kalkbacken` / `kalkbacken-night` (Kälkbacken, the castle's sledging slope, with the castle at its foot; wide), `vardshuset` / `vardshuset-night` (Värdshuset, the inn by the harbour; characters further in than depth 0.4 are at the table), `storgarden` / `storgarden-night` (Storgården, the farm with the barn, cows, hens, the goat on the woodpile, the haystack and the windmill far off; wide. Stand on top of the haystack with `on: "hostacken"` at depth 0.25; characters further in than depth 0.4 behind it are in the hay up to the chest, which is how one jumps in the hay), `lekrummet` / `lekrummet-night` (Lekrummet, the playroom with the rocking horse and a model of the castle), `familjerummet-jul` / `familjerummet-julbord` (Familjerummet on Christmas Eve, and with the Christmas table in front), `kartan` (the map of the kingdom on the king's desk, close up, one screen: `mapToStage(mx, my)` in `src/backgrounds/map.ts` gives a prop's `x`/`height` for a point on the map, for dots, a ring or the little sled travelling along a road), and, each with a `-night` version: the castle's rooms `kapprummet`, `arbetsrummet`, `portrattgalleriet`, `skafferiet`, `vinden`, `hemliga-trappan`, `foraldrarnas-rum`, `gastrummet`, `langa-korridoren`, `trapphallen`, `balsalen`, `balkongen`, `badrummet`, `pysselrummet`, `musikrummet`, `sagorummet`, `kladkammaren`, `syrummet`; the cellar `gamla-forradet`, `matkallaren`, `vedboden`, `kallargangen` (2.4 screens wide), `saftkallaren`, `iskallaren`, `potatiskallaren`, `julforradet`, `sommarforradet`, `skidforradet`, `brunnskammaren`, `hemliga-gangen`, `verkstaden`; the grounds `porten`, `kokstradgarden`, `utsikten`, `klipptrappan`, `slottsbryggan`, `istornet-ext`, `stjarntornet-ext`; the capital `klocktornet`, `fisktorget`, `packhusen`, `fyren`, `skolan`, `leksaksboden`, `godisbutiken`, `kvarnen`, `smedjan`, `parken`, `batvarvet`; the kingdom `norrskensfjallet`, `fjallpasset`, `storsjon`, `urskogen`, `fiskelaget`, `fyrudden`, `salskaren`, `havsgrottan`, `sandviken` (summer), `vaderkvarnen`, `faboden` (summer), `alvby`, `midsommarangen` (summer); and the neighbour lands `solon` (summer), `blomsterslatten` (spring), `tradlandet` (autumn), `angoarna`, `isvidderna`. `title-night` |
| camera shots (`camera` beat) | `auto` (frames everyone), `wide`, `group` (+`on: [..]`), `medium`/`close`/`follow` (+`on: "anna"`) |
| props (`prop` beat) | `carrot`, `christmas-carrot`, `carrot-basket`, `pine-cone`, `mitten`, `hat`, `sled`, `lantern`, `cocoa`, `hare-snowman`, `drake-med-paraply`; Christmas props in `src/props/christmas.ts` (sleds, presents, hats, the snow globe…); birthday props in `src/props/birthday.ts` (the cake, skates and skate blades, snow lanterns, the planet telescope and the views through it, Stjärntornet's roof hatch, a blanket, Anna's duvet for lying in bed with `flopBack`); episode 4's props in `src/props/farm.ts` (Anna's telescope views: the clock tower, upside down, tiny, Storgården by day and in the evening; dots, a ring and a little sled for the map; the honey jar, a mug of milk, a towel, a frosty towel, a tuft of hay, the sled for seven turned round for going home); plus any you add (see `docs/prop-generator.md`) |
| more characters | `snowhare` (made by magic), `harunge1`–`harunge3` (the hare kids), from episode 4 `stina` (Stina at Storgården: red dotted kerchief, yellow shawl, apron; speaks) and `stjarna` (Getrud's kid Stjärna, a goat kid with a bell; doesn't talk, bleats with the `bleatSmall` effect) |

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
- **Terrain:** on `hill` (Backen), characters stand on the plateau and follow the slope down to the right; on `snowy-hill` (Snökullen), they stand highest on the round top in the middle and lower towards both sides.
- **Tall places:** `backen` reaches far above the screen (`top` in a place): the camera rises and sinks so everyone stays in the picture, and `follow` rides down the hill with them. Riders in a sled that follows the slope (`follow` with tilt, everyone in `sledRide`) sit along the tilted sled and tilt with it.
- **Depth:** characters and props stand at a `depth` from 0 (the front, default) to 1 (the back: by the back wall indoors). Further in is smaller, higher up in the picture and moves with the parallax of the back, and whoever is further in is drawn behind whoever is in front, so a group can stand in rows. Set it in the cast, on a `move` (a move to a character takes their depth), or on a `prop`. Held props follow their holder. Walking straight in or out keeps facing the front (the characters have no back view). Magic stays at the front.
- **Furniture:** places can have furniture drawn among the characters at its depth, and surfaces to stand, sit or lie on. In `systrarnas-rum` the beds stand at the back wall: `{ "character": "anna", "x": 0.975, "depth": 1, "on": "annas-sang" }` with a held `lieDown` toward `left` is Anna asleep under her duvet; a `move` without `on` takes her out of bed again (`elsas-sang` is Elsa's). In `gastrummet` Kristoffer lies in the guest bed (`on: "gastsangen"`, x 0.33, depth 1); its quilt reaches the floor, so a move without `on` at the same place, as he sits up, followed by a `sitUp` (with `seconds` until he lies down again) leaves him sitting up in bed with the quilt to his chest (episode 4).
- **Transitions:** each scene opens with a snowflake transition (`"transition": "snowflake" | "fade" | "cut"`).
- **Camera:** the camera frames everyone automatically and follows walkers. It never crops the scene: it doesn't push in (`MAX_ZOOM` in `src/render/camera.ts` is 1), so on a wide place it pans instead. `group`, `medium` and `close` (`{ "type": "camera", "shot": "close", "on": "sven" }`) lean the framing toward that character; `auto` leans toward whoever is talking when not everyone fits; `wide` shows the whole screen width; `follow` tracks a walker.
- **Props:**
  - Place one: `{ "type": "prop", "id": "korg", "prop": "carrot-basket", "x": 0.5 }`.
  - Hold one: `{ "type": "prop", "id": "julmorot", "prop": "christmas-carrot", "attach": { "character": "sven", "part": "head", "at": [222, 322] } }`.
  - Turn a held prop with `attach.rot` (a cake held level, a telescope held out).
  - Ride along: `{ "type": "prop", "id": "pulka", "follow": { "character": "kristoffer", "dx": -0.23 }, "layer": "front" }` keeps a sled under its riders, on the ground and tilted with the slope.
  - Move, drop or hide: use `x`/`height`/`tween`, `drop: true` or `hide: true`.
- **Furniture among the characters:** a place can have furniture in depth (`furniture` in `src/backgrounds/index.ts`), such as the beds' quilts in Elsas och Annas rum, drawn over whoever lies in the bed, and surfaces to stand, sit or lie on (`on: "elsas-sang"`, `on: "annas-sang"`). The Christmas table in `familjerummet-julbord` is drawn in front of the family, so they read as sitting at it; its top is at `height: 0.2037`.
- **Example:** `scripts/reels/world-reel.json`. Overview sheets: `design/sheets/places.png` (`npx tsx tools/places-sheet.ts && node tools/render-sheets.cjs places`) and `design/sheets/props.png`.
- **The world:** every place the show can go (castle, capital, kingdom, neighbour lands) is designed in `docs/world-design.md`, with five map levels drawn from `design/world/world.json` (`node tools/world-maps.cjs --png`; clickable atlas: `design/world/atlas.html`).
- **The children's site:** the maps for children to explore, where tapping a place opens its scenes, drawn live (day and evening, drag or arrows to look around wide places). `npm run site` builds it into `out/site`; `.github/workflows/pages.yml` publishes it to GitHub Pages on every push to the main branch that touches the places or the maps (turn on once: Settings → Pages → Source: GitHub Actions). Games live on the map too (a star marks their place, and its scene gets a Spela button; `tools/site/games`), made for a four-year-old who has begun to read: everything is read aloud and shown in big words, a wrong answer only gets a hint (the answer is shown after three tries), five right in a row step up a level and two shown answers in a row step back down, and each right answer gives a star:

  - **Klockan** in Klocktornet: setting and reading the clock in whole hours, half past and quarters, with the characters and places of the world.
  - **Godisbutiken**: paying with 1- and 5-kronor coins (then 10-kronor coins), and the change.
  - **Bageriet**: counting buns onto a plate, then sharing them evenly between two, three and four, one bun at a time.
  - **Storgården**: counting animals up to 5, 10 and 20, more and fewer, who says what, and which young belongs to which mother.
  - **Skolan**: finding letters, the first sound of a word, reading a word to its picture, and spelling ELSA, ANNA, OLOF, SVEN and short words.
  - **Skattjakten** at Kristoffers stuga: on the real map of the kingdom, left and right, up and down, then north, south, east and west, then two steps.
  - **Årstidsländerna** on Blomsterslätten: the four neighbour lands each keep a season (Blomsterslätten spring, Solön summer, Trädlandet autumn, Isvidderna winter); things to their season, the seasons, the months and the weekdays in order.
  - **Musikrummet**: playing back a tune on three, then five coloured keys (one note longer each time), and drumming back a rhythm.
  - **Stjärntornet**: the planets by name, in order and in riddles; joining the stars into Karlavagnen, Lilla björnen, Kassiopeja, Orion, Svanen and Tvillingarna; the hard shapes by their proper names (pentagon, hexagon, heptagon, oktagon, romb, parallellogram, parallelltrapets, halvcirkel, ellips), their corners, and the solids.
  - **Klädkammaren**: the weather, dressing Anna for it, reading plus and minus degrees on a thermometer, and clothes for the temperature.

  **The episodes** play in **Sagorummet** (a film badge on the map, a Film button in the title bar, Titta på film in its scene): a shelf of the finished episodes with their posters, and a player that remembers where she stopped, can show the lines as text (subtitles made from the timeline) and offers the next episode at the end. The player is the phone's own, so on an iPhone or iPad its AirPlay button (and Visa på tv:n) sends the film to an Apple TV or a TV with AirPlay; in Chrome on Android the same button offers a Chromecast. To put an episode there, after rendering it:
  ```bash
  npm run publish-episode -- ep04 --upload   # out/ep04.mp4 -> a web copy (H.264 + AAC, faststart) uploaded to Cloudflare R2,
                                             # plus episodes/ep04.json (its entry and link), ep04.jpg (poster) and ep04.vtt (text)
  ```
  then commit `episodes/ep04.*` and merge into the default branch (the whole routine, for any session: `.claude/skills/publish-episode/SKILL.md`). One file per episode, so sessions publishing different episodes never conflict. The videos are too big for git (and cloud sessions may not write GitHub releases), so they live in Cloudflare R2: the bucket and the folder in it are set in `tools/site/hosting.json`, the token comes from `CLOUDFLARE_R2_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (an account token with *Workers R2 Storage: Edit*), and the public address is asked of Cloudflare. Each version gets a new name (its content's hash), so no phone or TV plays an old copy, and the one before is removed.

  **On Cloudflare:** the site is also served by a Cloudflare Worker (`wrangler.jsonc`, `worker/index.ts`), built from GitHub by Workers Builds (build command `npm run site`, deploy `npx wrangler deploy`; every pushed branch gets a preview address). The Worker serves `out/site` as static files and the videos from R2 under `/media/<key>`, with byte ranges for seeking and AirPlay, so the bucket needn't be public. The player uses `/media/` on Cloudflare and the bucket's public link on GitHub Pages and locally, and falls back to the public link if `/media/` fails. Try it locally: `npm run site`, `npx wrangler r2 object put elsa-show/<key> --file out/web/<id>.mp4 --content-type video/mp4 --local`, then `npx wrangler dev`.

  The games after Klockan share one frame (`shell.ts`: the bar, the one who asks, the levels and the rules above); each game gives its levels and makes its rounds. Progress is kept in the browser only. Everything the games say is recorded with the narrator's voice (`npx tsx tools/site-voice.ts --yes` records new sentences into `assets/site-voice`; a test checks none is missing), and checked on the voice review page (see *Voice review for the games*).

Sound, made in code (free; `src/audio`):
- **Music:** cues are `theme` (the intro jingle), `morning`, `mystery`, `magic`, `lullaby`, `birthday` (a festive fanfare) and `waltz` (a skating waltz), all original and in F major. Change music with `{ "type": "music", "cue": "mystery" }`; it plays until the next music beat. Without music beats, a cue is chosen per place.
- **Effects, automatically:** footsteps for every gait (Sven's hooves jingle his collar bell), sounds for actions (munching, sniffing, landings in the snow, claps), magic (chimes, a glassy clink per bridge block, swishes) and scene transitions.
- **Place sound:** wind, the trickling stream, birds in the forest, the crackle at the evening cabin.
- **Extra effects** when the script wants them: `{ "type": "sfx", "sound": "snort", "character": "sven" }`. Available sounds are in `src/audio/sfx-names.ts`.
- **The mix:** sounds come from where the character stands, and music and place sound dip under dialogue (about 19 dB below the voices).
- **Caching:** the soundtrack is cached by the timeline's content. `--no-sound` gives voices only.
- **The intro:** `npm run episode -- scripts/intro.json`.
- **Episode 1:** `npm run episode -- scripts/ep01.json` (intro, title card and all 11 scenes of "Var är Olofs morot?", about 8 minutes).
- **Episode 2:** `npm run episode -- scripts/ep02.json` ("Äntligen julafton!", about 6 minutes; screenplay in `docs/episode-2-script.md`).
- **Episode 3:** `npm run episode -- scripts/ep03.json` ("Grattis, Anna!", about 7 minutes; the script is `docs/episode-3-script.md`).
- **Episode 4:** `npm run episode -- scripts/ep04.json` ("Vad ser du, Anna?", about 9 minutes; the script is `docs/episode-4-script.md`).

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

There is one fixed voice per character, set in `src/voices.ts`: Elsa = Jessica, Anna = Bella (stability 0.75), Olof = Charlie, Kristoffer = Chris, narrator = Will, the king (`pappa`) = George, the queen (`mamma`) = Matilda, Stina = Sarah (from episode 4, steady like the others). Since episode 2, Elsa, Olof, Kristoffer (and his Sven voice), the king and the queen use `eleven_multilingual_v2` with steadier settings, and each of their lines is voiced with the lines before and after it in the scene as context (`src/tts/context.ts`): they sounded clearly more Swedish that way (`docs/audio/ep02/rösttest-ab.html`). Anna and the narrator stay on `eleven_turbo_v2_5`. That model costs 1 credit per character instead of 0.5. No audio processing, except the Sven voice, which is pitched up (×1.25, `post.pitch`) since episode 4 so it doesn't sound like Kristoffer's own; Olof and the Sven voice are 5% faster, everyone else at natural speed. A line the voice says wrong can carry `say`, a respelling for the voice only ("Vi tar med oss…" for stress, "ko-unge"); the lines around it are still voiced with its written text as context, so only that line is recorded again. A `say` with `|` ("Pro|sit!") is voiced in parts, each on its own, and joined with the pause between them cut out: for a word the voice only gets right in pieces (`src/tts/index.ts`). To check how Swedish and how steady the voices sound, run `tools/voice-manifest.ts` and `tools/voice-check.py` (see their headers).
`npm run voices -- anna` generates short test lines for that character's candidates and writes `out/voices/index.html`.

## Other commands

```bash
npm run tableread -- docs/episode-1-script.md [--fake] [--yes]  # voice a screenplay -> out/*-tableread.mp3 + transcript
npm test                 # schema, lip sync, timeline, rendering
npm run typecheck
npm run sheets           # rebuild the rig parts + character sheets (design/sheets/*.png)
npx tsx tools/preview.ts out/proto.timeline.json 12   # quick frame strip -> out/proto.preview.html
npx remotion studio src/remotion/index.ts             # interactive preview (Remotion Studio)
npm run review -- ep03   # review clips for feedback -> out/review/ (see below)
```

### Review page

`npm run review -- ep03` cuts the rendered episode into one video per scene and lists every line (a chorus is one
line) and every stretch without lines, numbered #1, #2… through the episode, with each line's voice on its own.
`out/review/` is a page (`tools/review/index.html`) published as a claude.ai artifact: per scene the video and,
under it, the numbered list. Tap a number to play that line in the scene, the speaker icon for the voice alone, the
line itself to mark it *Bra* or *Åtgärda*, tag what is wrong (Röst, Ljud, Musik, Bild, Rörelse, Timing) and write a
note; each scene also has a row for the scene as a whole. Feedback is saved in the artifact's database (collection
`feedback`, doc `<episode>~<item id>`, with the number in `n`), so Claude can read it and mark items as fixed
(`resolved`, `reply`); *Kopiera feedback* gives the same as plain text. After a new render, run the command again and
republish `out/review/`.

### Voice review for the games

Every game that speaks lists what it says in `tools/site/games/voices.ts` (one entry per game, its sentences in the
game's own groups, e.g. *Ledtrådar*). `tools/site-voice.ts` records them all with the narrator, and
`npm run voice-review` builds `out/voice-review/`: a page (`tools/voice-review/index.html`) published as a claude.ai
artifact, with every sentence of every game, numbered per game (#1, #2…) and grouped. Tap a number to hear it, mark it
*Bra* or *Åtgärda*, tag what is wrong (Uttal, Betoning, Tempo, Ton, Hack eller brus, Klipps av, Fel ord) and write a
note. The bar at the bottom steps through the lines: *Spela*, then *Bra* moves on to the next unreviewed line and plays
it (keys: space, 1, 2, arrows); *Spela gruppen* plays a whole group. Feedback is saved in the artifact's database
(collection `voice`, one doc per sentence, doc id = the line's `key`) together with the recording it was given for, so
a new take shows as *Ny tagning* and asks to be heard again. Fixes go into `assets/site-voice/fixes.json`, per
sentence: `take` for a new take (`npx tsx tools/site-voice.ts --retake=list.json --yes`, list.json an array of
sentences) or `say` for a respelling the narrator says instead (the game still shows the written sentence). Then
record, run `npm run voice-review` again and republish `out/voice-review/`.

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
- `--dry` poses every frame (characters, props, magic) without rendering: it finds a crash in minutes per scene
  instead of halfway through a night's render. Run it after changing the 3D code.

**The final episode on a graphics card** (the family computer's RTX 2060 Super):
1. Install Blender 5.3 (5.2 LTS works too) and get this repository (it contains everything needed: `blender/episodes/ep01/`
   holds the episode's motion and its mixed sound, so no Node, voices or API keys are needed there).
2. First a quick check: run `blender\render-ep01-3d.bat test` (or `blender/render-ep01-3d.sh test`). It renders
   the first 11 seconds in full quality to `out/3d/ep01-test.mp4` and prints the seconds per frame
   (× about 11900 frames = the time for the whole episode).
3. Double-click `blender/render-ep01-3d.bat` (or run `blender/render-ep01-3d.sh`). It renders with Eevee
   (`eevee`, fast, about a second a frame) or, given `cycles`, path traced on the card (slower, the preview look),
   then puts frames and sound together into `out/3d/elsas-vinterland-ep01-3d.mp4`.
4. To refresh the package after changing the script: run the first two commands above, then
   `npx tsx tools/frames3d-to-mp4.ts out/ep01.timeline.json --audio-only blender/episodes/ep01/audio.m4a`
   and `gzip -9 -n -c out/ep01.motion3d.json > blender/episodes/ep01/motion3d.json.gz`.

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
