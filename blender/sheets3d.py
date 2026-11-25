"""Character sheets in 3D: turnaround (front, 3/4, side, back), expressions and mouth shapes.

  blender -b --factory-startup -P blender/sheets3d.py -- elsa [turn|faces|all] [--samples 24]
  -> out/3d/sheets/<who>/turn-*.png, expr-*.png, mouth-*.png
"""
import math
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import characters3d  # noqa: E402
from human3d import EXPRESSIONS, MOUTHS, POSES  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
who = argv[0] if argv else 'elsa'
mode = argv[1] if len(argv) > 1 and not argv[1].startswith('--') else 'all'


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


samples = int(opt('--samples', '24'))
out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'out', '3d', 'sheets', who))
os.makedirs(out_dir, exist_ok=True)

k = Kit('filmpaint')
scene = k.reset()
scene.cycles.samples = samples

# a painted studio: a soft snow floor curving up into a painted backdrop
k.env = True
floor = k.mat('ground', '#FFFFFF', 'ground')
verts, faces = [], []
for j in range(41):
    y = -6 + 12 * j / 40
    for i in range(41):
        x = -6 + 12 * i / 40
        z = 0.0 if y < 1.5 else (y - 1.5) ** 2 * 0.35
        verts.append((x, y, z))
for j in range(40):
    for i in range(40):
        a = j * 41 + i
        faces.append((a, a + 1, a + 42, a + 41))
k.mesh_from('studio', verts, faces, floor)
k.env = False
k.sky('#F6EEE4', '#3A84D6', strength=1.0, painted=True)
k.sun((-0.55, -0.6, 0.6), strength=4.2, color='#FFE2BA', angle=4)
k.area((1.6, 1.6, 2.0), (0, 0, 0.7), power=220, size=2.0, color='#BFDFFF')
k.area((-2.2, -2.4, 1.6), (0, 0, 0.7), power=160, size=3.0, color='#FFF4E6')

info = characters3d.INFO[who]
h = info['height']
cam_far = Vector((0.0, -2.7 * h, h * 0.55))
C = characters3d.build(who, k, at=(0, 0, 0), look_at=cam_far)
cx = info.get('cx', 0.0)
cam_far = cam_far + Vector((cx, 0, 0))
cam = k.camera(cam_far, (cx, 0, h * 0.5), lens=75)


def render(name, w, hgt):
    scene.render.resolution_x, scene.render.resolution_y = w, hgt
    scene.render.filepath = os.path.join(out_dir, f'{name}.png')
    bpy.ops.render.render(write_still=True)
    print('WROTE', scene.render.filepath)


if mode in ('turn', 'all'):
    C.expression('glad')
    for label, ang in (('front', 0), ('three-quarter', -35), ('side', -90), ('back', 180)):
        C.rig.pose({'root': (0, 0, ang)})
        C.look_at(cam.location, EXPRESSIONS['glad']['look']) if ang == 0 else None
        render(f'turn-{label}', 560, 700)
    C.rig.pose({})

if mode in ('faces', 'all') and hasattr(C, 'mouth'):
    fz, fx = info['face_z'], info.get('face_x', 0.0)
    cam.location = Vector((fx, -info['face_dist'], fz + 0.02))
    cam.rotation_quaternion = (Vector((fx, 0, fz)) - cam.location).to_track_quat('-Z', 'Y')
    C.look_at(cam.location + (cam.location - Vector((fx, 0, fz))).normalized() * 8)  # a far-away gaze: eyes parallel
    for name in EXPRESSIONS:
        C.expression(name)
        render(f'expr-{name}', int(opt('--face', '420')), int(opt('--face', '420')))
    for shape in MOUTHS:
        C.expression('neutral', mouth=shape)
        render(f'mouth-{shape}', 420, 420)
    if hasattr(C, 'cross'):
        C.expression('neutral')
        C.cross(1.0)
        render('expr-crossEyes', 420, 420)
        C.cross(0.0)
        C.nose(False)
        render('expr-noNose', 420, 420)
        C.nose(True)

if mode in ('poses', 'all') and hasattr(C, 'rig'):
    cam.location = cam_far
    cam.rotation_quaternion = (Vector((cx, 0, h * 0.5)) - cam_far).to_track_quat('-Z', 'Y')
    C.look_at(cam_far + Vector((0, -8, 0)))
    poses = getattr(__import__(f'{who}3d'), 'POSES', POSES) if who in ('olof', 'sven') else (__import__('hare3d').POSES if who in ('snowhare', 'harunge') else POSES)
    for name, pose in poses.items():
        (C.pose if hasattr(C, 'pose') else C.rig.pose)(pose)
        C.expression('glad')
        render(f'pose-{name}', 560, 700)
    C.rig.pose({})
