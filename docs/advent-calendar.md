# Slottets adventskalender 2026

Status: **printables done** (2026-11-30). The four short episodes are still to make.

The first piece of the experience plan (`docs/experience-plan.md`, section 9). It's a printed advent calendar: a poster of
the castle with 24 windows, and for every day a sheet with a message from someone at the castle and a pyssel to do
together. The pyssel can be a craft, an experiment, baking or a game.

**The story:** the castle is being decorated for Christmas, and princess Elsa needs a *julhjälpare*. That's Elsa at home.
What she makes (her portrait, the snowflakes, the star) appears in Stora salen in the Christmas Eve episode.

## Files

| | |
|---|---|
| `src/advent/days.ts` | the 24 days: message, pyssel (what you need, steps), a question to talk about, what it trains, prep |
| `src/advent/art.ts` | characters from their rigs, faces, icons in the show's style |
| `src/advent/poster.ts` | the poster: the castle with 24 windows (front), and the pictures behind them (back) |
| `src/advent/templates.ts` | the 17 templates (frame, clock face, crown, story cards, diploma, …) |
| `tools/advent.ts` | builds the PDFs: `npx tsx tools/advent.ts` (all), `npx tsx tools/advent.ts 7 8` (some days), `--html` keeps the HTML |
| `print/julkalender-2026/` | the PDFs: `0-foraldraguide.pdf`, `0-kalendern.pdf`, `lucka-01.pdf` … `lucka-24.pdf`, `alla-luckor.pdf` |

The PDFs are committed, so they can be printed from any computer without Node.

## The 24 days

| Thread | Days |
|---|---|
| Crafts | 1 portrait · 2 paper snowflakes · 8 potato-stamp card · 10 star · 13 Lucia crown · 16 wrapping · 18 cotton-swab snowflake · 20 countdown chain · 21 bead candy canes |
| Ice and snow (science) | 3 freezing ice ornaments · 4 watching them melt · 11 salt on ice · 19 snow or ice lantern |
| Baking | 5 gingerbread (counting) · 12 lussekatter (counting in twos) · 22 gingerbread cabin (shapes) |
| The clock and time | 6 paper-plate clock · 9 parts of the day · 20 counting down the days |
| Letters and numbers | 8 and 15 her name · the poster's scattered numbers · the dot row on every sheet (days gone, days left) |
| Play and stories | 7 pine cones, biggest to smallest · 14 pin the nose on Olof (direction words) · 17 story cards |
| Traditions | 13 Lucia · 23 a carrot for Sven (bitten in the morning) · 24 diploma with her handprint |

## Still to do

- **Episodes** (1–2 minutes each; the sheets already name them):
  - Dec 6, *Olof kan inte vänta*: introduces Klocktornet.
  - Dec 13, *Lucia på slottet*.
  - Dec 20, *Sven väntar*.
  - Dec 24, *Jul i Stora salen*.

  They need the `stortorget` background (with Klocktornet) and `stora-salen`. Dec 24 also needs her drawings in the
  scene: a gallery slot that loads photos from a git-ignored `home/` folder (`docs/experience-plan.md`, section 7).
- **Her drawings for Christmas Eve:** the guide asks for photos of the portrait, a snowflake and the star by 20 December.
