"""The whole cast together in 3D (Film + painterly), for approving the characters.

  blender -b --factory-startup -P blender/lineup3d.py -- [--samples 48] [--size 1920x1080]
  -> out/3d/sheets/lineup.png
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import anna3d  # noqa: E402
import elsa3d  # noqa: E402
import hare3d  # noqa: E402
import kristoffer3d  # noqa: E402
import olof3d  # noqa: E402
import places3d  # noqa: E402
import sven3d  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


w, h = (int(v) for v in opt('--size', '1920x1080').split('x'))
k = Kit('filmpaint')
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = w, h
scene.cycles.samples = int(opt('--samples', '48'))

places3d.snowy_hill(k)
k.sky('#F6EEE4', '#3A84D6', strength=1.0, painted=True)
k.sun((-0.55, -0.45, 0.42), strength=4.6, color='#FFE2BA', angle=3)
k.area((1.2, 1.4, 2.0), (0, 0, 0.7), power=260, size=3.0, color='#BFDFFF')

cam_loc = Vector((0.1, -5.6, 1.0))
cast = []
cast.append(sven3d.build(k, at=(-1.95, 0.35, 0), look_at=cam_loc))
cast.append(kristoffer3d.build(k, at=(-1.05, 0.05, 0), look_at=cam_loc))
cast.append(anna3d.build(k, at=(-0.35, -0.1, 0), look_at=cam_loc))
cast.append(elsa3d.build(k, at=(0.35, -0.1, 0), look_at=cam_loc))
cast.append(olof3d.build(k, at=(1.0, -0.15, 0), look_at=cam_loc))
cast.append(hare3d.build(k, at=(1.5, -0.35, 0), look_at=cam_loc, kind='snowhare', size=1.0))
for i, (x, y, s) in enumerate(((1.85, -0.2, 0.75), (2.12, -0.05, 0.65), (2.0, -0.55, 0.8))):
    cast.append(hare3d.build(k, at=(x, y, 0), look_at=cam_loc, kind='harunge', size=s))

# a happy group: everyone glad, a few gestures
for c in cast:
    c.expression('glad')
cast[1].rig.pose({'upper_arm.r': (-25, -105, 0), 'forearm.r': (-55, 0, 0)})  # Kristoffer waves
cast[1].expression('glad')
cast[2].rig.pose({'upper_arm.r': (-20, -125, 0), 'forearm.r': (-10, 0, 0), 'upper_arm.l': (-20, 125, 0), 'forearm.l': (-10, 0, 0)})  # Anna cheers
cast[2].expression('skrattar')
cast[3].rig.pose({'upper_arm.r': (-30, -55, 0), 'forearm.r': (-35, 0, 0)})  # Elsa: a gentle magic gesture
cast[3].expression('glad')
cast[4].rig.pose(olof3d.POSES['hello'])
cast[4].expression('glad')
cast[0].pose({'head': (-6, 0, 0)})
cast[0].expression('glad')

k.camera(cam_loc, (0.1, 0.0, 0.62), lens=38, fstop=5.6)
out = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'out', '3d', 'sheets'))
os.makedirs(out, exist_ok=True)
scene.render.filepath = os.path.join(out, 'lineup.png')
bpy.ops.render.render(write_still=True)
print('WROTE', scene.render.filepath)
