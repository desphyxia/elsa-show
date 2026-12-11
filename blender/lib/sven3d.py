"""Sven in 3D: a big, soft, friendly reindeer. A round brown body with a cream belly, a cream
muzzle with a big glossy nose, leaf-shaped ears, antlers with tines, a red collar with gold zigzag
and a gold bell, a fluffy tail and four sturdy legs with dark hooves.

He stands in profile (head toward -x, like the 2D design) with his face turned toward us, so both
eyes read. He has the same eyes, brows and mouth system as the humans, plus ears, tail, neck, and legs
on bones.
"""
import math
import zlib

import bpy
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree

import human3d
from kit import on_ellipsoid, world_bvh
from rig import Rig, origin_to_center, parent_keep

P = {
    'fur': '#A0704A', 'furDark': '#7E5434', 'cream': '#F1E2C4', 'earInner': '#E9B9A0', 'antler': '#E3CFA6',
    'hoof': '#4A3426', 'nose': '#3B2A22', 'collar': '#C8453C', 'gold': '#F2C14E', 'brow': '#5E3E26',
    'iris': '#7A4B2A', 'lash': '#3B2A22',
}
S = 0.0034  # metres per 2D design unit (Sven's 2D frame is 500 wide); about 1.5 m to the top of his antlers


class Sven(human3d.Human):
    EARS = {'ledsen': -40, 'blyg': -20, 'somnig': -25, 'sover': -30, 'glad': 14, 'skrattar': 18, 'forvanad': 22, 'stolt': 10}

    def expression(self, name, mouth=None):
        super().expression(name, mouth)
        self.ears(self.EARS.get(name, 0))

    def ears(self, up):
        """Ears perk up (+) or droop (-), in degrees, on top of the current body pose."""
        p = dict(getattr(self, '_pose', {}))
        p['ear.l'] = (0, up, 0)
        p['ear.r'] = (0, -up, 0)
        self.rig.pose(p, update=False)

    def pose(self, rotations):
        self._pose = dict(rotations)
        self.rig.pose(rotations)


MB_SURFACE = 0.575  # a metaball's surface lies at this fraction of its reach (stiffness 2, threshold 0.6)


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def blend(k, name, shapes, mat):
    """One smooth mesh from overlapping ellipsoids [(centre, radii, rotation or None)] that flow
    into each other where they meet (a metaball surface, turned into a plain mesh)."""
    mb = bpy.data.metaballs.new(name)
    mb.resolution = mb.render_resolution = 0.035 if k.style == 'paper' else 0.009
    ob = bpy.data.objects.new('blend_tmp', mb)
    bpy.context.collection.objects.link(ob)
    for c, r, q in shapes:
        el = mb.elements.new(type='ELLIPSOID')
        el.co = c
        el.radius = 1.0
        el.stiffness = 2.0
        el.size_x, el.size_y, el.size_z = (v / MB_SURFACE for v in r)
        if q is not None:
            el.rotation = q
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.name = name
    bpy.data.objects.remove(ob)
    bpy.data.metaballs.remove(mb)
    out = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(out)
    out.data.materials.clear()
    return out


def build(k, at=(0, 0, 0), look_at=None):
    o = Vector(at)
    H = Sven('sven')
    H.U = S
    H._pose = {}
    fur = k.mat('sven.fur', P['fur'], 'fabric')
    fur_dark = k.mat('sven.furDark', P['furDark'], 'fabric')
    cream = k.mat('sven.cream', P['cream'], 'fabric')
    hoof = k.mat('sven.hoof', P['hoof'], 'gloss')
    # soft, short fur: a fine directional bump on the fur materials
    for m in (fur, fur_dark, cream):
        nt = m.node_tree
        pr = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if pr is None or any(n.type == 'BUMP' for n in nt.nodes):
            continue
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (40, 40, 160)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Detail'].default_value = 3
        nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = 0.25
        nt.links.new(nz.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], pr.inputs['Normal'])
        pr.inputs['Sheen Weight'].default_value = 0.7

    # key points (metres, relative to `at`; head toward -x)
    body_c = o + Vector((0.12, 0.0, 0.66))
    body_r = Vector((0.45, 0.24, 0.245))
    neck0 = o + Vector((-0.2, 0.0, 0.76))
    neck1 = o + Vector((-0.27, -0.02, 1.02))
    head_c = o + Vector((-0.3, -0.06, 1.17))
    head_r = Vector((0.2, 0.19, 0.2))

    # ------------------------------------------------------------------ skeleton
    rig = Rig('sven', o)
    H.rig = rig
    rig.add('root', o, o + Vector((0, 0, 0.06)))
    rig.add('body', body_c + Vector((0.3, 0, 0)), body_c + Vector((-0.3, 0, 0)), 'root')
    rig.add('neck', neck0, neck1, 'body')
    rig.add('head', neck1, head_c + Vector((0, 0, head_r.z)), 'neck')
    rig.add('tail', body_c + Vector((0.43, 0, 0.12)), body_c + Vector((0.52, 0, 0.2)), 'body')
    legs = {'fl': (-0.2, -0.12), 'fr': (-0.2, 0.12), 'bl': (0.38, -0.12), 'br': (0.38, 0.12)}
    for name, (x, y) in legs.items():
        top = o + Vector((x, y, 0.6))
        rig.add(f'leg.{name}', top, o + Vector((x, y, 0.32)), 'body')
        rig.add(f'shin.{name}', o + Vector((x, y, 0.32)), o + Vector((x, y, 0.04)), f'leg.{name}')
    for side, sx in (('l', -1), ('r', 1)):
        e0 = head_c + Vector((sx * 0.15, 0.02, 0.1))
        rig.add(f'ear.{side}', e0, e0 + Vector((sx * 0.14, 0.0, 0.05)), 'head')
    rig.build()

    # ------------------------------------------------------------------ body, legs, tail
    # the body and the four upper legs are one soft surface: each thigh swells out of the body's
    # underside like a shoulder or a haunch, and the skin bends with the leg bones
    knees = {}
    shapes = [(body_c, body_r, None)]
    for name, (x, y) in legs.items():
        back = name.startswith('b')
        top = o + Vector((x, y, 0.7))
        knee = o + Vector((x + (0.035 if back else -0.01), y, 0.33))  # hind legs: the hock points backward
        knees[name] = knee
        axis = (knee - top).normalized()
        c = top + axis * ((top.z - 0.5) / -axis.z)  # widest just under the belly line, tapering into the knee
        shapes.append((c, Vector((0.125, 0.09, 0.22)) if back else Vector((0.105, 0.08, 0.22)), axis.to_track_quat('Z', 'Y')))
    trunk = blend(k, 'sven.body', shapes, fur)
    weights = {f'leg.{n}': [] for n in legs}
    weights['body'] = []
    for v in trunk.data.vertices:
        p = v.co
        ws = {}
        for name, (x, y) in legs.items():
            # the leg's share: none up on the body, all of it a little below the belly line, near this leg
            zb = body_c.z - body_r.z * math.sqrt(max(0.0, 1 - ((x - body_c.x) / body_r.x) ** 2))
            down = _smooth((zb + 0.09 - p.z) / 0.11)
            a = knees[name]
            lx = x + (a.x - x) * min(1.0, max(0.0, (0.6 - p.z) / (0.6 - a.z)))
            near = 1.0 - _smooth((math.hypot(p.x - lx, p.y - y) - 0.11) / 0.07)
            ws[name] = down * near
        total = sum(ws.values())
        if total > 1.0:
            ws = {n: w / total for n, w in ws.items()}
        for n, w in ws.items():
            weights[f'leg.{n}'].append(w)
        weights['body'].append(max(0.0, 1.0 - sum(ws.values())))
    rig.skin(trunk, weights)
    k._finish(trunk, fur)
    rig.attach(k.ellipsoid('sven.belly', body_c + Vector((-0.02, -0.0, -0.08)), (0.36, 0.215, 0.17), cream, outline=False), 'body')
    shag = k.mat('sven.shag', '#E9DCC0', 'fabric')
    for name, (x, y) in legs.items():
        mat = fur  # the same fur as the body the legs grow out of
        back = name.startswith('b')
        knee = knees[name]
        fet = o + Vector((x - (0.01 if back else 0.0), y, 0.1))
        # a knee, a slim cannon bone, a fetlock
        rig.attach(k.ellipsoid('sven.knee', knee, (0.06, 0.058, 0.062), mat, outline=False), f'shin.{name}')
        rig.attach(k.lathe('sven.cannon', knee, fet - knee, [(0, 0.052), (0.5, 0.044), (1, 0.046)], mat), f'shin.{name}')
        rig.attach(k.lump('sven.fetlock', fet + Vector((0.01, 0, 0.005)), (0.062, 0.058, 0.05), shag, seed=zlib.crc32(name.encode()) % 50, rough=0.3), f'shin.{name}')
        # a cloven hoof: two rounded toes and two little dewclaws behind
        for t in (-1, 1):
            toe = fet + Vector((-0.026, t * 0.027, -0.058))
            rig.attach(k.ellipsoid('sven.hoof', toe, (0.05, 0.03, 0.036), hoof, rot=Quaternion((0, 1, 0), math.radians(-12))), f'shin.{name}')
            rig.attach(k.ellipsoid('sven.dewclaw', fet + Vector((0.04, t * 0.022, -0.015)), (0.012, 0.01, 0.014), hoof, outline=False), f'shin.{name}')
    tail = k.lump('sven.tail', body_c + Vector((0.47, 0, 0.16)), (0.07, 0.06, 0.08), cream, seed=3, rough=0.25, outline=True)
    rig.attach(tail, 'tail')

    # ------------------------------------------------------------------ neck, collar, bell
    rig.attach(k.lathe('sven.neck', neck0 + Vector((0.02, 0, -0.05)), (neck1 - neck0) * 1.25, [(0, 0.16), (0.5, 0.13), (1, 0.12)], fur), 'neck')
    rig.attach(k.lathe('sven.chest', neck0 + Vector((-0.01, -0.02, -0.03)), (neck1 - neck0) * 0.9, [(0, 0.1), (0.5, 0.09), (1, 0.06)], cream, outline=False), 'neck')
    collar = k.mat('sven.collar', P['collar'], 'fabric')
    gold = k.mat('sven.gold', P['gold'], 'gloss')
    cz = neck0.lerp(neck1, 0.45)
    rig.attach(k.lathe('sven.collar', cz - (neck1 - neck0).normalized() * 0.025, (neck1 - neck0).normalized() * 0.06, [(0, 0.15), (1, 0.14)], collar), 'neck')
    for i in range(9):
        a = math.radians(-140 + 100 * i / 8)
        p = cz + Vector((math.cos(a) * 0.152, math.sin(a) * 0.152, 0.004 if i % 2 else -0.006))
        rig.attach(k.ellipsoid('sven.stud', p, (0.009, 0.009, 0.009), gold, outline=False), 'neck')
    bell = k.ellipsoid('sven.bell', cz + Vector((-0.06, -0.14, -0.06)), (0.045, 0.045, 0.045), gold)
    rig.attach(bell, 'neck')
    rig.attach(k.tube('sven.bellslot', [cz + Vector((-0.09, -0.183, -0.07)), cz + Vector((-0.03, -0.183, -0.07))], 0.006, k.mat('sven.hoof', P['hoof'], 'gloss'), outline=False), 'neck')

    # ------------------------------------------------------------------ head (face toward us)
    head = k.ellipsoid('sven.head', head_c, head_r, fur)
    rig.attach(head, 'head')
    H.head = head

    def face(ob):
        parent_keep(ob, head)
        H.parts.append(ob)
        return ob

    muzzle_c = head_c + Vector((0.0, -0.13, -0.09))
    muzzle = face(k.ellipsoid('sven.muzzle', muzzle_c, (0.16, 0.12, 0.11), cream))
    nose = face(k.ellipsoid('sven.nose', muzzle_c + Vector((0, -0.1, 0.06)), (0.075, 0.05, 0.045), k.mat('sven.nose', P['nose'], 'gloss')))
    # a soft tuft of darker fur on the forehead
    face(k.lump('sven.tuft', head_c + Vector((0, -0.08, 0.17)), (0.06, 0.04, 0.03), fur_dark, seed=7, rough=0.4, outline=False))

    # the face surface: the head and muzzle together (eyes and brows on the head, mouth on the muzzle)
    bvh_head = world_bvh(head)
    bvh_muz = world_bvh(muzzle)
    U = S

    def design(X, Y):
        # Sven's 2D face coordinates (head centred at 214, 248) -> metres around the head
        return head_c + Vector(((X - 214) * 0.0027, 0, -(Y - 248) * 0.0027))

    def surf_on(bvh):
        def surf(X, Y, lift=0.0):
            p = design(X, Y)
            hit, nrm, _, _ = bvh.ray_cast(Vector((p.x, p.y - 2.0, p.z)), Vector((0, 1, 0)))
            if hit is None:
                return on_ellipsoid(head_c, head_r, (p.x, p.z), lift)
            return hit + nrm * lift, nrm
        return surf

    surf_h = surf_on(bvh_head)
    surf_m = surf_on(bvh_muz)
    # eyes: big, warm brown, under fur-coloured lids
    eye_spec = {'pos': [(182, 236), (246, 236)], 'r': (6.5, 4.2, 7.8), 'iris': P['iris'], 'lash': P['lash'], 'lash_r': 0.004, 'sink': 0.018}
    human3d.make_eyes(k, H, 'sven', eye_spec, surf_h, U * 2.2, face, fur)
    human3d.make_brows(k, H, 'sven', {'pts': [((166, 208), (182, 201), (198, 206)), ((230, 206), (246, 201), (262, 208))], 'color': P['brow'], 'r': 0.011}, surf_h, face)
    # the mouth on the muzzle, under the nose (a real opening; pink tongue for his big grin)
    human3d.make_mouth(k, H, 'sven', muzzle, muzzle_c, surf_m, 0.0027, {'c': (214, 300), 'w': 44, 'inside': '#5A1E2C', 'tongue': '#F29CA8'}, face)
    H.head = head  # expression() moves brows relative to their rest place
    H.muzzle_c = muzzle_c.copy()

    # ears: leaf shapes with a pink inside, on bones so they droop or perk up
    ear_inner = k.mat('sven.earInner', P['earInner'], 'matte')
    for side, sx in (('l', -1), ('r', 1)):
        e0 = head_c + Vector((sx * 0.15, 0.02, 0.1))
        q = Vector((sx, -0.25, 0.25)).normalized().to_track_quat('X', 'Z')
        ear = k.ellipsoid('sven.ear', e0 + q @ Vector((0.08, 0, 0)), (0.095, 0.035, 0.05), fur, rot=q)
        rig.attach(ear, f'ear.{side}')
        rig.attach(k.ellipsoid('sven.earIn', e0 + q @ Vector((0.085, -0.02, 0)), (0.07, 0.012, 0.03), ear_inner, rot=q, outline=False), f'ear.{side}')

    # antlers: a main beam curving up and out from each side of the head, with tines
    antler = k.mat('sven.antler', P['antler'], 'matte')
    for sx in (-1, 1):
        b0 = head_c + Vector((sx * 0.07, 0.03, 0.16))
        beam = [b0, b0 + Vector((sx * 0.06, 0.02, 0.12)), b0 + Vector((sx * 0.16, 0.03, 0.22)), b0 + Vector((sx * 0.26, 0.02, 0.27))]
        face(k.tube('sven.antler', beam, 0.022, antler, taper=[1.1, 1, 0.85, 0.6]))
        for (i, d, ln) in ((1, Vector((sx * 0.02, -0.02, 1)), 0.1), (2, Vector((-sx * 0.1, 0, 1)), 0.11), (2, Vector((sx * 1, -0.1, 0.25)), 0.08)):
            p0 = beam[i]
            face(k.tube('sven.tine', [p0, p0 + d.normalized() * ln], 0.016, antler, taper=[1, 0.5]))
        face(k.ellipsoid('sven.antlertip', beam[-1], (0.016, 0.016, 0.016), antler, outline=False))

    rig.pose({})
    H.mouth('rest')
    if look_at is not None:
        H.look_at(look_at)
    return H


POSES = {
    'stand': {},
    'headUp': {'neck': (0, 0, 0), 'head': (-12, 0, 0)},
    'sniff': {'neck': (0, 30, 0), 'head': (20, 0, 0)},
    'prance': {'leg.fl': (0, -35, 0), 'shin.fl': (0, 50, 0), 'leg.fr': (0, -20, 0), 'shin.fr': (0, 40, 0), 'body': (0, -6, 0)},
    'onBack': {'root': (180, 0, 0)},
}
