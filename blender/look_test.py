"""3D look test: Olof on Snökullen in one of four looks.

  blender -b --factory-startup -P blender/look_test.py -- clay [--size 1280x720] [--samples 64] [--out out/3d]
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402

import elsa3d  # noqa: E402
import olof3d  # noqa: E402
import places3d  # noqa: E402
from kit import STYLES, Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
style = argv[0] if argv and argv[0] in STYLES else 'clay'


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


w, h = (int(v) for v in opt('--size', '1280x720').split('x'))
shot = opt('--shot', 'wide')  # wide (both on the hill), olof or elsa (close-ups)
out_dir = os.path.abspath(opt('--out', os.path.join(os.path.dirname(__file__), '..', 'out', '3d')))
os.makedirs(out_dir, exist_ok=True)

k = Kit(style)
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = w, h
scene.cycles.samples = int(opt('--samples', '16' if style == 'toon' else '64'))

places3d.snowy_hill(k)
olof3d.build(k, at=(0, 0, 0))
ELSA = (-0.85, 0.25, 0)
# Elsa looks at the camera (the audience) in the look test
_cams = {'elsa': (-0.55, -1.55, 1.08), 'olof': (0.32, -1.45, 0.8)}
elsa3d.build(k, at=ELSA, look_at=_cams.get(shot, (0.25, -4.3, 0.55)), magic=True)

# light and camera per look
if style == 'toon':
    k.sky('#EAF6FD', '#8CC8EE')
    # a soft blue contact shadow so he stands on the snow
    k.ellipsoid('shadow', (0.02, 0.02, 0.0), (0.2, 0.16, 0.004), k.mat('shadow', '#C9DCEB', 'glow', strength=1.0), outline=False)
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=40)
elif style == 'clay':
    k.sky('#D3E8F8', '#2F80D2', strength=0.8)
    k.sun((-0.6, -0.55, 0.55), strength=3.0, color='#FFE9CC', angle=10)
    k.area((2.0, -2.0, 1.6), (0, 0, 0.5), power=120, size=3, color='#DDE9FF')
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=50, fstop=1.2)  # miniature: very shallow focus
elif style == 'film':
    k.sky('#DCEEFB', '#2A7DD4', strength=0.9)
    k.sun((-0.55, -0.45, 0.42), strength=5.0, color='#FFE2BA', angle=2)
    k.area((1.2, 1.4, 1.5), (0, 0, 0.6), power=180, size=1.5, color='#BFDFFF')  # cool rim light from behind
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=45, fstop=8.0)
elif style == 'filmsoft':
    # film materials, clay's soft light: a big soft sun, warm fill, gentle background blur
    k.sky('#E4F0FA', '#4A90D6', strength=0.95)
    k.sun((-0.55, -0.5, 0.5), strength=3.6, color='#FFE6C8', angle=14)
    k.area((2.2, -2.4, 1.8), (0, 0, 0.6), power=160, size=3.5, color='#FFF4E6')
    k.area((1.2, 1.4, 1.5), (0, 0, 0.6), power=90, size=2.0, color='#CFE6FF')
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=45, fstop=2.8)
elif style == 'filmpaint':
    # film characters and light, painted world
    k.sky('#F6EEE4', '#3A84D6', strength=1.0, painted=True)
    k.sun((-0.55, -0.45, 0.42), strength=4.6, color='#FFE2BA', angle=3)
    k.area((1.2, 1.4, 1.5), (0, 0, 0.6), power=160, size=1.5, color='#BFDFFF')
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=45, fstop=5.6)
else:  # paper
    k.sky('#DAECF8', '#3A88D4', strength=0.85)
    k.sun((-0.5, -0.6, 0.6), strength=4.0, color='#FFF0D8', angle=0.5)
    k.camera((0.25, -4.3, 0.55), (-0.42, 0.0, 0.72), lens=42)

from mathutils import Vector  # noqa: E402

CLOSE = {'olof': ((0.32, -1.45, 0.8), (0.02, 0.0, 0.7), (0.02, -0.2, 0.7)),
         'elsa': ((-0.55, -1.55, 1.08), (-0.85, 0.25, 0.96), (-0.85, 0.0, 1.0))}
if shot in CLOSE:
    cam = scene.camera
    loc, target, focus = CLOSE[shot]
    cam.location = loc
    cam.rotation_quaternion = (Vector(target) - cam.location).to_track_quat('-Z', 'Y')
    if cam.data.dof.use_dof:
        cam.data.dof.focus_distance = (Vector(focus) - cam.location).length
elif scene.camera.data.dof.use_dof:
    scene.camera.data.dof.focus_distance = 4.1
scene.render.filepath = os.path.join(out_dir, f'look-{style}-{shot}.png')
bpy.ops.render.render(write_still=True)
print('WROTE', scene.render.filepath)
