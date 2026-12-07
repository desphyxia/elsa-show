"""The places in 3D, laid out like their 2D versions so the 2D motion engine's positions line up.

Coordinates: x along the stage (metres, x = (stage px - 960) * MPX), y away from the camera, z up.
The characters walk along y = 0. Along that line the ground has exactly the 2D ground height
(the hill's plateau and slope; flat elsewhere), so a character placed by the 2D engine stands on it.

  place = places3d.build(k, 'stream')   # builds terrain, scenery, sky and lights
  place.height(x, y)                    # ground height (m) anywhere
  place.update(t)                       # per frame: falling snow, aurora, flickers
"""
import math
import random

import bpy
from mathutils import Vector

MPX = 0.0022  # metres per 2D stage pixel (same as motion3d.MPX)

DAY = {
    'night': False, 'snow': '#FFFFFF', 'snowFar': '#E6F0F8', 'pine': '#5E9E7E', 'pineFar': '#A9D3C2', 'pineMist': '#CFE9E1',
    'trunk': '#8B5E3C', 'cabin': '#C4553D', 'roof': '#6E5A50', 'window': '#FFD36B', 'water': '#7FC4E8', 'rock': '#A9B6CC',
    'horizon': '#F6EEE4', 'zenith': '#3A84D6',
}
NIGHT = {
    'night': True, 'snow': '#C9D3EE', 'snowFar': '#8F9DCF', 'pine': '#3F7468', 'pineFar': '#5E6FA8', 'pineMist': '#6F7FB8',
    'trunk': '#6E5A60', 'cabin': '#9C4A44', 'roof': '#4E4450', 'window': '#FFC94D', 'water': '#4A69A8', 'rock': '#7D88AD',
    'horizon': '#4E5B9A', 'zenith': '#141C46',
}


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def stage_x(frac):
    """A 2D stage position (0 = left edge of the first screen) -> metres."""
    return (frac * 1920 - 960) * MPX


def stage_frac(x):
    return (x / MPX + 960) / 1920


def snowy_hill_height(x, y):
    """Flat where the characters stand (|y| < 1); soft ripples around; rolling hills rising behind."""
    near = 0.05 * math.sin(x * 1.3) * math.cos(y * 1.1) * smooth((abs(y) - 1.0) / 1.5)
    rise = smooth((y - 3.0) / 22.0)
    hills = rise * (2.2 + 1.6 * math.sin(x * 0.16 + 0.8) + 0.9 * math.sin(x * 0.37 + y * 0.11))
    front = -0.35 * smooth((-y - 1.5) / 3.0)  # falls away gently toward the camera
    return near + hills + front


def terrain(k, fn, x0, x1, y0, y1, nx, ny, mat, name='terrain'):
    verts = []
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            verts.append((x, y, fn(x, y)))
    faces = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    return k.mesh_from(name, verts, faces, mat, outline=False)


def _tier(k, name, base, r, h, droop, mat, points=13, seed=0, outline=True):
    """One layer of spruce branches: a star of drooping branch tips around a peak."""
    rnd = random.Random(seed)
    n = points * 2
    b = Vector(base)
    verts = [tuple(b + Vector((0, 0, h)))]
    for j in range(n):
        a = 2 * math.pi * j / n + rnd.uniform(-0.05, 0.05)
        tip = j % 2 == 0
        rr = r * (1.0 if tip else 0.72) * rnd.uniform(0.92, 1.06)
        z = -droop * (1.0 if tip else 0.35)
        verts.append(tuple(b + Vector((math.cos(a) * rr, math.sin(a) * rr, z))))
    verts.append(tuple(b + Vector((0, 0, -droop * 0.2))))
    c = len(verts) - 1
    faces = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(c, 1 + (j + 1) % n, 1 + j) for j in range(n)]
    ob = k.mesh_from(name, verts, faces, mat, outline=outline, smooth=False)
    if k.style not in ('toon', 'paper'):
        sub = ob.modifiers.new('soft', 'SUBSURF')
        sub.levels = sub.render_levels = 1
        for poly in ob.data.polygons:
            poly.use_smooth = True
    return ob


def spruce(k, base, height, far=False, seed=0, pal=DAY, tint='pine', lumps=True):
    """A snowy spruce: drooping star-shaped branch tiers, each carrying lumps of snow."""
    sfx = '.n' if pal['night'] else ''
    key = 'pineFar' if far else tint
    pine = k.mat(key + sfx, pal[key], 'matte')
    snow = k.mat('snow' + sfx, pal['snow'], 'snow')
    trunk = k.mat('trunk' + sfx, pal['trunk'], 'wood')
    b = Vector(base)
    rnd = random.Random(seed)
    k.cone('trunk', b + Vector((0, 0, -0.1)), (0, 0, 1), height * 0.25, height * 0.06, height * 0.045, trunk, outline=not far)
    for i in range(5):
        z = height * (0.16 + 0.17 * i)
        r = height * (0.44 - 0.078 * i)
        h = height * 0.3
        _tier(k, 'tier', b + Vector((0, 0, z)), r, h, h * 0.25, pine, seed=seed * 10 + i, outline=not far)
        if far:
            k.cone('cap', b + Vector((0, 0, z + h * 0.45)), (0, 0, 1), h * 0.55, r * 0.55, r * 0.05, snow, outline=False)
            continue
        _tier(k, 'cap', b + Vector((0, 0, z + h * 0.32)), r * 0.62, h * 0.7, h * 0.12, snow, points=9, seed=seed * 10 + i + 5, outline=False)
        if lumps:
            for j in range(5):
                a = rnd.uniform(0, 2 * math.pi)
                rr = r * rnd.uniform(0.45, 0.8)
                k.lump('snowclump', b + Vector((math.cos(a) * rr, math.sin(a) * rr, z + h * 0.08 - h * 0.18 * (rr / r))),
                       (r * 0.16, r * 0.16, r * 0.07), snow, seed=seed * 100 + i * 10 + j, rough=0.3, subdiv=2)


def cabin(k, base, s=1.0, rot=0.0, pal=DAY, door=False, lights=False, windows=None):
    """Kristoffer's red cabin: log walls, a snow-heavy roof, warm windows, a chimney (and a door)."""
    sfx = '.n' if pal['night'] else ''
    b = Vector(base)
    wall = k.mat('cabin' + sfx, pal['cabin'], 'wood')
    roof = k.mat('roof' + sfx, pal['roof'], 'matte')
    snow = k.mat('snow' + sfx, pal['snow'], 'snow')
    glow = k.mat('window' + sfx, pal['window'], 'glow', strength=4.0 if pal['night'] else 2.5)
    dark = k.mat('door' + sfx, '#6B3A33', 'wood')
    made = []
    bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((0, 0, 0.6 * s)))
    ob = bpy.context.object
    ob.scale = (2.0 * s, 1.5 * s, 1.2 * s)
    bpy.ops.object.transform_apply(scale=True)
    made.append(k._finish(ob, wall))
    # log lines on the front
    for i in range(6):
        z = 0.12 * s + i * 0.19 * s
        made.append(k.tube('log', [b + Vector((-1.0 * s, -0.765 * s, z)), b + Vector((1.0 * s, -0.765 * s, z))], 0.022 * s,
                           k.mat('log' + sfx, '#A8453A' if not pal['night'] else '#7E3C38', 'wood'), outline=False))
    w, d, h, z0 = 1.25 * s, 0.95 * s, 0.75 * s, 1.2 * s
    verts = [(-w, -d, z0), (w, -d, z0), (w, d, z0), (-w, d, z0), (-w, 0, z0 + h), (w, 0, z0 + h)]
    faces = [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5)]
    made.append(k.mesh_from('roof', [tuple(b + Vector(v)) for v in verts], faces, roof, outline=True, smooth=False))
    sv = [(-w * 1.04, -d * 1.05, z0 + 0.06), (w * 1.04, -d * 1.05, z0 + 0.06), (w * 1.04, d * 1.05, z0 + 0.06), (-w * 1.04, d * 1.05, z0 + 0.06),
          (-w * 1.04, 0, z0 + h + 0.1), (w * 1.04, 0, z0 + h + 0.1)]
    made.append(k.mesh_from('roofsnow', [tuple(b + Vector(v)) for v in sv], faces, snow, outline=False, smooth=False))
    for i in range(7):  # icicles along the eaves
        made.append(k.cone('icicle', b + Vector((-w * 0.9 + i * w * 0.3, -d * 1.04, z0 + 0.04)), (0, 0, -1), 0.08 * s + 0.04 * s * (i % 3), 0.018 * s, 0.002,
                           k.mat('ice' + sfx, '#CFEFFC', 'ice'), outline=False))
    wins = (-0.55, 0.55) if door else (-0.5, 0.5)
    for x in wins:
        bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((x * s, -0.76 * s, 0.72 * s)))
        win = bpy.context.object
        win.scale = (0.36 * s, 0.03, 0.34 * s)
        if windows is not None:
            windows.append(b + Vector((x * s, -0.8 * s, 0.72 * s)))
        made.append(k._finish(win, glow, outline=False))
        for dx, dz, sx, sz in ((0, 0, 0.4 * s, 0.025 * s), (0, 0, 0.025 * s, 0.36 * s)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((x * s + dx, -0.78 * s, 0.72 * s + dz)))
            bar = bpy.context.object
            bar.scale = (sx, 0.02, sz)
            made.append(k._finish(bar, dark, outline=False))
        if lights:
            li = bpy.data.lights.new('window', 'POINT')
            li.energy = 60 * s
            li.color = (1.0, 0.75, 0.4)
            li.shadow_soft_size = 0.3
            lo = bpy.data.objects.new('window', li)
            bpy.context.collection.objects.link(lo)
            lo.location = b + Vector((x * s, -1.1 * s, 0.75 * s))
    if door:
        bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((0, -0.76 * s, 0.42 * s)))
        dr = bpy.context.object
        dr.scale = (0.42 * s, 0.04, 0.84 * s)
        made.append(k._finish(dr, dark))
    made.append(k.cone('chimney', b + Vector((0.7 * s, 0.3 * s, 1.3 * s)), (0, 0, 1), 0.7 * s, 0.16 * s, 0.16 * s, wall))
    if rot:
        for o in made:
            o.select_set(False)
        piv = b
        for o in made:
            o.location = piv + (o.location - piv)
        # rotate the whole group around its base
        import mathutils
        R = mathutils.Matrix.Rotation(rot, 4, 'Z')
        for o in made:
            o.matrix_world = mathutils.Matrix.Translation(piv) @ R @ mathutils.Matrix.Translation(-piv) @ o.matrix_world
    return made


def woodpile(k, base, s=1.0, pal=DAY):
    sfx = '.n' if pal['night'] else ''
    wood = k.mat('logend' + sfx, '#C9925E' if not pal['night'] else '#8E7060', 'wood')
    snow = k.mat('snow' + sfx, pal['snow'], 'snow')
    b = Vector(base)
    for row in range(3):
        for i in range(5 - row):
            x = (i - (4 - row) / 2) * 0.17 * s
            k.lathe('log', b + Vector((x, -0.3 * s, 0.085 * s + row * 0.15 * s)), Vector((0, 0.6 * s, 0)), [(0, 0.08 * s), (1, 0.08 * s)], wood)
    k.lump('pilesnow', b + Vector((0, 0, 0.5 * s)), (0.45 * s, 0.32 * s, 0.07 * s), snow, rough=0.25, seed=5)


def fence(k, x0, x1, y, pal=DAY, hfn=lambda x, y: 0.0):
    sfx = '.n' if pal['night'] else ''
    wood = k.mat('fence' + sfx, '#A07650' if not pal['night'] else '#6F5A58', 'wood')
    snow = k.mat('snow' + sfx, pal['snow'], 'snow')
    x = x0
    posts = []
    while x <= x1:
        z = hfn(x, y)
        k.lathe('post', Vector((x, y, z - 0.1)), Vector((0, 0, 0.75)), [(0, 0.045), (0.9, 0.045), (1, 0.02)], wood)
        k.lump('postsnow', Vector((x, y, z + 0.66)), (0.06, 0.06, 0.035), snow, seed=int(x * 10), rough=0.2, subdiv=2)
        posts.append(Vector((x, y, z)))
        x += 0.7
    for a, c in zip(posts, posts[1:]):
        for hh in (0.3, 0.55):
            k.tube('rail', [a + Vector((0, -0.04, hh)), c + Vector((0, -0.04, hh))], 0.025, wood, outline=False)


def rock(k, loc, s, pal=DAY, seed=0, snowcap=True):
    sfx = '.n' if pal['night'] else ''
    k.lump('rock', loc, (s, s * 0.85, s * 0.6), k.mat('rock' + sfx, pal['rock'], 'matte'), seed=seed, rough=0.3)
    if snowcap:
        k.lump('rocksnow', Vector(loc) + Vector((0, 0, s * 0.45)), (s * 0.85, s * 0.7, s * 0.25), k.mat('snow' + sfx, pal['snow'], 'snow'), seed=seed + 1, rough=0.25)


class Place:
    def __init__(self, pid, height, pal):
        self.id, self.height, self.pal = pid, height, pal
        self.windows = []  # where a night light can hang (cabin windows)
        self.flakes = []
        self.aurora = []
        self.collection = None

    def nearest_window(self, x):
        if not self.windows:
            return None
        return min(self.windows, key=lambda w: abs(w.x - x)) + Vector((0, -0.12, 0.05))

    def update(self, t):
        """Falling snow (slow, gentle, a little sway) and a breathing aurora."""
        for ob, x0, y0, z0, top, sp, ph in self.flakes:
            z = top - ((top - z0 + t * sp) % top)
            ob.location = (x0 + 0.08 * math.sin(t * 0.8 + ph), y0, z + self.height(x0, y0) * 0.0)
        for ob, base in self.aurora:
            ob.location.z = base + 0.4 * math.sin(t * 0.25 + ob.location.x * 0.1)


def snowfall(k, place, n=320, seed=3, x0=-6, x1=8, night=False):
    """Falling flakes between the camera and the hills."""
    rnd = random.Random(seed)
    flake = k.mat('flake' + ('.n' if night else ''), '#FFFFFF' if not night else '#E8EEFF', 'glow', strength=1.0 if not night else 0.6)
    me = None
    for _ in range(n):
        y = rnd.uniform(-2.0, 14)
        spread = 0.5 + y * 0.45
        x = rnd.uniform(x0 - spread, x1 + spread)
        top = 1.6 + y * 0.45
        r = rnd.uniform(0.006, 0.014) * (1 + max(0, y) * 0.05)
        if me is None:
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
            proto = bpy.context.object
            k._finish(proto, flake, outline=False)
            me = proto.data
            ob = proto
        else:
            ob = bpy.data.objects.new('flake', me)
            bpy.context.collection.objects.link(ob)
        ob.scale = (r, r, r)
        z0 = rnd.uniform(0.0, top)
        ob.location = (x, y, z0)
        place.flakes.append((ob, x, y, z0, top, rnd.uniform(0.25, 0.5), rnd.uniform(0, 6.3)))


def sky(k, pal, painted=True, stars=False):
    """A painted sky; at night, a deep blue gradient with twinkling stars."""
    w = bpy.data.worlds.new('sky')
    bpy.context.scene.world = w
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    from kit import hex_rgb
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*hex_rgb(pal['horizon']), 1)
    ramp.color_ramp.elements[1].position = 0.3
    ramp.color_ramp.elements[1].color = (*hex_rgb(pal['zenith']), 1)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    col = ramp.outputs['Color']
    if painted:
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 3.0
        nz.inputs['Detail'].default_value = 4
        nz.inputs['Distortion'].default_value = 2.0
        nt.links.new(tc.outputs['Generated'], nz.inputs['Vector'])
        cl = nt.nodes.new('ShaderNodeMapRange')
        cl.inputs['From Min'].default_value = 0.55
        cl.inputs['From Max'].default_value = 0.75
        nt.links.new(nz.outputs['Fac'], cl.inputs['Value'])
        mixc = nt.nodes.new('ShaderNodeMix')
        mixc.data_type = 'RGBA'
        mixc.inputs['B'].default_value = (1.0, 0.97, 0.94, 1) if not pal['night'] else (0.32, 0.36, 0.62, 1)
        nt.links.new(col, mixc.inputs['A'])
        amt = nt.nodes.new('ShaderNodeMath'); amt.operation = 'MULTIPLY'; amt.inputs[1].default_value = 0.7 if not pal['night'] else 0.35
        nt.links.new(cl.outputs['Result'], amt.inputs[0])
        nt.links.new(amt.outputs[0], mixc.inputs['Factor'])
        col = mixc.outputs['Result']
    if stars:
        vo = nt.nodes.new('ShaderNodeTexVoronoi')
        vo.inputs['Scale'].default_value = 140.0
        nt.links.new(tc.outputs['Generated'], vo.inputs['Vector'])
        st = nt.nodes.new('ShaderNodeMapRange')
        st.inputs['From Min'].default_value = 0.06
        st.inputs['From Max'].default_value = 0.0
        nt.links.new(vo.outputs['Distance'], st.inputs['Value'])
        high = nt.nodes.new('ShaderNodeMath'); high.operation = 'MULTIPLY'
        nt.links.new(st.outputs['Result'], high.inputs[0])
        hz = nt.nodes.new('ShaderNodeMapRange')
        hz.inputs['From Min'].default_value = 0.08
        hz.inputs['From Max'].default_value = 0.25
        nt.links.new(sep.outputs['Z'], hz.inputs['Value'])
        nt.links.new(hz.outputs['Result'], high.inputs[1])
        add = nt.nodes.new('ShaderNodeMix'); add.data_type = 'RGBA'; add.blend_type = 'ADD'
        add.inputs['B'].default_value = (1.4, 1.4, 1.6, 1)
        nt.links.new(col, add.inputs['A'])
        nt.links.new(high.outputs[0], add.inputs['Factor'])
        col = add.outputs['Result']
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = 1.0 if not pal['night'] else 0.9
    nt.links.new(col, bg.inputs['Color'])
    nt.links.new(bg.outputs[0], out.inputs['Surface'])
    return w


def aurora(k, place, x0=-60, x1=60, y=110, z=26):
    """Northern lights: slow green-to-lilac curtains high in the night sky (emission, fading upward)."""
    m = bpy.data.materials.new('aurora')
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.25, 1.0, 0.6, 1)
    el[1].position, el[1].color = 1.0, (0.65, 0.4, 1.0, 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = 1.2
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    fade = nt.nodes.new('ShaderNodeMapRange')
    fade.inputs['From Min'].default_value = 1.0
    fade.inputs['From Max'].default_value = 0.0
    nt.links.new(sep.outputs['Y'], fade.inputs['Value'])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = 3.0
    wave.inputs['Distortion'].default_value = 4.0
    nt.links.new(tc.outputs['UV'], wave.inputs['Vector'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(fade.outputs['Result'], mul.inputs[0])
    nt.links.new(wave.outputs['Fac'], mul.inputs[1])
    sides = nt.nodes.new('ShaderNodeMath'); sides.operation = 'SINE'
    pix = nt.nodes.new('ShaderNodeMath'); pix.operation = 'MULTIPLY'; pix.inputs[1].default_value = math.pi
    nt.links.new(sep.outputs['X'], pix.inputs[0])
    nt.links.new(pix.outputs[0], sides.inputs[0])
    bottom = nt.nodes.new('ShaderNodeMapRange')  # soft lower edge too
    bottom.inputs['From Min'].default_value = 0.0
    bottom.inputs['From Max'].default_value = 0.35
    nt.links.new(sep.outputs['Y'], bottom.inputs['Value'])
    m1 = nt.nodes.new('ShaderNodeMath'); m1.operation = 'MULTIPLY'
    nt.links.new(mul.outputs[0], m1.inputs[0])
    nt.links.new(sides.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'
    nt.links.new(m1.outputs[0], m2.inputs[0])
    nt.links.new(bottom.outputs['Result'], m2.inputs[1])
    mul2 = nt.nodes.new('ShaderNodeMath'); mul2.operation = 'MULTIPLY'; mul2.inputs[1].default_value = 0.4
    nt.links.new(m2.outputs[0], mul2.inputs[0])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(mul2.outputs[0], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs['Surface'])
    for c in range(3):
        verts, faces, uvs = [], [], []
        n = 40
        for i in range(n + 1):
            u = i / n
            x = x0 + (x1 - x0) * u
            yy = y + 14 * math.sin(u * 5 + c * 2) + c * 12
            zz = z + c * 4 + 4 * math.sin(u * 3 + c)
            verts += [(x, yy, zz), (x, yy + 4, zz + 22 + 5 * math.sin(u * 7 + c))]
        for i in range(n):
            faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        me = bpy.data.meshes.new('aurora')
        me.from_pydata(verts, [], faces)
        uv = me.uv_layers.new()
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                uv.data[li].uv = ((vi // 2) / n, vi % 2)
        ob = bpy.data.objects.new('aurora', me)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(m)
        place.aurora.append((ob, ob.location.z))


def _lights(k, pal):
    if pal['night']:
        k.sun((-0.4, -0.2, 0.55), strength=0.9, color='#9FB4FF', angle=4)  # moonlight
        k.area((0.5, -4.0, 2.5), (0, 0, 0.8), power=320, size=6.0, color='#AFC2FF')  # a soft fill so faces read
    else:
        k.sun((-0.55, -0.45, 0.42), strength=4.6, color='#FFE2BA', angle=3)
        k.area((1.2, 1.4, 2.0), (0, 0, 0.7), power=260, size=3.0, color='#BFDFFF')


# ---------------------------------------------------------------------------------------------- places

def snowy_hill_dome(x):
    """Snökullen's round top along the walking line, as in 2D (snowyHillGround in src/backgrounds/places.ts)."""
    d = abs(stage_frac(x) - 0.625) / 0.85
    g = 0.9 - 0.16 * (0 if d >= 1 else 0.5 * (1 + math.cos(math.pi * d)))  # 2D ground height, fraction from the top
    return (0.9 - g) * 1080 * MPX


def _snowy_hill(k, pal):
    def h(x, y):
        # the round hill where the characters stand, blending into the rolling land further back
        back = smooth((y - 3.0) / 8.0)
        return snowy_hill_height(x, y) + snowy_hill_dome(x) * (1 - back)

    place = Place('snowy-hill', h, pal)
    sfx = '.n' if pal['night'] else ''
    terrain(k, h, -30, 30, -6, 45, 150, 130, k.mat('ground' + sfx, pal['snow'], 'ground'))
    far = k.mat('farSnow' + sfx, pal['snowFar'], 'ground')
    rnd = random.Random(7)
    for i in range(7):
        x = -45 + i * 15 + rnd.uniform(-4, 4)
        k.ellipsoid('farhill', (x, 75 + rnd.uniform(-6, 6), -2), (rnd.uniform(18, 26), 14, rnd.uniform(8, 13)), far, outline=False, seg=(64, 32))
    for i, (x, y, s) in enumerate(((-2.6, 3.2, 2.2), (-3.4, 4.6, 2.8), (-1.9, 5.5, 1.7), (3.3, 6.0, 2.4), (4.2, 7.4, 2.0), (5.6, 4.4, 2.3))):
        spruce(k, (x, y, h(x, y)), s, seed=i + 1, pal=pal)
    rnd = random.Random(11)
    for j in range(26):
        x, y = rnd.uniform(-22, 22), rnd.uniform(14, 40)
        spruce(k, (x, y, h(x, y)), rnd.uniform(1.6, 3.2), far=True, seed=j + 50, pal=pal)
    cabin(k, (7.5, 21, h(7.5, 21) - 0.1), s=1.0, rot=math.radians(-12), pal=pal, lights=pal['night'])
    snowfall(k, place, x0=-4, x1=6, night=pal['night'])
    if pal['night']:
        aurora(k, place)
    return place


def _cabin(k, pal):
    h = snowy_hill_height
    place = Place('cabin', h, pal)
    sfx = '.n' if pal['night'] else ''
    terrain(k, h, -30, 30, -6, 45, 150, 130, k.mat('ground' + sfx, pal['snow'], 'ground'))
    # the cabin, its woodpile and fence, as in 2D (cabin at stage px 560, woodpile 1130, fence 1560-2600)
    cabin(k, (stage_x(560 / 1920) - 0.6, 5.5, snowy_hill_height(0, 5.5) - 0.05), s=1.55, pal=pal, door=True, lights=pal['night'], windows=place.windows)
    woodpile(k, (stage_x(1130 / 1920) + 0.6, 4.2, snowy_hill_height(0, 4.2)), s=1.1, pal=pal)
    fence(k, stage_x(1560 / 1920) + 0.6, stage_x(2600 / 1920) + 1.0, 4.4, pal, h)
    for i, (x, y, s) in enumerate(((-4.2, 4.5, 2.6), (-3.2, 6.0, 3.0), (4.6, 5.0, 2.6), (6.0, 6.5, 2.9), (7.0, 4.2, 2.2))):
        spruce(k, (x, y, h(x, y)), s, seed=i + 20, pal=pal)
    rnd = random.Random(13)
    for j in range(22):
        x, y = rnd.uniform(-20, 24), rnd.uniform(12, 40)
        spruce(k, (x, y, h(x, y)), rnd.uniform(1.6, 3.2), far=True, seed=j + 80, pal=pal)
    if pal['night']:
        # a lantern by the door, with a warm pool of light on the snow
        lx = stage_x(720 / 1920)
        lan = k.mat('lantern', '#FFC94D', 'glow', strength=6.0)
        lx = stage_x(560 / 1920) - 0.6 + 0.75
        k.ellipsoid('lantern', (lx, 5.5 - 1.25, 1.45 + snowy_hill_height(0, 5.5)), (0.07, 0.07, 0.09), lan, outline=False)
        li = bpy.data.lights.new('lantern', 'POINT')
        li.energy = 90
        li.color = (1.0, 0.72, 0.38)
        lo = bpy.data.objects.new('lantern', li)
        bpy.context.collection.objects.link(lo)
        lo.location = (lx, 5.5 - 1.6, 1.4 + snowy_hill_height(0, 5.5))
        aurora(k, place)
    snowfall(k, place, x0=-3, x1=6, night=pal['night'])
    return place


def _forest(k, pal):
    def h(x, y):
        return 0.04 * math.sin(x * 1.1 + y) * smooth((abs(y) - 1.0) / 1.5) + smooth((y - 6) / 25) * 2.5 - 0.3 * smooth((-y - 1.5) / 3)
    place = Place('forest', h, pal)
    terrain(k, h, -30, 35, -6, 45, 160, 120, k.mat('ground', pal['snow'], 'ground'))
    rnd = random.Random(21)
    # a deep forest: rows of spruces, misty and pale further back
    x = -6.0
    i = 0
    while x < 9.5:
        for row, (y0, s0, s1, tint, lumps) in enumerate(((2.6, 2.8, 3.6, 'pine', True), (5.5, 3.2, 4.2, 'pine', False), (10, 3.5, 4.6, 'pineMist', False))):
            if rnd.random() < 0.75:
                yy = y0 + rnd.uniform(-0.6, 0.8)
                xx = x + rnd.uniform(-0.4, 0.4) + row * 0.5
                spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(s0, s1), seed=i, pal=pal, tint=tint, lumps=lumps)
                i += 1
        x += 1.5
    for j in range(40):
        xx, yy = rnd.uniform(-20, 25), rnd.uniform(16, 40)
        spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(3, 5), far=True, seed=j + 300, pal=pal)
    # (no big trunks right in front: a camera following walkers would pass behind them and lose everyone)
    # soft light shafts between the trees
    shaft = bpy.data.materials.new('shaft')
    nt = shaft.node_tree
    nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (1.0, 0.97, 0.88, 1)
    em.inputs['Strength'].default_value = 0.6
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    mx.inputs['Fac'].default_value = 0.12
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], o.inputs['Surface'])
    for xx in (-2.5, 0.6, 3.8, 7.0):
        verts = [(xx - 0.3, 6, 7), (xx + 0.5, 6, 7), (xx + 1.6, 1.5, 0), (xx + 0.5, 1.5, 0)]
        ob = k.mesh_from('shaft', verts, [(0, 1, 2, 3)], shaft, outline=False)
        ob.visible_shadow = False
    snowfall(k, place, x0=-4, x1=9, night=False)
    return place


STREAM = (0.48, 0.74)


def _stream(k, pal):
    a, b = stage_x(STREAM[0]), stage_x(STREAM[1])
    mid, half = (a + b) / 2, (b - a) / 2

    def chan(y):
        # the stream winds gently away from us
        return mid + 0.35 * math.sin(y * 0.25)

    def flat(x, y):
        # gentler land than the snowy hill: the hills start further back, so the stream can wind away
        near = 0.05 * math.sin(x * 1.3) * math.cos(y * 1.1) * smooth((abs(y) - 1.0) / 1.5)
        return near + smooth((y - 9.0) / 25.0) * (1.6 + 1.0 * math.sin(x * 0.16 + 0.8)) - 0.35 * smooth((-y - 1.5) / 3.0)

    def h(x, y):
        base = flat(x, y)
        d = abs(x - chan(y)) - half
        dip = -0.42 * (1 - smooth((d + 0.05) / 0.35))  # banks slope down into the water
        return base + dip

    place = Place('stream', h, pal)
    terrain(k, h, -30, 30, -6, 45, 240, 140, k.mat('ground', pal['snow'], 'ground'))
    # the water: a glassy, slightly moving surface in the channel
    water = bpy.data.materials.new('water')
    nt = water.node_tree
    pr = nt.nodes['Principled BSDF']
    from kit import hex_rgb
    pr.inputs['Base Color'].default_value = (*hex_rgb(pal['water']), 1)
    pr.inputs['Roughness'].default_value = 0.08
    pr.inputs['Transmission Weight'].default_value = 0.35
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wv = nt.nodes.new('ShaderNodeTexWave')
    wv.inputs['Scale'].default_value = 3.0
    wv.inputs['Distortion'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    bm = nt.nodes.new('ShaderNodeBump')
    bm.inputs['Strength'].default_value = 0.15
    nt.links.new(wv.outputs['Fac'], bm.inputs['Height'])
    nt.links.new(bm.outputs['Normal'], pr.inputs['Normal'])
    place.water_wave = wv
    verts, faces = [], []
    ys = [-6 + i * 0.5 for i in range(int(51 / 0.5) + 1)]
    for y in ys:
        c = chan(y)
        zw = flat(c, y) - 0.3
        verts += [(c - half - 0.05, y, zw), (c + half + 0.05, y, zw)]
    for i in range(len(ys) - 1):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    k.mesh_from('water', verts, faces, water, outline=False)
    rnd = random.Random(31)
    for i, (dx, y, s) in enumerate(((-half - 0.1, -0.6, 0.16), (half + 0.12, 0.5, 0.13), (0.1, 1.2, 0.09), (-half + 0.05, 2.4, 0.12), (half - 0.1, 3.5, 0.1), (-0.15, -1.4, 0.1))):
        rock(k, (chan(y) + dx, y, h(chan(y) + dx, y) + s * 0.3), s, pal, seed=i * 3, snowcap=abs(dx) > 0.2)
    for i, (x, y, s) in enumerate(((-3.0, 3.5, 2.6), (-2.0, 5.5, 2.2), (3.4, 4.0, 2.5), (4.6, 6.0, 2.9), (-4.4, 6.5, 3.0))):
        spruce(k, (x, y, h(x, y)), s, seed=i + 40, pal=pal)
    for j in range(24):
        xx, yy = rnd.uniform(-20, 24), rnd.uniform(14, 40)
        spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(1.6, 3.2), far=True, seed=j + 140, pal=pal)
    snowfall(k, place, x0=-3, x1=5)
    return place


def _big_spruce(k, pal):
    h = snowy_hill_height
    place = Place('big-spruce', h, pal)
    terrain(k, h, -30, 30, -6, 45, 150, 130, k.mat('ground', pal['snow'], 'ground'))
    # the giant spruce (2D: stage px 1480), its lowest branches high enough to make a cosy hollow for the hares
    gx = stage_x(1480 / 1920)
    base = Vector((gx, 2.6, h(gx, 2.6)))
    pine = k.mat('pine', pal['pine'], 'matte')
    snow = k.mat('snow', pal['snow'], 'snow')
    k.lathe('gianttrunk', base + Vector((0, 0, -0.2)), Vector((0, 0, 2.6)), [(0, 0.45), (0.15, 0.32), (1, 0.24)], k.mat('trunk', pal['trunk'], 'wood'),
            ring=lambda t, a: 1 + 0.05 * math.sin(a * 11 + t * 30))
    for i in range(7):
        z = 1.3 + i * 0.95
        r = 3.4 - i * 0.42
        _tier(k, 'gtier', base + Vector((0, 0, z)), r, 1.6, 0.6, pine, points=17, seed=500 + i)
        _tier(k, 'gcap', base + Vector((0, 0, z + 0.45)), r * 0.62, 1.1, 0.2, snow, points=11, seed=520 + i, outline=False)
    # a soft dark hollow under the lowest branches
    k.ellipsoid('hollow', base + Vector((0, -0.6, 0.02)), (2.4, 1.6, 0.02), k.mat('hollow', '#5E8C80', 'matte'), outline=False)
    for i, (px, y, s) in enumerate(((260, 2.6, 2.6), (760, 3.6, 2.0), (2280, 3.0, 2.9))):
        xx = stage_x(px / 1920)
        spruce(k, (xx, y, h(xx, y)), s, seed=i + 60, pal=pal)
    rnd = random.Random(41)
    for j in range(24):
        xx, yy = rnd.uniform(-20, 24), rnd.uniform(14, 40)
        spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(1.6, 3.2), far=True, seed=j + 200, pal=pal)
    snowfall(k, place, x0=-3, x1=5)
    return place


def _hill(k, pal):
    def line(x):
        f = stage_frac(x)
        g = 0.56 + 0.34 * smooth((f - 0.42) / 0.68)  # the 2D ground height (fraction of the screen from the top)
        return (0.9 - g) * 1080 * MPX

    def h(x, y):
        # the hill runs across the picture; far behind, the valley with the village is lower
        z = line(x)
        back = smooth((y - 4) / 10)
        valley = -4.0 + 1.2 * math.sin(x * 0.2)
        z = z * (1 - back) + valley * back
        z += 0.05 * math.sin(x * 1.2) * math.cos(y) * smooth((abs(y) - 1.0) / 1.5)
        return z - 0.3 * smooth((-y - 2) / 3)

    place = Place('hill', h, pal)
    terrain(k, h, -30, 30, -6, 45, 200, 120, k.mat('ground', pal['snow'], 'ground'))
    for i, (px, y, s) in enumerate(((120, 2.0, 2.4), (560, 3.0, 2.0), (-200, 3.5, 2.8))):
        xx = stage_x(px / 1920)
        spruce(k, (xx, y, h(xx, y)), s, seed=i + 70, pal=pal)
    # the village far below, with Kristoffer's cabin
    for i, (x, y, s) in enumerate(((4, 22, 0.8), (6.5, 24, 0.7), (9, 21, 0.9))):
        cabin(k, (x, y, h(x, y) - 0.1), s=s, rot=math.radians(-10 + i * 8), pal=pal)
    rnd = random.Random(51)
    for j in range(30):
        xx, yy = rnd.uniform(-20, 25), rnd.uniform(16, 40)
        spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(1.6, 3.0), far=True, seed=j + 260, pal=pal)
    snowfall(k, place, x0=-4, x1=7)
    return place


def _title(k, pal):
    def h(x, y):
        return 0.08 * math.sin(x * 0.8) * smooth((abs(y) - 1) / 2) + smooth((y - 3) / 18) * 1.6
    place = Place('title-night', h, pal)
    terrain(k, h, -30, 30, -6, 40, 120, 100, k.mat('ground.n', pal['snow'], 'ground'))
    rnd = random.Random(61)
    for j in range(18):
        xx, yy = rnd.uniform(-18, 18), rnd.uniform(10, 30)
        spruce(k, (xx, yy, h(xx, yy)), rnd.uniform(1.8, 3.2), far=True, seed=j + 400, pal=pal)
    aurora(k, place)
    snowfall(k, place, x0=-4, x1=4, night=True)
    return place


BUILDERS = {
    'snowy-hill': lambda k: _snowy_hill(k, DAY), 'snowy-hill-night': lambda k: _snowy_hill(k, NIGHT),
    'cabin': lambda k: _cabin(k, DAY), 'cabin-night': lambda k: _cabin(k, NIGHT),
    'forest': lambda k: _forest(k, DAY), 'stream': lambda k: _stream(k, DAY), 'big-spruce': lambda k: _big_spruce(k, DAY),
    'hill': lambda k: _hill(k, DAY), 'title-night': lambda k: _title(k, NIGHT),
}
NIGHT_PLACES = {'snowy-hill-night', 'cabin-night', 'title-night'}


# where the 2D sky has its sun (day) or moon (night), in stage px (src/backgrounds/places.ts)
SKY_BODY = {'snowy-hill': (1580, 180), 'snowy-hill-night': (1580, 180), 'cabin': (1480, 110), 'cabin-night': (1480, 110),  # 3D trees are taller: a bit further into the open sky
            'stream': (1450, 170), 'big-spruce': (300, 170), 'hill': (2300, 150)}


def sky_body(k, pid, pal):
    """The sun (or a crescent moon at night) far behind the place, where the 2D sky has it on screen."""
    if pid not in SKY_BODY:
        return None
    px, py = SKY_BODY[pid]
    ref = 1920 * MPX * 35.0 / 36.0  # the camera's distance at 2D framing (zoom 1)
    depth = 70.0
    L = depth + ref
    sc = MPX * L / ref  # stage px -> metres at that depth, so it shows the same size and place as in 2D
    cx = (px - 960) * MPX * L / ref
    # the angle above the middle of the picture, less the camera's slight downward tilt (motion3d.camera_from_2d)
    cz = 0.22 + L * math.tan(math.atan((540 - py) / 540 * (20.25 / 2 / 35.0)) - math.atan(0.27 / ref))
    n = 96
    if not pal['night']:
        r = 70
        pts = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        col, name = '#FFE7A0', 'sun.disc'
    else:
        # a crescent: the moon's disc minus a slightly smaller one up and to the right (as in 2D)
        R, r, ox, oz = 56, 50, 24, 14
        outer = [(R * math.cos(a), R * math.sin(a)) for a in (2 * math.pi * i / 360 for i in range(360))]
        keep = [i for i, (x, z) in enumerate(outer) if (x - ox) ** 2 + (z - oz) ** 2 > r * r]
        start = next(i for i in keep if (i - 1) % 360 not in keep)
        arc = [outer[(start + j) % 360] for j in range(len(keep))]
        a0 = math.atan2(arc[-1][1] - oz, arc[-1][0] - ox)
        a1 = math.atan2(arc[0][1] - oz, arc[0][0] - ox)
        # back along the inner circle, through the part that lies inside the moon
        span = (a1 - a0) % (2 * math.pi)
        if span < math.pi:
            span -= 2 * math.pi
        inner = [(ox + r * math.cos(a0 + span * j / 64), oz + r * math.sin(a0 + span * j / 64)) for j in range(1, 64)]
        inner = [p for p in inner if p[0] ** 2 + p[1] ** 2 < R * R]
        pts = arc + inner
        col, name = '#FFF3C8', 'moon.disc'
    verts = [(cx + x * sc, depth, cz + z * sc) for x, z in pts]
    ob = k.mesh_from(name, verts, [tuple(range(len(verts)))], k.mat(name, col, 'glow', strength=3.4 if not pal['night'] else 1.6), outline=False, smooth=False)
    ob.visible_shadow = False
    return ob


def build(k, pid, lights=True, own_collection=False):
    """Build a place (terrain, scenery, falling snow). With lights=True also its sky and lights."""
    pal = NIGHT if pid in NIGHT_PLACES else DAY
    coll = None
    if own_collection:
        coll = bpy.data.collections.new(f'place.{pid}')
        bpy.context.scene.collection.children.link(coll)
        layer = bpy.context.view_layer.layer_collection.children[coll.name]
        bpy.context.view_layer.active_layer_collection = layer
    k.env = True
    place = BUILDERS[pid](k)
    k.env = False
    place.night = pal['night']
    place.collection = coll
    place.world = None
    if lights:
        place.world = sky(k, pal, painted=True, stars=pal['night'])
        _lights(k, pal)
        sky_body(k, pid, pal)
    if own_collection:
        bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection
    return place


def snowy_hill(k):
    """Legacy: just the snowy hill's terrain and scenery (the look test sets its own sky and lights)."""
    k.env = True
    place = _snowy_hill(k, DAY)
    k.env = False
    return place
