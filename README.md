# Elsa-showen

An animated children's show (in Swedish) made with coded 2D cut-out animation. You write a script, the pipeline produces a finished MP4.
The characters are rigged SVG puppets controlled by a JSON script. That gives the same characters and the same style in every episode, and the same result on every run.

> Status: **Step A (design and rigging) is done.** Step B (the 30-second prototype: script → voices → MP4) is next.
> The full "idea → MP4" guide is added in step B.

## Cast

| | |
|---|---|
| **Elsa** | the main character: kind and careful, with gentle ice magic |
| **Anna** | the younger sister: brave, curious and always on the go |
| **Olof** | the snowman: happy, wonders about everything, longs for summer |
| **Kristoffer** | the ice harvester: practical, dry humour, warm-hearted |
| **Sven** | the reindeer: loyal and a bit greedy; he doesn't talk but makes faces |

![Lineup](design/sheets/lineup.png)

## Structure

```
design/style-guide.md     locked style rules (palette, outlines, eyes, mouths, backgrounds, motion)
design/sheets/            character sheets + lineup (generated)
design/drafts/            the design round: style directions and first drafts (history)
src/rig/                  rig types + renderer (rig + state -> SVG); shared with Remotion in step B
src/characters/           the five characters: parts, pivots, poses, expressions
assets/characters/<id>/   generated: parts/*.svg (every part/variant) + rig.json
tools/                    build scripts (rigs, sheets, SVG/HTML -> PNG)
```

## Commands

```bash
npm install
npm run build:rigs   # src/characters -> assets/characters/*/parts + rig.json, design/sheets/*.html
npm run sheets       # build:rigs + render the sheets to PNG (uses Playwright's Chromium)
npm run typecheck
```

## Change a character

Edit `src/characters/<id>.ts` and run `npm run sheets`. Then check `design/sheets/<id>.png`.
The parts in `assets/` are generated, so never edit them by hand.
