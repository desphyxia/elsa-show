"""The hares in 3D: Elsa's magic snow hare (glittering snow, icy-blue shading) and the three hare kids
(real winter hares: white with grey ear tips). Small, round and soft; long ears on bones that
droop and perk up, a puff tail, big back feet. They don't talk: a little 'w' mouth that can smile.
"""
import math
import random

import bpy
from mathutils import Quaternion, Vector

import human3d
from kit import hex_rgb
from rig import Rig, origin_to_center, parent_keep

SNOW = {'body': '#F2FAFF', 'shade': '#9FD3F2', 'inner': '#FFD9E3', 'tip': '#F2FAFF', 'nose': '#FF9FB3', 'eye': '#2B2D5C', 'sparkle': True}
KID = {'body': '#FBFBFD', 'shade': '#E2E4EA', 'inner': '#F2C9D2', 'tip': '#A6ABB8', 'nose': '#F29CB0', 'eye': '#2B2D5C', 'sparkle': False}


class Hare:
    EARS = {'ledsen': -35, 'blyg': -22, 'somnig': -25, 'sover': -30, 'glad': 8, 'skrattar': 10, 'forvanad': 16, 'stolt': 6}

    def __init__(self, name):
        self.name = name
        self.eyes, self._pose = [], {}

    def look_at(self, target, offset=(0.0, 0.0)):
        bpy.context.view_layer.update()
        for e in self.eyes:
            loc = e['ob'].parent.matrix_world.inverted() @ Vector(target)
            d = (loc - e['rest']).normalized()
            e['glint'].location = e['glint_rest'] + Vector((d.x, 0, d.z)) * 0.004

    def lids(self, upper, lower=0.0):
        for e in self.eyes:
            sz = max(0.1, 1 - upper * 0.92 - lower * 0.35)
            e['ob'].scale = (1.0 + 0.1 * (1 - sz), 1.0, sz)
            e['glint'].hide_render = sz < 0.4

    def mouth(self, shape):
        # hares don't talk: the little 'w' mouth stays, opening into a small 'o' only in surprise
        opened = shape in ('o', 'surprised')
        self.open_mouth.hide_render = not opened
        for ob in self.w_mouth:
            ob.hide_render = opened

    def expression(self, name, mouth=None):
        ex = human3d.EXPRESSIONS[name]
        self.lids(ex['lid'], ex['lower'])
        self.mouth(mouth or ex['mouth'])
        self.ears(self.EARS.get(name, 0))

    def ears(self, up):
        p = dict(self._pose)
        p['ear.l'] = (-up, 0, 0)
        p['ear.r'] = (-up, 0, 0)
        self.rig.pose(p)

    def pose(self, rotations):
        self._pose = dict(rotations)
        self.rig.pose(rotations)


def build(k, at=(0, 0, 0), look_at=None, kind='snowhare', size=1.0):
    pal = SNOW if kind == 'snowhare' else KID
    name = kind
    o = Vector(at)
    s = size
    H = Hare(name)
    body = k.mat(f'{name}.fur', pal['body'], 'snow')
    nt = body.node_tree
    pr = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if pr is not None and not any(n.type == 'BUMP' for n in nt.nodes):
        # soft fluffy fur; the magic snow hare sparkles faintly like fresh snow
        tc = nt.nodes.new('ShaderNodeTexCoord')
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 300
        nz.inputs['Detail'].default_value = 3
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = 0.3
        nt.links.new(nz.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], pr.inputs['Normal'])
        pr.inputs['Sheen Weight'].default_value = 0.9
        pr.inputs['Sheen Tint'].default_value = (*hex_rgb(pal['shade']), 1)
    inner = k.mat(f'{name}.inner', pal['inner'], 'matte')
    tipm = k.mat(f'{name}.tip', pal['tip'], 'fabric')
    coal = k.mat(f'{name}.eye', pal['eye'], 'gloss')
    nose = k.mat(f'{name}.nose', pal['nose'], 'gloss')

    # sitting hare, side-on (head toward -x like the 2D design), face turned to us
    body_c = o + Vector((0.03, 0, 0.13)) * s
    head_c = o + Vector((-0.09, -0.02, 0.27)) * s
    rig = Rig(name, o)
    H.rig = rig
    rig.add('root', o, o + Vector((0, 0, 0.03)))
    rig.add('body', body_c + Vector((0.08, 0, -0.05)) * s, body_c + Vector((-0.06, 0, 0.06)) * s, 'root')
    rig.add('head', head_c + Vector((0.02, 0, -0.06)) * s, head_c + Vector((0, 0, 0.08)) * s, 'body')
    for side, sx in (('l', -1), ('r', 1)):
        e0 = head_c + Vector((sx * 0.035, 0.0, 0.07)) * s
        rig.add(f'ear.{side}', e0, e0 + Vector((sx * 0.03, 0.02, 0.2)) * s, 'head')
    rig.add('tail', body_c + Vector((0.12, 0, 0.02)) * s, body_c + Vector((0.16, 0, 0.04)) * s, 'body')
    rig.add('foot.f', o + Vector((-0.06, -0.02, 0.08)) * s, o + Vector((-0.07, -0.03, 0.0)) * s, 'body')
    rig.add('foot.b', o + Vector((0.07, -0.03, 0.06)) * s, o + Vector((0.02, -0.06, 0.0)) * s, 'body')
    rig.build()

    rig.attach(k.ellipsoid(f'{name}.body', body_c, Vector((0.14, 0.11, 0.12)) * s, body), 'body')
    head = k.ellipsoid(f'{name}.head', head_c, Vector((0.085, 0.08, 0.078)) * s, body)
    rig.attach(head, 'head')
    # cheeks: two soft puffs, and a muzzle
    for sx in (-1, 1):
        parent_keep(k.ellipsoid(f'{name}.cheek', head_c + Vector((sx * 0.04, -0.055, -0.03)) * s, Vector((0.038, 0.03, 0.03)) * s, body, outline=False), head)
    # back foot (big), front paws, puff tail
    rig.attach(k.ellipsoid(f'{name}.backfoot', o + Vector((0.03, -0.06, 0.025)) * s, Vector((0.08, 0.035, 0.028)) * s, body), 'foot.b')
    for sx in (-1, 1):
        rig.attach(k.ellipsoid(f'{name}.paw', o + Vector((-0.07 + sx * 0.0, -0.05 + sx * 0.03, 0.03)) * s, Vector((0.03, 0.028, 0.035)) * s, body), 'foot.f')
    rig.attach(k.lump(f'{name}.tail', body_c + Vector((0.14, 0.01, 0.03)) * s, Vector((0.04, 0.04, 0.04)) * s, body, seed=4, rough=0.3, outline=True), 'tail')
    # long ears with a pink inside (and grey tips on the kids)
    for side, sx in (('l', -1), ('r', 1)):
        e0 = head_c + Vector((sx * 0.035, 0.0, 0.07)) * s
        d = Vector((sx * 0.03, 0.02, 0.2)).normalized()
        q = d.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), math.radians(sx * 25))  # the pink inside turned toward us
        c = e0 + d * 0.1 * s
        rig.attach(k.ellipsoid(f'{name}.ear', c, Vector((0.042, 0.024, 0.11)) * s, body, rot=q), f'ear.{side}')
        rig.attach(k.ellipsoid(f'{name}.earIn', c + q @ Vector((0, -0.016, 0)) * s, Vector((0.026, 0.01, 0.085)) * s, inner, rot=q, outline=False), f'ear.{side}')
        if pal['tip'] != pal['body']:
            rig.attach(k.ellipsoid(f'{name}.earTip', e0 + d * 0.19 * s, Vector((0.034, 0.022, 0.03)) * s, tipm, rot=q, outline=False), f'ear.{side}')

    # face: coal eyes with a catchlight, a pink nose, a little 'w' mouth (or an open smile)
    glint = k.mat(f'{name}.glint', '#FFFFFF', 'glow', strength=1.6)
    for side, sx in (('l', -1), ('r', 1)):
        p = head_c + Vector((sx * 0.034, -0.07, 0.012)) * s
        e = k.lump(f'{name}.eye', p, Vector((0.016, 0.01, 0.021)) * s, coal, seed=2 + sx, rough=0.06)
        parent_keep(e, head)
        origin_to_center(e)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=1)
        g = bpy.context.object
        g.name = f'{name}.glint'
        g.scale = Vector((0.005, 0.003, 0.005)) * s
        bpy.ops.object.transform_apply(scale=True)
        k._finish(g, glint, outline=False)
        g.parent = e
        g.matrix_parent_inverse.identity()
        gr = Vector((0.005, -0.009, 0.008)) * s
        g.location = gr
        H.eyes.append({'ob': e, 'rest': e.location.copy(), 'glint': g, 'glint_rest': gr})
    parent_keep(k.ellipsoid(f'{name}.nose', head_c + Vector((0, -0.082, -0.012)) * s, Vector((0.014, 0.01, 0.01)) * s, nose, outline=False), head)
    H.w_mouth = []
    for sx in (-1, 1):
        pts = [head_c + Vector((0, -0.083, -0.026)) * s, head_c + Vector((sx * 0.008, -0.083, -0.034)) * s, head_c + Vector((sx * 0.017, -0.08, -0.028)) * s]
        H.w_mouth.append(parent_keep(k.tube(f'{name}.mouth', pts, 0.0022 * s, coal, outline=False), head))
    H.open_mouth = parent_keep(k.ellipsoid(f'{name}.openmouth', head_c + Vector((0, -0.08, -0.036)) * s, Vector((0.008, 0.006, 0.009)) * s,
                                           k.mat(f'{name}.mouthin', '#7A2E44', 'matte'), outline=False), head)
    # the magic snow hare glitters with tiny ice sparkles
    if pal['sparkle']:
        sp = k.mat(f'{name}.sparkle', '#CFF4FF', 'glow', strength=4.0)
        rnd = random.Random(9)
        for _ in range(60):
            a, b = rnd.uniform(0, 2 * math.pi), rnd.uniform(-1, 1)
            dvec = Vector((math.cos(a) * math.sqrt(1 - b * b), math.sin(a) * math.sqrt(1 - b * b), b))
            p = body_c + Vector((dvec.x * 0.14, dvec.y * 0.11, dvec.z * 0.12)) * s * 1.01
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rnd.uniform(0.0025, 0.0045) * s, location=p)
            rig.attach(k._finish(bpy.context.object, sp, outline=False), 'body')
    rig.pose({})
    H.head = head
    H.mouth('rest')
    if look_at is not None:
        H.look_at(look_at)
    return H


POSES = {
    'sit': {},
    'nod': {'head': (14, 0, 0)},
    'hop': {'body': (0, 20, 0), 'foot.b': (0, -40, 0)},
    'earsDown': {'ear.l': (50, 0, 0), 'ear.r': (50, 0, 0)},
}
