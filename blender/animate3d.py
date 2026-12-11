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

by_f = {fr['f']: fr for fr in frames}


def show_place(place):
    for pl in places.values():
        pl.collection.hide_render = pl is not place
    scene.world = place.world


def pose_frame(fr):
    """Put everyone and everything where they are in this frame (the place must already be showing)."""
    f = fr['f']
    si = scene_at(f)
    place = place_of_scene(si)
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


def frame_path(f):
    return os.path.join(out_dir, f'frame-{f:05d}.png')


def broken(path):
    """An empty or cut-off picture (left by a render that was stopped while saving)."""
    size = os.path.getsize(path)
    if size < 12:
        return True
    with open(path, 'rb') as fh:
        fh.seek(size - 12)
        return fh.read()[4:8] != b'IEND'


t_start = time.time()
done = 0
if dry or only:
    # pose frame by frame (and render each with its own call): for checks and crash hunting
    for fr in frames:
        f = fr['f']
        if only and f not in only:
            continue
        if not only and (f < f0 or f > f1 or (f - f0) % every):
            continue
        show_place(place_of_scene(scene_at(f)))
        pose_frame(fr)
        if dry:
            done += 1
            if done % 500 == 0:
                print(f'dry run: frame {f} ok ({done} frames, {time.time() - t_start:.0f} s)', flush=True)
            continue
        path = frame_path(f)
        if resume and os.path.exists(path) and os.path.getsize(path) > 0:
            continue
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        done += 1
    print('DONE', out_dir, done, 'frames')
else:
    # The whole stretch as Blender animations, one per place: Blender keeps the scene ready between
    # frames and calls pose_frame for each one, about three times faster than a render call per frame.
    todo = []
    for fr in frames:
        f = fr['f']
        if f0 <= f <= f1 and (f - f0) % every == 0:
            path = frame_path(f)
            if resume and os.path.exists(path):
                if not broken(path):
                    continue
                os.remove(path)
            todo.append(f)
    print(f'{len(todo)} frames to render', flush=True)
    segments = []  # (first, last, place): runs of frames in one place
    for f in todo:
        place = place_of_scene(scene_at(f))
        if segments and segments[-1][2] is place and f - segments[-1][1] <= every * 50:
            segments[-1][1] = f
        else:
            segments.append([f, f, place])

    posed = {'n': 0}

    def on_frame(scn, *_):
        fr = by_f.get(scn.frame_current)
        if fr is None:
            return
        pose_frame(fr)
        posed['n'] += 1
        if posed['n'] % 10 == 0:
            el = time.time() - t_start
            print(f'frame {fr["f"]}: {posed["n"]} done, {el / posed["n"]:.1f} s/frame', flush=True)

    scene.render.filepath = os.path.join(out_dir, 'frame-#####')
    scene.render.use_file_extension = True
    scene.render.use_overwrite = not resume  # frames already there (rendered before this one) are skipped
    scene.render.use_placeholder = False
    scene.render.use_lock_interface = True
    scene.frame_step = every
    bpy.app.handlers.frame_change_pre.append(on_frame)
    for a, b, place in segments:
        show_place(place)
        scene.frame_start, scene.frame_end = a, b
        bpy.ops.render.render(animation=True)
    print('DONE', out_dir, posed['n'], 'frames')
