"""Elsa in 3D: young, big head, platinum hair with a side-swept fringe and a braid over her
shoulder, an ice-blue A-line dress with a bead trim, and a see-through icy cape.

The face, body, skeleton and controls come from human3d; this file holds what is hers.
"""
import math

import bpy
from mathutils import Quaternion, Vector

import human3d
from kit import hex_rgb

U = 0.0029  # Elsa is about 1.3 m, a head taller than Olof (as in the 2D show)
P = {
    'skin': '#F6C9AE', 'hair': '#EEDBA8', 'brow': '#A9824C', 'dress': '#96D4F4', 'sleeve': '#7FC6EE',
    'cape': '#D4EFFC', 'shoes': '#5B79D6', 'iris': '#3D8FE0', 'accent': '#FF8FA8', 'lash': '#2B2D5C',
}


def smooth_interp(pts, x):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0)
            t = (1 - math.cos(math.pi * t)) / 2
            return y0 + (y1 - y0) * t
    return pts[-1][1]


def hair_material(k, name, color):
    hair = k.mat(name, color, 'fabric')
    if k.style not in ('toon', 'paper') and not any(n.type == 'BUMP' for n in hair.node_tree.nodes):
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
    return hair


def hair_cap(ctx, name, mat, edge, curl=0.012, ridges=11):
    """A hair cap with volume, ending along `edge` [(azimuth, elevation)] around the head."""
    k = ctx.k
    hr = ctx.head_r + Vector((0.016, 0.016, 0.02))
    nu, nv = (16, 8) if k.style == 'paper' else (96, 40)
    verts, faces = [], []
    for i in range(nu):
        az = -180 + 360 * i / nu
        lo = math.radians(smooth_interp(edge, az))
        for j in range(nv + 1):
            el = lo + (math.pi / 2 - lo) * (j / nv) ** 0.9
            a = math.radians(az)
            dv = Vector((math.sin(a) * math.cos(el), -math.cos(a) * math.cos(el), math.sin(el)))
            r = Vector((hr.x * dv.x, hr.y * dv.y, hr.z * dv.z))
            c = curl * (1 - j / nv) ** 3 if -100 < az < 100 else 0.0
            r += dv * (c + 0.01 * math.sin(el) ** 2)
            verts.append(tuple(ctx.head_c + r))
    for i in range(nu):
        for j in range(nv):
            a, b = i * (nv + 1) + j, ((i + 1) % nu) * (nv + 1) + j
            faces.append((a, b, b + 1, a + 1))
    cap = k.mesh_from(name, verts, faces, mat, outline=True)
    sol = cap.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.018
    sol.offset = -1
    bpy.context.view_layer.objects.active = cap
    bpy.ops.object.modifier_move_to_index(modifier='thick', index=0)
    ctx.face(cap)
    # strands: soft ridges combed from the crown down the back and sides, so it reads as hair from every angle
    for i in range(ridges):
        az = 100 + 160 * i / max(1, ridges - 1)
        lo = smooth_interp(edge, az if az <= 180 else az - 360)
        els = [80, 62, 44, 26, 8, max(lo + 6, -30)]
        pts = [ctx.head_dir(az + 4 * math.sin(j), e, 0.014 + 0.004 * math.sin(i * 1.7)) for j, e in enumerate(els) if e > lo - 1]
        if len(pts) >= 3:
            ctx.face(k.tube(f'{name}.strand', pts, 0.016, mat, taper=[0.4] + [1.0] * (len(pts) - 2) + [0.5], outline=False))
    return cap


def hair(ctx):
    k, D = ctx.k, ctx.D
    mat = hair_material(k, 'elsa.hair', P['hair'])
    hair_cap(ctx, 'elsa.hair', mat, [(-180, -40), (-115, -40), (-92, 8), (-60, 16), (-13, 30), (31, 40), (70, 24), (92, 12), (115, -40), (180, -40)])
    # the side-swept fringe: thick locks from the parting (top, our right) across her forehead
    for path, rad in (
        ([(38, 72), (30, 55), (8, 42), (-25, 33), (-58, 24), (-84, 12), (-96, 0)], 0.034),
        ([(48, 66), (42, 50), (24, 42), (0, 36), (-30, 30)], 0.026),
        ([(60, 58), (70, 40), (84, 24), (94, 8)], 0.026),
    ):
        pts = [ctx.head_dir(az, el, rad * 0.55) for az, el in path]
        ctx.face(k.tube('elsa.fringe', pts, rad, mat, taper=[0.6] + [1.0] * (len(pts) - 3) + [0.8, 0.35]))
    for sgn in (-1, 1):
        for el, sz in ((22, 1.0), (2, 0.9), (-18, 0.75)):
            ctx.face(k.ellipsoid('elsa.sidehair', ctx.head_dir(sgn * 96, el, 0.012), (0.045 * sz, 0.07 * sz, 0.075 * sz), mat))
    # the braid over her right shoulder (our left): twisted segments on three bones, a pink tie, a tuft
    path = [D.p(114, 262, 0.04), D.p(112, 300, -0.02), D.p(118, 340, -0.08), D.p(126, 380, -0.12), D.p(131, 418, -0.135)]
    n_seg = 11
    for i in range(n_seg):
        t = i / (n_seg - 1)
        seg = t * (len(path) - 1)
        j = min(int(seg), len(path) - 2)
        pos = path[j].lerp(path[j + 1], seg - j)
        rr = (21 - 7 * t) * U
        tilt = Quaternion((0, 1, 0), math.radians(32 if i % 2 else -32)) @ Quaternion((1, 0, 0), math.radians(-25 * t))
        ob = k.ellipsoid('elsa.braid', pos, (rr * 1.15, rr * 0.85, rr * 0.95), mat, rot=tilt)
        ctx.rig.attach(ob, 'braid1' if t < 0.3 else 'braid2' if t < 0.65 else 'braid3')
    tie = k.mat('elsa.tie', P['accent'], 'gloss')
    ctx.rig.attach(k.ellipsoid('elsa.tie', D.p(132, 432, -0.138), (10 * U, 9 * U, 6 * U), tie), 'braid3')
    ctx.rig.attach(k.lathe('elsa.tuft', D.p(132, 436, -0.138), Vector((0.004, -0.004, -0.085)),
                           [(0, 0.016), (0.4, 0.024), (0.85, 0.02), (1, 0.004)], mat, ring=lambda t, a: 1 + 0.18 * t * math.sin(a * 5)), 'braid3')


def clothes(ctx):
    k, D, o = ctx.k, ctx.D, ctx.o
    dress = k.mat('elsa.dress', P['dress'], 'fabric')
    hem_z, neck_z = D.z(532), D.z(296)
    prof = [(0.0, 0.25), (0.06, 0.252), (0.3, 0.215), (0.6, 0.165), (0.8, 0.135), (0.92, 0.118), (1.0, 0.1)]
    ctx.rig.attach(k.lathe('elsa.dress', Vector((o.x, o.y, o.z + hem_z)), Vector((0, 0, neck_z - hem_z)), prof, dress,
                           ring=lambda t, a: (1 + 0.05 * (1 - t) ** 1.5 * math.sin(9 * a)) * (1 - 0.12 * math.sin(a) ** 2 * t)), 'hips')
    bead = k.mat('elsa.bead', '#FFFFFF', 'gloss')
    for i in range(18):
        a = math.pi * (1.1 + 0.8 * i / 17)
        r = 0.236 * (1 + 0.045 * math.sin(9 * a))
        ctx.rig.attach(k.ellipsoid('elsa.bead', Vector((o.x + math.cos(a) * r, o.y + math.sin(a) * r, o.z + D.z(508))), (0.009, 0.009, 0.009), bead, outline=False), 'hips')
    ctx.rig.attach(k.lathe('elsa.collar', Vector((o.x, o.y, o.z + neck_z - 0.015)), Vector((0, 0, 0.022)), [(0, 0.104), (0.5, 0.112), (1, 0.1)],
                           k.mat('elsa.sleeve', P['sleeve'], 'fabric'), outline=False), 'chest')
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
    ctx.rig.attach(cp, 'chest')


SPEC = {
    'name': 'elsa', 'U': U,
    'head': (200, 212, 98, 92, 90),
    'skin': P['skin'], 'blush': [(140, 260), (260, 260)],
    'nose': (200, 247),
    'eyes': {'pos': [(160, 226), (240, 226)], 'r': (24, 16, 30), 'iris': P['iris'], 'lash': P['lash']},
    'brows': {'pts': [((140, 191), (158, 179), (178, 184)), ((222, 184), (242, 179), (260, 191))], 'color': P['brow']},
    'mouth': {'c': (200, 262), 'w': 60},
    'joints': {'hips': 470, 'chest': 400, 'neck': 312, 'neck_top': 296},
    'arm': {'x': 37, 'y': 312, 'upper': 58, 'lower': 62, 'r': 14, 'sleeve': P['sleeve'], 'hand': P['skin'], 'hang': 24},  # out past the wide skirt
    'legs': {'x': 24, 'knee': 505, 'ankle': 545, 'shoe': P['shoes'], 'foot': (0.055, 0.075, 0.033)},
    'bones': lambda D: [
        ('braid1', D.p(114, 262, 0.04), D.p(112, 300, -0.02), 'head'),
        ('braid2', D.p(112, 300, -0.02), D.p(118, 340, -0.08), 'braid1'),
        ('braid3', D.p(118, 340, -0.08), D.p(131, 418, -0.135), 'braid2'),
    ],
    'hair': hair, 'clothes': clothes,
}


def build(k, at=(0, 0, 0), look_at=None, magic=False):
    H = human3d.build_human(k, SPEC, at=at, look_at=look_at)
    if magic:
        # her left arm (our right) held out toward Olof, palm up, with a glowing snowflake over it
        pose = human3d.arm_pose('r', raise_side=55, forward=30, elbow=35)
        pose.update(human3d.arm_pose('l', raise_side=6, forward=8, elbow=10))
        H.rig.pose(pose)
        hand = H.rig.ob.matrix_world @ H.rig.ob.pose.bones['hand.r'].tail
        c = hand + Vector((0.0, -0.02, 0.12))
        glow = k.mat('elsa.magic', '#BFEFFF', 'glow', strength=6.0)
        q0 = Quaternion((1, 0, 0), math.radians(80))
        pieces = []
        for i in range(6):
            q = q0 @ Quaternion((0, 0, 1), i * math.pi / 3)
            pieces.append(k.tube('elsa.flake', [c, c + q @ Vector((0, 0.075, 0))], 0.0045, glow, taper=[1, 0.6], outline=False))
            for f in (0.45, 0.7):
                mid = c + q @ Vector((0, 0.075 * f, 0))
                for sgn in (-1, 1):
                    pieces.append(k.tube('elsa.flake', [mid, mid + q @ Vector((sgn * 0.022, 0.018, 0))], 0.003, glow, outline=False))
        li = bpy.data.lights.new('magic', 'POINT')
        li.energy = 8
        li.color = hex_rgb('#9FDCFF')
        li.shadow_soft_size = 0.05
        lo = bpy.data.objects.new('magic', li)
        bpy.context.collection.objects.link(lo)
        lo.location = c
        H.magic_at = c
    return H
