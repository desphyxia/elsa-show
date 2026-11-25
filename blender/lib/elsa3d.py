"""Elsa in 3D, from the 2D design (src/characters/elsa.ts): young, big head, platinum hair with a
side-swept fringe and a braid over her shoulder, an A-line ice-blue dress and a see-through icy cape.

Everything is a real shape: eyeballs with the iris in them, a hair cap with volume and strands,
a braid of twisted segments, a dress with folds, a cape that light passes through.
"""
import math

import bpy
from mathutils import Quaternion, Vector

from kit import Design, hex_rgb, on_ellipsoid

U = 0.0029  # metres per design unit: Elsa is about 1.3 m, a head taller than Olof (as in the 2D show)
P = {
    'skin': '#F6C9AE', 'hair': '#EEDBA8', 'braid': '#EAD49C', 'brow': '#A9824C', 'dress': '#96D4F4',
    'sleeve': '#7FC6EE', 'cape': '#D4EFFC', 'shoes': '#5B79D6', 'iris': '#3D8FE0', 'blush': '#FF9FB3',
    'accent': '#FF8FA8', 'mouth': '#B8394F', 'tongue': '#FF8FA3', 'lash': '#2B2D5C',
}


def facing(n):
    return Vector(n).to_track_quat('-Y', 'Z')


def smooth_interp(pts, x):
    """Cosine interpolation through sorted (x, y) points."""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0)
            t = (1 - math.cos(math.pi * t)) / 2
            return y0 + (y1 - y0) * t
    return pts[-1][1]


def build(k, at=(0, 0, 0), look_at=None, magic=True):
    D = Design(U, at)
    o = D.o
    head_c = D.p(200, 212)
    head_r = Vector((98 * U, 92 * U, 90 * U))

    def on_head(X, Y, lift=0.0):
        return on_ellipsoid(head_c, head_r, (o.x + D.x(X), o.z + D.z(Y)), lift)

    def rel(X, Y, lift=0.0):
        p, _ = on_head(X, Y, lift)
        return p - head_c

    # ------------------------------------------------------------------ head, face
    # Not an egg: a shaped child's head. Round cranium, soft cheeks, a small chin, a gentle forehead,
    # a slimmer jaw and a flatter face. Features are placed on that real surface (ray cast), not on an ellipsoid.
    skin = k.skin('elsa.skin', P['skin'], kind='skin', blush=[(rel(X, 260, 0), 0.055) for X in (140, 260)])
    segs = (12, 8) if k.style == 'paper' else (96, 64)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs[0], ring_count=segs[1], radius=1, location=head_c)
    head = bpy.context.object
    head.name = 'elsa.head'

    def bump(d, cx, cz, w):
        return math.exp(-((d.x - cx) ** 2 + (d.z - cz) ** 2) / w)

    for v in head.data.vertices:
        d = v.co.normalized()
        front = max(0.0, -d.y)
        low = max(0.0, -d.z)
        p = Vector((d.x * head_r.x, d.y * head_r.y, d.z * head_r.z))
        p.x *= 1 - 0.16 * low ** 1.4                      # slimmer jaw and lower cheeks
        p.y *= 1 - 0.08 * front ** 2                      # flatter face, not a bulging egg
        out = 0.0
        out += 0.022 * front * (bump(d, -0.5, -0.32, 0.05) + bump(d, 0.5, -0.32, 0.05))  # soft round cheeks
        out += 0.016 * front * bump(d, 0.0, -0.72, 0.03)   # a small chin
        out += 0.010 * front * bump(d, 0.0, 0.42, 0.12)    # a gentle forehead
        out -= 0.012 * (bump(d, -0.9, 0.25, 0.04) + bump(d, 0.9, 0.25, 0.04))  # temples
        out -= 0.02 * front * bump(d, 0.0, -0.95, 0.02)    # under the chin
        v.co = p + d * out
    for poly in head.data.polygons:
        poly.use_smooth = k.style != 'paper'
    k._finish(head, skin)
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())

    def surf(X, Y, lift=0.0):
        """Where the design point (X, Y) is on the real face (seen from the front), and the normal there."""
        origin = Vector((o.x + D.x(X), head_c.y - 1.0, o.z + D.z(Y)))
        hit, nrm, _, _ = bvh.ray_cast(origin, Vector((0, 1, 0)))
        if hit is None:
            return on_head(X, Y, lift)
        return hit + nrm * lift, nrm

    def srel(X, Y, lift=0.0):
        return surf(X, Y, lift)[0] - head_c

    # a neck, and ears tucked under the hair
    k.lathe('elsa.neck', D.p(200, 300), Vector((0, 0, 0.09)), [(0, 0.05), (1, 0.046)], skin, outline=False)
    for sgn in (-1, 1):
        k.ellipsoid('elsa.ear', head_c + Vector((sgn * head_r.x * 0.9, 0.01, -0.04)), (0.024, 0.017, 0.036), skin, outline=False)
    # a button nose, a little wider at the bottom
    p, n = surf(200, 252, -0.004)
    k.ellipsoid('elsa.nose', p, (0.024, 0.02, 0.02), skin, rot=facing(n), outline=False)
    k.ellipsoid('elsa.nosetip', p + n * 0.004 + Vector((0, 0, -0.006)), (0.02, 0.016, 0.014), skin, rot=facing(n), outline=False)

    # eyes: real eyeballs set into the face, under skin eyelids, both looking at the same point
    lash = k.mat('elsa.lash', P['lash'], 'gloss')
    eye_r = Vector((24 * U, 16 * U, 30 * U))
    target = Vector(look_at) if look_at is not None else head_c + Vector((0.6, -3.0, -0.1))
    for X in (160, 240):
        p, n = surf(X, 226, -0.028)
        q = facing(n)
        loc = q.inverted() @ (target - p)
        u = Vector((loc.x / eye_r.x, loc.y / eye_r.y, loc.z / eye_r.z)).normalized()
        gaze = Vector((u.x, u.z))
        if gaze.length > 0.45:
            gaze *= 0.45 / gaze.length
        k.eye('elsa.eye', p, eye_r, q, P['iris'], look=(gaze.x, gaze.y))
        # the upper eyelid: a skin shell over the top of the eye, its edge arching over the iris
        c_, t_ = 0.62, 0.3  # open, friendly eyes: the lid only covers the very top
        lid_r = eye_r * 1.09
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1, location=p)
        lid = bpy.context.object
        lid.name = 'elsa.lid'
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(lid.data)
        bmesh.ops.delete(bm, geom=[vv for vv in bm.verts if vv.co.z < c_ - t_ * vv.co.y], context='VERTS')
        bm.to_mesh(lid.data)
        bm.free()
        lid.scale = lid_r
        lid.rotation_mode = 'QUATERNION'
        lid.rotation_quaternion = q
        bpy.context.view_layer.objects.active = lid
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        k._finish(lid, skin, outline=False)
        sol = lid.modifiers.new('thick', 'SOLIDIFY')
        sol.thickness = 0.003
        # the lash line along the lid's edge, thicker toward the outer corner, with a flick
        side = -1 if X < 200 else 1
        pts = []
        for i in range(11):
            x = -0.93 + 1.86 * i / 10
            a2 = 1 + t_ * t_
            b2 = -2 * c_ * t_
            c2 = c_ * c_ + x * x - 1
            disc = max(0.0, b2 * b2 - 4 * a2 * c2)
            y = (-b2 - math.sqrt(disc)) / (2 * a2)
            z = c_ - t_ * y
            pts.append(p + q @ Vector((x * lid_r.x, y * lid_r.y - 0.001, z * lid_r.z)))
        if side < 0:
            pts.reverse()
        k.tube('elsa.lash', pts, 0.0042, lash, taper=[0.3, 0.55, 0.75, 0.9, 1, 1, 1.05, 1.1, 1.2, 1.3, 1.35], outline=False)
        tip = pts[-1]
        k.tube('elsa.lashflick', [tip, tip + q @ Vector((side * 0.02, -0.004, 0.012))], 0.005, lash, taper=[1, 0.25], outline=False)
    # brows
    brow = k.mat('elsa.brow', P['brow'], 'matte')
    for pts in (((140, 190), (158, 178), (178, 181)), ((222, 181), (242, 178), (260, 190))):  # soft arches, never frowning
        k.tube('elsa.brow', [head_c + srel(X, Y, 0.006) for X, Y in pts], 0.0085, brow, taper=[0.7, 1, 0.6], outline=False)

    # mouth: an open smile pressed into the face, with a glimpse of teeth and a tongue
    mouth = k.mat('elsa.mouth', P['mouth'], 'matte')
    tongue = k.mat('elsa.tongue', P['tongue'], 'matte')
    teeth = k.mat('elsa.teeth', '#FFFFFF', 'matte')
    upper = [(178, 266), (188, 268.5), (200, 269.5), (212, 268.5), (222, 266)]
    lower = [(218, 273), (210, 282), (200, 285), (190, 282), (182, 273)]
    rim = [head_c + srel(X, Y, 0.0005) for X, Y in upper + lower]
    centre = head_c + srel(200, 276, -0.016)
    verts = [tuple(v) for v in rim] + [tuple(centre)]
    cc = len(verts) - 1
    faces = [(i, (i + 1) % len(rim), cc) for i in range(len(rim))]
    k.mesh_from('elsa.mouth', verts, faces, mouth, outline=False)
    p, n = surf(200, 271, -0.006)
    k.ellipsoid('elsa.teeth', p, (0.022, 0.006, 0.0055), teeth, rot=facing(n), outline=False)
    p, n = surf(200, 281, -0.008)
    k.ellipsoid('elsa.tongue', p, (0.018, 0.009, 0.008), tongue, rot=facing(n), outline=False)
    # a soft lower lip
    k.tube('elsa.lip', [head_c + srel(X, Y, 0.001) for X, Y in ((184, 276), (192, 284), (200, 286.5), (208, 284), (216, 276))], 0.0035,
           k.mat('elsa.lipcol', '#E58C8C', 'matte'), taper=[0.3, 0.9, 1, 0.9, 0.3], outline=False)

    # ------------------------------------------------------------------ hair: a cap with volume and a swept fringe
    hair = k.mat('elsa.hair', P['hair'], 'fabric')
    if k.style not in ('toon', 'paper'):
        nt = hair.node_tree
        pr = next(nn for nn in nt.nodes if nn.type == 'BSDF_PRINCIPLED')
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (70, 70, 6)  # fine strands running down the head
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 1.0
        nz.inputs['Detail'].default_value = 4
        nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
        bm = nt.nodes.new('ShaderNodeBump')
        bm.inputs['Strength'].default_value = 0.35
        nt.links.new(nz.outputs['Fac'], bm.inputs['Height'])
        nt.links.new(bm.outputs['Normal'], pr.inputs['Normal'])
        pr.inputs['Sheen Weight'].default_value = 0.6
        pr.inputs['Roughness'].default_value = 0.45
    # where the hair ends, by direction around the head (0 = straight ahead, + = toward her left/our right)
    edge = [(-180, -40), (-115, -40), (-92, 8), (-60, 16), (-13, 30), (31, 40), (70, 24), (92, 12), (115, -40), (180, -40)]
    hr = head_r + Vector((0.016, 0.016, 0.02))
    nu, nv = (16, 8) if k.style == 'paper' else (96, 40)
    verts, faces = [], []
    for i in range(nu):
        az = -180 + 360 * i / nu
        lo = math.radians(smooth_interp(edge, az))
        for j in range(nv + 1):
            el = lo + (math.pi / 2 - lo) * (j / nv) ** 0.9
            a = math.radians(az)
            dirv = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
            r = Vector((hr.x * dirv.x, hr.y * dirv.y, hr.z * dirv.z))
            # volume: the fringe curls out a little at its edge, and the top is fuller
            curl = 0.012 * (1 - j / nv) ** 3 if -100 < az < 100 else 0.0
            r += dirv * (curl + 0.01 * math.sin(el) ** 2)
            verts.append(tuple(head_c + r))
    for i in range(nu):
        for j in range(nv):
            a, b = i * (nv + 1) + j, ((i + 1) % nu) * (nv + 1) + j
            faces.append((a, b, b + 1, a + 1))
    cap = k.mesh_from('elsa.hair', verts, faces, hair, outline=True)
    sol = cap.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.018
    sol.offset = -1
    bpy.context.view_layer.objects.active = cap
    bpy.ops.object.modifier_move_to_index(modifier='thick', index=0)

    # the side-swept fringe: thick locks sweeping from the parting (top, our right) down across her forehead
    def head_dir(az, el, out):
        a, e = math.radians(az), math.radians(el)
        dv = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        return head_c + Vector((hr.x * dv.x, hr.y * dv.y, hr.z * dv.z)) + dv * out

    locks = (
        ([(38, 72), (30, 55), (8, 42), (-25, 33), (-58, 24), (-84, 12), (-96, 0)], 0.034),
        ([(48, 66), (42, 50), (24, 42), (0, 36), (-30, 30)], 0.026),
        ([(60, 58), (70, 40), (84, 24), (94, 8)], 0.026),
    )
    for path, rad in locks:
        pts = [head_dir(az, el, rad * 0.55) for az, el in path]
        tp = [0.6] + [1.0] * (len(pts) - 3) + [0.8, 0.35]
        k.tube('elsa.fringe', pts, rad, hair, taper=tp)

    # fuller hair at the sides, over the ears and down to the jaw line
    for sgn in (-1, 1):
        for el, sz in ((22, 1.0), (2, 0.9), (-18, 0.75)):
            k.ellipsoid('elsa.sidehair', head_dir(sgn * 96, el, 0.012), (0.045 * sz, 0.07 * sz, 0.075 * sz), hair, outline=True)

    # braid over her right shoulder (our left): tight twisted segments, a pink tie and a soft tuft
    braid = hair
    path = [D.p(114, 262, 0.04), D.p(112, 300, -0.02), D.p(118, 340, -0.08), D.p(126, 380, -0.12), D.p(131, 418, -0.135)]
    n_seg = 11
    for i in range(n_seg):
        t = i / (n_seg - 1)
        seg = t * (len(path) - 1)
        j = min(int(seg), len(path) - 2)
        pos = path[j].lerp(path[j + 1], seg - j)
        rr = (21 - 7 * t) * U
        tilt = Quaternion((0, 1, 0), math.radians(32 if i % 2 else -32)) @ Quaternion((1, 0, 0), math.radians(-25 * t))
        k.ellipsoid('elsa.braid', pos, (rr * 1.15, rr * 0.85, rr * 0.95), braid, rot=tilt)
    tie = k.mat('elsa.tie', P['accent'], 'gloss')
    k.ellipsoid('elsa.tie', D.p(132, 432, -0.138), (10 * U, 9 * U, 6 * U), tie)
    k.lathe('elsa.tuft', D.p(132, 436, -0.138), Vector((0.004, -0.004, -0.085)), [(0, 0.016), (0.4, 0.024), (0.85, 0.02), (1, 0.004)], braid,
            ring=lambda t, a: 1 + 0.18 * t * math.sin(a * 5))

    # ------------------------------------------------------------------ dress, cape, arms, shoes
    dress = k.mat('elsa.dress', P['dress'], 'fabric')
    hem_z = D.z(532)
    neck_z = D.z(296)
    prof = [(0.0, 0.25), (0.06, 0.252), (0.3, 0.215), (0.6, 0.165), (0.8, 0.135), (0.92, 0.118), (1.0, 0.1)]
    k.lathe('elsa.dress', Vector((o.x, o.y, o.z + hem_z)), Vector((0, 0, neck_z - hem_z)), prof, dress,
            ring=lambda t, a: (1 + 0.05 * (1 - t) ** 1.5 * math.sin(9 * a)) * (1 - 0.12 * math.sin(a) ** 2 * t))
    # a sparkly bead trim along the hem, and a soft collar
    bead = k.mat('elsa.bead', '#FFFFFF', 'gloss')
    for i in range(18):
        a = math.pi * (1.1 + 0.8 * i / 17)  # the front half
        r = 0.236 * (1 + 0.05 * 0.9 * math.sin(9 * a))
        k.ellipsoid('elsa.bead', Vector((o.x + math.cos(a) * r, o.y + math.sin(a) * r, o.z + D.z(508))), (0.009, 0.009, 0.009), bead, outline=False)
    k.lathe('elsa.collar', Vector((o.x, o.y, o.z + neck_z - 0.015)), Vector((0, 0, 0.022)), [(0, 0.104), (0.5, 0.112), (1, 0.1)], k.mat('elsa.sleeve', P['sleeve'], 'fabric'), outline=False)
    # the cape: a see-through icy sheet from the shoulders to the snow, behind her
    cape = k.mat('elsa.cape', P['cape'], 'ice')
    verts, faces = [], []
    nu, nv = 24, 14
    for j in range(nv + 1):
        t = j / nv
        z = D.z(306) + (0.02 - D.z(306)) * t
        r = 0.13 + 0.25 * t ** 1.2
        for i in range(nu + 1):
            a = math.radians(20 + 140 * i / nu)
            wave = 0.02 * t * math.sin(a * 7 + 1)
            verts.append((o.x + math.cos(a) * (r + wave), o.y + math.sin(a) * (r + wave) + 0.02, o.z + z))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    cp = k.mesh_from('elsa.cape', verts, faces, cape, outline=True)
    cs = cp.modifiers.new('thick', 'SOLIDIFY')
    cs.thickness = 0.006
    bpy.context.view_layer.objects.active = cp
    bpy.ops.object.modifier_move_to_index(modifier='thick', index=0)

    sleeve = k.mat('elsa.sleeve', P['sleeve'], 'fabric')
    sh_z = D.z(310)
    arms = {
        # her right arm (our left) rests at her side; her left arm (our right) holds up a snowflake
        -1: [Vector((-0.1, 0.0, sh_z)), Vector((-0.15, 0.0, sh_z - 0.15)), Vector((-0.14, -0.05, sh_z - 0.3))],
        1: [Vector((0.1, 0.0, sh_z)), Vector((0.2, -0.04, sh_z - 0.12)), Vector((0.32, -0.12, sh_z - 0.1))],
    }
    hands = {}
    for s, (sh, el, hd) in arms.items():
        k.tube('elsa.arm', [o + sh, o + el, o + hd], 14 * U, sleeve, taper=[1.05, 0.95, 0.85])
        k.ellipsoid('elsa.hand', o + hd + (hd - el).normalized() * 0.03, (0.04, 0.036, 0.04), skin)
        hands[s] = o + hd + (hd - el).normalized() * 0.03
    shoes = k.mat('elsa.shoes', P['shoes'], 'gloss')
    for s in (-1, 1):
        k.ellipsoid('elsa.shoe', o + Vector((s * 0.07, -0.08, 0.03)), (0.06, 0.08, 0.035), shoes)

    # ------------------------------------------------------------------ magic: a glowing ice snowflake over her hand
    if magic:
        glow = k.mat('elsa.magic', '#BFEFFF', 'glow', strength=6.0)
        c = hands[1] + Vector((0.02, -0.02, 0.13))
        q0 = Quaternion((1, 0, 0), math.radians(80))  # face the camera
        for i in range(6):
            q = q0 @ Quaternion((0, 0, 1), i * math.pi / 3)
            tip = c + q @ Vector((0, 0.075, 0))
            k.tube('elsa.flake', [c, tip], 0.0045, glow, taper=[1, 0.6], outline=False)
            for f in (0.45, 0.7):
                mid = c + q @ Vector((0, 0.075 * f, 0))
                for sgn in (-1, 1):
                    k.tube('elsa.flake', [mid, mid + q @ Vector((sgn * 0.022, 0.018, 0))], 0.003, glow, outline=False)
        # its light really falls on her face and hands
        li = bpy.data.lights.new('magic', 'POINT')
        li.energy = 8
        li.color = hex_rgb('#9FDcFF')
        li.shadow_soft_size = 0.05
        lo = bpy.data.objects.new('magic', li)
        bpy.context.collection.objects.link(lo)
        lo.location = c
        import random
        rnd = random.Random(5)
        spark = k.mat('elsa.spark', '#FFFFFF', 'glow', strength=4.0)
        for _ in range(14):
            v = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() * rnd.uniform(0.09, 0.2)
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rnd.uniform(0.003, 0.007), location=c + v)
            k._finish(bpy.context.object, spark, outline=False)
    return hands
