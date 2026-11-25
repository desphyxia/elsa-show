"""Olof in 3D, built from the same design as the 2D rig (src/characters/olof.ts).

Proportions come from the 2D design (400x600 frame, feet at y=565); everything else is made
to read as real objects: packed snow with lumps, coal pieces that catch the light, a real
carrot with rings and a bend, twig arms with bark, a knitted scarf with stripes and a fringe.
"""
import math

import bpy
from mathutils import Quaternion, Vector

import human3d
from kit import Design, on_ellipsoid

U = 0.0025  # metres per design unit -> Olof is about 1.04 m tall
P = {
    'snow': '#FFFFFF', 'stick': '#8B5E3C', 'carrot': '#F28C38', 'scarf': '#F6C945', 'stripe': '#EE9B3A',
    'flower': '#FF9FB3', 'flowerMid': '#F6C945', 'coal': '#2B2D5C', 'blush': '#FF9FB3',
}


def facing(n):
    """Rotation that turns a shape's thin (Y) axis along normal n."""
    return Vector(n).to_track_quat('-Y', 'Z')


def build(k, at=(0, 0, 0), arms_up=False, nose=True, look_at=None):
    before = set(bpy.data.objects)
    D = Design(U, at)
    o = D.o
    stick = k.mat('stick', P['stick'], 'wood', dent_scale=40)
    coal = k.mat('coal', P['coal'], 'gloss')

    head_c = D.p(200, 276)
    head_r = Vector((84 * U, 80 * U, 78 * U))

    def on_head(X, Y, lift=0.0):
        return on_ellipsoid(head_c, head_r, (o.x + D.x(X), o.z + D.z(Y)), lift)

    # body: packed snowballs, slightly squashed where they sit on each other; the head blushes
    snow = k.mat('snow', P['snow'], 'snow')
    head_mat = k.skin('olof.headsnow', P['snow'], kind='snow',
                      blush=[(Vector((D.x(X), -head_r.y * 0.8, D.z(292) - (head_c.z - o.z))), 0.05) for X in (148, 252)])
    for s in (-1, 1):
        k.snowy(k.ellipsoid(f'olof.foot{s}', o + Vector((s * 26 * U, -6 * U, D.z(552))), (24 * U, 22 * U, 15 * U), snow), seed=1)
    k.snowy(k.ellipsoid('olof.base', D.p(200, 488), (67 * U, 65 * U, 63 * U), snow), strength=0.008, seed=2)
    k.snowy(k.ellipsoid('olof.torso', D.p(200, 401), (51 * U, 49 * U, 48 * U), snow), strength=0.007, seed=3)
    head_ob = k.snowy(k.ellipsoid('olof.head', head_c, head_r, head_mat), strength=0.005, seed=4)

    # coal: buttons, eyes, brows and the pebble smile are all little lumps of coal
    for i, (Y, c, r) in enumerate(((476, 488, (67, 65, 63)), (392, 401, (51, 49, 48)), (420, 401, (51, 49, 48)))):
        cen = D.p(200, c)
        p, n = on_ellipsoid(cen, Vector(r) * U, (o.x, o.z + D.z(Y)), -0.002)
        k.lump('olof.button', p, (8.5 * U, 6 * U, 8.5 * U), coal, seed=10 + i, rot=facing(n))
    for i, X in enumerate((170, 230)):
        p, n = on_head(X, 258, -0.006)
        k.lump('olof.eye', p, (14 * U, 9 * U, 18 * U), coal, seed=20 + i, rough=0.12, rot=facing(n))
    for i, (X, Y, tilt) in enumerate(((169, 223, -8), (231, 223, 8))):
        p, n = on_head(X, Y, -0.001)
        q = facing(n) @ Quaternion((0, 1, 0), math.radians(tilt))
        k.lump('olof.brow', p, (14 * U, 4 * U, 3.5 * U), coal, seed=30 + i, rough=0.25, rot=q)
    for i, (X, Y) in enumerate(((176, 311), (188, 320), (200, 323), (212, 320), (224, 311))):
        p, n = on_head(X, Y, -0.002)
        k.lump('olof.mouth', p, (5.5 * U, 4.5 * U, 5.5 * U), coal, seed=40 + i, rough=0.3, rot=facing(n))

    # the carrot: tapered, slightly bent, with growth rings, pushed into the snow
    if nose:
        p, n = on_head(200, 285, -0.012)
        d = Vector((0, -1, -0.12)).normalized()  # straight out from the middle of his face, drooping a touch
        carrot = k.mat('carrot', P['carrot'], 'matte')
        prof = [(0.0, 0.031), (0.08, 0.032), (0.3, 0.026), (0.55, 0.018), (0.8, 0.009), (0.95, 0.004), (1.0, 0.0015)]

        def rings(t, a):
            return 1 - 0.14 * max(0.0, math.sin(t * math.pi * 8)) ** 8 + 0.04 * math.sin(a * 3 + t * 7)

        k.lathe('olof.nose', p, d * 0.14, prof, carrot, ring=rings, seg=12 if k.style == 'paper' else 48)

    # scarf: a knitted ring at the neck and an end hanging in front, striped, with a fringe
    scarf = k.skin('olof.scarf', P['scarf'], knit=True)
    tailmat = k.skin('olof.scarftail', P['scarf'], knit=True, stripes=(P['stripe'], 32))
    segs = 10 if k.style == 'paper' else 48
    bpy.ops.mesh.primitive_torus_add(major_radius=0.086, minor_radius=0.04, major_segments=segs, minor_segments=8 if k.style == 'paper' else 16, location=D.p(200, 360))
    ring = bpy.context.object
    ring.name = 'olof.scarf.ring'
    ring.scale = (1, 1, 0.75)
    bpy.ops.object.transform_apply(scale=True)
    k._finish(ring, scarf)
    tail_top = D.p(228, 368, -0.1)
    tail_bot = D.p(236, 426, -0.118)
    k.lathe('olof.scarf.tail', tail_top, tail_bot - tail_top, [(0, 0.022), (0.5, 0.024), (1, 0.024)], tailmat,
            ring=lambda t, a: 1.0 + 0.75 * abs(math.cos(a)) - 0.55 * abs(math.sin(a)))
    fr = k.mat('stripe', P['stripe'], 'fabric')
    for i in range(6):
        x = -0.03 + i * 0.012
        start = tail_bot + Vector((x, -0.002, 0.004))
        k.tube('olof.fringe', [start, start + Vector((x * 0.15, -0.003, -0.022))], 0.0035, fr, taper=[1, 0.7], outline=False)

    # arms: twig sticks with bark, up and out in the cheerful "hello" pose
    def arm(side, angle):
        sh = o + Vector((side * 46 * U, 0.0, D.z(396)))
        rot = Quaternion((0, 1, 0), math.radians(-side * angle))
        x0 = 158 if side < 0 else 242

        def p(X, Y):
            return sh + rot @ Vector(((X - x0) * U, 0, -(Y - 396) * U))

        if side < 0:
            main = [(158, 396), (130, 413), (102, 430)]
            twigs = [[(122, 418), (114, 402)], [(102, 430), (88, 428)], [(102, 430), (96, 444)]]
        else:
            main = [(242, 396), (270, 413), (298, 430)]
            twigs = [[(278, 418), (286, 402)], [(298, 430), (312, 428)], [(298, 430), (304, 444)]]
        pts = [p(*q) for q in main]
        pts[1] += Vector((0, -0.01, 0.006))  # a little crook in the stick
        k.tube('olof.arm', pts, 6.5 * U, stick, taper=[1.0, 0.9, 0.75])
        for t in twigs:
            k.tube('olof.twig', [p(*q) for q in t], 4 * U, stick, taper=[1.0, 0.5])

    arm(-1, 70 if arms_up else 0)
    arm(1, 75 if arms_up else 0)

    # hair twigs and the little flower
    for a, b in (((200, 200), (196, 160)), ((196, 172), (180, 160)), ((214, 198), (230, 168)), ((188, 200), (172, 176))):
        k.tube('olof.hair', [D.p(*a) + Vector((0, 0, -0.012)), D.p(*b)], 4.5 * U, stick, taper=[1, 0.55])
    petal = k.mat('flower', P['flower'], 'matte')
    mid = k.mat('flowerMid', P['flowerMid'], 'matte')
    fc = D.p(237, 168, -0.01)
    for i in range(5):
        a = i * 2 * math.pi / 5
        q = Quaternion((0, 1, 0), -a) @ Quaternion((1, 0, 0), math.radians(25))
        k.ellipsoid('olof.petal', fc + Vector((math.cos(a) * 9 * U, 0.002, math.sin(a) * 9 * U)), (7.5 * U, 2.5 * U, 6 * U), petal, rot=q, outline=False)
    k.ellipsoid('olof.flowerMid', fc + Vector((0, -0.006, 0)), (4.5 * U, 4 * U, 4.5 * U), mid, outline=False)
    objs = [ob for ob in bpy.data.objects if ob not in before and ob.type == 'MESH']
    O = rig_olof(k, objs, D, head_ob, head_c, look_at)
    if arms_up:
        O.rig.pose(POSES['hello'])
    return O


class Olof:
    """Olof's rig and face controls (same interface as human3d.Human where it makes sense)."""

    def __init__(self):
        self.eyes, self.brows, self.pebbles = [], [], []

    def look_at(self, target, offset=(0.0, 0.0)):
        self._target = Vector(target)
        # coal eyes are solid: the whole coal shifts a little toward the target
        bpy.context.view_layer.update()
        for e in self.eyes:
            loc = e['ob'].parent.matrix_world.inverted() @ Vector(target)
            d = (loc - e['rest']).normalized()
            e['look'] = Vector((d.x + offset[0], 0, d.z + offset[1])) * 0.012
            self._place_eye(e)

    def _place_eye(self, e):
        side = -1 if e['side'] == 'l' else 1
        cross = Vector((-side * 0.034, 0, -0.012)) * e.get('cross', 0.0)
        e['ob'].location = e['rest'] + e.get('look', Vector()) * (1 - e.get('cross', 0.0)) + cross

    def lids(self, upper, lower=0.0):
        # a coal eye "closes" by squashing into a line (and a happy squint lifts it into an arc)
        for e in self.eyes:
            sz = max(0.12, 1 - upper * 0.92 - lower * 0.3)
            e['ob'].scale = (1.0 + 0.15 * (1 - sz), 1.0, sz)

    def cross(self, amount):
        # both coals slide in toward the nose and tip inward, like looking down at his own carrot
        for e in self.eyes:
            e['cross'] = amount
            self._place_eye(e)
            side = -1 if e['side'] == 'l' else 1
            # the catchlight slides to the inner, lower side: looking down at the carrot
            inner = Vector((-side * 0.012, -0.021, -0.01))
            e['glint'].location = e['glint_rest'].lerp(inner, amount)

    def mouth(self, shape):
        pebbles = shape in ('rest', 'mbp', 'sad', 'thinking')
        for pb in self.pebbles:
            pb.hide_render = not pebbles
        self.head.modifiers['mouth'].show_render = not pebbles
        self.head.modifiers['mouth'].show_viewport = not pebbles
        keys = self.cutter.data.shape_keys.key_blocks
        for kb in keys[1:]:
            kb.value = 1.0 if kb.name == shape else 0.0
        self.teeth.scale = (0.001, 0.001, 0.001)
        self.tongue.scale = (1, 1, 1) if (shape in human3d.SHOW_TONGUE and not pebbles) else (0.001, 0.001, 0.001)

    def expression(self, name, mouth=None):
        ex = human3d.EXPRESSIONS[name]
        self.lids(ex['lid'], ex['lower'])
        dy, rot = ex['brow']
        for i, b in enumerate(self.brows):
            side = -1 if i == 0 else 1
            ddy, drot = dy, rot * (1 if side < 0 else -1)
            if 'asym' in ex and side > 0:
                ddy, drot = ddy + ex['asym'][0], drot + ex['asym'][1]
            b['ob'].location = b['rest'] + Vector((0, 0, -ddy * U * 0.8))
            b['ob'].rotation_mode = 'AXIS_ANGLE'
            b['ob'].rotation_axis_angle = (math.radians(-drot), 0, -1, 0)
        self.mouth(mouth or ex['mouth'])

    def nose(self, visible):
        for ob in self.nose_obs:
            ob.hide_render = not visible
            ob.hide_viewport = not visible


def rig_olof(k, objs, D, head_ob, head_c, look_at=None):
    from rig import Rig, origin_to_center, parent_keep
    o = D.o
    O = Olof()
    O.head = head_ob
    rig = Rig('olof', o)
    O.rig = rig
    rig.add('root', o, o + Vector((0, 0, 0.05)))
    rig.add('base', D.p(200, 552), D.p(200, 446), 'root')
    rig.add('torso', D.p(200, 446), D.p(200, 352), 'base')
    rig.add('head', D.p(200, 352), D.p(200, 196), 'torso')
    for side, s in (('l', -1), ('r', 1)):
        sh = o + Vector((s * 46 * U, 0.0, D.z(396)))
        tip = sh + Vector((s * 140 * U * math.cos(math.radians(31)), 0, -140 * U * math.sin(math.radians(31))))
        rig.add(f'arm.{side}', sh, tip, 'torso')
    rig.add('hair', D.p(200, 200), D.p(200, 160), 'head')
    rig.add('foot.l', o + Vector((-26 * U, 0, D.z(540))), o + Vector((-26 * U, -0.05, D.z(540))), 'root')
    rig.add('foot.r', o + Vector((26 * U, 0, D.z(540))), o + Vector((26 * U, -0.05, D.z(540))), 'root')
    rig.build()
    O.nose_obs = []
    for ob in objs:
        n = ob.name
        if n.startswith('olof.foot-1'):
            rig.attach(ob, 'foot.l')
        elif n.startswith('olof.foot1'):
            rig.attach(ob, 'foot.r')
        elif n.startswith(('olof.base',)):
            rig.attach(ob, 'base')
        elif n.startswith('olof.button'):
            rig.attach(ob, 'base' if ob.matrix_world.translation.z < o.z + D.z(446) else 'torso')
        elif n.startswith(('olof.torso', 'olof.scarf', 'olof.fringe', 'Torus')):
            rig.attach(ob, 'torso')
        elif n.startswith(('olof.arm', 'olof.twig')):
            cx = sum((ob.matrix_world @ Vector(c)).x for c in ob.bound_box) / 8  # the piece's real middle
            rig.attach(ob, 'arm.l' if cx < o.x else 'arm.r')
        elif n.startswith(('olof.hair', 'olof.petal', 'olof.flowerMid')):
            rig.attach(ob, 'hair')
        elif n == 'olof.head':
            rig.attach(ob, 'head')
    # face pieces ride on the head (so the head can come off with its face)
    for ob in objs:
        n = ob.name
        if n.startswith(('olof.eye', 'olof.brow', 'olof.mouth', 'olof.nose')):
            parent_keep(ob, head_ob)
        if n.startswith('olof.nose'):
            O.nose_obs.append(ob)
        if n.startswith('olof.mouth'):
            O.pebbles.append(ob)
    glint_mat = k.mat('olof.glint', '#FFFFFF', 'glow', strength=1.6)
    for ob in sorted([ob for ob in objs if ob.name.startswith('olof.eye')], key=lambda ob: ob.matrix_world.translation.x):
        origin_to_center(ob)
        side = 'l' if len(O.eyes) == 0 else 'r'
        # a little catchlight on the coal: it shows where Olof is looking
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1)
        g = bpy.context.object
        g.name = 'olof.glint'
        g.scale = (0.0062, 0.003, 0.0062)
        bpy.ops.object.transform_apply(scale=True)
        k._finish(g, glint_mat, outline=False)
        g.parent = ob
        g.matrix_parent_inverse.identity()
        rest_g = Vector(((0.011 if side == 'l' else 0.011), -0.0205, 0.016))
        g.location = rest_g
        O.eyes.append({'ob': ob, 'rest': ob.location.copy(), 'side': side, 'glint': g, 'glint_rest': rest_g})
    for ob in sorted([ob for ob in objs if ob.name.startswith('olof.brow')], key=lambda ob: ob.matrix_world.translation.x):
        origin_to_center(ob)
        O.brows.append({'ob': ob, 'rest': ob.location.copy()})
    # the mouth for talking: a real opening in the snow (dark coal inside, pink tongue)
    head_r = Vector((84 * U, 80 * U, 78 * U))
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromObject(head_ob, bpy.context.evaluated_depsgraph_get())

    def surf(X, Y, lift=0.0):
        origin = Vector((o.x + D.x(X), head_c.y - 1.0, o.z + D.z(Y)))
        hit, nrm, _, _ = bvh.ray_cast(origin, Vector((0, 1, 0)))
        if hit is None:
            return on_ellipsoid(head_c, head_r, (o.x + D.x(X), o.z + D.z(Y)), lift)
        return hit + nrm * lift, nrm

    human3d.make_mouth(k, O, 'olof', head_ob, head_c, surf, U, {'c': (200, 306), 'w': 54, 'inside': P['coal'], 'tongue': '#FF8FA3'},
                       lambda ob: parent_keep(ob, head_ob))
    rig.pose({})
    O.mouth('rest')
    if look_at is not None:
        O.look_at(look_at)
    return O


# arm poses for Olof's sticks (degrees around the depth axis; + raises the arm)
def arm_up(side, deg):
    s = -1 if side == 'l' else 1
    return {f'arm.{side}': (0, -s * deg, 0)}


POSES = {
    'stand': {},
    'hello': {**arm_up('l', 70), **arm_up('r', 75)},
    'wave': {**arm_up('r', 95), 'head': (0, 6, 0)},
    'armsUp': {**arm_up('l', 80), **arm_up('r', 80)},
}
