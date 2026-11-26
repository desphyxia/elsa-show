# Elsas Vinterland in 3D

The same approved scripts, voices, lip sync, music and sound, with a 3D picture instead of the 2D one.
The script language stays the same, so every future episode can be rendered in 2D or 3D.

## Tools

- **Blender 5.2 LTS** (free, open source), driven entirely from Python: models, rigs, animation,
  lighting and rendering. Nothing is modelled by hand, so a look can be changed for the whole show
  in one place.
- **Rigs:** Rigify for Elsa, Anna and Kristoffer; custom rigs for Olof, Sven and the hares.
- **Faces:** expressive, drawn-on faces (eyes, brows, blinks, the 10 mouth shapes from the 2D show),
  which keeps the lip sync we already have.
- **Environments:** terrain from height functions and Blender's node system, spruces and cabins
  from code, free CC0 skies and textures from Poly Haven if needed.
- **Magic:** glowing particles that really light the scene, with bloom.
- **Rendering:** previews and stills on the CPU in the cloud session; the final episode with Eevee
  on the RTX 2060 Super (8 GB) on the family computer, connected to the session.

## Phases

| # | Phase | Result |
|---|---|---|
| 1 | Look test: Olof on Snökullen in four looks | pick a look |
| 2 | All characters, rigs and faces | turnarounds |
| 3 | Motion library (33 actions, 7 gaits, expressions, mouths, riding poses) | action sheet video |
| 4 | The 7 places (day, night, title) | stills per place |
| 5 | Magic in 3D (8 spells) | magic reel |
| 6 | Timeline → Blender converter; one-scene pilot; full episode | 3D episode 1 |

## Decisions so far

- Render hardware: NVIDIA GeForce RTX 2060 Super, 8 GB.
- **Look chosen: Film + painterly world (`filmpaint`)**: smooth film-quality characters in a world painted
  with brush-stroke colour. Chosen from the phase 1 examples (`blender/look_test.py`):
  - **A clay**: stop-motion clay/felt, matte, fingerprint dents, shallow focus
  - **B film**: smooth animated-film CG, subsurface snow with glitter, glossy coal, rim light
  - **C toon**: storybook 3D, flat colour bands and navy outlines, closest to the 2D show
  - **D paper**: low-poly papercraft, faceted shapes, paper fibres, crisp light
  - **filmsoft** (mix): film materials with clay's soft light and a gentle background blur
  - **filmpaint** (mix): film characters in a painterly world (brush-stroke colour, painted sky)

## What makes it read as 3D (not 2D)

Feedback: things must be real objects, not flat painted-on shapes.
- Olof: packed snow with lumps; coal pieces (eyes, brows, smile, buttons) that catch the light;
  a bent carrot with growth rings; blush as a glow in the snow; a knitted, striped scarf with a
  fringe; twig arms with bark.
- Elsa: eyeballs with the iris inside them; lid lines on the eyeball's edge; a hair cap with
  volume, strands and a swept fringe; a braid of twisted segments; a dress with folds and a bead
  trim; a see-through icy cape; her magic snowflake really lights her.
- Spruces: drooping branch layers carrying lumps of snow.

## Phase 2: characters (status)

All characters are built, rigged and have working faces (`blender/lib/*3d.py`):

| Character | Rig | Face |
|---|---|---|
| Elsa, Anna, Kristoffer | spine, neck, head, arms, hands with thumb + 3 fingers, legs, feet; braids on bones | eyes with upper and lower lids (blink, close, happy squint), look-at, brows, a real mouth opening with teeth and tongue: 10 mouth shapes, 11 expressions |
| Olof | body, torso, head (can come off), stick arms, hair, feet | coal eyes (squint, close, cross with a moving catchlight), brows, pebble smile at rest, real open mouth when talking, nose can be hidden |
| Sven | body, neck, head, four legs (thigh + shin), ears, tail | eyes, lids, brows, mouth on the muzzle; ears droop and perk with feelings |
| Snow hare, hare kids | body, head, long ears, tail, feet | coal eyes with catchlight, lids, 'w' mouth; ears droop and perk |

Sheets: `blender -b --factory-startup -P blender/sheets3d.py -- <who> [turn|faces|poses|all]`
(who: elsa, anna, kristoffer, olof, sven, snowhare, harunge) and `blender/lineup3d.py` for the whole cast.
Checks: `blender -b --factory-startup -P blender/tests3d.py`.

## Status

| # | Phase | Status |
|---|---|---|
| 1 | Look test | done: Film + painterly world |
| 2 | Characters, rigs, faces | done (sheets in `out/3d/sheets/`) |
| 3 | Motion | done: the 2D motion engine drives the 3D rigs (`blender/lib/motion3d.py`); 3D action sheet in `out/3d/actions/` |
| 4 | Places | done: all nine (`blender/lib/places3d.py`); `blender/places_test.py` |
| 5 | Magic and props | done: 8 spells (`fx3d.py`), props (`props3d.py`) |
| 6 | Episode | ready to render on the graphics card (`blender/render-ep01-3d.bat`); checked with `tools/check3d.py` and for line of sight with `blender/occlusion3d.py` (`--selftest` proves it works) |

Known simplifications: hands are mittens with three fingers; Sven's legs are simple tubes; characters
step apart in depth when they come close (brief overlaps remain while walking past each other).

## Running it

```bash
# Blender 5.2 LTS on the path as `blender`
blender -b --factory-startup -P blender/look_test.py -- clay --shot wide   # -> out/3d/look-clay-wide.png (also: --shot elsa, --shot olof)
blender -b --factory-startup -P blender/look_test.py -- toon --shot elsa --size 640x360 --samples 16
```
