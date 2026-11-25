"""Olof in 3D, built from the same design as the 2D rig (src/characters/olof.ts).

The 2D design is drawn in a 400x600 frame with the feet at y=565. Here each design point
(X, Y) maps to metres: x = (X-200)*U, z = (565-Y)*U, with the front of the body at -Y.
"""
import math

from mathutils import Quaternion, Vector

U = 0.0025  # metres per design unit -> Olof is about 1.04 m tall
P = {
    'snow': '#FFFFFF', 'stick': '#8B5E3C', 'carrot': '#F28C38', 'scarf': '#F6C945', 'stripe': '#EE9B3A',
    'flower': '#FF9FB3', 'flowerMid': '#F6C945', 'coal': '#2B2D5C', 'blush': '#FF9FB3',
}

HEAD_C = Vector((0, 0, (565 - 276) * U))
HEAD_R = Vector((84 * U, 80 * U, 78 * U))


def dz(Y):
    return (565 - Y) * U


def dx(X):
    return (X - 200) * U


def on_head(X, Y, lift=0.0):
    """Point on the head's front surface under design point (X, Y), and the surface normal there."""
    x = dx(X) - HEAD_C.x
    z = dz(Y) - HEAD_C.z
    rx, ry, rz = HEAD_R
    t = max(0.0, 1 - (x / rx) ** 2 - (z / rz) ** 2)
    y = -ry * math.sqrt(t)
    n = Vector((x / rx ** 2, y / ry ** 2, z / rz ** 2)).normalized()
    return HEAD_C + Vector((x, y, z)) + n * lift, n


def facing(n):
    """Rotation that turns a shape's thin (Y) axis along normal n."""
    return Vector(n).to_track_quat('-Y', 'Z')


def build(k, at=(0, 0, 0), arms_up=True, nose=True):
    o = Vector(at)
    snow = k.mat('snow', P['snow'], 'snow')
    coal = k.mat('coal', P['coal'], 'gloss')
    stick = k.mat('stick', P['stick'], 'wood', dent_scale=40)
    obs = []
    add = obs.append

    # body: feet, base, torso, head
    for s in (-1, 1):
        add(k.ellipsoid(f'olof.foot{s}', o + Vector((s * 26 * U, -6 * U, dz(552))), (24 * U, 22 * U, 15 * U), snow))
    add(k.ellipsoid('olof.base', o + Vector((0, 0, dz(486))), (66 * U, 64 * U, 66 * U), snow))
    add(k.ellipsoid('olof.torso', o + Vector((0, 0, dz(400))), (50 * U, 48 * U, 50 * U), snow))
    add(k.ellipsoid('olof.head', o + HEAD_C, HEAD_R, snow))
    # coal buttons
    for Y, r in ((476, 66), (392, 50), (420, 50)):
        c = dz(486) if r == 66 else dz(400)
        zz = dz(Y) - c
        y = -math.sqrt(max(0, (r * U) ** 2 - zz ** 2)) * (64 / 66 if r == 66 else 48 / 50)
        n = Vector((0, y, zz)).normalized()
        add(k.ellipsoid('olof.button', o + Vector((0, y, dz(Y))) + n * 0.004, (8 * U, 4 * U, 8 * U), coal, rot=facing(n), outline=False))

    # scarf: a soft ring at the neck and a tail hanging in front
    scarf = k.mat('scarf', P['scarf'], 'fabric')
    stripe = k.mat('stripe', P['stripe'], 'fabric')
    import bpy
    segs = 10 if k.style == 'paper' else 48
    bpy.ops.mesh.primitive_torus_add(major_radius=0.086, minor_radius=0.04, major_segments=segs, minor_segments=8 if k.style == 'paper' else 16, location=o + Vector((0, 0, dz(360))))
    ring = bpy.context.object
    ring.scale = (1, 1, 0.75)
    bpy.ops.object.transform_apply(scale=True)
    add(k._finish(ring, scarf))

    def slab(name, loc, size, tilt, mat, outline=True):
        """A soft flat piece of knitted scarf: a box with well-rounded edges."""
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        ob = bpy.context.object
        ob.name = name
        ob.scale = size
        ob.rotation_euler = (0, math.radians(tilt), 0)
        bpy.ops.object.transform_apply(scale=True)
        bev = ob.modifiers.new('round', 'BEVEL')
        bev.width = min(size) * 0.45
        bev.segments = 2 if k.style == 'paper' else 5
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier='round')
        return k._finish(ob, mat, outline)

    # the scarf's end hangs down in front, a little to his left (our right), with two stripes
    add(slab('olof.scarf.tail', o + Vector((0.07, -0.108, dz(396))), (0.05, 0.016, 0.1), 12, scarf))
    for zz in (-0.025, -0.04):
        add(slab('olof.scarf.stripe', o + Vector((0.07 + zz * 0.21, -0.118, dz(396) + zz)), (0.052, 0.004, 0.007), 12, stripe, outline=False))

    # arms: twig sticks from the shoulders, up and out in the cheerful "hello" pose
    def arm(side, angle):
        sh = o + Vector((side * 46 * U, 0.0, dz(396)))
        rot = Quaternion((0, 1, 0), math.radians(-side * angle))

        def p(X, Y):
            v = Vector(((X - (158 if side < 0 else 242)) * U, 0, -(Y - 396) * U))
            return sh + rot @ v

        if side < 0:
            main = [(158, 396), (102, 430)]
            twigs = [[(122, 418), (114, 402)], [(102, 430), (88, 428)], [(102, 430), (96, 444)]]
        else:
            main = [(242, 396), (298, 430)]
            twigs = [[(278, 418), (286, 402)], [(298, 430), (312, 428)], [(298, 430), (304, 444)]]
        add(k.tube('olof.arm', [p(*q) for q in main], 6.5 * U, stick, taper=[1.0, 0.75]))
        for t in twigs:
            add(k.tube('olof.twig', [p(*q) for q in t], 4 * U, stick, taper=[1.0, 0.6]))

    arm(-1, 70 if arms_up else 0)
    arm(1, 75 if arms_up else 0)

    # hair twigs and the little flower
    for a, b in (((200, 200), (196, 160)), ((196, 172), (180, 160)), ((214, 198), (230, 168)), ((188, 200), (172, 176))):
        add(k.tube('olof.hair', [o + Vector((dx(a[0]), 0, dz(a[1]) - 0.01)), o + Vector((dx(b[0]), 0, dz(b[1])))], 4.5 * U, stick, taper=[1, 0.7]))
    petal = k.mat('flower', P['flower'], 'matte')
    mid = k.mat('flowerMid', P['flowerMid'], 'matte')
    fc = o + Vector((dx(237), -0.01, dz(168)))
    for i in range(5):
        a = i * 2 * math.pi / 5
        add(k.ellipsoid('olof.petal', fc + Vector((math.cos(a) * 9 * U, 0, math.sin(a) * 9 * U)), (7 * U, 4 * U, 7 * U), petal, outline=False))
    add(k.ellipsoid('olof.flowerMid', fc + Vector((0, -0.006, 0)), (4.5 * U, 4 * U, 4.5 * U), mid, outline=False))

    # face: coal eyes, brows, pebble smile, carrot nose, blush
    for X in (170, 230):
        p, n = on_head(X, 258, -0.006)
        add(k.ellipsoid('olof.eye', o + p, (14 * U, 7 * U, 18 * U), coal, rot=facing(n), outline=False))
        hp, hn = on_head(X + 5, 250, 0.008)
        add(k.ellipsoid('olof.eye.hi', o + hp, (4.5 * U, 2 * U, 4.5 * U), k.mat('hilite', '#FFFFFF', 'glow', strength=1.2), rot=facing(hn), outline=False))
    for pts in (((156, 226), (168, 220), (182, 224)), ((218, 224), (232, 220), (244, 226))):
        add(k.tube('olof.brow', [o + on_head(X, Y, 0.004)[0] for X, Y in pts], 3.2 * U, coal, outline=False))
    for X, Y in ((176, 311), (188, 320), (200, 323), (212, 320), (224, 311)):
        p, n = on_head(X, Y, -0.002)
        add(k.ellipsoid('olof.mouth', o + p, (5.5 * U, 4 * U, 5.5 * U), coal, rot=facing(n), outline=False))
    blush = k.mat('blush', P['blush'], 'matte')
    for X in (148, 252):
        p, n = on_head(X, 292, -0.001)
        add(k.ellipsoid('olof.blush', o + p, (14 * U, 2 * U, 8 * U), blush, rot=facing(n), outline=False))
    if nose:
        p, n = on_head(200, 285, -0.01)
        d = (n * 0.55 + Vector((1.0, 0, -0.12))).normalized()  # pointing to the side, like the 2D design
        carrot = k.mat('carrot', P['carrot'], 'matte')
        add(k.cone('olof.nose', o + p, d, 0.13, 0.03, 0.002, carrot))
    return obs
