"""Render exported 2D motion in 3D: every frame of a timeline, as PNGs and then an MP4 with sound.

  npx tsx tools/timeline.ts scripts/reels/acting-reel.json
  npx tsx tools/export-motion3d.ts out/acting-reel.timeline.json
  blender -b --factory-startup -P blender/animate3d.py -- out/acting-reel.motion3d.json \
      [--from 0] [--to 300] [--every 1] [--size 960x540] [--samples 12] [--look filmpaint]

Output: out/3d/<name>/frame-00000.png ... and out/3d/<name>.mp4 (via tools/frames3d-to-mp4.sh).
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import characters3d  # noqa: E402
import motion3d  # noqa: E402
import places3d  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
src = next(a for a in argv if a.endswith('.json'))


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


M = json.load(open(src))
frames = M['frames']
f0, f1 = int(opt('--from', frames[0]['f'])), int(opt('--to', frames[-1]['f']))
every = int(opt('--every', '1'))
only = {int(x) for x in opt('--frames', '').split(',') if x}  # render just these frames (for checks)
w, h = (int(v) for v in opt('--size', '960x540').split('x'))
name = os.path.basename(src).replace('.motion3d.json', '')
out_dir = os.path.abspath(opt('--out', os.path.join(os.path.dirname(__file__), '..', 'out', '3d', name)))
os.makedirs(out_dir, exist_ok=True)

k = Kit(opt('--look', 'filmpaint'))
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = w, h
scene.cycles.samples = int(opt('--samples', '12'))
scene.render.use_persistent_data = True

places3d.snowy_hill(k)
k.sky('#F6EEE4', '#3A84D6', strength=1.0, painted=True)
k.sun((-0.55, -0.45, 0.42), strength=4.6, color='#FFE2BA', angle=3)
k.area((1.2, 1.4, 2.0), (0, 0, 0.7), power=260, size=3.0, color='#BFDFFF')

# build everyone who appears, once
who_all = sorted({c for fr in frames for c in fr['chars']})
cast = {}
for i, who in enumerate(who_all):
    if who.startswith('harunge'):
        import hare3d
        C = hare3d.build(k, at=(0, 0, 0), kind='harunge', size={'harunge1': 0.71, 'harunge2': 0.62, 'harunge3': 0.76}[who])
    else:
        C = characters3d.build(who, k, at=(0, 0, 0))
    cast[who] = C
    print('built', who)

cam = k.camera((0, -5, 1), (0, 0, 0.6), lens=35)
# characters a little apart in depth, so overlapping ones don't intersect
DEPTH = {'sven': 0.35, 'kristoffer': 0.12, 'anna': 0.0, 'elsa': -0.05, 'olof': -0.15, 'snowhare': -0.25, 'harunge1': -0.1, 'harunge2': 0.05, 'harunge3': -0.2}

t_start = time.time()
done = 0
for fr in frames:
    f = fr['f']
    if only and f not in only:
        continue
    if not only and (f < f0 or f > f1 or (f - f0) % every):
        continue
    for who, C in cast.items():
        d = fr['chars'].get(who)
        if d is None:
            C.rig.ob.location = (0, 0, -100)  # not in this scene (or not appeared yet): out of sight
        else:
            motion3d.apply_frame(who, C, d, depth=DEPTH.get(who, 0.0))
    loc, aim = motion3d.camera_from_2d(fr['cam'])
    cam.location = loc
    cam.rotation_quaternion = (aim - loc).to_track_quat('-Z', 'Y')
    scene.render.filepath = os.path.join(out_dir, f'frame-{f:05d}.png')
    bpy.ops.render.render(write_still=True)
    done += 1
    if done % 10 == 0:
        el = time.time() - t_start
        print(f'frame {f}: {done} done, {el / done:.1f} s/frame')
print('DONE', out_dir, done, 'frames')
