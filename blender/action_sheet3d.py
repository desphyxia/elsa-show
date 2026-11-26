"""3D action sheet: one character in the middle of every action and gait (see tools/action-sheet3d.ts).

  blender -b --factory-startup -P blender/action_sheet3d.py -- elsa [--samples 12] [--only wave,jump]
  -> out/3d/actions/<id>/<action>.png
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import characters3d  # noqa: E402
import motion3d  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
who = argv[0]


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


base = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'out', '3d', 'actions'))
M = json.load(open(os.path.join(base, f'{who}.motion3d.json')))
items = json.load(open(os.path.join(base, f'{who}.sheet.json')))
only = set(opt('--only', '').split(',')) - {''}
frames = {fr['f']: fr for fr in M['frames']}
out = os.path.join(base, who)
os.makedirs(out, exist_ok=True)

k = Kit('filmpaint')
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = int(opt("--w", "360")), int(opt("--h", "420"))
scene.cycles.samples = int(opt('--samples', '12'))
scene.render.use_persistent_data = True
k.env = True
floor = k.mat('ground', '#FFFFFF', 'ground')
k.mesh_from('floor', [(-8, -8, 0), (8, -8, 0), (8, 12, 0), (-8, 12, 0)], [(0, 1, 2, 3)], floor)
k.env = False
k.sky('#F6EEE4', '#3A84D6', strength=1.0, painted=True)
k.sun((-0.55, -0.6, 0.6), strength=4.2, color='#FFE2BA', angle=4)
k.area((1.6, 1.6, 2.0), (0, 0, 0.7), power=220, size=2.0, color='#BFDFFF')
k.area((-2.2, -2.4, 1.6), (0, 0, 0.7), power=160, size=3.0, color='#FFF4E6')

C = characters3d.build(who, k, at=(0, 0, 0))
h = characters3d.INFO[who]['height']
cx = characters3d.INFO[who].get('cx', 0.0)
cam = k.camera((cx, -2.5 * h, h * 0.62), (cx, 0, h * 0.52), lens=50)
for it in items:
    label = it['label'].replace('gait: ', 'gait-')
    if only and label not in only:
        continue
    d = dict(frames[it['f']]['chars'][who])
    d['x'] = 960.0  # keep it in the middle of the picture
    d['y'] = 0.0
    motion3d.apply_frame(who, C, d)
    scene.render.filepath = os.path.join(out, f'{label}.png')
    bpy.ops.render.render(write_still=True)
    print('WROTE', label)
