# Proposal: Episode 1, "Var är Olofs morot?"

Status: **proposal, waiting for approval to start phase 1.**

**Decisions (questionnaire):**
- **Story:** "Var är Olofs morot?"
- **Magic:** all four parts: ice building, snowflakes and frost, living snow creatures, and magic that follows feelings.
- **Narrator:** yes.
- **Free ElevenLabs plan:**
  - the current voices stay: Elsa Jessica, Anna Bella, Olof Charlie, Kristoffer Chris
  - the narrator gets a built-in voice, picked by listening to samples
  - music and sound effects are composed in code
  - the title song is instrumental (no singing)

## 1. The goal

A 4–5 minute episode you'd happily show Elsa. It should have:

- **a real story** with a mystery, jokes, a twist and a warm ending
- **characters who move all the time**: they walk, run, slide, fall over laughing, and each moves in their own way
- **Elsa's magic as the star**: big, beautiful and connected to her feelings
- **several places** and a camera that follows the action
- **Peppa tempo**: short lines, quick back-and-forth, something happening all the time. It stays calm and safe: no flashing and nothing scary.
- **rich language** for an advanced 4-year-old: real words, wordplay and running jokes

## 2. The story (recommended premise)

**Logline:** Olof wakes up and his carrot nose is gone! Everyone sets off to find it, and each friend tries it their own way. In the end, Elsa's magic shows them the way, and the answer is much sweeter than anyone thought.

Why this premise: it gives every character a clear moment.

| Character | Their moment in the story |
|---|---|
| **Elsa** | Her magic finds the answer, but only once she calms down. When she's worried, her magic goes wobbly and silly. This gently teaches "breathe calmly". |
| **Anna** | Runs off and digs everywhere at top speed. She's brave, fast and a little too quick. |
| **Olof** | Without a nose he sounds funny and is happy anyway. His body falls apart and gets put back together. |
| **Kristoffer** | Reads tracks, has a dry joke for everything, and "translates" Sven. |
| **Sven** | The main suspect, because he loves carrots, so everyone thinks he did it. In the end he gives Olof his very best carrot. That's love shown through action. |

### Beat sheet (about 4.5 min)

| # | Part | What happens | Place | Magic / action |
|---|---|---|---|---|
| 0 | **Intro** (15 s) | Title song. Elsa writes the show's name in frost. | Title card | frost writing, snowflakes |
| 1 | **Morning** (30 s) | Olof wakes and sneezes: "ATJO!" Everyone stares. "Olof… var är din näsa?" | Snökullen | sneeze, everyone jumps with surprise |
| 2 | **Problem** (20 s) | Panic, silly style. Olof without a nose: "Jag luktar ingenting! …Luktar snö nåt?" | Snökullen | Olof tips over and gets put back together |
| 3 | **Try 1: Anna's way** (35 s) | "Kom igen, vi letar ÖVERALLT!" Anna digs like a dog: snow flies, she finds a pine cone, a mitten, Kristoffer's hat. | Snökullen → forest | running, digging, snow flying |
| 4 | **Try 2: Kristoffer's way** (40 s) | "Spår berättar allt." But the new snow has covered the tracks. Sven sniffs and goes straight to… the carrot basket. MUNCH. Everyone gasps: "SVEN!" Sven droops his ears. | Kristoffer's cabin | sniff walk, accusing pointing, a sad Sven |
| 5 | **Try 3: Elsa, nervous** (35 s) | Elsa wants to help but is worried. Her magic goes wobbly: a giant snowball rolls away with Olof on top. | Forest | wobbly magic, slapstick (nobody gets hurt) |
| 6 | **Turn** (25 s) | Anna holds her hand: "Andas lugnt, Elsa." In… and out. The magic turns calm and beautiful. | Forest | breathing, the magic changes colour and mood |
| 7 | **Solution** (50 s) | Elsa makes a small **snow hare** that comes alive and sniffs around. Glittering frost makes small tracks shine: hare tracks! The snow hare hops ahead to a stream, and Elsa builds an **ice bridge**. Under the big spruce: the hare kids have built their own snowman, with Olof's nose! | Stream → the big spruce | living snow hare, glittering tracks, a growing ice bridge |
| 8 | **Warm ending** (35 s) | Olof: "Den är ju fin på honom!" He lets them keep it. Sven trots up with his very best carrot and gives it to Olof. Everyone falls over laughing in the snow. | The big spruce | Sven's gift, everyone falls over laughing |
| 9 | **Home** (15 s) | Elsa makes an **ice slide** home, and everyone slides down. "Wiii!" | Slope → village | ice slide, sliding |
| 10 | **Godnatt** (30 s) | Evening at the cabin, with northern lights. Elsa makes a snowflake night light. "Godnatt, Olof." "Godnatt… näsa." | Evening cabin | calm, slow pace, night light |

**Running jokes:**
- Olof sounds stuffed up without his nose ("Hej Elsa" becomes "Hej Elsa-hm").
- Kristoffer always says "Typiskt."
- Sven's ears show everything he feels.

**Other premises to choose from** (or one of Elsa's own ideas):
- **"Vinterfesten":** Anna plans a party in the village and everything goes wrong. Elsa's magic saves it with an ice rink and snow lanterns.
- **"Kälkbacken":** a sled race where Sven really wants to win, and learns to share the sled.
- **"Den lilla snövännen":** Elsa makes a little snow creature that runs away, and everyone has to catch it.

## 3. Elsa's magic: an effects system

Built as procedural, deterministic SVG effects in the same style (navy outline, ice-blue and white, soft pink sparkles).

| Spell | What it looks like |
|---|---|
| **Snowflake burst** | glittering snowflakes spiral out of her hands and drift down |
| **Frost writing / frost flowers** | frost patterns grow across the ground, a window or the title card |
| **Ice bridge / ice slide** | ice grows piece by piece along a path, with a shimmer |
| **Glitter frost** | a wave of glitter that makes hidden things (tracks) shine |
| **Living snow creatures** | small snow animals she shapes that come alive and play, like the snow hare in episode 1. Always cute, never scary. |
| **Night light** | a softly glowing ice snowflake that stays lit |

**The magic follows her feelings**, a rule viewers can see on screen:

- **Calm and happy:** ice-blue with pink sparkles. The magic is beautiful and does what she wants.
- **Worried:** the magic gets wobbly and silly (big snowballs, swirling flurries), never scary. She calms it by breathing.

Elsa always gets a small pose when doing magic: arms out, then hands drawing a circle.

## 4. Characters that move: animation upgrades

Today the characters only stand still and wave. They'll get:

1. **Walking and running across the stage**, with a bob, a tilt and steps, plus entrances and exits from off-screen.
2. **Turning:** the face shifts toward the direction they're going (a classic cut-out trick), and mirroring when they walk left or right.
3. **Secondary motion:** braids, capes, Olof's twigs and Sven's ears and tail follow along with a small delay and spring.
4. **About 20 new actions:** point, clap, hug, hold hands, laugh, fall over laughing, think with a hand to the chin, shrug, cross arms, dig, sniff, tiptoe, look around, shiver, slide, dance, sneeze, breathe calmly, shake the head, high-five.
5. **A personal style of moving:**
   - Anna: bouncy, big gestures, fidgets while waiting.
   - Elsa: graceful, smaller movements, hands clasped when nervous.
   - Olof: wobbly, and his body parts can come off (the nose, the head rolls).
   - Kristoffer: economical, arms crossed, a shrug.
   - Sven: a happy prance, sad ears, galloping.
6. **More expressions:** laughing (eyes like ^^), shy, proud, sleepy, mildly frustrated, and gentle tears. Also emphasis on stressed words.
7. **Automatic acting:** while someone speaks, the others react with nods, laughter and gasps, based on the expressions in the script.

## 5. World, camera and sound

- **Places (6):**
  - Snökullen (exists)
  - Kristoffer's cabin with the carrot basket
  - Granskogen
  - Den frusna bäcken
  - Stora granen (the hare home)
  - Kvällsstugan with northern lights

  Each place gets layers (foreground, middle, background) so camera moves give depth.
- **Camera:** wide shot, two-shot and close-up (the face crops already exist), gentle pans that follow someone walking, and a slow zoom on big emotions. The script says "auto" and the system chooses, or the script sets the shot. No fast cuts.
- **Transitions:** soft wipes, for example a snowflake that grows and becomes the next scene.
- **Props:** carrots, a carrot basket, a sled, a pine cone, a mitten, Kristoffer's hat, hares, the hare snowman, a cocoa mug, a lantern. They're made in the style guide's style, and the prop generator from the brief gets built here.
- **Narrator:** a warm storyteller voice introduces scenes and wraps up, as in Peppa. For example: "Det var en alldeles vit morgon på Snökullen…" and "Och så hittade de Olofs näsa."
- **Sound (made in code, free and original):**
  - sound effects: snow crunching, the magic's glitter chimes, Sven's snorts and snuffles, the "ATJO" sneeze, sliding
  - background music in a music-box and glockenspiel style
  - an instrumental intro and outro jingle

## 6. Writing and approval

1. You (and Elsa) choose the premise and anything she wants included. Done: "Var är Olofs morot?".
2. I write the script in Swedish and render it as a **readable script** (screenplay format) for you to approve.
3. A **table read**: audio only, cheap, so you can hear the dialogue and tempo before any animation.
4. Then animation. You review drafts at each phase.

## 7. Phases (each ends with something you can watch)

| Phase | Content | You get |
|---|---|---|
| **1. Story** | premise, beat sheet, script, table read | script + audio file |
| **2. Movement** | walking, turning, secondary motion, about 20 actions, personal acting styles, more expressions | an "acting reel" for each character (20–30 s each) |
| **3. Magic** | the effects system with 6 spells, magic tied to feelings | a magic reel (30 s) |
| **4. World** | 5 new places with layers, camera system, transitions, props | a fly-through of every place |
| **5. Sound** | sound effects, music, intro/outro | intro with title song |
| **6. Episode 1** | assembly, then 2–3 rounds of polish | the finished episode in MP4 |

## 8. Cost and limits

- **Voices:** about 70 lines × 40 characters ≈ 2,800 characters ≈ **1,400 credits** for a full voice pass. With rewrites, plan for 3,000–4,000 credits in total, which fits within the free plan's 10,000 per month. I'll ask before anything over 2,000 characters, as agreed.
- **Voice quality:** native Swedish voices would make a big difference, but the free plan doesn't allow them through the API (see the questionnaire).
- **Rendering:** a 4.5-minute episode takes about 5–8 minutes to render here.
- **Originality:** the story, the places and the magic are our own. We avoid recognisable scenes and songs from existing films (no ice palace on a mountain, no eternal winter, and so on).
