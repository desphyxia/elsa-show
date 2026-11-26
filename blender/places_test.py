"""Render each 3D place as the episode camera would see it, with Elsa for scale.

  blender -b --factory-startup -P blender/places_test.py -- [stream hill ...] [--size 640x360] [--samples 12]
  -> out/3d/places/<place>.png
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402

import elsa3d  # noqa: E402
import motion3d  # noqa: E402
import places3d  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


names = [a for a in argv if a in places3d.BUILDERS] or list(places3d.BUILDERS)
w, h = (int(v) for v in opt('--size', '640x360').split('x'))
out = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'out', '3d', 'places'))
os.makedirs(out, exist_ok=True)
# where Elsa stands and where the camera looks (stage px), per place, as in episode 1
SPOT = {'stream': (700, 1150), 'hill': (650, 1440), 'forest': (1100, 1300), 'big-spruce': (1250, 1350), 'cabin': (1000, 1100), 'cabin-night': (1000, 1100)}
for pid in names:
    k = Kit('filmpaint')
    scene = k.reset()
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.cycles.samples = int(opt('--samples', '12'))
    place = places3d.build(k, pid)
    ex, cx = SPOT.get(pid, (960, 960))
    E = elsa3d.build(k)
    x = (ex - 960) * motion3d.MPX
    E.rig.ob.location = (x, 0, place.height(x, 0))
    E.expression('glad')
    loc, aim = motion3d.camera_from_2d({'x': cx, 'y': 540, 'zoom': 1.0})
    if pid == 'hill':
        aim.z += 0.3
        loc.z += 0.3
    cam = k.camera(loc, aim, lens=35)
    place.update(1.0)
    scene.render.filepath = os.path.join(out, f'{pid}.png')
    bpy.ops.render.render(write_still=True)
    print('WROTE', pid)
