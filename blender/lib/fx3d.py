"""Elsa's magic in 3D: the 8 spells, timed exactly like their 2D versions (src/fx/render.ts), so the
characters' moves on the magic (riding the snowball, crossing the bridge, the slide home) line up.

Everything glows with real light: each spell has a point light that rises and fades with the spell,
so the magic lights up Elsa's face, the snow and whoever stands nearby.

  fx = fx3d.Magic(k, events, place, cast)   # build every spell's pieces (hidden)
  fx.update(frame, fps)                      # per frame
"""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector

from kit import hex_rgb

MPX = 0.0022
GROUND_PX = 972.0  # the 2D ground line (0.9 * 1080)
ICE = '#CFEFFC'
ICE_MID = '#9BD9F7'
SPARK = ['#FFFFFF', '#CFEFFC', '#FFD6E7', '#E4E9FF']


def clamp(v, a=0.0, b=1.0):
    return a if v < a else b if v > b else v


def ease_io(u):
    u = clamp(u)
    return u * u * (3 - 2 * u)


def ease_out(u):
    u = clamp(u)
    return 1 - (1 - u) ** 3


def ease_back(u):
    u = clamp(u)
    c = 1.7
    return 0.0 if u <= 0 else 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2


def rand(seed, i):
    """Deterministic 0..1 noise, as in the 2D code."""
    x = math.sin(seed * 127.1 + i * 311.7) * 43758.5453
    return x - math.floor(x)


def X(px):
    return (px - 960.0) * MPX


def Z(py):
    return (GROUND_PX - py) * MPX


# ---------------------------------------------------------------------- shared pieces

class Pool:
    """A pool of glowing particles (snowflakes or sparkles) sharing one mesh; unused ones are hidden."""

    def __init__(self, mesh, mats, n, name):
        self.obs = []
        for i in range(n):
            ob = bpy.data.objects.new(name, mesh)
            bpy.context.collection.objects.link(ob)
            ob.rotation_mode = 'QUATERNION'
            if mats:
                ob.material_slots[0].link = 'OBJECT'
                ob.material_slots[0].material = mats[i % len(mats)]
            ob.hide_render = True
            self.obs.append(ob)
        self.used = 0

    def begin(self):
        self.used = 0

    def put(self, loc, size, spin=0.0, face=None):
        if self.used >= len(self.obs) or size <= 1e-4:
            return
        ob = self.obs[self.used]
        self.used += 1
        ob.hide_render = False
        ob.location = loc
        ob.scale = (size, size, size)
        q = Quaternion((0, 1, 0), math.radians(spin))
        ob.rotation_quaternion = (face @ q) if face is not None else q

    def end(self):
        for ob in self.obs[self.used:]:
            ob.hide_render = True

    def hide(self):
        for ob in self.obs:
            ob.hide_render = True


def glow_mat(name, color, strength=3.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (*hex_rgb(color), 1)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    return m


def ice_mat(name='fx.ice', glow=0.35):
    """Clear, glowing ice: light passes through, edges catch the light, a faint inner glow."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*hex_rgb(ICE), 1)
    p.inputs['Roughness'].default_value = 0.08
    p.inputs['Transmission Weight'].default_value = 0.7
    p.inputs['IOR'].default_value = 1.31
    p.inputs['Coat Weight'].default_value = 0.6
    p.inputs['Emission Color'].default_value = (*hex_rgb(ICE_MID), 1)
    p.inputs['Emission Strength'].default_value = glow
    return m


def _flake_mesh():
    """A six-armed snowflake (radius 1) in the XZ plane, facing the camera (-Y)."""
    me = bpy.data.meshes.get('fx.flake')
    if me:
        return me
    verts, faces = [], []

    def bar(a, b, w):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        n = Vector((-d.z, 0, d.x)) * w
        i = len(verts)
        verts.extend([tuple(a - n), tuple(a + n), tuple(b + n * 0.5), tuple(b - n * 0.5)])
        faces.append((i, i + 1, i + 2, i + 3))

    for k in range(6):
        a = k * math.pi / 3
        d = Vector((math.cos(a), 0, math.sin(a)))
        bar((0, 0, 0), d, 0.09)
        for f in (0.45, 0.7):
            m = d * f
            for s in (-1, 1):
                q = Quaternion((0, 1, 0), s * math.radians(50))
                bar(m, m + (q @ d) * 0.32 * (1.1 - f), 0.06)
    me = bpy.data.meshes.new('fx.flake')
    me.from_pydata(verts, [], faces)
    me.update()
    return me


def _spark_mesh():
    """A four-pointed twinkle (radius 1), facing the camera."""
    me = bpy.data.meshes.get('fx.spark')
    if me:
        return me
    verts = [(0, 0, 0)]
    pts = []
    for i in range(8):
        a = i * math.pi / 4
        r = 1.0 if i % 2 == 0 else 0.22
        pts.append((math.cos(a) * r, 0, math.sin(a) * r))
    verts += pts
    faces = [(0, 1 + i, 1 + (i + 1) % 8) for i in range(8)]
    me = bpy.data.meshes.new('fx.spark')
    me.from_pydata(verts, [], faces)
    me.update()
    return me


def flake_mats():
    return [glow_mat('fx.flakeglow', '#FFFFFF', 2.5), glow_mat('fx.flakeglow2', ICE, 2.5)]


def spark_mats():
    return [glow_mat(f'fx.spark{i}', c, 4.0) for i, c in enumerate(SPARK)]


def new_flakes(n):
    me = _flake_mesh()
    if not me.materials:
        me.materials.append(flake_mats()[0])
    return Pool(me, flake_mats(), n, 'fx.flake')


def new_sparks(n):
    me = _spark_mesh()
    if not me.materials:
        me.materials.append(spark_mats()[0])
    return Pool(me, spark_mats(), n, 'fx.spark')


class Ribbon:
    """The glowing stream of magic flowing from Elsa's hands to where it lands."""

    def __init__(self):
        cu = bpy.data.curves.new('fx.ribbon', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = 0.012
        cu.bevel_resolution = 3
        sp = cu.splines.new('BEZIER')
        sp.bezier_points.add(2)
        for bp in sp.bezier_points:
            bp.handle_left_type = bp.handle_right_type = 'AUTO'
        self.ob = bpy.data.objects.new('fx.ribbon', cu)
        bpy.context.collection.objects.link(self.ob)
        self.ob.data.materials.append(glow_mat('fx.ribbonglow', '#DFF6FF', 4.0))
        self.ob.hide_render = True

    def show(self, a, b, t, strength=1.0):
        if strength <= 0.01:
            self.ob.hide_render = True
            return
        self.ob.hide_render = False
        mid = a.lerp(b, 0.5) + Vector((0.0, -0.1 * math.sin(t * 3), 0.25 + 0.06 * math.sin(t * 5)))
        for bp, p in zip(self.ob.data.splines[0].bezier_points, (a, mid, b)):
            bp.co = p
            bp.radius = strength
        self.ob.data.bevel_depth = 0.012 * strength

    def hide(self):
        self.ob.hide_render = True


def crystals(k, base, size, seed):
    """A small cluster of ice crystals (returned as a list of objects, grown with scale)."""
    obs = []
    for i in range(5):
        a = (rand(seed, i) - 0.5) * 1.3
        d = Vector((math.sin(a), (rand(seed + 1, i) - 0.5) * 0.6, math.cos(a))).normalized()
        ln = size * (0.6 + 0.6 * rand(seed + 2, i))
        obs.append(k.cone('fx.crystal', base, d, ln, size * 0.16, size * 0.02, ice_mat(), outline=False))
    grow(obs, base, 0)  # hidden until its spell grows it
    return obs


def grow(obs, origin, s):
    """Scale a group of objects around a point (0 = hidden)."""
    for ob in obs:
        if '_rest_loc' not in ob:
            ob['_rest_loc'] = tuple(ob.location)
            ob['_rest_scale'] = tuple(ob.scale)
        rl = Vector(ob['_rest_loc'])
        rs = Vector(ob['_rest_scale'])
        ob.hide_render = s <= 1e-3
        ob.location = Vector(origin) + (rl - Vector(origin)) * max(s, 1e-3)
        ob.scale = rs * max(s, 1e-3)


# ---------------------------------------------------------------------- the spells

class Spell:
    def __init__(self, k, ev, place, magic):
        self.k, self.ev, self.place, self.m = k, ev, place, magic
        self.light = bpy.data.lights.new('fx.light', 'POINT')
        self.light.color = hex_rgb('#BFE6FF') if ev['mood'] != 'worried' else hex_rgb('#D8C8FF')
        self.light.shadow_soft_size = 0.2
        self.light_ob = bpy.data.objects.new('fx.light', self.light)
        bpy.context.collection.objects.link(self.light_ob)
        self.light.energy = 0.0
        self.build()

    @property
    def dir(self):
        return self.ev['dir']

    def ground(self, x, y=0.0):
        return self.place.height(x, y)

    def hand(self):
        return self.m.hand(self.ev)

    def intensity(self, t, dur):
        k = 0.6 if self.ev['kind'] == 'snowflakes' else 0.7 if self.ev['kind'] == 'frostWriting' else 1.0
        return k * clamp(min(t / 0.5, (dur * 0.9 + 0.8 - t) / 1.2))

    def target(self, t, dur):
        return self.hand()

    def frame(self, t, dur):
        """Draw the spell at time t (s) into it; dur = its length."""

    def update(self, t, dur, alive):
        if not alive:
            self.light.energy = 0.0
            self.hide()
            return
        self.frame(t, dur)
        m = self.intensity(t, dur) * self.m.light_k
        h = self.hand()
        tg = self.target(t, dur)
        w = ease_io(clamp((t - dur * 0.3) / (dur * 0.5)))
        self.light_ob.location = h.lerp(tg, w) + Vector((0, -0.25, 0.1))
        self.light.energy = 70.0 * m

    def hide(self):
        for v in self.__dict__.values():
            if isinstance(v, Pool):
                v.hide()
            elif isinstance(v, Ribbon):
                v.hide()


# Calm snowflakes: a fountain of big flakes from the raised hands, a ring of sparkles bursting high
# in the air, then the flakes drifting down over everyone. Same numbers as FOUNTAIN in src/fx/render.ts.
FOUNTAIN = dict(t0=0.7, t1=1.6, rate=55, life=3.2, rise=0.8, burst=1.0)


def fountain_flake(i, age, d, seed):
    r1, r2, r3, r4 = (rand(seed + j, i) for j in range(4))
    a = min(age / FOUNTAIN['rise'], 1.0)
    e = 1 - (1 - a) ** 2
    spread = d * (150 + 700 * r1) + (r4 * 2 - 1) * 280  # a shower over the others
    return dict(
        dx=spread * (1 - math.exp(-1.5 * age)) + 22 * math.sin(age * 2.3 + i),
        dy=-(160 + 120 * r2) * e + 150 * max(0.0, age - FOUNTAIN['rise']) + 6 * math.cos(age * 3 + i),
        size=(24 + 26 * r3) * (0.55 + 0.45 * e),
        spin=(r3 - 0.5) * 300 * age,
        o=clamp(min(age / 0.12, (FOUNTAIN['life'] - age) / 0.8)),
        depth=rand(seed + 4, i),
        r3=r3,
    )


class Snowflakes(Spell):
    def build(self):
        calm = self.ev['mood'] != 'worried'
        self.flakes = new_flakes(130 if calm else 70)
        self.sparks = new_sparks(70 if calm else 30)

    def anchor(self):
        """Just above the head (Elsa's hands are up beside it in castUp), fixed so the flakes already up
        in the air don't follow the arms down again."""
        C = self.m.cast.get(self.ev['caster'])
        pb = C.rig.ob.pose.bones if C else None
        if pb is None or 'head' not in pb:
            return self.hand()
        return C.rig.ob.matrix_world @ pb['head'].tail + Vector((0, -0.08, 0.12))

    def frame(self, t, dur):
        ev = self.ev
        self.flakes.begin()
        self.sparks.begin()
        if ev['mood'] == 'worried':
            o = self.hand()
            rate, life = 24, 2.2
            n0 = int(min(t, dur * 0.75) * rate)
            for i in range(max(0, int((t - life) * rate)), n0 + 1):
                age = t - i / rate
                if age < 0 or age > life:
                    continue
                r1, r2, r3 = rand(ev['from'], i), rand(ev['from'] + 1, i), rand(ev['from'] + 2, i)
                dx = (r1 - 0.5) * 300 * age + 12 * math.sin(age * 17 + i * 3)
                dy = -(r2 * 170) * age + 90 * age * age + 10 * math.cos(age * 13 + i)
                fade = clamp(age / 0.15) * clamp((life - age) / 0.5)
                p = o + Vector((dx * MPX, -0.25 * age * r3, -dy * MPX))
                if i % 3 == 2:
                    self.sparks.put(p, (8 + 7 * r3) * MPX * fade)
                else:
                    self.flakes.put(p, (13 + 14 * r3) * MPX * fade, (r3 - 0.5) * 400 * age)
        else:
            o = self.anchor()
            F = FOUNTAIN
            for i in range(max(0, int((t - F['t0'] - F['life']) * F['rate'])), int((min(t, F['t1']) - F['t0']) * F['rate']) + 1):
                age = t - F['t0'] - i / F['rate']
                if age < 0 or age > F['life']:
                    continue
                f = fountain_flake(i, age, self.dir, ev['from'])
                p = o + Vector((f['dx'] * MPX, (f['depth'] - 0.65) * 0.9 * (1 - math.exp(-1.5 * age)), -f['dy'] * MPX))
                if i % 3 == 2:
                    self.sparks.put(p, (10 + 9 * f['r3']) * MPX * f['o'])
                else:
                    self.flakes.put(p, f['size'] * MPX * f['o'], f['spin'])
            u = (t - F['burst']) / 1.2
            if 0 < u < 1:
                R = 320 * ease_out(u) * MPX
                c = o + Vector((self.dir * 40 * MPX, -0.1, 190 * MPX))
                for j in range(14):
                    a = j / 14 * math.tau + ev['from']
                    self.sparks.put(c + Vector((math.cos(a) * R, 0, math.sin(a) * R * 0.6)), (16 * (1 - u) + 4) * MPX * math.sin(math.pi * u) * 0.9)
        self.flakes.end()
        self.sparks.end()

    def update(self, t, dur, alive):
        super().update(t, dur, alive)
        if alive and self.ev['mood'] != 'worried':
            # the glow stays up with the flakes, not at Elsa's face
            self.light_ob.location = self.target(t, dur) + Vector((0, -0.25, 0.1))

    def target(self, t, dur):
        if self.ev['mood'] == 'worried':
            return self.hand() + Vector((self.dir * 0.4, -0.1, 0.25))
        return self.anchor() + Vector((self.dir * 0.1, -0.2, 0.45))


class FrostWave(Spell):
    def build(self):
        ev = self.ev
        self.cx = X(ev['cx'] * 1920)
        span = max(abs(ev['x0'] - ev['cx']), abs(ev['x1'] - ev['cx'])) * 1920
        self.maxR = max(span + 80, 0.4 * 1920) * MPX
        self.frost = new_flakes(44)
        self.sparks = new_sparks(30)
        # frost flowers lying on the snow
        self.spots = []
        for i in range(44):
            x = self.cx + (rand(ev['from'] + 3, i) * 2 - 1) * self.maxR
            y = -0.2 - rand(ev['from'] + 4, i) * 1.2 + (0.8 if i % 3 == 0 else 0)
            self.spots.append((x, y, (14 + 14 * rand(ev['from'] + 5, i)) * MPX * 1.6))
        # three clusters of ice crystals
        self.cryst = []
        for c in range(3):
            x = self.cx + (c - 1) * 0.16 * 1920 * MPX
            base = Vector((x, -0.4 + 0.3 * c, self.ground(x, -0.4)))
            self.cryst.append((x, base, crystals(self.k, base, 0.22, ev['from'] + 80 + c * 7)))
        # the glowing tracks (hare footprints) between x0 and x1
        self.tracks = []
        if ev['x0'] != ev['x1']:
            a, b = ev['x0'] * 1920, ev['x1'] * 1920
            step = 62
            for j in range(int(abs(b - a) / step) + 1):
                px = a + math.copysign(j * step, b - a)
                x = X(px)
                y = -0.15 + (0.07 if j % 2 else -0.07)
                prints = []
                for dx, dy, sx, sy in ((-0.022, 0, 0.025, 0.014), (0.02, 0.012, 0.009, 0.009), (0.02, -0.012, 0.009, 0.009)):
                    d = math.copysign(1, b - a)
                    pr = self.k.ellipsoid('fx.track', (x + dx * d * 1.5, y + dy * 1.5, self.ground(x, y) + 0.004), (sx * 1.5, sy * 1.5, 0.004),
                                          glow_mat('fx.trackglow', ICE_MID, 2.2), outline=False)
                    pr.hide_render = True
                    prints.append(pr)
                self.tracks.append((x, prints, j))
        # the ring of frost racing outward along the ground
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.02, major_segments=96, minor_segments=8)
        self.ring = bpy.context.object
        self.ring.name = 'fx.ring'
        self.ring.data.materials.append(glow_mat('fx.ringglow', '#EAF8FF', 3.0))
        self.ring.hide_render = True

    def frame(self, t, dur):
        u = clamp(t / dur)
        R = self.maxR * ease_out(u)
        self.frost.begin()
        flat = Quaternion((1, 0, 0), math.radians(-80))
        for i, (x, y, s) in enumerate(self.spots):
            reach = math.hypot(x - self.cx, y * 0.5)
            if R < reach:
                continue
            g = clamp((R - reach) / 0.26)
            self.frost.put(Vector((x, y, self.ground(x, y) + 0.006)), s * g, 30 * i, face=flat)
        self.frost.end()
        for x, base, obs in self.cryst:
            grow(obs, base, ease_back(clamp((R - abs(x - self.cx)) / 0.44)))
        for x, prints, j in self.tracks:
            rv = clamp((R - abs(x - self.cx)) / 0.15)
            tw = 0.8 + 0.2 * math.sin(2 * t + j)
            for pr in prints:
                pr.hide_render = rv <= 0.01
                pr.scale = (rv * tw, rv * tw, 1.0)
        self.sparks.begin()
        if u < 1:
            o = 1 - ease_io(clamp((u - 0.7) / 0.3))
            self.ring.hide_render = o <= 0.02
            self.ring.location = (self.cx, 0.0, self.ground(self.cx) + 0.02)
            self.ring.scale = (R, R * 0.6, max(0.2, o))
            for i in range(24):
                side = 1 if i % 2 else -1
                p = Vector((self.cx + side * R + (rand(self.ev['from'] + 7, i) - 0.5) * 0.13, (rand(self.ev['from'] + 6, i) - 0.5) * 0.6,
                            0.03 + 0.13 * rand(self.ev['from'] + 10, i + int(t * 6))))
                self.sparks.put(p, (10 + 8 * rand(self.ev['from'] + 8, i)) * MPX * o)
        else:
            self.ring.hide_render = True
        self.sparks.end()

    def target(self, t, dur):
        return Vector((self.cx, 0, self.ground(self.cx) + 0.3))

    def hide(self):
        super().hide()
        self.ring.hide_render = True
        for _, base, obs in self.cryst:
            grow(obs, base, 0)
        for _, prints, _ in self.tracks:
            for pr in prints:
                pr.hide_render = True


class IceBridge(Spell):
    ARCH = 0.15 * 1080 * MPX

    def surf(self, x):
        a, b = X(self.ev['x0'] * 1920), X(self.ev['x1'] * 1920)
        u = (x - a) / (b - a)
        return self.ARCH * math.sin(math.pi * clamp(u))

    def build(self):
        ev = self.ev
        a, b = X(ev['x0'] * 1920), X(ev['x1'] * 1920)
        self.a, self.b = a, b
        L = abs(b - a)
        self.N = max(5, round(L / (64 * MPX)))
        self.blocks = []
        ice = ice_mat()
        for i in range(self.N):
            u = (i + 0.5) / self.N
            x = a + (b - a) * u
            z = self.surf(x)
            slope = (self.surf(x + 0.005) - self.surf(x - 0.005)) / 0.01
            w = L / self.N + 8 * MPX
            hgt = 46 * MPX
            bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
            blk = bpy.context.object
            blk.name = 'fx.block'
            blk.scale = (w, 0.8, hgt)
            bpy.ops.object.transform_apply(scale=True)
            bev = blk.modifiers.new('round', 'BEVEL')
            bev.width = 0.025
            bev.segments = 3
            blk.data.materials.append(ice)
            for poly in blk.data.polygons:
                poly.use_smooth = True
            parts = [blk]
            if i % 2 == 0:  # posts along both edges, with snowball caps
                for side in (-1, 1):
                    post = self.k.lathe('fx.post', Vector((0, side * 0.36, hgt / 2)), Vector((0, 0, 48 * MPX)), [(0, 0.022), (1, 0.018)], ice, outline=False)
                    cap = self.k.ellipsoid('fx.cap', (0, side * 0.36, hgt / 2 + 48 * MPX + 0.012), (0.03, 0.03, 0.03), glow_mat('fx.capglow', '#FFFFFF', 1.5), outline=False)
                    for p in (post, cap):
                        p.parent = blk
                    parts += [post, cap]
            blk.rotation_mode = 'XYZ'
            blk.rotation_euler = (0, -math.atan(slope), 0)  # follow the arch
            blk['home'] = (x, 0.0, z - hgt / 2 + 0.004)
            blk.hide_render = True
            for p in parts[1:]:
                p.hide_render = True
            self.blocks.append((blk, parts, (i / self.N) * 3.2 * 0.8, x, z))
        self.cry = [(x, crystals(self.k, Vector((x, -0.35, self.ground(x, -0.35))), 0.18, ev['from'] + 50 + j)) for j, x in enumerate((a, b))]
        self.sparks = new_sparks(40)
        self.ribbon = Ribbon()

    def frame(self, t, dur):
        tip = None
        self.sparks.begin()
        for i, (blk, parts, ti, x, z) in enumerate(self.blocks):
            ti = (i / self.N) * dur * 0.8
            s = ease_back(clamp((t - ti) / 0.28))
            for p in parts:
                p.hide_render = s <= 0.01
            if s <= 0.01:
                continue
            hx, hy, hz = blk['home']
            blk.location = (hx, hy, hz)
            blk.scale = (s, s, s)
            if s > 0.2:
                tip = Vector((x, 0, z))
            age = t - ti
            if 0 < age < 0.6:
                for j in range(3):
                    p = Vector((x + (rand(self.ev['from'] + i, j) - 0.5) * 0.11, -0.3, z + (10 + 40 * age) * MPX + j * 8 * MPX))
                    self.sparks.put(p, (5 + 3 * j) * MPX * 1.6 * (1 - age / 0.6))
        self.sparks.end()
        cg = ease_back(clamp((t - dur * 0.75) / 0.6))
        for x, obs in self.cry:
            grow(obs, Vector((x, -0.35, self.ground(x, -0.35))), cg)
        if tip is not None and t < dur * 0.85 + 0.4:
            self.ribbon.show(self.hand(), tip, t, clamp((dur * 0.85 - t) / 0.4 + 0.01))
        else:
            self.ribbon.hide()

    def target(self, t, dur):
        return Vector(((self.a + self.b) / 2, 0, self.ARCH))

    def hide(self):
        super().hide()
        for blk, parts, *_ in self.blocks:
            for p in parts:
                p.hide_render = True
        for x, obs in self.cry:
            grow(obs, Vector((x, -0.35, self.ground(x, -0.35))), 0)


class IceSlide(Spell):
    def surf_z(self, x):
        ev = self.ev
        a, b = ev['x0'] * 1920, ev['x1'] * 1920
        px = x / MPX + 960
        u = (px - a) / (b - a)
        top = ev['y'] * 1080
        y = top + (GROUND_PX - top) * (1 - (1 - clamp(u)) ** 2)
        return Z(y)

    def build(self):
        ev = self.ev
        a, b = X(ev['x0'] * 1920), X(ev['x1'] * 1920)
        self.a, self.b = a, b
        M = 48
        self.segs = []
        ice = ice_mat()
        for i in range(M):
            x0 = a + (b - a) * i / M
            x1 = a + (b - a) * (i + 1) / M
            z0, z1 = self.surf_z(x0), self.surf_z(x1)
            # a half-pipe piece: the riders slide in the groove, with rounded rails along the edges
            verts, faces = [], []
            for xx, zz in ((x0, z0), (x1, z1)):
                for j in range(9):
                    th = math.pi * j / 8
                    verts.append((xx, -0.36 * math.cos(th), zz - 0.06 * math.sin(th) + 0.06 - 0.03))
            for j in range(8):
                faces.append((j, j + 1, 9 + j + 1, 9 + j))
            seg = self.k.mesh_from('fx.slide', verts, faces, ice, outline=False)
            sol = seg.modifiers.new('thick', 'SOLIDIFY')
            sol.thickness = 0.05
            rails = [self.k.tube('fx.rail', [Vector((x0, s * 0.37, z0 + 0.08)), Vector((x1, s * 0.37, z1 + 0.08))], 0.022, ice, outline=False) for s in (-1, 1)]
            parts = [seg] + rails
            hz = (z0 + z1) / 2
            gz = self.ground((x0 + x1) / 2)
            if i % 8 == 4 and hz - gz > 0.3:  # ice pillars under the high parts
                parts.append(self.k.lathe('fx.pillar', Vector(((x0 + x1) / 2, 0, gz - 0.05)), Vector((0, 0, hz - gz)), [(0, 0.06), (1, 0.05)], ice, outline=False))
            for p in parts:
                p.hide_render = True
            self.segs.append(((i + 1) / M, parts, Vector((x1, 0, z1))))
        self.cry = crystals(self.k, Vector((b, -0.4, self.ground(b, -0.4))), 0.24, ev['from'] + 70)
        self.sparks = new_sparks(10)
        self.ribbon = Ribbon()

    def frame(self, t, dur):
        p = ease_io(clamp(t / (dur * 0.85)))
        tip = None
        for u, parts, end in self.segs:
            show = u <= p + 1e-6
            for q in parts:
                q.hide_render = not show
            if show:
                tip = end
        grow(self.cry, Vector((self.b, -0.4, self.ground(self.b, -0.4))), ease_back(clamp((t - dur * 0.85) / 0.6)))
        self.sparks.begin()
        if tip is not None and p < 1:
            for j in range(8):
                self.sparks.put(tip + Vector(((rand(self.ev['from'], j + int(t * 8)) - 0.5) * 0.18, -0.3, rand(self.ev['from'] + 1, j) * 0.13)),
                                (9 + 7 * rand(self.ev['from'] + 2, j)) * MPX)
            self.ribbon.show(self.hand(), tip, t)
        else:
            self.ribbon.hide()
        self.sparks.end()

    def target(self, t, dur):
        return Vector(((self.a + self.b) / 2, 0, self.surf_z((self.a + self.b) / 2)))

    def hide(self):
        super().hide()
        for _, parts, _ in self.segs:
            for q in parts:
                q.hide_render = True
        grow(self.cry, Vector((self.b, -0.4, self.ground(self.b, -0.4))), 0)


class SnowCreature(Spell):
    def build(self):
        self.flakes = new_flakes(42)
        self.sparks = new_sparks(26)
        self.ribbon = Ribbon()

    def T(self):
        x = X(self.ev['x1'] * 1920)
        return Vector((x, 0, self.ground(x) + 70 * MPX))

    def frame(self, t, dur):
        T = self.T()
        u = clamp(t / (dur * 0.72))
        self.flakes.begin()
        self.sparks.begin()
        if u < 1:
            self.ribbon.show(self.hand(), T, t, 1 - u)
            for i in range(56):
                th = rand(self.ev['from'], i) * math.pi * 2 + u * 3.5 * math.pi * 2
                R = (240 * (1 - u) ** 1.3 + 6) * MPX
                p = T + Vector((R * math.cos(th), R * 0.6 * math.sin(th), (1 - u) * 50 * MPX * rand(self.ev['from'] + 1, i)))
                o = clamp(u * 4) * (1 - ease_io(clamp((u - 0.85) / 0.15)))
                if i % 4 == 0:
                    self.sparks.put(p, 10 * MPX * o * 1.4)
                else:
                    self.flakes.put(p, (10 + 9 * rand(self.ev['from'] + 2, i)) * MPX * o, th * 50)
        else:
            self.ribbon.hide()
        b = t - dur * 0.72
        if 0 < b < 0.7:
            for i in range(12):
                th = i / 12 * math.pi * 2
                R = 160 * MPX * ease_out(b / 0.7)
                self.sparks.put(T + Vector((R * math.cos(th), 0.0, R * 0.6 * math.sin(th))), (12 - 5 * b / 0.7) * MPX * 1.5 * (1 - b / 0.7))
        self.flakes.end()
        self.sparks.end()

    def target(self, t, dur):
        return self.T()


class NightLight(Spell):
    def P(self):
        x = X(self.ev['x1'] * 1920)
        z = Z(self.ev['y'] * 1080)
        win = self.place.nearest_window(x) if hasattr(self.place, 'nearest_window') else None
        return win if win is not None else Vector((x, 0.5, z))

    def build(self):
        k = self.k
        P = self.P()
        self.root = bpy.data.objects.new('fx.nightlight', None)
        bpy.context.collection.objects.link(self.root)
        self.root.location = P
        star = bpy.data.objects.new('fx.nlflake', _flake_mesh())
        bpy.context.collection.objects.link(star)
        star.material_slots[0].link = 'OBJECT'
        star.material_slots[0].material = glow_mat('fx.nlglow', '#EAF7FF', 5.0)
        star.parent = self.root
        star.scale = (0.15, 0.15, 0.15)
        self.star = star
        self.halo = k.ellipsoid('fx.halo', (0, 0, 0), (0.05, 0.05, 0.05), glow_mat('fx.halocore', '#FFFFFF', 6.0), outline=False)
        self.halo.parent = self.root
        self.sparks = new_sparks(7)
        self.ribbon = Ribbon()
        self.glow = bpy.data.lights.new('fx.nlight', 'POINT')
        self.glow.color = hex_rgb('#CFEFFF')
        self.glow_ob = bpy.data.objects.new('fx.nlight', self.glow)
        bpy.context.collection.objects.link(self.glow_ob)
        self.glow_ob.parent = self.root
        self.glow_ob.location = (0, -0.25, 0)

    def frame(self, t, dur):
        g = ease_back(clamp(t / 1.0))
        breathe = 1 + 0.04 * math.sin(2 * math.pi * t / 3.2)
        for ob in (self.star, self.halo):
            ob.hide_render = g <= 0.01
        self.root.scale = (g * breathe,) * 3
        self.star.rotation_mode = 'XYZ'
        self.star.rotation_euler = (0, math.radians(8 * math.sin(t * 0.5)), 0)
        self.glow.energy = 40.0 * g * breathe
        P = self.P()
        self.sparks.begin()
        for i in range(7):
            th = i / 7 * math.pi * 2 + t * 0.6
            self.sparks.put(P + Vector((0.26 * g * math.cos(th), -0.05, 0.26 * g * math.sin(th))), 10 * MPX * g * 1.3)
        self.sparks.end()
        if t < dur * 0.85 + 0.4:
            self.ribbon.show(self.hand(), P, t, clamp((dur * 0.85 - t) / 0.4 + 0.01))
        else:
            self.ribbon.hide()

    def target(self, t, dur):
        return self.P()

    def hide(self):
        super().hide()
        self.star.hide_render = self.halo.hide_render = True
        self.glow.energy = 0.0


class FrostWriting(Spell):
    FONT = None

    def build(self):
        ev = self.ev
        cu = bpy.data.curves.new('fx.text', 'FONT')
        cu.body = ev.get('text') or ''
        if FrostWriting.FONT is None:
            import os
            f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fonts', 'DejaVuSans-Bold.ttf')
            FrostWriting.FONT = bpy.data.fonts.load(os.path.abspath(f)) if os.path.exists(f) else None
        if FrostWriting.FONT:
            cu.font = FrostWriting.FONT
        cu.align_x = 'CENTER'
        cu.align_y = 'CENTER'
        cu.size = 150 * MPX * 1.15
        cu.extrude = 0.03
        cu.bevel_depth = 0.012
        cu.bevel_resolution = 3
        ob = bpy.data.objects.new('fx.text', cu)
        bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        for o in bpy.context.selected_objects:
            o.select_set(False)
        ob.select_set(True)
        bpy.ops.object.convert(target='MESH')  # a mesh, so it can be revealed letter by letter
        ob = bpy.context.object
        ob.rotation_euler = (math.radians(90), 0, 0)  # stand up, facing the camera
        self.cx = X(ev['x1'] * 1920)
        self.cz = Z(ev['y'] * 1080) + 0.06
        ob.location = (self.cx, 0.5, self.cz)
        ob.data.materials.clear()
        ob.data.materials.append(self.frost_mat())
        for poly in ob.data.polygons:
            poly.use_smooth = True
        self.text = ob
        bpy.context.view_layer.update()
        self.half = ob.dimensions.x / 2 + 0.05
        # reveal from left to right: the writing is cut by a box that grows
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
        box = bpy.context.object
        box.name = 'fx.reveal'
        box.hide_render = True
        box.display_type = 'WIRE'
        self.box = box
        bo = ob.modifiers.new('reveal', 'BOOLEAN')
        bo.operation = 'INTERSECT'
        bo.object = box
        bo.solver = 'FLOAT'
        self.sparks = new_sparks(24)
        self.ribbon = Ribbon()

    def frost_mat(self):
        m = bpy.data.materials.get('fx.frost')
        if m:
            return m
        m = bpy.data.materials.new('fx.frost')
        nt = m.node_tree
        p = nt.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*hex_rgb('#EAF8FF'), 1)
        p.inputs['Roughness'].default_value = 0.2
        p.inputs['Transmission Weight'].default_value = 0.3
        p.inputs['Coat Weight'].default_value = 1.0
        p.inputs['Emission Color'].default_value = (*hex_rgb(ICE), 1)
        p.inputs['Emission Strength'].default_value = 0.9
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexVoronoi')
        nz.inputs['Scale'].default_value = 60
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = 0.3
        nt.links.new(nz.outputs['Distance'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
        return m

    def frame(self, t, dur):
        p = ease_io(clamp(t / (dur * 0.85)))
        left = self.cx - self.half
        w = 2 * self.half * max(p, 1e-3)
        self.text.hide_render = p <= 0.002
        self.box.location = (left + w / 2, 0.5, self.cz)
        self.box.scale = (w, 1.0, 1.0)
        self.sparks.begin()
        ex = left + w
        if 0 < p < 1:
            for j in range(10):
                self.sparks.put(Vector((ex + (rand(self.ev['from'], j) - 0.5) * 0.07, 0.4, self.cz - 0.2 + rand(self.ev['from'] + 1, j + int(t * 10)) * 0.4)),
                                (6 + 5 * rand(self.ev['from'] + 2, j)) * MPX * 1.6)
            self.ribbon.show(self.hand(), Vector((ex, 0.45, self.cz)), t)
        else:
            self.ribbon.hide()
        for j in range(14):
            gx = left + rand(self.ev['from'] + 3, j) * 2 * self.half
            if gx > left + w:
                continue
            self.sparks.put(Vector((gx, 0.4, self.cz + (rand(self.ev['from'] + 4, j) - 0.5) * 0.3)), 9 * MPX * 1.4 * (0.6 + 0.3 * math.sin(t * 1.5 + j)))
        self.sparks.end()

    def target(self, t, dur):
        return Vector((self.cx, 0.5, self.cz))

    def hide(self):
        super().hide()
        self.text.hide_render = True


class Wobble(Spell):
    """Worried magic: a wobbly flurry balls up into a giant snowball that rolls away into a snowdrift
    (the same path as src/fx/index.ts wobbleBall, so a rider stays on top)."""
    R0 = 125 * MPX

    def ball(self, t, dur):
        ev = self.ev
        x0 = ev['cx'] * 1920 + ev['dir'] * 210
        grow_ = 0 if t < dur * 0.35 else ease_back(clamp((t - dur * 0.35) / (dur * 0.18)))
        uc = clamp((t - dur * 0.55) / (dur * 0.45))
        x = x0 + (ev['x1'] * 1920 - x0) * uc * uc
        drift = ease_io(clamp((t - dur) / 0.35))
        R = 125 * grow_ * (1 - drift)
        y = GROUND_PX - R - 6 * abs(math.sin(uc * 9)) * (1 - drift)
        return X(x), Z(y), R * MPX, ((x - x0) / 125.0) * (180 / math.pi), drift, X(x0), uc

    def build(self):
        k = self.k
        snow = k.mat('fx.snowball', '#FFFFFF', 'snow')
        self.sb = k.lump('fx.snowball', (0, 0, 0), (1, 1, 1), snow, seed=self.ev['from'], rough=0.12, subdiv=4)
        self.sb.rotation_mode = 'XYZ'
        self.sb.hide_render = True
        self.drift = k.lump('fx.drift', (0, 0, 0), (1, 1, 1), snow, seed=self.ev['from'] + 1, rough=0.18, subdiv=4)
        self.drift.hide_render = True
        self.flakes = new_flakes(30)
        self.sparks = new_sparks(14)
        self.puff = new_flakes(22)

    def frame(self, t, dur):
        x, z, R, rot, drift, x0, uc = self.ball(t, dur)
        g = self.ground(x)
        self.sb.hide_render = R <= 0.002
        self.sb.location = (x, 0.0, g + z)
        self.sb.scale = (R, R, R)
        self.sb.rotation_euler = (0, math.radians(rot), 0)
        self.flakes.begin()
        self.sparks.begin()
        C = Vector((x0, 0.0, self.ground(x0) + 140 * MPX))
        ua = clamp(t / (dur * 0.42))
        if t < dur * 0.5:
            for i in range(40):
                th = rand(self.ev['from'], i) * math.pi * 2 + t * (2 + rand(self.ev['from'] + 1, i) * 3) * (1 if i % 2 else -1) * math.pi
                r = (40 + 170 * ua) * MPX * (0.6 + 0.4 * rand(self.ev['from'] + 2, i))
                jit = 12 * MPX * math.sin(t * 19 + i * 2.3)
                o = clamp(t / 0.2) * (1 - ease_io(clamp((t - dur * 0.38) / (dur * 0.12))))
                p = C + Vector((r * math.cos(th) + jit, r * 0.5 * math.sin(th * 1.3), r * 0.8 * math.sin(th) + jit * 0.6))
                if i % 4 == 0:
                    self.sparks.put(p, 10 * MPX * 1.4 * o)
                else:
                    self.flakes.put(p, (11 + 10 * rand(self.ev['from'] + 3, i)) * MPX * o, th * 80)
        if 0 < uc < 1 and R > 0:
            for j in range(4):
                self.flakes.put(Vector((x - self.dir * (R + 0.02 * j), -0.05, g + 0.02 + 0.045 * rand(self.ev['from'] + 9, j + int(t * 12)))), 7 * MPX, t * 300)
        self.flakes.end()
        self.sparks.end()
        # the snowdrift (a soft mound the rider sinks into) and the PUFF of snow
        self.drift.hide_render = drift <= 0.01
        hw = self.R0 * (1.2 + 0.7 * drift)
        self.drift.location = (x, 0.0, g - 0.03)
        self.drift.scale = (hw, hw * 0.85, self.R0 * 1.25 * drift + 0.01)
        self.puff.begin()
        tp = t - dur
        if 0 < tp < 1.2:
            o = 1 - ease_io(clamp((tp - 0.4) / 0.8))
            for i in range(22):
                a = math.pi * (0.05 + 0.9 * rand(self.ev['from'] + 21, i))
                sp = (120 + 220 * rand(self.ev['from'] + 22, i)) * MPX * min(1, tp * 2.2)
                p = Vector((x + math.cos(a) * sp * (1 if i % 2 else -1), (rand(self.ev['from'] + 24, i) - 0.5) * sp, g + self.R0 * 0.75 + math.sin(a) * sp - 260 * MPX * tp * tp))
                self.puff.put(p, (9 + 8 * rand(self.ev['from'] + 23, i)) * MPX * o, tp * 200 + i * 30)
        self.puff.end()

    def target(self, t, dur):
        x, z, R, *_ = self.ball(t, dur)
        return Vector((x, 0, self.ground(x) + z))

    def hide(self):
        super().hide()
        self.sb.hide_render = self.drift.hide_render = True


SPELLS = {'snowflakes': Snowflakes, 'frostWave': FrostWave, 'iceBridge': IceBridge, 'iceSlide': IceSlide, 'snowCreature': SnowCreature,
          'nightLight': NightLight, 'frostWriting': FrostWriting, 'wobble': Wobble}
PERSISTS = {'snowflakes': False, 'frostWave': True, 'iceBridge': True, 'iceSlide': True, 'snowCreature': False, 'nightLight': True, 'frostWriting': True, 'wobble': True}


class Magic:
    def __init__(self, k, events, place_of_scene, cast, scenes, light_k=None):
        """events: the timeline's fx; place_of_scene(frame) -> Place; cast: {id: character}."""
        self.cast = cast
        self.light_k = 0.7
        self.spells = []
        for ev in events:
            sc = max(i for i, s in enumerate(scenes) if s['from'] <= ev['from'])
            place = place_of_scene(sc)
            self.spells.append((ev, SPELLS[ev['kind']](k, ev, place, self)))

    def hand(self, ev):
        C = self.cast.get(ev['caster'])
        if C is None:
            return Vector((X(ev['cx'] * 1920), 0, 0.6))
        pb = C.rig.ob.pose.bones
        sides = ['l', 'r'] if ev['kind'] in ('snowCreature', 'nightLight') else ['l' if ev['dir'] < 0 else 'r']
        pts = [C.rig.ob.matrix_world @ pb[f'hand.{s}'].tail for s in sides if f'hand.{s}' in pb]
        if not pts:
            return C.rig.ob.matrix_world.translation + Vector((0, -0.1, 0.6))
        return sum(pts, Vector()) / len(pts)

    def update(self, frame, fps, night=False):
        self.light_k = 1.0 if night else 0.6
        for ev, sp in self.spells:
            alive = ev['from'] <= frame <= ev['until']
            t = (frame - ev['from']) / fps
            dur = ev['durationInFrames'] / fps
            if alive and not PERSISTS[ev['kind']] and t > dur + 2:
                alive = False
            sp.update(t, dur, alive)
