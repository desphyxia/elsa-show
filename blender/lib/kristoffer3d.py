"""Kristoffer in 3D: the friendly ice harvester. Tall and broad, shaggy blond hair with a jagged
fringe, thick brows, a lopsided half-smile, a green knitted sweater under a brown vest with a cream
fur trim, a belt with a gold buckle, a teal scarf, dark trousers, sturdy boots and leather gloves.
"""
import math

from mathutils import Vector

import human3d
from elsa3d import hair_cap, hair_material

U = 0.0032  # the tallest of the humans
P = {
    'skin': '#F0C4A6', 'hair': '#E8C068', 'brow': '#B98E3A', 'sweater': '#6E8B5E', 'vest': '#7A5236', 'fur': '#EADBBE',
    'belt': '#4A3426', 'buckle': '#F2C14E', 'scarf': '#5C8C9A', 'trousers': '#4A4F5C', 'boots': '#6B4A33',
    'gloves': '#5A3E2B', 'iris': '#6F92B5', 'lash': '#4A3A2E',
}


def hair(ctx):
    k = ctx.k
    mat = hair_material(k, 'kristoffer.hair', P['hair'])
    hair_cap(ctx, 'kristoffer.hair', mat, [(-180, -30), (-110, -30), (-92, 4), (-60, 26), (0, 34), (60, 26), (92, 4), (110, -30), (180, -30)], curl=0.01)
    # a shaggy, jagged fringe: chunky locks pointing down over the forehead (above the brows)
    for i, az in enumerate(range(-64, 72, 16)):
        rad = 0.026 + 0.006 * math.sin(i * 2.1)
        pts = [ctx.head_dir(az, 66, rad * 0.4), ctx.head_dir(az + 3, 50, rad * 0.6), ctx.head_dir(az + 6, 38 + 3 * (i % 2), rad * 0.5)]
        ctx.face(k.tube('kristoffer.fringe', pts, rad, mat, taper=[0.9, 1.0, 0.25]))
    # shaggy tufts over the ears and at the nape
    for sgn in (-1, 1):
        for el in (22, 4):
            ctx.face(k.ellipsoid('kristoffer.sidehair', ctx.head_dir(sgn * 98, el, 0.01), (0.04, 0.06, 0.06), mat))


def clothes(ctx):
    k, D, o = ctx.k, ctx.D, ctx.o
    sweater = k.skin('kristoffer.sweater', P['sweater'], knit=True)
    vest = k.mat('kristoffer.vest', P['vest'], 'matte')
    fur = k.mat('kristoffer.fur', P['fur'], 'fabric')
    top_z, bot_z = D.z(284), D.z(476)
    # torso: a sturdy sweater barrel, with the vest over it open at the front
    ctx.rig.attach(k.lathe('kristoffer.sweater', Vector((o.x, o.y, o.z + bot_z)), Vector((0, 0, top_z - bot_z)),
                           [(0, 0.2), (0.4, 0.205), (0.8, 0.19), (0.95, 0.15), (1, 0.12)], sweater), 'chest')

    def vest_ring(t, a):
        # open at the front: pull the vest inward behind the sweater where it should be open (|a+90°| small)
        front = -math.cos(a + math.pi / 2)  # 1 at the front (the lathe's frame is turned half a circle)
        return 1.0 if front < 0.9 else 0.85

    ctx.rig.attach(k.lathe('kristoffer.vest', Vector((o.x, o.y, o.z + bot_z - 0.005)), Vector((0, 0, top_z - bot_z - 0.01)),
                           [(0, 0.212), (0.4, 0.217), (0.8, 0.202), (0.95, 0.162), (1, 0.13)], vest, ring=vest_ring), 'chest')
    for sgn in (-1, 1):
        pts = [Vector((o.x + sgn * 0.05, o.y - 0.205, o.z + bot_z + 0.02)), Vector((o.x + sgn * 0.055, o.y - 0.214, o.z + (bot_z + top_z) / 2)),
               Vector((o.x + sgn * 0.06, o.y - 0.17, o.z + top_z - 0.01))]
        ctx.rig.attach(k.tube('kristoffer.furtrim', pts, 0.018, fur), 'chest')
    # belt and buckle
    ctx.rig.attach(k.lathe('kristoffer.belt', Vector((o.x, o.y, o.z + D.z(456))), Vector((0, 0, 0.055)), [(0, 0.218), (1, 0.218)],
                           k.mat('kristoffer.belt', P['belt'], 'gloss')), 'hips')
    bk = k.mat('kristoffer.buckle', P['buckle'], 'gloss')
    ctx.rig.attach(k.ellipsoid('kristoffer.buckle', Vector((o.x, o.y - 0.222, o.z + D.z(446))), (0.032, 0.012, 0.04), bk), 'hips')
    # a teal scarf at the neck
    sc = k.skin('kristoffer.scarf', P['scarf'], knit=True)
    ctx.rig.attach(k.lathe('kristoffer.scarf', Vector((o.x, o.y, o.z + D.z(300))), Vector((0, 0, 0.06)), [(0, 0.13), (0.5, 0.145), (1, 0.12)], sc), 'chest')
    # trousers (the legs come from the human builder) are dark; tucked into boots


SPEC = {
    'name': 'kristoffer', 'U': U,
    'head': (200, 190, 92, 88, 86),
    'skin': P['skin'], 'blush': [(142, 238), (258, 238)], 'blush_r': 0.05,
    'nose': (200, 226),
    'eyes': {'pos': [(162, 208), (238, 208)], 'r': (20, 14, 24), 'iris': P['iris'], 'lash': P['lash'], 'lash_r': 0.0032},
    'brows': {'pts': [((143, 178), (162, 175), (181, 176)), ((221, 176), (239, 171), (257, 176))], 'color': P['brow'], 'r': 0.012, 'taper': [0.9, 1, 0.8]},
    # his lopsided half-smile at rest, as in 2D (the corner on our right higher)
    'mouth': {'c': (202, 246), 'w': 56, 'shapes': {'rest': (0.9, 3.0, 1.2, 4.5, 2, False, -6.0), 'mbp': (0.8, 1.4, 0.0, 1.0, 2, False, -4.0)}},
    'face_shape': {'cheek': 0.014, 'chin': 0.022, 'jaw': 0.08, 'flat': 0.1},
    'ear_z': -0.02,
    'neck_r': 0.065,
    'joints': {'hips': 470, 'chest': 400, 'neck': 292, 'neck_top': 274},
    'arm': {'x': 46, 'y': 292, 'upper': 64, 'lower': 72, 'r': 16, 'sleeve': P['sweater'], 'hand': P['gloves'], 'glove': True, 'hand_size': 1.2},
    'legs': {'x': 22, 'knee': 505, 'ankle': 540, 'shoe': P['boots'], 'shiny': False, 'foot': (0.06, 0.085, 0.045), 'boot_top': 0.07,
             'visible': True, 'color': P['trousers'], 'r': 17},
    'hair': hair, 'clothes': clothes,
}


def build(k, at=(0, 0, 0), look_at=None):
    return human3d.build_human(k, SPEC, at=at, look_at=look_at)
