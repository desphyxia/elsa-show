"""Render exported 2D motion in 3D: every frame of a timeline, as PNGs and then an MP4 with sound.

  npx tsx tools/timeline.ts scripts/reels/acting-reel.json
  npx tsx tools/export-motion3d.ts out/acting-reel.timeline.json
  blender -b --factory-startup -P blender/animate3d.py -- out/acting-reel.motion3d.json \
      [--from 0] [--to 300] [--every 1] [--size 960x540] [--samples 12] [--look filmpaint] [--dry]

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
import fx3d  # noqa: E402
import lanes  # noqa: E402
import motion3d  # noqa: E402
import places3d  # noqa: E402
import props3d  # noqa: E402
import render_setup  # noqa: E402
from kit import Kit  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
src = next(a for a in argv if a.endswith('.json') or a.endswith('.json.gz'))


def opt(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


if src.endswith('.gz'):
    import gzip
    M = json.load(gzip.open(src, 'rt', encoding='utf-8'))
else:
    M = json.load(open(src))
frames = M['frames']
f0, f1 = int(opt('--from', frames[0]['f'])), int(opt('--to', frames[-1]['f']))
every = int(opt('--every', '1'))
only = {int(x) for x in opt('--frames', '').split(',') if x}  # render just these frames (for checks)
w, h = (int(v) for v in opt('--size', '960x540').split('x'))
name = os.path.basename(src).replace('.gz', '').replace('.motion3d.json', '')
out_dir = os.path.abspath(opt('--out', os.path.join(os.path.dirname(__file__), '..', 'out', '3d', name)))
os.makedirs(out_dir, exist_ok=True)

k = Kit(opt('--look', 'filmpaint'))
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = w, h
mode = opt('--mode', 'preview')  # preview (this machine) | eevee | cycles (a graphics card)
print('RENDER', render_setup.setup(scene, mode, samples=int(opt('--samples', '0')) or None, glow='--no-glow' not in argv))
dry = '--dry' in argv  # pose every frame (characters, props, magic) without rendering: finds crashes fast
resume = '--redo' not in argv  # by default, frames already rendered are kept (stop and start again any time)

# every place the timeline visits, each in its own collection with its own sky and light
scenes = M['scenes']


def scene_at(f):
    return max(i for i, sc in enumerate(scenes) if sc['from'] <= f)


# only the places the frames asked for need building (a few seconds each alone, much longer all together)
wanted = {scene_at(f) for f in only} if only else {scene_at(fr['f']) for fr in frames if f0 <= fr['f'] <= f1}
places = {}
for i, sc in enumerate(scenes):
    if i not in wanted:
        continue
    if sc['background'] not in places:
        places[sc['background']] = places3d.build(k, sc['background'], own_collection=True)
        print('built place', sc['background'])


def place_of_scene(i):
    return places.get(scenes[i]['background']) or next(iter(places.values()))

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

props = props3d.Props(k, M.get('props', []), cast, place_of_scene, scenes, M['fps'])  # built while everyone is at rest
magic = fx3d.Magic(k, M.get('fx', []), place_of_scene, cast, scenes)
cam = k.camera((0, -5, 1), (0, 0, 0.6), lens=35)
# characters stand in depth lanes: when two come close, they step apart front to back (smoothly)
DEPTH = lanes.compute(frames, M['fps'])

t_start = time.time()
done = 0
for fr in frames:
    f = fr['f']
    if only and f not in only:
        continue
    if not only and (f < f0 or f > f1 or (f - f0) % every):
        continue
    si = scene_at(f)
    place = place_of_scene(si)
    for pid, pl in places.items():
        pl.collection.hide_render = pl is not place
    scene.world = place.world
    place.update(f / M['fps'])
    loc, aim = motion3d.camera_from_2d(fr['cam'])
    gz = place.height(aim.x, 0.0)  # follow the ground (the hill)
    loc.z += gz
    aim.z += gz
    cam.location = loc
    cam.rotation_quaternion = (aim - loc).to_track_quat('-Z', 'Y')
    for who, C in cast.items():
        d = fr['chars'].get(who)
        if d is None:
            C.rig.ob.location = (0, 0, -100)  # not in this scene (or not appeared yet): out of sight
        else:
            motion3d.apply_frame(who, C, d, depth=DEPTH.get(who, {}).get(f, 0.0), ground=place.height, cam=loc)
    props.update(f, si)
    magic.update(f, M['fps'], night=place.night)
    if dry:
        done += 1
        if done % 500 == 0:
            print(f'dry run: frame {f} ok ({done} frames, {time.time() - t_start:.0f} s)', flush=True)
        continue
    path = os.path.join(out_dir, f'frame-{f:05d}.png')
    if resume and os.path.exists(path) and os.path.getsize(path) > 0:
        continue
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    done += 1
    if done % 10 == 0:
        el = time.time() - t_start
        print(f'frame {f}: {done} done, {el / done:.1f} s/frame')
print('DONE', out_dir, done, 'frames')
