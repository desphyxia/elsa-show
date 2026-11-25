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
- Look: being chosen from the phase 1 examples (`blender/look_test.py`):
  - **A clay**: stop-motion clay/felt, matte, fingerprint dents, shallow focus
  - **B film**: smooth animated-film CG, subsurface snow with glitter, glossy coal, rim light
  - **C toon**: storybook 3D, flat colour bands and navy outlines, closest to the 2D show
  - **D paper**: low-poly papercraft, faceted shapes, paper fibres, crisp light

## Running it

```bash
# Blender 5.2 LTS on the path as `blender`
blender -b --factory-startup -P blender/look_test.py -- clay --shot wide   # -> out/3d/look-clay.png
blender -b --factory-startup -P blender/look_test.py -- toon --shot close --size 640x360 --samples 16
```
