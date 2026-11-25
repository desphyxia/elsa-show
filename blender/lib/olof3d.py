"""Olof in 3D, built from the same design as the 2D rig (src/characters/olof.ts).

Proportions come from the 2D design (400x600 frame, feet at y=565); everything else is made
to read as real objects: packed snow with lumps, coal pieces that catch the light, a real
carrot with rings and a bend, twig arms with bark, a knitted scarf with stripes and a fringe.
"""
import math

import bpy
from mathutils import Quaternion, Vector

from kit import Design, on_ellipsoid

U = 0.0025  # metres per design unit -> Olof is about 1.04 m tall
P = {
    'snow': '#FFFFFF', 'stick': '#8B5E3C', 'carrot': '#F28C38', 'scarf': '#F6C945', 'stripe': '#EE9B3A',
    'flower': '#FF9FB3', 'flowerMid': '#F6C945', 'coal': '#2B2D5C', 'blush': '#FF9FB3',
}


def facing(n):
    """Rotation that turns a shape's thin (Y) axis along normal n."""
    return Vector(n).to_track_quat('-Y', 'Z')


def build(k, at=(0, 0, 0), arms_up=True, nose=True):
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
    k.snowy(k.ellipsoid('olof.head', head_c, head_r, head_mat), strength=0.005, seed=4)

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
        d = (n * 1.0 + Vector((0.6, 0, -0.18))).normalized()  # forward and to the side, so its roundness shows
        carrot = k.mat('carrot', P['carrot'], 'matte')
        prof = [(0.0, 0.031), (0.08, 0.032), (0.3, 0.026), (0.55, 0.018), (0.8, 0.009), (0.95, 0.004), (1.0, 0.0015)]

        def rings(t, a):
            return 1 - 0.14 * max(0.0, math.sin(t * math.pi * 8)) ** 8 + 0.04 * math.sin(a * 3 + t * 7)

        k.lathe('olof.nose', p, d * 0.14, prof, carrot, bend=(0.012, -0.018), ring=rings, seg=12 if k.style == 'paper' else 48)

    # scarf: a knitted ring at the neck and an end hanging in front, striped, with a fringe
    scarf = k.skin('olof.scarf', P['scarf'], knit=True)
    tailmat = k.skin('olof.scarftail', P['scarf'], knit=True, stripes=(P['stripe'], 32))
    segs = 10 if k.style == 'paper' else 48
    bpy.ops.mesh.primitive_torus_add(major_radius=0.086, minor_radius=0.04, major_segments=segs, minor_segments=8 if k.style == 'paper' else 16, location=D.p(200, 360))
    ring = bpy.context.object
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
