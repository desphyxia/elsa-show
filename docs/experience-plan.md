# Proposal: Elsas Vinterland as a whole experience

Status: **proposal, waiting for the family's choices** (section 10). Written 2026-11-30.

The show today is a pipeline: script in, MP4 out. This proposal turns it into a world Elsa (about 4) lives in a
little: she watches it, plays it, makes things for it, and finds it in her own home. The focus is **imagination,
creativity and learning**, with telling the time as the first learning thread.

## 1. The idea: a loop, not a screen

```
   WATCH  ──►  DO  ──►  MAKE  ──►  back into the show
  a short      something    a drawing, an idea,     her drawing hangs in the castle,
  episode      at home      her voice, a story      her idea is next week's episode
```

Every episode ends by handing off to something away from the screen, and what she makes there comes back into the
show. The show is where things start; most of the time is spent away from the screen.

## 2. Principles

1. **Short screens, long play.** Episodes stay 2–7 minutes. No autoplay of a next episode, no streaks, no rewards
   for screen time. Watching together is the default, because a parent talking about it afterwards is what turns
   watching into learning.
2. **She is a co-creator, not only a viewer.** The show already takes her ideas ("Elsa decides what happens", the
   prop generator). We make that loop visible and regular.
3. **The same world on screen and at home.** The clock on her wall is Klocktornet's clock. The map on her wall is
   the show's map. The night light is Elsa's snowflake.
4. **Learning lives inside the story.** There are no quizzes. A character gets it wrong (usually Olof), and she gets
   to be the one who knows. Each idea comes back across episodes in small steps, and we never test her.
5. **Calm and safe**, as in the style guide: nothing scary, no flashing, and magic that follows feelings.
6. **Her things stay private.** Photos, drawings and recordings of her live in a git-ignored `home/` folder. They are
   never sent to an API and never voice-cloned, and they never appear in anything shared outside the family.

## 3. Four parts

| Part | What it is | Ties to |
|---|---|---|
| **A. Episodes with a learning thread** | normal episodes where a theme runs through the story (the clock first) | the existing pipeline |
| **B. Hemma i Vinterland** | physical things made from the show's art: a clock face, a map poster, story cards, colouring pages, letters from the castle | her room, outings, daily routine |
| **C. Elsas egna** | her ideas, drawings and voice inside the show | creativity |
| **D. Slottsfönstret** | a small tablet app: an interactive clock tower, the map, a stage to play with the characters | play, and practice without pressure |

## 4. The clock thread

The world already has **Klocktornet** on Stortorget, whose chime marks the hours (it is in the capital's place sound).
It becomes the centre of the thread. Every step has the same three sides:

| Step | In the show | At home | In the app |
|---|---|---|---|
| **0. Parts of the day** (morning, day, evening, night) | the places' day and `-night` versions; the narrator names the time of day | routine picture cards (wake up, breakfast, outside, snack, bath, godnatt) put in order on the fridge | put the day's cards in order |
| **1. The short hand: whole hours** | Klocktornet chimes the count: BONG, BONG, BONG means three o'clock. "Klockan tre får Sven sin morot." | count the chimes with the app, or a real church bell; her own clock (below) | drag the short hand; the tower chimes and a character says the time |
| **2. Halv** | the Swedish "halv fyra" (= 3:30, *halfway to four*) is a running joke: Olof thinks halv fyra is two | the long hand points down: "halvvägs" | "Set the clock so Olof is in time for the sled race" |
| **3. Kvart över / kvart i** | a quarter of a pie, cut up in Köket | cut a paper-plate clock into quarters | the same game, quarters |
| **4. How long is a while?** | "Sven has to wait a quarter of an hour for his carrot" (an episode about waiting) | a visual timer for real waiting ("om en kvart") | the timer screen |

**Pace:** one step every few weeks, and only when she wants more. In Swedish schools hel and halv are a typical
first-grade goal. At four, steps 0–1 are a big win and step 2 is a stretch. Steps 3–4 can wait a year.

**Her own clock (the strongest real-world tie):**
- A tool, `tools/print/clock-face.ts`, draws a print-ready clock face in the show's style. It puts numbers 1–12 in
  an inner ring (the same colour as the short hand) and minutes in an outer ring (the long hand's colour). Small
  character pictures sit at her routine times: Olof's frost coat at breakfast, Sven's carrot at snack time, the
  night-light snowflake at bedtime.
- You print it (30 cm) and fit it with a cheap quartz clock movement and hands (an *urverk*, from hobby shops).
- **One file, `home/routines.json`, holds her real times.** The clock face, the episodes ("klockan sju är det
  godnatt") and the app all read it, so the show tells her day the way her day actually is, much as `world.json`
  keeps the maps in agreement.

## 5. More threads later (same pattern)

| Thread | In the show | At home |
|---|---|---|
| **Numbers and counting** | counting chimes, carrots and snowflakes; frost writing draws numbers | the advent calendar (section 8) |
| **Letters** | frost writing spells E-L-S-A and the names of places | her name in frost on a cold window, made with a finger and her breath |
| **Ice and snow (science)** | "how does Elsa's magic work?": the magic stays magic, but the ice behaves like real ice | freeze coloured water in moulds, put salt on ice, catch snowflakes on dark fabric under a magnifying glass, race ice cubes to melt |
| **Seasons and the calendar** | the world's seasons and festivals already follow the Swedish year (section 7 of `world-design.md`) | a wall calendar with the show's festivals |
| **Feelings** | Elsa breathes to calm her magic (episode 1) | "breathe like Elsa" when upset; a calm-down snow globe |
| **Maps and directions** | the travel map moment (`world-design.md` rule 6) | the map poster: a sticker on each place she has "visited" |

## 6. Hemma i Vinterland: things to print and do

Everything is generated from the show's own art, so it stays in the show's style:

- **Colouring pages.** The rigs and backgrounds with the fills removed and the navy outlines kept: every character
  and every place, made automatically (`tools/print/colouring.ts`).
- **The map poster.** The kingdom map (level 2) at A2 for her wall.
- **Sagokorten (story cards).** A deck with characters, places, magic and "something goes wrong" cards. She draws
  three ("Sven + Bäcken + ice bridge"), you tell the story together, and if she likes it, it becomes an episode.
  This is the most direct way to train imagination, and it needs no screen.
- **Letters from the castle.** Now and then a real envelope arrives, with a seal and frost-writing letters. It comes
  from princess Elsa, with a little request: "Sven's sled broke. Can you draw him a new one?" Her answer shows up in
  the next episode (section 7).
- **Treasure hunts.** An episode can end with "Sven has hidden something at your house…". You hide it, and the clues
  are pictures (she doesn't need to read).
- **Real places get show names.** The hill where you sled is "our Snökullen", and a big spruce in the park is
  "Stora granen". Outings echo episodes: after a Bageriet episode you bake together, and after Issjön you look at ice.
- **The bedtime ritual.** The `nightLight` snowflake becomes a real night light. The godnatt scene in
  `systrarnas-rum-night` shows her bedtime on the clock.

## 7. Elsas egna: her things in the show

| What | How | New code |
|---|---|---|
| **Her ideas become episodes** | a weekly "idéstund" (from story cards, play or a dream). The planned script agent turns the idea into JSON, and a `--draft` render is ready the same day. | the LLM script agent (already planned in the README) |
| **Her drawings hang in the castle** | you scan her drawing; it's framed on the wall of Pysselrummet or Elsas och Annas rum, or held up by a character ("Titta vad jag fick!") | a `gallery` slot in interior backgrounds that loads `home/gallery/*.png` (git-ignored) |
| **Her inventions become props** | already works: the prop generator (`docs/prop-generator.md`, e.g. `drake-med-paraply`) | none |
| **Her voice** (optional) | a real recording, not a clone: she is the voice of Klocktornet counting "ett, två, tre…", or she says the last "Godnatt" | an `"audio": "home/voice/<file>.wav"` option on a line, which skips the TTS |
| **She answers the characters** | a character turns to the camera: "Elsa, vad är klockan?", then a 3-second pause, then the answer. Use it once or twice per episode, no more. | none (`pause` beats exist); maybe a `lookAtCamera` action |
| **She names the kingdom** | the open naming question (`world-design.md` §11) is settled by her, in a "Namnfesten" episode | none |

## 8. Slottsfönstret: the app

A small web app for the tablet. It works offline and has no accounts, no ads and no autoplay. `src/render/frame.ts`
is already pure SVG, so the app can draw **the same rigged characters live** in the browser, with no new art needed.

| Screen | What she does |
|---|---|
| **Kartan** | taps a place on the picture-book map to see it, its characters and its episodes (from `atlas.html`) |
| **Klocktornet** | drags the hands; the tower chimes the hour count and a character reads the time aloud; small "set the clock so…" tasks from the episodes |
| **Scenen** | drags characters into a place and taps to make them wave, jump, slide or do magic. **"Spela in" saves her play as a script**, which renders into a real clip of the show. This is the creative bridge: her play becomes an episode. |

The parent sets a time limit. When it runs out, the castle lights go out softly: "Nu sover slottet."
The time phrases are pre-voiced once: 12 hours × 4 (hel, halv, kvart över, kvart i) plus about 20 reactions is
about 1,500 characters, about 750 credits, paid once and cached.

## 9. Start now: December

Today is 30 November, and December is the Swedish month of counting days, which makes it a natural start for the
time thread. Recommendation: **Slottets adventskalender**.

- **A poster:** the castle front (`slottet`) with 24 numbered windows. She opens one each day, which practises
  number recognition and counting the days to Christmas.
- **Most windows hold something to do:** a colouring page, a letter from the castle, an ice experiment, a baking
  day, or a story-card evening.
- **Four short episodes** (1–2 minutes each) on the Sundays and Christmas Eve:
  - Dec 6, 2nd Advent: Klocktornet is introduced, and Olof can't wait.
  - Dec 13, 3rd Advent and Lucia: the Lucia train in the castle at dawn ("klockan sex, när det är mörkt").
  - Dec 20, 4th Advent: Sven waits for something, a first taste of "how long is a while".
  - Dec 24, Christmas Eve: Jul in Stora salen, where her drawing hangs on the wall.
- **Cost:** about 15 lines each is about 600 characters, so about 300 credits per episode and about 1,200 in total.
  That fits easily in the free plan's monthly 10,000.
- **Tomorrow (1 Dec):** a letter from the castle announcing the calendar is enough. Producing it needs only a printer.

New backgrounds this needs: `stortorget` with Klocktornet, which is already next in the build order (§9 of
`world-design.md`), and `stora-salen` for Christmas Eve.

## 10. Phases

| Phase | When | Content | You get |
|---|---|---|---|
| **1. December** | now – Dec 24 | the advent poster, letters, colouring pages tool, `stortorget`, 4 mini-episodes | a calendar that runs all month |
| **2. The clock** | Jan – Feb | `routines.json`, the clock-face print, steps 0–2 in 3 episodes, the Klocktornet app screen | her own clock on the wall, and an app screen |
| **3. Her things** | Mar – Apr | the drawing gallery, recorded voice lines, story cards, the Scenen app screen | her drawings and voice in the show; her play becomes clips |
| **4. More threads** | spring onwards | ice science as the snow melts, letters, seasons in the renderer | one new thread at a time |

## 11. Choices for you (and Elsa)

1. **December:** start the advent calendar as above, a smaller version (poster and letters only), or skip it?
2. **The clock:** build our own clock (print plus clock movement), or put stickers on a clock you already have?
3. **Her routine times:** wake-up, meals, snack, bath and bedtime, for `routines.json`.
4. **Her voice in the show:** yes or no? (It would be recorded locally, never cloned.)
5. **Her drawings in the show:** yes or no? (They would be scanned into the git-ignored `home/` folder.)
6. **The tablet:** iPad or Android? (The app works on both; this only decides what I test on.)
7. **Names:** should she name the kingdom and the king and queen in an episode of her own?
