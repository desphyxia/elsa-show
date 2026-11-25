"""Places in 3D. Built from code: terrain from a height function, spruces from stacked cones."""
import math
import random

import bpy
from mathutils import Vector

DAY = {
    'snow': '#FFFFFF', 'snowFar': '#E6F0F8', 'pine': '#5E9E7E', 'pineFar': '#A9D3C2', 'trunk': '#8B5E3C',
    'cabin': '#C4553D', 'roof': '#6E5A50', 'window': '#FFD36B', 'sun': '#FFF3C4',
}


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def snowy_hill_height(x, y):
    """Flat, softly rippled snow where the characters stand; rolling hills rising behind."""
    near = 0.04 * math.sin(x * 1.3) * math.cos(y * 1.1)
    rise = smooth((y - 3.0) / 22.0)
    hills = rise * (2.2 + 1.6 * math.sin(x * 0.16 + 0.8) + 0.9 * math.sin(x * 0.37 + y * 0.11))
    front = -0.35 * smooth((-y - 1.0) / 3.0)  # falls away gently toward the camera
    return near + hills + front


def terrain(k, fn, x0, x1, y0, y1, nx, ny, mat):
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
    return k.mesh_from('terrain', verts, faces, mat, outline=False)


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


def spruce(k, base, height, far=False, seed=0):
    """A snowy spruce: drooping star-shaped branch tiers, each carrying lumps of snow."""
    pine = k.mat('pineFar' if far else 'pine', DAY['pineFar'] if far else DAY['pine'], 'matte')
    snow = k.mat('snow', DAY['snow'], 'snow')
    trunk = k.mat('trunk', DAY['trunk'], 'wood')
    b = Vector(base)
    rnd = random.Random(seed)
    k.cone('trunk', b + Vector((0, 0, -0.1)), (0, 0, 1), height * 0.25, height * 0.06, height * 0.045, trunk, outline=not far)
    tiers = 5
    for i in range(tiers):
        z = height * (0.16 + 0.17 * i)
        r = height * (0.44 - 0.078 * i)
        h = height * 0.3
        _tier(k, 'tier', b + Vector((0, 0, z)), r, h, h * 0.25, pine, seed=seed * 10 + i, outline=not far)
        if far:
            k.cone('cap', b + Vector((0, 0, z + h * 0.45)), (0, 0, 1), h * 0.55, r * 0.55, r * 0.05, snow, outline=False)
            continue
        # snow resting on the branches: a soft cap and a few lumps toward the tips
        _tier(k, 'cap', b + Vector((0, 0, z + h * 0.32)), r * 0.62, h * 0.7, h * 0.12, snow, points=9, seed=seed * 10 + i + 5, outline=False)
        for j in range(5):
            a = rnd.uniform(0, 2 * math.pi)
            rr = r * rnd.uniform(0.45, 0.8)
            k.lump('snowclump', b + Vector((math.cos(a) * rr, math.sin(a) * rr, z + h * 0.08 - h * 0.18 * (rr / r))),
                   (r * 0.16, r * 0.16, r * 0.07), snow, seed=seed * 100 + i * 10 + j, rough=0.3, subdiv=2)


def cabin(k, base, s=1.0, rot=0.0):
    b = Vector(base)
    wall = k.mat('cabin', DAY['cabin'], 'wood')
    roof = k.mat('roof', DAY['roof'], 'matte')
    snow = k.mat('snow', DAY['snow'], 'snow')
    glow = k.mat('window', DAY['window'], 'glow', strength=2.5)
    bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((0, 0, 0.6 * s)))
    ob = bpy.context.object
    ob.scale = (2.0 * s, 1.5 * s, 1.2 * s)
    ob.rotation_euler.z = rot
    bpy.ops.object.transform_apply(scale=True)
    k._finish(ob, wall)
    # roof: a prism with a thick snow blanket
    w, d, h, z0 = 1.25 * s, 0.95 * s, 0.75 * s, 1.2 * s
    verts = [(-w, -d, z0), (w, -d, z0), (w, d, z0), (-w, d, z0), (-w, 0, z0 + h), (w, 0, z0 + h)]
    faces = [(0, 1, 5, 4), (3, 4, 5, 2), (0, 4, 3), (1, 2, 5)]
    r = k.mesh_from('roof', [tuple(b + Vector(v)) for v in verts], faces, roof, outline=True, smooth=False)
    sv = [(-w * 1.04, -d * 1.05, z0 + 0.06), (w * 1.04, -d * 1.05, z0 + 0.06), (w * 1.04, d * 1.05, z0 + 0.06), (-w * 1.04, d * 1.05, z0 + 0.06), (-w * 1.04, 0, z0 + h + 0.1), (w * 1.04, 0, z0 + h + 0.1)]
    k.mesh_from('roofsnow', [tuple(b + Vector(v)) for v in sv], faces, snow, outline=False, smooth=False)
    for x in (-0.5, 0.5):
        bpy.ops.mesh.primitive_cube_add(size=1, location=b + Vector((x * s, -0.76 * s, 0.7 * s)))
        win = bpy.context.object
        win.scale = (0.38 * s, 0.03, 0.34 * s)
        k._finish(win, glow, outline=False)
    k.cone('chimney', b + Vector((0.7 * s, 0.3 * s, 1.3 * s)), (0, 0, 1), 0.7 * s, 0.16 * s, 0.16 * s, wall)
    return r


def snowfall(k, n=260, seed=3):
    """Falling flakes between the camera and the hills (frozen in this still)."""
    rnd = random.Random(seed)
    flake = k.mat('flake', '#FFFFFF', 'glow', strength=1.0)
    for _ in range(n):
        y = rnd.uniform(-1.5, 14)
        spread = 1.2 + y * 0.55
        loc = (rnd.uniform(-spread, spread), y, rnd.uniform(0.05, 1.1 + y * 0.35))
        r = rnd.uniform(0.006, 0.014) * (1 + max(0, y) * 0.05)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=loc)
        k._finish(bpy.context.object, flake, outline=False)


def snowy_hill(k):
    k.env = True  # materials made now belong to the place, not to a character
    snow = k.mat('ground', DAY['snow'], 'ground')
    far = k.mat('farSnow', DAY['snowFar'], 'ground')
    terrain(k, snowy_hill_height, -30, 30, -6, 45, 150, 130, snow)
    # distant hills, paler with the air in between
    rnd = random.Random(7)
    for i in range(7):
        x = -45 + i * 15 + rnd.uniform(-4, 4)
        k.ellipsoid('farhill', (x, 75 + rnd.uniform(-6, 6), -2), (rnd.uniform(18, 26), 14, rnd.uniform(8, 13)), far, outline=False, seg=(64, 32))
    # spruces: a near group left, scattered ones on the hills
    h = snowy_hill_height
    for i, (x, y, s) in enumerate(((-2.6, 3.2, 2.2), (-3.4, 4.6, 2.8), (-1.9, 5.5, 1.7), (3.3, 6.0, 2.4), (4.2, 7.4, 2.0))):
        spruce(k, (x, y, h(x, y)), s, seed=i + 1)
    rnd = random.Random(11)
    for _ in range(26):
        x, y = rnd.uniform(-22, 22), rnd.uniform(14, 40)
        spruce(k, (x, y, h(x, y)), rnd.uniform(1.6, 3.2), far=True, seed=_ + 50)
    cabin(k, (7.5, 21, h(7.5, 21) - 0.1), s=1.0, rot=math.radians(-12))
    # a soft low sun in the sky
    # the sun itself is just out of the picture, top left; its light comes from the sun lamp
    snowfall(k)
    k.env = False
