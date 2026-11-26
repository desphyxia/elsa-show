"""Line-of-sight check: is anyone (or their face, or what they hold) hidden from the camera?

  blender -b --factory-startup -P blender/occlusion3d.py -- out/ep01.motion3d.json [--every 10] [--from F --to F] [--scene N] [--selftest]

A whole episode, one scene per process, four at a time (each scene then builds only its own place):
  seq 0 8 | xargs -P 4 -I{} sh -c 'blender -b --factory-startup -P blender/occlusion3d.py -- out/ep01.motion3d.json --every 15 --scene {} > out/los-{}.txt 2>&1'

--selftest puts a wall between the camera and the left half of the picture: everyone there must show as hidden.

Builds the scene exactly like blender/animate3d.py (places, cast, props, magic, depth lanes, camera)
but renders nothing: for every sampled frame it casts lines of sight from the camera to points on each
character (eyes, mouth, chest, hands, feet) and to anything they hold, and reports when something else
is in the way (a spruce, the cabin, the snowball, another character...). Summary, most important first:
  - face hidden while talking
  - face hidden
  - fully hidden while in the picture
  - held prop hidden
Stretches shorter than 0.3 s are left out.
"""
import inspect
import json
import os
import sys
import time
from collections import Counter

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

import characters3d  # noqa: E402
import fx3d  # noqa: E402
import lanes  # noqa: E402
import motion3d  # noqa: E402
import places3d  # noqa: E402
import props3d  # noqa: E402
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
fps = M['fps']
every = int(opt('--every', '10'))
f0, f1 = int(opt('--from', frames[0]['f'])), int(opt('--to', frames[-1]['f']))
t_start = time.time()


def say(msg):
    print(f'[{time.time() - t_start:6.0f} s] {msg}', flush=True)


k = Kit('filmpaint')
scene = k.reset()
scene.render.resolution_x, scene.render.resolution_y = 1920, 1080

scenes = M['scenes']
only = int(opt('--scene', '-1'))  # check one scene only: builds just its place (much faster on a long episode)
if only >= 0:
    f0 = max(f0, scenes[only]['from'])
    f1 = min(f1, scenes[only + 1]['from'] - 1 if only + 1 < len(scenes) else f1)
places = {}
for i, sc in enumerate(scenes):
    if only >= 0 and i != only:
        continue
    if sc['background'] not in places:
        places[sc['background']] = places3d.build(k, sc['background'], own_collection=True)
        say(f"built place {sc['background']}")


def place_of_scene(i):
    return places.get(scenes[i]['background']) or next(iter(places.values()))


def scene_at(f):
    return max(i for i, sc in enumerate(scenes) if sc['from'] <= f)


who_all = sorted({c for fr in frames for c in fr['chars']})
cast = {}
for who in who_all:
    if who.startswith('harunge'):
        import hare3d
        cast[who] = hare3d.build(k, at=(0, 0, 0), kind='harunge', size={'harunge1': 0.71, 'harunge2': 0.62, 'harunge3': 0.76}[who])
    else:
        cast[who] = characters3d.build(who, k, at=(0, 0, 0))
    say(f'built {who}')
props = props3d.Props(k, M.get('props', []), cast, place_of_scene, scenes, fps)  # built while everyone is at rest
magic = fx3d.Magic(k, M.get('fx', []), place_of_scene, cast, scenes)
cam = k.camera((0, -5, 1), (0, 0, 0.6), lens=35)
DEPTH = lanes.compute(frames, fps)
apply_takes_cam = 'cam' in inspect.signature(motion3d.apply_frame).parameters
build_s = time.time() - t_start
say('scene ready')

# who owns each object (characters and their own pieces)
owner = {}
for who, C in cast.items():
    owner[C.rig.ob.name] = who
    for ob in C.rig.ob.children_recursive:
        owner[ob.name] = who

# things a line of sight passes through (glows, falling snow, light shafts, the sky's northern lights)
SEE_THROUGH = ('fx.flake', 'fx.spark', 'fx.ribbon', 'fx.halo', 'fx.nlflake', 'fx.track', 'fx.crystal', 'fx.ring', 'fx.text',
               'fx.reveal', 'flake', 'aurora', 'shaft', 'hollow')
BLOCKER = [('fx.snowball', 'the snowball'), ('fx.drift', 'the snowdrift'), ('fx.block', 'the ice bridge'), ('fx.post', 'the ice bridge'),
           ('fx.cap', 'the ice bridge'), ('fx.slide', 'the ice slide'), ('fx.rail', 'the ice slide'), ('fx.pillar', 'the ice slide'),
           ('bigtrunk', 'a tree trunk'), ('gianttrunk', 'the big spruce'), ('gtier', 'the big spruce'), ('gcap', 'the big spruce'),
           ('tier', 'a spruce'), ('cap', 'a spruce'), ('snowclump', 'a spruce'), ('trunk', 'a spruce'),
           ('cabin', 'the cabin'), ('roof', 'the cabin'), ('log', 'the cabin'), ('icicle', 'the cabin'), ('door', 'the cabin'),
           ('window', 'the cabin'), ('chimney', 'the cabin'), ('pilesnow', 'the woodpile'), ('post', 'the fence'), ('rail', 'the fence'),
           ('rock', 'a rock'), ('terrain', 'the snow (ground)'), ('farhill', 'a hill'), ('water', 'the stream'), ('prop.', 'a prop')]


def blocker_name(ob):
    if ob.name in owner:
        return owner[ob.name]
    for pre, label in BLOCKER:
        if ob.name.startswith(pre):
            return label
    return ob.name.split('.')[0]


def ignorable(ob, mine):
    if ob.name in mine:
        return True
    if ob.hide_render or ob.hide_get():
        return True
    if any(ob.name.startswith(p) for p in SEE_THROUGH):
        return True
    for coll in ob.users_collection:
        if coll.hide_render:
            return True
    return False


def line_of_sight(depsgraph, origin, target, mine):
    """None if the target point is visible, else the object in the way."""
    d = target - origin
    dist = d.length
    d.normalize()
    o = origin.copy()
    travelled = 0.0
    for _ in range(24):
        hit, loc, _n, _i, ob, _m = scene.ray_cast(depsgraph, o, d, distance=dist - travelled)
        if not hit:
            return None
        step = (loc - o).length
        travelled += step
        if travelled >= dist - 0.03:
            return None
        if ob is not None and ob.name in mine:
            return None  # reached the character itself
        if ob is None or ignorable(ob, mine):
            o = loc + d * 1e-4
            travelled += 1e-4
            continue
        # snow right at the feet hides nothing worth reporting
        if ob.name.startswith('terrain') and dist - travelled < 0.2:
            return None
        return ob
    return None


def bone_pt(C, name, end='tail'):
    pb = C.rig.ob.pose.bones.get(name)
    if pb is None:
        return None
    return C.rig.ob.matrix_world @ (pb.tail if end == 'tail' else pb.head)


def samples(who, C):
    """Points to check: ('eye', p), ('mouth', p), ('body', p), ('hand', p), ('foot', p)."""
    pts = []
    for e in getattr(C, 'eyes', [])[:2]:
        pts.append(('eye', e['ob'].matrix_world.translation.copy()))
    h0, h1 = bone_pt(C, 'head', 'head'), bone_pt(C, 'head', 'tail')
    if h0 is not None and h1 is not None:
        pts.append(('mouth', h0.lerp(h1, 0.35)))
    for b in ('chest', 'body', 'torso', 'base'):
        p = bone_pt(C, b, 'head')
        if p is not None:
            pts.append(('body', p))
            break
    for b in ('hand.l', 'hand.r'):
        p = bone_pt(C, b)
        if p is not None:
            pts.append(('hand', p))
    for b in ('foot.l', 'foot.r', 'shin.fl', 'shin.br', 'foot.f', 'foot.b'):
        p = bone_pt(C, b, 'head')
        if p is not None:
            pts.append(('foot', p + Vector((0, 0, 0.05))))
    return pts


def in_view(p):
    v = world_to_camera_view(scene, cam, p)
    return v.z > 0 and 0.0 <= v.x <= 1.0 and 0.0 <= v.y <= 1.0


talking = {}
for a in M.get('audio', []):
    if a['character'] in cast:
        for f in range(a['from'], a['from'] + a['durationInFrames']):
            talking.setdefault(f, set()).add(a['character'])

found = {}  # (who, kind) -> [(frame, blocker)]


def note(who, kind, f, blockers):
    found.setdefault((who, kind), []).append((f, Counter(blockers).most_common(1)[0][0] if blockers else '?'))


sampled = 0
selftest_bad, selftest_n = [], 0
for fr in frames:
    f = fr['f']
    if f < f0 or f > f1 or (f - f0) % every:
        continue
    sampled += 1
    if sampled % 10 == 0:
        say(f'{f / fps:.0f} s of the episode checked')
    si = scene_at(f)
    place = place_of_scene(si)
    for pl in places.values():
        pl.collection.hide_render = pl is not place
        pl.collection.hide_viewport = pl is not place
    place.update(f / fps)
    loc, aim = motion3d.camera_from_2d(fr['cam'])
    gz = place.height(aim.x, 0.0)
    loc.z += gz
    aim.z += gz
    for who, C in cast.items():
        d = fr['chars'].get(who)
        if d is None:
            C.rig.ob.location = (0, 0, -100)
        else:
            kw = {'cam': loc} if apply_takes_cam else {}
            motion3d.apply_frame(who, C, d, depth=DEPTH.get(who, {}).get(f, 0.0), ground=place.height, **kw)
    props.update(f, si)
    magic.update(f, fps, night=place.night)
    cam.location = loc
    cam.rotation_quaternion = (aim - loc).to_track_quat('-Z', 'Y')
    if '--selftest' in argv:
        # a thin wall 1 m in front of the camera covering exactly the left half of the picture
        wall = bpy.data.objects.get('selftest.wall')
        if wall is None:
            me = bpy.data.meshes.new('selftest.wall')
            me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)])
            wall = bpy.data.objects.new('selftest.wall', me)
            scene.collection.objects.link(wall)
        q = (aim - loc).to_track_quat('-Z', 'Y')
        right, fwd = q @ Vector((1, 0, 0)), q @ Vector((0, 0, -1))
        half_w = 0.5 * 36.0 / 35.0  # the picture is this wide at 1 m (lens 35 on a 36 mm sensor)
        wall.rotation_mode = 'QUATERNION'
        wall.rotation_quaternion = q
        wall.location = loc + fwd * 1.0 - right * (half_w * 1.5 + 0.01)
        wall.scale = (half_w * 1.5, 2.0, 1.0)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    # held props: who holds what this frame
    held = {}
    for pr, root in props.items:
        if pr['scene'] != si:
            continue
        st = props.state(pr['events'], f)
        if st and st.get('visible', True) and st.get('attach'):
            held.setdefault(st['attach']['character'], []).append(root)
    for who, C in cast.items():
        if who not in fr['chars']:
            continue
        mine = {C.rig.ob.name} | {ob.name for ob in C.rig.ob.children_recursive}
        for root in held.get(who, []):
            mine |= {root.name} | {ob.name for ob in root.children_recursive}
        pts = [(kind, p) for kind, p in samples(who, C) if in_view(p)]
        if not pts:
            continue  # not in the picture
        res = [(kind, line_of_sight(dg, loc, p, mine)) for kind, p in pts]
        eyes = [b for kind, b in res if kind == 'eye']
        if '--selftest' in argv and eyes:
            xs = [world_to_camera_view(scene, cam, p).x for kind, p in pts if kind == 'eye']
            hid = all(b is not None for b in eyes)
            if max(xs) < 0.47 and not hid or min(xs) > 0.53 and hid:
                selftest_bad.append((f, who, round(min(xs), 2), hid))
            selftest_n += 1
        if eyes and all(b is not None for b in eyes):
            blk = [blocker_name(b) for b in eyes]
            note(who, 'face hidden while talking' if who in talking.get(f, ()) else 'face hidden', f, blk)
        if all(b is not None for _, b in res):
            note(who, 'fully hidden while in the picture', f, [blocker_name(b) for _, b in res])
        for root in held.get(who, []):
            p = root.matrix_world.translation.copy()
            if not in_view(p):
                continue
            others = mine - {root.name} - {ob.name for ob in root.children_recursive}
            b = line_of_sight(dg, loc, p, mine | others)
            if b is not None:
                note(who, f'held prop hidden ({root.name.replace("prop.", "")})', f, [blocker_name(b)])


def stretches(items):
    items = sorted(items)
    out, cur = [], [items[0]]
    for it in items[1:]:
        if it[0] - cur[-1][0] > every * 1.5:
            out.append(cur)
            cur = [it]
        else:
            cur.append(it)
    out.append(cur)
    return out


ORDER = ['face hidden while talking', 'face hidden', 'fully hidden while in the picture', 'held prop hidden']
rows = []
for (who, kind), items in found.items():
    for st in stretches(items):
        a, b = st[0][0], st[-1][0] + every - 1
        if (b - a + 1) / fps < 0.3:
            continue
        blk = Counter(x[1] for x in st).most_common(1)[0][0]
        rank = next(i for i, o in enumerate(ORDER) if kind.startswith(o))
        rows.append((rank, a, who, kind, b, blk))
rows.sort()
print('\nLINE OF SIGHT (sampled every %d frames, %d frames checked, scene built in %.0f s, total %.0f s)' % (every, sampled, build_s, time.time() - t_start))
if not rows:
    print('Nobody hidden.')
totals = Counter()
for rank, a, who, kind, b, blk in rows:
    dur = (b - a + 1) / fps
    totals[kind.split(' (')[0]] += dur
    print(f'  {a / fps:6.1f}-{b / fps:6.1f}s  {who:11s} {kind} behind {blk} ({dur:.1f} s)')
if totals:
    print('TOTALS: ' + ', '.join(f'{k}: {v:.1f} s' for k, v in sorted(totals.items(), key=lambda kv: ORDER.index(next(o for o in ORDER if kv[0].startswith(o))))))
if '--selftest' in argv:
    print(f'SELFTEST: {selftest_n} faces checked, {len(selftest_bad)} wrong' + ('' if not selftest_bad else ': ' + str(selftest_bad[:10])))
    sys.exit(1 if selftest_bad or not selftest_n else 0)
sys.exit(0)
