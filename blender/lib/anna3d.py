"""Anna in 3D: copper-red hair with a fringe and two braids with teal ties, freckles, a deep purple
dress with a cream apron in raspberry, yellow and teal stripes, a raspberry capelet with two cream
buttons, brown boots. A little shorter and bouncier than Elsa.
"""
import math

from mathutils import Quaternion, Vector

import human3d
from elsa3d import hair_cap, hair_material

U = 0.0028
P = {
    'skin': '#F6C9AE', 'hair': '#C9663A', 'brow': '#A9512E', 'freckle': '#C9785A', 'dress': '#6B4A8E',
    'apron': '#FFF4E0', 'raspberry': '#D9577A', 'yellow': '#F2C14E', 'teal': '#3FB0A8', 'boots': '#8A5A3B',
    'iris': '#3FA7D6', 'lash': '#2B2D5C',
}


def hair(ctx):
    k, D = ctx.k, ctx.D
    mat = hair_material(k, 'anna.hair', P['hair'])
    # a fuller cap, ending in a soft fringe across the forehead
    hair_cap(ctx, 'anna.hair', mat, [(-180, -40), (-110, -40), (-90, 6), (-60, 24), (-30, 30), (0, 34), (30, 30), (60, 24), (90, 6), (110, -40), (180, -40)], curl=0.016)
    # fringe locks: swept a little to her left (our right), as in the 2D design
    for path, rad in (
        ([(-6, 62), (-14, 46), (-26, 34)], 0.03),
        ([(8, 62), (14, 46), (22, 34)], 0.03),
        ([(30, 58), (44, 44), (56, 30)], 0.028),
        ([(-32, 56), (-46, 42), (-58, 28)], 0.026),
    ):
        pts = [ctx.head_dir(az, el, rad * 0.5) for az, el in path]
        ctx.face(k.tube('anna.fringe', pts, rad, mat, taper=[0.7, 1.0, 0.4]))
    # two braids hanging from behind the ears, each on two bones, with teal ties and tufts
    tie = k.mat('anna.tie', P['teal'], 'gloss')
    for side, X in (('l', 110), ('r', 290)):
        s = -1 if side == 'l' else 1
        top = D.p(X - s * 4, 262, 0.03)
        path = [top, D.p(X - s * 2, 300, -0.02), D.p(X - s * 4, 340, -0.05), D.p(X, 372, -0.07)]
        n_seg = 8
        for i in range(n_seg):
            t = i / (n_seg - 1)
            seg = t * (len(path) - 1)
            j = min(int(seg), len(path) - 2)
            pos = path[j].lerp(path[j + 1], seg - j)
            rr = (21 - 6 * t) * U
            tilt = Quaternion((0, 1, 0), math.radians(32 if i % 2 else -32))
            ob = k.ellipsoid('anna.braid', pos, (rr * 1.15, rr * 0.85, rr * 0.95), mat, rot=tilt)
            ctx.rig.attach(ob, f'braid1.{side}' if t < 0.5 else f'braid2.{side}')
        ctx.rig.attach(k.ellipsoid('anna.tie', D.p(X, 388, -0.075), (9 * U, 8 * U, 6 * U), tie), f'braid2.{side}')
        ctx.rig.attach(k.lathe('anna.tuft', D.p(X, 392, -0.075), Vector((0, -0.004, -0.07)),
                               [(0, 0.014), (0.4, 0.022), (0.85, 0.018), (1, 0.004)], mat, ring=lambda t, a: 1 + 0.18 * t * math.sin(a * 5)), f'braid2.{side}')


def clothes(ctx):
    k, D, o = ctx.k, ctx.D, ctx.o
    dress = k.mat('anna.dress', P['dress'], 'fabric')
    hem_z, neck_z = D.z(528), D.z(296)
    prof = [(0.0, 0.235), (0.06, 0.237), (0.3, 0.205), (0.6, 0.16), (0.8, 0.132), (0.92, 0.116), (1.0, 0.1)]
    ctx.rig.attach(k.lathe('anna.dress', Vector((o.x, o.y, o.z + hem_z)), Vector((0, 0, neck_z - hem_z)), prof, dress,
                           ring=lambda t, a: (1 + 0.04 * (1 - t) ** 1.5 * math.sin(8 * a)) * (1 - 0.1 * math.sin(a) ** 2 * t)), 'hips')
    # the apron: a curved panel on the front of the skirt, cream with raspberry, yellow and teal stripes
    apron = k.skin('anna.apron', P['apron'], stripes=None)
    nt = apron.node_tree
    pr = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if pr is not None:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'CONSTANT'
        el = ramp.color_ramp.elements
        stripes = [(0.0, P['apron']), (0.08, P['teal']), (0.12, P['apron']), (0.28, P['raspberry']), (0.36, P['apron']),
                   (0.47, P['yellow']), (0.53, P['apron']), (0.64, P['raspberry']), (0.72, P['apron']), (0.88, P['teal']), (0.92, P['apron'])]
        from kit import hex_rgb
        el[0].position, el[0].color = 0.0, (*hex_rgb(P['apron']), 1)
        el[1].position, el[1].color = 0.999, (*hex_rgb(P['apron']), 1)
        for pos, col in stripes[1:]:
            e = el.new(pos)
            e.color = (*hex_rgb(col), 1)
        mp = nt.nodes.new('ShaderNodeMapRange')
        mp.inputs['From Min'].default_value = -0.11
        mp.inputs['From Max'].default_value = 0.11
        nt.links.new(sep.outputs['X'], mp.inputs['Value'])
        nt.links.new(mp.outputs['Result'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], pr.inputs['Base Color'])
    verts, faces = [], []
    nu, nv = 16, 10
    top_z, bot_z = D.z(356), D.z(512)
    for j in range(nv + 1):
        t = j / nv
        z = top_z + (bot_z - top_z) * t
        hw = (34 + 18 * t) * U
        tz = (z - hem_z) / (neck_z - hem_z)
        r = 0.0
        for (t0, r0), (t1, r1) in zip(prof, prof[1:]):
            if t0 <= tz <= t1:
                r = r0 + (r1 - r0) * (tz - t0) / (t1 - t0)
        for i in range(nu + 1):
            x = -hw + 2 * hw * i / nu
            a = math.asin(max(-0.99, min(0.99, x / (r + 0.004))))
            verts.append((o.x + x, o.y - math.cos(a) * (r + 0.006), o.z + z))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + nu + 1, a + nu + 2, a + 1))
    ap = k.mesh_from('anna.apron', verts, faces, apron, outline=True)
    sol = ap.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 0.004
    ctx.rig.attach(ap, 'hips')
    # the raspberry capelet over her shoulders, with two cream buttons
    cape = k.mat('anna.capelet', P['raspberry'], 'fabric')
    ctx.rig.attach(k.lathe('anna.capelet', Vector((o.x, o.y, o.z + D.z(346))), Vector((0, 0, D.z(298) - D.z(346))),
                           [(0, 0.17), (0.4, 0.15), (0.8, 0.115), (1, 0.1)], cape, ring=lambda t, a: 1 + 0.03 * (1 - t) * math.sin(10 * a)), 'chest')
    btn = k.mat('anna.button', P['apron'], 'gloss')
    for X in (190, 210):
        ctx.rig.attach(k.ellipsoid('anna.button', Vector((o.x + D.x(X), o.y - 0.142, o.z + D.z(318))), (7 * U, 4 * U, 7 * U), btn), 'chest')


SPEC = {
    'name': 'anna', 'U': U,
    'head': (200, 212, 98, 92, 92),
    'skin': P['skin'], 'blush': [(140, 264), (260, 264)],
    'freckles': [(136, 256), (146, 264), (132, 268), (264, 256), (254, 264), (268, 268)], 'freckle': P['freckle'],
    'nose': (200, 249),
    'eyes': {'pos': [(158, 228), (242, 228)], 'r': (26, 17, 31), 'iris': P['iris'], 'lash': P['lash']},
    'brows': {'pts': [((140, 188), (157, 176), (176, 181)), ((224, 181), (243, 176), (260, 188))], 'color': P['brow']},
    'mouth': {'c': (200, 264), 'w': 64},
    'face_shape': {'cheek': 0.026},
    'joints': {'hips': 470, 'chest': 400, 'neck': 312, 'neck_top': 296},
    'arm': {'x': 37, 'y': 312, 'upper': 58, 'lower': 62, 'r': 14, 'sleeve': P['dress'], 'hand': P['skin'], 'hang': 22},  # out past the skirt
    'legs': {'x': 26, 'knee': 505, 'ankle': 540, 'shoe': P['boots'], 'shiny': False, 'foot': (0.055, 0.075, 0.04), 'boot_top': 0.06},
    'bones': lambda D: [b for side, X in (('l', 110), ('r', 290)) for b in (
        (f'braid1.{side}', D.p(X, 262, 0.03), D.p(X, 320, -0.035), 'head'),
        (f'braid2.{side}', D.p(X, 320, -0.035), D.p(X, 400, -0.075), f'braid1.{side}'),
    )],
    'hair': hair, 'clothes': clothes,
}


def build(k, at=(0, 0, 0), look_at=None):
    return human3d.build_human(k, SPEC, at=at, look_at=look_at)
