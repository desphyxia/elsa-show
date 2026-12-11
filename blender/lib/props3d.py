"""Props in 3D (src/props): carrots, the Christmas carrot, the basket, pine cone, mitten, Kristoffer's
hat, the hare kids' snowman, a sled, a lantern and cocoa.

Each prop is built in its 2D drawing's own units (1 unit = 1 Blender unit, the pivot at the origin,
+x right, +z up, facing the camera) under an empty that scales it to metres. The timeline's prop
events (placed on the ground, held by a hand or a mouth, worn as a nose, dropped, hidden, tweened)
are replayed per frame.
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector

MPX = 0.0022
UNIT = {'elsa': 0.0029, 'anna': 0.0028, 'kristoffer': 0.0032, 'olof': 0.0025, 'sven': 0.0034, 'snowhare': 0.0014}


def _carrot(k, root, length=64.0, w=15.0, direction=(1, 0, 0)):
    d = Vector(direction).normalized()
    orange = k.mat('prop.carrot', '#F28C38', 'matte')
    green = k.mat('prop.leaves', '#5E9B5A', 'matte')
    r = w / 2
    prof = [(0.0, r), (0.08, r * 1.02), (0.35, r * 0.82), (0.65, r * 0.5), (0.9, r * 0.18), (1.0, r * 0.05)]
    parts = [k.lathe('prop.carrot', Vector((0, 0, 0)), d * length, prof, orange, ring=lambda t, a: 1 - 0.1 * max(0.0, math.sin(t * math.pi * 7)) ** 8)]
    side = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    for ang in (-35, 0, 35):
        q = Quaternion(d.cross(side).normalized(), math.radians(ang))
        tip = q @ (-d) * 24 + side * 6
        parts.append(k.tube('prop.leaf', [Vector((0, 0, 0)), tip * 0.5 + side * 4, tip], 3.2, green, taper=[1, 0.9, 0.4], outline=False))
    for p in parts:
        p.parent = root
    return parts


def build_prop(k, pid):
    """A prop under an empty (its pivot). Returns the empty."""
    root = bpy.data.objects.new(f'prop.{pid}', None)
    bpy.context.collection.objects.link(root)
    kids = []
    if pid == 'carrot':
        kids += _carrot(k, root)
    elif pid == 'christmas-carrot':
        kids += _carrot(k, root, 92, 22)
        red = k.mat('prop.bow', '#D9405A', 'fabric')
        gold = k.mat('prop.gold', '#F2C14E', 'gloss')
        for s in (-1, 1):
            kids.append(k.ellipsoid('prop.bowloop', (16 + s * 9, 0, 14), (9, 5, 6), red, rot=Quaternion((0, 1, 0), math.radians(s * 30))))
        kids.append(k.ellipsoid('prop.bowknot', (16, -1, 12), (5, 5, 5), gold))
    elif pid == 'carrot-basket':
        wood = k.mat('prop.wicker', '#C99A6B', 'wood')
        kids.append(k.lathe('prop.basket', Vector((0, 0, 0)), Vector((0, 0, 100)), [(0, 62), (0.2, 80), (1, 92)], wood,
                            ring=lambda t, a: 1 + 0.025 * math.sin(a * 24) * math.cos(t * 30)))
        kids.append(k.lathe('prop.basketfill', Vector((0, 0, 70)), Vector((0, 0, 28)), [(0, 86), (1, 88)], k.mat('prop.fill', '#9C7148', 'matte'), outline=False))
        bpy.ops.mesh.primitive_torus_add(major_radius=92, minor_radius=6, location=(0, 0, 100))
        rim = bpy.context.object
        kids.append(k._finish(rim, wood))
        for i, (x, ang) in enumerate(((-40, -70), (-6, -95), (30, -115), (10, -80), (-24, -100))):
            c = bpy.data.objects.new('prop.bc', None)
            bpy.context.collection.objects.link(c)
            sub = _carrot(k, c, 64, 15, direction=(math.cos(math.radians(-ang)), -0.15 * (i % 2), math.sin(math.radians(-ang))))
            c.location = (x, -8 + 12 * (i % 3), 100)
            c.parent = root
            kids.append(c)
    elif pid == 'pine-cone':
        brown = k.mat('prop.cone', '#A8774F', 'wood')
        kids.append(k.lathe('prop.cone', Vector((0, 0, 0)), Vector((0, 0, 60)), [(0, 4), (0.15, 16), (0.5, 20), (0.85, 12), (1, 2)], brown,
                            ring=lambda t, a: 1 + 0.2 * abs(math.sin(a * 4 + t * 28))))
    elif pid == 'mitten':
        pink = k.mat('prop.mitten', '#D9577A', 'fabric')
        cream = k.mat('prop.cuff', '#FFF4E0', 'fabric')
        kids.append(k.ellipsoid('prop.mitten', (0, 0, 38), (23, 12, 32), pink))
        kids.append(k.ellipsoid('prop.thumb', (25, 0, 30), (9, 9, 14), pink, rot=Quaternion((0, 1, 0), math.radians(35))))
        kids.append(k.lathe('prop.cuff', Vector((0, 0, -4)), Vector((0, 0, 14)), [(0, 24), (1, 24)], cream))
    elif pid == 'hat':
        teal = k.mat('prop.hat', '#5C8C9A', 'fabric')
        cream = k.mat('prop.hatband', '#EADBBE', 'fabric')
        kids.append(k.lathe('prop.hat', Vector((0, 0, 0)), Vector((0, 0, 70)), [(0, 62), (0.3, 60), (0.7, 44), (0.92, 20), (1, 2)], teal,
                            ring=lambda t, a: 1 + 0.02 * math.sin(a * 30)))
        kids.append(k.lathe('prop.hatband', Vector((0, 0, -12)), Vector((0, 0, 22)), [(0, 66), (0.5, 68), (1, 65)], cream))
        kids.append(k.lump('prop.pompom', (0, 0, 76), (14, 14, 12), cream, seed=3, rough=0.3))
    elif pid == 'hare-snowman':
        snow = k.mat('prop.snow', '#FFFFFF', 'snow')
        coal = k.mat('prop.coal', '#2B2D5C', 'gloss')
        for z, r in ((40, 44), (110, 34), (166, 30)):
            kids.append(k.ellipsoid('prop.ball', (0, 0, z), (r, r * 0.95, r), snow))
        for x in (-10, 10):
            kids.append(k.ellipsoid('prop.eye', (x, -27, 172), (4.5, 3, 4.5), coal, outline=False))
        for z in (112, 96):
            kids.append(k.ellipsoid('prop.btn', (0, -33, z), (4, 3, 4), coal, outline=False))
        stick = k.mat('prop.stick', '#8B5E3C', 'wood')
        for s in (-1, 1):
            kids.append(k.tube('prop.arm', [Vector((s * 30, 0, 110)), Vector((s * 66, 0, 140))], 4, stick, taper=[1, 0.6]))
        # Olof's nose!
        c = bpy.data.objects.new('prop.hsnose', None)
        bpy.context.collection.objects.link(c)
        _carrot(k, c, 48, 11, direction=(0.25, -1, -0.05))
        c.location = (0, -26, 160)
        c.parent = root
        kids.append(c)
    elif pid == 'sled':
        wood = k.mat('prop.sled', '#B5845A', 'wood')
        red = k.mat('prop.sledrun', '#C8453C', 'gloss')
        kids.append(k.ellipsoid('prop.seat', (0, 0, 30), (130, 45, 8), wood))
        for s in (-1, 1):
            kids.append(k.tube('prop.runner', [Vector((-130, s * 40, 0)), Vector((110, s * 40, 0)), Vector((150, s * 40, 30)), Vector((136, s * 40, 48))], 5, red))
    elif pid == 'lantern':
        glow = k.mat('prop.lanternglow', '#F6C945', 'glow', strength=5.0)
        frame = k.mat('prop.lanternframe', '#6E5A50', 'gloss')
        kids.append(k.ellipsoid('prop.lglass', (0, 0, 34), (16, 16, 24), glow, outline=False))
        kids.append(k.cone('prop.ltop', Vector((0, 0, 58)), (0, 0, 1), 14, 20, 6, frame))
        li = bpy.data.lights.new('prop.lantern', 'POINT')
        li.energy = 0.0
        li.color = (1.0, 0.75, 0.4)
        lo = bpy.data.objects.new('prop.lanternlight', li)
        bpy.context.collection.objects.link(lo)
        lo.location = (0, -20, 34)
        kids.append(lo)
        root['light'] = lo.name
    elif pid == 'cocoa':
        pink = k.mat('prop.mug', '#D9577A', 'gloss')
        kids.append(k.lathe('prop.mug', Vector((0, 0, 0)), Vector((0, 0, 48)), [(0, 22), (1, 24)], pink))
        kids.append(k.ellipsoid('prop.cocoa', (0, 0, 44), (21, 21, 3), k.mat('prop.choc', '#8A5A3B', 'matte'), outline=False))
        bpy.ops.mesh.primitive_torus_add(major_radius=12, minor_radius=3.5, location=(28, 0, 24), rotation=(math.radians(90), 0, 0))
        kids.append(k._finish(bpy.context.object, pink))
    else:
        print(f'[props3d] no 3D version of prop {pid!r} yet: left out')
    for c in kids:
        if c.parent is None:
            c.parent = root
    root.hide_render = True
    for c in root.children_recursive:
        c.hide_render = True
    return root


def _rot_x_to(d):
    """Rotation that turns +x toward direction d (keeping +z roughly up)."""
    return Vector(d).normalized().to_track_quat('X', 'Z')


class Props:
    """All props of a timeline, posed per frame from its prop events."""

    def __init__(self, k, timeline_props, cast, place_of_scene, scenes, fps):
        self.cast, self.fps, self.scenes = cast, fps, scenes
        self.place_of_scene = place_of_scene
        self.items = []
        for pr in timeline_props:
            root = build_prop(k, pr['prop'])
            self.items.append((pr, root))
        self._local = {}

    def anchor(self, who, part, at):
        """Where a held prop's pivot sits on the character, in armature space at rest: (bone, Matrix)."""
        C = self.cast[who]
        U = UNIT.get(who, 0.003)
        pb = C.rig.ob.pose.bones
        X, Y = at
        if part in ('arm-r-lower', 'arm-l-lower'):
            side = 'r' if part == 'arm-r-lower' else 'l'
            p = C.rig.ob.data.bones[f'hand.{side}'].tail_local.copy() + Vector((0, -0.04, 0.01))
            return f'hand.{side}', p
        if who == 'olof' and part == 'head' and getattr(C, 'nose_base', None) is not None:
            return 'head', C.nose_base.copy()
        if who == 'sven' and part == 'head' and getattr(C, 'muzzle_c', None) is not None:
            return 'head', C.muzzle_c + Vector((0.03, -0.11, -0.055))
        bone = 'head' if part == 'head' else part
        if bone not in pb:
            bone = 'head'
        return bone, Vector(((X - 200) * U, 0.0, (565 - Y) * U))

    def local(self, who, part, at, rot, scale):
        key = (who, part, tuple(at), rot, scale)
        if key not in self._local:
            C = self.cast[who]
            bone, p = self.anchor(who, part, at)
            U = UNIT.get(who, 0.003)
            if who == 'olof' and part == 'head' and getattr(C, 'nose_dir', None) is not None:
                R = _rot_x_to(C.nose_dir).to_matrix().to_4x4()  # worn as a nose: pointing out of his face
            else:
                R = Quaternion((0, 1, 0), math.radians(rot)).to_matrix().to_4x4()
            big = 1.0 if (who == 'olof' and part == 'head') else 1.35  # held things a little bigger, so they read in 3D
            rest = Matrix.Translation(p) @ R @ Matrix.Diagonal((U * scale * big,) * 3 + (1.0,))
            self._local[key] = (bone, C.rig.ob.data.bones[bone].matrix_local.inverted() @ rest)
        return self._local[key]

    @staticmethod
    def state(events, frame):
        i = -1
        for j, e in enumerate(events):
            if e['from'] <= frame:
                i = j
        if i < 0:
            return None
        cur = dict(events[i])
        prev = events[i - 1] if i > 0 else None
        if prev and cur.get('tween') and frame < cur['from'] + cur['tween'] and not cur.get('attach') and not prev.get('attach'):
            u = (frame - cur['from']) / cur['tween']
            u = u * u * (3 - 2 * u)
            for key in ('x', 'y', 'scale', 'rot'):
                cur[key] = prev[key] + (cur[key] - prev[key]) * u
        return cur

    def update(self, frame, scene_index):
        place = self.place_of_scene(scene_index)
        for pr, root in self.items:
            st = self.state(pr['events'], frame) if pr['scene'] == scene_index else None
            show = bool(st and st.get('visible', True))
            if show and st.get('attach'):
                a = st['attach']
                C = self.cast.get(a['character'])
                if C is None or C.rig.ob.location.z < -50:
                    show = False
                else:
                    bone, local = self.local(a['character'], a['part'], a['at'], a.get('rot', st.get('rot', 0)) or 0, st.get('scale', 1))
                    from rig import pose_matrix, world_matrix
                    root.matrix_world = world_matrix(C.rig.ob) @ pose_matrix(C.rig.ob, bone) @ local
            elif show:
                x = (st['x'] * 1920 - 960) * MPX
                y = 0.35 if st.get('layer', 'back') == 'back' else -0.35
                z = place.height(x, y) + st.get('y', 0) * 1080 * MPX
                s = 1.28 * MPX * st.get('scale', 1)
                root.matrix_world = (Matrix.Translation((x, y, z)) @ Quaternion((0, 1, 0), math.radians(st.get('rot', 0))).to_matrix().to_4x4()
                                     @ Matrix.Diagonal((s, s, s, 1.0)))
            for c in [root] + list(root.children_recursive):
                c.hide_render = not show
            if 'light' in root:
                bpy.data.objects[root['light']].data.energy = 30.0 if show else 0.0
