"""A shared builder for the human characters (Elsa, Anna, Kristoffer).

Each human gets:
- a shaped head (cranium, cheeks, chin, jaw, forehead), features placed on its real surface
- real eyeballs under skin eyelids (upper and lower) that blink and close, looking at a target
- brows that lift, frown and tilt; a nose; ears
- a mouth that is a real opening in the face (a hole cut by an animated cutter), with a dark inside,
  teeth and a tongue: 10 mouth shapes for lip sync, the same as the 2D show
- a neck, arms with elbows, hands with a thumb and three fingers, legs and feet
- a skeleton (rig.Rig) that every piece rides on

The character-specific parts (hair, clothes) come from callbacks in the character's own module.
"""
import math

import bmesh
import bpy
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree

from kit import Design, on_ellipsoid, world_bvh
from rig import Rig, origin_to_center, parent_keep

# ---------------------------------------------------------------------- expressions (as in the 2D show)
# lid: how far the upper lids close (0 open, 1 shut); lower: how far the lower lids rise;
# brow: (dy, rot) in design units / degrees, as in src/characters/common.ts (dy + = down; rot like SVG);
# look: gaze offset (x, z); scale: eye size; mouth: the resting mouth shape for the expression.
EXPRESSIONS = {
    'neutral':    dict(mouth='rest', lid=0.0, lower=0.0, brow=(0, 0), look=(0, 0), scale=1.0),
    'glad':       dict(mouth='smile', lid=0.0, lower=0.0, brow=(-5, 0), look=(0, 0), scale=1.0),
    'ledsen':     dict(mouth='sad', lid=0.32, lower=0.0, brow=(-2, -16), look=(0, -0.25), scale=1.0),
    'forvanad':   dict(mouth='surprised', lid=0.0, lower=0.0, brow=(-12, 0), look=(0, 0), scale=1.1),
    'fundersam':  dict(mouth='thinking', lid=0.18, lower=0.0, brow=(-9, -8), look=(0.25, 0.25), scale=1.0, asym=(3, -6)),
    'skrattar':   dict(mouth='smile', lid=0.05, lower=0.0, brow=(-8, 0), look=(0, 0), scale=1.0),
    'blyg':       dict(mouth='rest', lid=0.25, lower=0.1, brow=(-2, -6), look=(0.2, -0.25), scale=1.0),
    'stolt':      dict(mouth='rest', lid=0.35, lower=0.1, brow=(-3, 0), look=(0, 0.08), scale=1.0),
    'somnig':     dict(mouth='rest', lid=0.6, lower=0.1, brow=(2, 0), look=(0, -0.1), scale=1.0),
    'sover':      dict(mouth='rest', lid=1.0, lower=0.45, brow=(3, 0), look=(0, 0), scale=1.0),
    'frustrerad': dict(mouth='mbp', lid=0.15, lower=0.1, brow=(2, 12), look=(0, 0), scale=1.0),
}

# mouth shapes: (width factor, open (lower lip drop), upper-lip centre offset, corner lift, x offset, round?)
MOUTHS = {
    'rest':      (1.0, 3.0, 1.4, 4.0, 0, False),
    'mbp':       (0.8, 1.4, 0.0, 0.0, 0, False),
    'a':         (0.9, 28.0, -2.0, 1.5, 0, False),
    'e':         (1.1, 14.0, 0.0, 3.0, 0, False),
    'o':         (0.5, 24.0, 0.0, 0.0, 0, True),
    'u':         (0.36, 14.0, 0.0, 0.0, 0, True),
    'smile':     (1.1, 15.0, 3.0, 8.0, 0, False),  # a friendly open smile: mostly teeth, not a big dark hole
    'sad':       (0.9, 2.5, -1.0, -6.0, 0, False),
    'surprised': (0.45, 30.0, 0.0, 0.0, 0, True),
    'thinking':  (0.55, 2.5, 0.0, -1.5, 8, False),
}
SHOW_TEETH = {'a', 'e', 'smile'}
SHOW_TONGUE = {'a', 'o', 'surprised'}  # not 'smile': a smile shows teeth, not the tongue


def facing(n):
    return Vector(n).to_track_quat('-Y', 'Z')


def make_eyes(k, H, name, ev, surf, U, face, skin):
    """Real eyeballs facing forward, with skin eyelids (upper and lower) and a lash line. Fills H.eyes."""
    lash = k.mat(f'{name}.lash', ev.get('lash', '#2B2D5C'), 'gloss')
    eye_r = Vector((ev['r'][0] * U, ev['r'][1] * U, ev['r'][2] * U))
    c_, t_ = ev.get('lid_edge', (0.62, 0.3))
    for X, Y in ev['pos']:
        p, n = surf(X, Y, -ev.get('sink', 0.028))
        # eyes face forward (like real eyes), not out from the curve of the head: level lids, no squint
        q = facing((n + Vector((0, -ev.get('forward', 2.0), 0))).normalized())
        eye = k.eye(f'{name}.eye', p, eye_r, q, ev['iris'])
        face(eye)
        # eyelids: two halves of a shell just outside the eyeball, living in the eye's own (round) space,
        # so turning them always follows the eye's surface (eyes are ovals; a lid outside would poke out)
        def lid_half(upper):
            # a half-shell just outside the eyeball, built so its edge is an exact smooth curve:
            # the upper lid's edge is level; the lower lid's edge rises in the middle (a smiling crescent)
            R, NX, NP = 1.08, 40, 24
            verts, faces = [], []
            for i in range(NX + 1):
                bt = -math.pi / 2 * 0.98 + math.pi * 0.98 * i / NX
                x = R * math.sin(bt)
                rho = R * math.cos(bt)
                ez = 0.0 if upper else 0.3 * max(0.0, 1 - (x / R) ** 2)
                ps = math.asin(max(-0.99, min(0.99, ez / max(rho, 1e-6))))
                for j in range(NP + 1):
                    psi = ps + (math.pi if upper else -math.pi) * j / NP
                    verts.append((x, -rho * math.cos(psi), rho * math.sin(psi)))
            for i in range(NX):
                for j in range(NP):
                    a = i * (NP + 1) + j
                    faces.append((a, a + NP + 1, a + NP + 2, a + 1) if upper else (a, a + 1, a + NP + 2, a + NP + 1))
            me = bpy.data.meshes.new(f'{name}.lid')
            me.from_pydata(verts, [], faces)
            me.update()
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me)
            bm.free()
            ob = bpy.data.objects.new(f'{name}.{"lid" if upper else "lowlid"}', me)
            bpy.context.collection.objects.link(ob)
            k._finish(ob, skin, outline=False)
            sol = ob.modifiers.new('thick', 'SOLIDIFY')
            sol.thickness = 0.025  # thin: no ledge under the eye
            ob.parent = eye
            ob.matrix_parent_inverse.identity()
            ob.location = (0, 0, 0)
            ob.rotation_mode = 'AXIS_ANGLE'
            H.parts.append(ob)
            return ob

        upper = lid_half(True)
        lower = lid_half(False)
        # the lash line along the upper lid's edge (thicker toward the outer corner) and a flick
        side = -1 if X < 200 else 1
        pts = [Vector((math.cos(a) * 1.1, -math.sin(a) * 1.1, 0.0)) for a in [math.radians(8 + 164 * i / 12) for i in range(13)]]
        if side < 0:
            pts.reverse()
        lw = ev.get('lash_r', 0.0042) / ((eye_r.x + eye_r.z) / 2)
        ln = k.tube(f'{name}.lash', pts, lw, lash, taper=[0.3, 0.45, 0.6, 0.75, 0.85, 0.95, 1, 1, 1.05, 1.1, 1.2, 1.3, 1.35], outline=False)
        tip = pts[-1]
        fl = k.tube(f'{name}.lashflick', [tip, tip + Vector((side * 0.28, -0.05, 0.2))], lw * 1.2, lash, taper=[1, 0.25], outline=False)
        for ob in (ln, fl):
            ob.parent = upper
            ob.matrix_parent_inverse.identity()
        H.eyes.append({'ob': eye, 'radii': eye_r.copy(), 'upper': upper, 'lower': lower,
                       'open': ev.get('open', 50), 'low_open': ev.get('low_open', 76)})


    return H


def make_brows(k, H, name, bv, surf, face):
    """Brows that lift, frown and tilt. Fills H.brows."""
    brow_mat = k.mat(f'{name}.brow', bv['color'], 'matte')
    for pts in bv['pts']:
        b = k.tube(f'{name}.brow', [surf(X, Y, 0.006)[0] for X, Y in pts], bv.get('r', 0.0085), brow_mat, taper=bv.get('taper', [0.7, 1, 0.6]), outline=False)
        origin_to_center(b)
        face(b)
        H.brows.append({'ob': b, 'rest': b.location.copy()})


    return H


def make_mouth(k, H, name, head, head_c, surf, U, mv, face, inside_default='#4A1626'):
    """A real mouth: an animated cutter carves an opening (dark inside) into the head; teeth and tongue inside.
    Sets H.cutter, H.teeth, H.tongue. `surf(X, Y, lift)` gives a point and normal on the face."""
    from mathutils import Matrix
    mcx, mcy, mw = mv['c'][0], mv['c'][1], mv['w']

    NR = 9  # points along each lip

    shapes = dict(MOUTHS)
    shapes.update(mv.get('shapes', {}))  # a character's own versions (e.g. Kristoffer's lopsided smile)

    def rim(shape):
        wf, opn, up, corner, xoff, rnd, *rest = shapes[shape]
        tilt = rest[0] if rest else 0.0  # + lowers the right corner, - lifts it (design units)
        hw = mw / 2 * wf
        pts = []
        if rnd:
            cy = mcy + opn * 0.35
            for i in range(NR):
                t = math.pi * (1 - i / (NR - 1))
                pts.append((mcx + xoff + hw * math.cos(t), cy - opn / 2 * math.sin(t)))
            for i in range(NR):
                t = -math.pi * (i / (NR - 1))
                pts.append((mcx + xoff + hw * math.cos(t) * (1 - 0.001 * i), cy - opn / 2 * math.sin(t)))
        else:
            yc = mcy - corner
            for i in range(NR):
                u = -1 + 2 * i / (NR - 1)
                pts.append((mcx + xoff + hw * u, yc + (mcy + up - yc) * (1 - u * u)))
            for i in range(NR):
                u = 1 - 2 * i / (NR - 1)
                pts.append((mcx + xoff + hw * u * 0.96, yc + (mcy + opn - yc) * (1 - u * u) + 1.6))  # corners kept apart: a robust cut
        if tilt:
            pts = [(X, Y + tilt * (X - mcx - xoff) / max(hw, 1e-6)) for X, Y in pts]
        return pts

    _, n0 = surf(mcx, mcy, 0.0)  # one depth direction for the whole cutter: it never folds over itself

    def cutter_verts(shape):
        vs = []
        for X, Y in rim(shape):
            p, _ = surf(X, Y, 0.0)
            vs.append(p + n0 * 0.03)
            vs.append(p - n0 * 0.035)
        return vs

    base = cutter_verts('rest')
    nr = 2 * NR
    faces = []
    for i in range(nr):
        a, b = 2 * i, 2 * ((i + 1) % nr)
        faces.append((a, b, b + 1, a + 1))
    faces.append(tuple(2 * i for i in range(nr))[::-1])
    faces.append(tuple(2 * i + 1 for i in range(nr)))
    me = bpy.data.meshes.new(f'{name}.mouthcut')
    me.from_pydata([tuple(v) for v in base], [], faces)
    me.update()
    # a clean closed solid with outward faces, so the cut is exact
    bmc = bmesh.new()
    bmc.from_mesh(me)
    bmesh.ops.recalc_face_normals(bmc, faces=bmc.faces)
    bmc.to_mesh(me)
    bmc.free()
    cut = bpy.data.objects.new(f'{name}.mouthcut', me)
    bpy.context.collection.objects.link(cut)
    cut.shape_key_add(name='Basis')
    for shape in MOUTHS:
        if shape == 'rest':
            continue
        kb = cut.shape_key_add(name=shape)
        for i, v in enumerate(cutter_verts(shape)):
            kb.data[i].co = v
    cut.hide_render = True
    cut.display_type = 'WIRE'
    # the cutter is in world space around the head: re-centre on the head
    T = Matrix.Translation(-head_c)
    me.transform(T)
    for kb in cut.data.shape_keys.key_blocks:
        for d in kb.data:
            d.co = T @ d.co
    cut.location = head_c
    parent_keep(cut, head)
    # the walls of the hollow the cutter leaves get the dark inside-of-the-mouth colour
    inside = k.mat(f'{name}.mouthin', mv.get('inside', inside_default), 'matte')
    cut.data.materials.append(inside)
    bo = head.modifiers.new('mouth', 'BOOLEAN')
    bo.operation = 'DIFFERENCE'
    bo.object = cut
    bo.solver = 'EXACT'
    bo.material_mode = 'TRANSFER'
    for m in [m for m in head.modifiers if m.type == 'SOLIDIFY']:
        bpy.context.view_layer.objects.active = head
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=len(head.modifiers) - 1)
    H.cutter = cut
    # check every mouth shape cuts cleanly; if one doesn't, use the faster, more forgiving solver
    keys = cut.data.shape_keys.key_blocks
    for kb in keys[1:]:
        for other in keys[1:]:
            other.value = 1.0 if other == kb else 0.0
        bpy.context.view_layer.update()
        if len(head.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices) == 0:
            print(f'[{name}] mouth shape {kb.name!r} did not cut cleanly: using the FLOAT solver')
            bo.solver = 'FLOAT'
            break
    for kb in keys[1:]:
        kb.value = 0.0
    # Inside the mouth, shaped per mouth shape so nothing ever pokes out past the lips:
    # - upper teeth: a curved band hanging from the upper lip, following it (one shape key per mouth shape)
    # - tongue: a soft mound resting at the bottom of the opening, sized to it (placed per mouth shape)
    to_local = Matrix.Translation(-head_c)

    def teeth_verts(shape):
        wf, opn, up, corner, xoff, rnd, *_ = shapes[shape]
        upper = rim(shape)[:NR][1:-1]  # the upper lip, without its corners
        th = min(7.0, opn * 0.3)  # tooth height (design units): never more than a third of the opening
        vs = []
        for i, (X, Y) in enumerate(upper):
            u = -1 + 2 * i / max(1, len(upper) - 1)
            h = th * (1 - 0.55 * u ** 4)  # shorter toward the corners: soft, rounded ends
            a = surf(X, Y + 0.6, 0.0)[0] - n0 * 0.006
            b = surf(X, Y + 0.6 + h, 0.0)[0] - n0 * 0.006
            vs += [to_local @ a, to_local @ b]
        return vs

    tv = teeth_verts('smile')
    nseg = len(tv) // 2
    tfaces = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(nseg - 1)]
    tme = bpy.data.meshes.new(f'{name}.teeth')
    tme.from_pydata([tuple(v) for v in tv], [], tfaces)
    tme.update()
    teeth = bpy.data.objects.new(f'{name}.teeth', tme)
    bpy.context.collection.objects.link(teeth)
    teeth.location = head_c
    k._finish(teeth, k.mat(f'{name}.teeth', '#FFFFFF', 'matte'), outline=False)
    tsol = teeth.modifiers.new('thick', 'SOLIDIFY')
    tsol.thickness = 0.004
    teeth.shape_key_add(name='Basis')
    for shape in MOUTHS:
        kb = teeth.shape_key_add(name=shape)
        for i, v in enumerate(teeth_verts(shape)):
            kb.data[i].co = v
    H.teeth = face(teeth)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=head_c)
    tongue = bpy.context.object
    tongue.name = f'{name}.tongue'
    tongue.rotation_mode = 'QUATERNION'
    tongue.rotation_quaternion = facing(n0)
    k._finish(tongue, k.mat(f'{name}.tongue', mv.get('tongue', '#FF8FA3'), 'matte'), outline=False)
    H.tongue = face(tongue)
    H.tongue_at = {}
    for shape in MOUTHS:
        wf, opn, up, corner, xoff, rnd, *_ = shapes[shape]
        hw = mw / 2 * wf
        low = (mcy + opn * 0.35 + opn / 2) if rnd else (mcy + opn)  # the lower lip's middle
        p, _ = surf(mcx + xoff, low - min(opn * 0.28, 6.0), 0.0)
        H.tongue_at[shape] = (tongue.location.copy() + (p - n0 * 0.028) - head_c,  # set back in the mouth
                              Vector((hw * U * 0.55, min(opn * 0.3, 7.0) * U * 0.65, 0.014)))

    return H


class Ctx:
    """What the character-specific callbacks get to work with."""


class Human:
    """A built human character: its rig and its face controls."""

    def __init__(self, name):
        self.name = name
        self.eyes = []
        self.brows = []
        self.parts = []

    # ------------------------------------------------------------------ face
    def look_at(self, target, offset=(0.0, 0.0)):
        bpy.context.view_layer.update()
        for e in self.eyes:
            loc = e['ob'].matrix_world.inverted() @ Vector(target)
            u = loc.normalized()
            g = Vector((u.x + offset[0], u.z + offset[1]))
            if g.length > 0.5:
                g *= 0.5 / g.length
            nt = e['ob'].active_material.node_tree
            nt.nodes['lookX'].inputs[1].default_value = g.x
            nt.nodes['lookZ'].inputs[1].default_value = g.y
        self._target = Vector(target)

    def lids(self, upper, lower=0.0):
        """upper: 0 open .. 1 shut; lower: 0 rest .. 1 raised (a happy squint)."""
        for e in self.eyes:
            # the upper lid's edge sits at `open` degrees above the eye's middle and closes to 12 degrees below it
            up = -e['open'] + upper * (e['open'] + 36)  # fully shut, the lid meets the lower lid
            lo = e['low_open'] - lower * (e['low_open'] + 2)
            e['upper'].rotation_axis_angle = (math.radians(up), 1, 0, 0)
            e['lower'].rotation_axis_angle = (math.radians(lo), 1, 0, 0)

    def mouth(self, shape, teeth=True):
        for ob in (self.cutter, self.teeth):
            for kb in ob.data.shape_keys.key_blocks[1:]:
                kb.value = 1.0 if kb.name == shape else 0.0
        self.teeth.hide_render = not (teeth and shape in SHOW_TEETH)
        self.tongue.hide_render = shape not in SHOW_TONGUE
        loc, size = self.tongue_at[shape]
        self.tongue.location = loc
        self.tongue.scale = (size.x, size.z, size.y)  # (across, depth, height) in the tongue's own axes

    def expression(self, name, mouth=None):
        ex = EXPRESSIONS[name]
        self.lids(ex['lid'], ex['lower'])
        dy, rot = ex['brow']
        for i, b in enumerate(self.brows):
            side = -1 if i == 0 else 1  # 0 = screen-left brow
            ddy, drot = dy, rot * (1 if side < 0 else -1)
            if 'asym' in ex and side > 0:
                ddy, drot = ddy + ex['asym'][0], drot + ex['asym'][1]
            b['ob'].location = b['rest'] + Vector((0, 0, -ddy * self.U))
            b['ob'].rotation_mode = 'AXIS_ANGLE'
            b['ob'].rotation_axis_angle = (math.radians(-drot), 0, -1, 0)
        for e in self.eyes:
            s = ex['scale']
            e['ob'].scale = e['radii'] * s
        self.mouth(mouth or ex['mouth'])
        if getattr(self, '_target', None) is not None:
            self.look_at(self._target, ex['look'])


def build_human(k, spec, at=(0, 0, 0), look_at=None):
    """Build a human from `spec` (see elsa3d.SPEC) at `at`. Returns a Human with .rig, face controls."""
    U = spec['U']
    D = Design(U, at)
    o = D.o
    name = spec['name']
    H = Human(name)
    H.U = U
    H.hang = spec['arm'].get('hang', 12)  # how far the arms rest out from the body (degrees)
    hx, hy, hrx, hry, hrz = spec['head']
    head_c = D.p(hx, hy)
    head_r = Vector((hrx * U, hry * U, hrz * U))

    # ------------------------------------------------------------------ skeleton
    rig = Rig(name, o)
    H.rig = rig
    j = spec['joints']
    rig.add('root', o, o + Vector((0, 0, 0.06)))
    rig.add('hips', D.p(200, j['hips']), D.p(200, j['chest']), 'root')
    rig.add('chest', D.p(200, j['chest']), D.p(200, j['neck']), 'hips')
    rig.add('neck', D.p(200, j['neck']), D.p(200, j['neck_top']), 'chest')
    rig.add('head', D.p(200, j['neck_top']), head_c + Vector((0, 0, head_r.z)), 'neck')
    arms = {}
    for side, s in (('l', -1), ('r', 1)):
        S = D.p(200 + s * spec['arm']['x'], spec['arm']['y'])
        hang = math.radians(spec['arm'].get('hang', 12))
        d = Vector((s * math.sin(hang), 0, -math.cos(hang)))
        E = S + d * spec['arm']['upper'] * U
        W = E + d * spec['arm']['lower'] * U
        arms[side] = (S, E, W, d)
        rig.add(f'upper_arm.{side}', S, E, 'chest')
        rig.add(f'forearm.{side}', E, W, f'upper_arm.{side}')
        rig.add(f'hand.{side}', W, W + d * 0.055, f'forearm.{side}')
        for f in ('thumb', 'f1', 'f2', 'f3'):
            rig.add(f'{f}.{side}', W + d * 0.05, W + d * 0.085, f'hand.{side}')
        Hp = D.p(200 + s * spec['legs']['x'], j['hips'])
        K = D.p(200 + s * spec['legs']['x'], spec['legs']['knee'])
        A = D.p(200 + s * spec['legs']['x'], spec['legs']['ankle'])
        rig.add(f'thigh.{side}', Hp, K, 'hips')
        rig.add(f'shin.{side}', K, A, f'thigh.{side}')
        rig.add(f'foot.{side}', A, A + Vector((0, -0.08, 0)), f'shin.{side}')
    for bname, h, t, parent in spec.get('bones', lambda D: [])(D):
        rig.add(bname, h, t, parent)
    rig.build()

    # ------------------------------------------------------------------ head (shaped, not an egg)
    fs = dict(cheek=0.022, chin=0.016, forehead=0.010, jaw=0.16, flat=0.08)
    fs.update(spec.get('face_shape', {}))
    skin = k.skin(f'{name}.skin', spec['skin'], kind='skin',
                  blush=[(Vector((D.x(X), -head_r.y * 0.78, D.z(Y) - (head_c.z - o.z))), spec.get('blush_r', 0.055)) for X, Y in spec['blush']])
    segs = (12, 8) if k.style == 'paper' else (96, 64)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs[0], ring_count=segs[1], radius=1, location=head_c)
    head = bpy.context.object
    head.name = f'{name}.head'

    def bump(d, cx, cz, w):
        return math.exp(-((d.x - cx) ** 2 + (d.z - cz) ** 2) / w)

    for v in head.data.vertices:
        d = v.co.normalized()
        front = max(0.0, -d.y)
        low = max(0.0, -d.z)
        p = Vector((d.x * head_r.x, d.y * head_r.y, d.z * head_r.z))
        p.x *= 1 - fs['jaw'] * low ** 1.4
        p.y *= 1 - fs['flat'] * front ** 2
        out = fs['cheek'] * front * (bump(d, -0.5, -0.32, 0.05) + bump(d, 0.5, -0.32, 0.05))
        out += fs['chin'] * front * bump(d, 0.0, -0.72, 0.03)
        out += fs['forehead'] * front * bump(d, 0.0, 0.42, 0.12)
        out -= 0.012 * (bump(d, -0.9, 0.25, 0.04) + bump(d, 0.9, 0.25, 0.04))
        out -= 0.02 * front * bump(d, 0.0, -0.95, 0.02)
        v.co = p + d * out
    for poly in head.data.polygons:
        poly.use_smooth = k.style != 'paper'
    k._finish(head, skin)
    bvh = world_bvh(head)
    bpy.context.view_layer.update()
    rig.attach(head, 'head')
    H.head = head

    def on_head(X, Y, lift=0.0):
        return on_ellipsoid(head_c, head_r, (o.x + D.x(X), o.z + D.z(Y)), lift)

    def surf(X, Y, lift=0.0):
        origin = Vector((o.x + D.x(X), head_c.y - 1.0, o.z + D.z(Y)))
        hit, nrm, _, _ = bvh.ray_cast(origin, Vector((0, 1, 0)))
        if hit is None:
            return on_head(X, Y, lift)
        return hit + nrm * lift, nrm

    def face(ob):
        parent_keep(ob, head)
        H.parts.append(ob)
        return ob

    ctx = Ctx()
    ctx.k, ctx.D, ctx.o, ctx.U, ctx.rig, ctx.head = k, D, o, U, rig, head
    ctx.head_c, ctx.head_r, ctx.surf, ctx.face, ctx.skin, ctx.spec = head_c, head_r, surf, face, skin, spec

    def head_dir(az, el, out, hr=None):
        hr = hr or head_r + Vector((0.016, 0.016, 0.02))
        a, e = math.radians(az), math.radians(el)
        dv = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
        return head_c + Vector((hr.x * dv.x, hr.y * dv.y, hr.z * dv.z)) + dv * out
    ctx.head_dir = head_dir

    # ------------------------------------------------------------------ neck, ears, nose
    nk = k.lathe(f'{name}.neck', D.p(200, j['neck'] + 4), Vector((0, 0, (j['neck'] - j['neck_top'] + 10) * U)),
                 [(0, spec.get('neck_r', 0.05)), (1, spec.get('neck_r', 0.05) * 0.92)], skin, outline=False)
    rig.attach(nk, 'neck')
    for sgn in (-1, 1):
        ear = k.ellipsoid(f'{name}.ear', head_c + Vector((sgn * head_r.x * 0.9, 0.01, spec.get('ear_z', -0.04))),
                          (0.024, 0.017, 0.036), skin, outline=False)
        face(ear)
    nx, ny = spec['nose']
    p, n = surf(nx, ny, -0.004)
    face(k.ellipsoid(f'{name}.nose', p, (0.024, 0.02, 0.02), skin, rot=facing(n), outline=False))
    face(k.ellipsoid(f'{name}.nosetip', p + n * 0.004 + Vector((0, 0, -0.006)), (0.02, 0.016, 0.014), skin, rot=facing(n), outline=False))
    for i, (X, Y) in enumerate(spec.get('freckles', [])):
        p, n = surf(X, Y, -0.0006)
        face(k.ellipsoid(f'{name}.freckle', p, (0.0045, 0.0012, 0.0045), k.mat(f'{name}.freckle', spec['freckle'], 'matte'), rot=facing(n), outline=False))

    make_eyes(k, H, name, spec['eyes'], surf, U, face, skin)
    make_brows(k, H, name, spec['brows'], surf, face)

    make_mouth(k, H, name, head, head_c, surf, U, spec['mouth'], face)

    # ------------------------------------------------------------------ hair and clothes (character's own)
    spec['hair'](ctx)
    spec['clothes'](ctx)

    # ------------------------------------------------------------------ arms, hands, legs, feet
    sleeve = k.mat(f'{name}.sleeve', spec['arm']['sleeve'], 'fabric')
    hand_mat = k.mat(f'{name}.glove', spec['arm']['hand'], 'fabric') if spec['arm'].get('glove') else skin
    ar = spec['arm']['r'] * U
    for side, (S, E, W, d) in arms.items():
        rig.attach(k.ellipsoid(f'{name}.shoulder', S, (ar * 1.15, ar * 1.15, ar * 1.15), sleeve, outline=False), f'upper_arm.{side}')
        rig.attach(k.tube(f'{name}.upperarm', [S, E], ar, sleeve, taper=[1.08, 0.98]), f'upper_arm.{side}')
        rig.attach(k.ellipsoid(f'{name}.elbow', E, (ar, ar, ar), sleeve, outline=False), f'forearm.{side}')
        rig.attach(k.tube(f'{name}.forearm', [E, W], ar * 0.96, sleeve, taper=[1, 0.9]), f'forearm.{side}')
        if spec['arm'].get('cuff'):
            rig.attach(k.lathe(f'{name}.cuff', W - d * 0.018, d * 0.022, [(0, ar * 1.15), (1, ar * 1.15)], k.mat(f'{name}.cuff', spec['arm']['cuff'], 'fabric'), outline=False), f'forearm.{side}')
        # the hand: a rounded palm, a thumb and four fingers with knuckles (the little finger
        # rides on the ring finger's bone), relaxed and gently curled
        s = -1 if side == 'l' else 1
        across = Vector((0, -1, 0))  # the back of the hand faces outward/forward at rest
        palm_q = d.to_track_quat('Z', 'Y')
        hs = spec['arm'].get('hand_size', 1.0)
        pc = W + d * 0.028 * hs
        rig.attach(k.ellipsoid(f'{name}.palm', pc, (0.022 * hs, 0.028 * hs, 0.03 * hs), hand_mat, rot=palm_q), f'hand.{side}')
        out_dir = Vector((s, 0, 0))  # the back of the hand (the palm faces the body at rest)
        for i, (f, ln, w) in enumerate((('f1', 0.034, 0.0072), ('f2', 0.037, 0.0074), ('f3', 0.034, 0.0070), ('f3', 0.027, 0.0062))):
            off = across * ((1.5 - i) * 0.0125 * hs)  # the index finger in front, next to the thumb
            b0 = pc + d * 0.024 * hs + off
            curl = (d * 0.55 - out_dir * 0.35).normalized()  # bends a little toward the palm
            mid = b0 + d * ln * 0.55 * hs
            tip = mid + curl * ln * 0.5 * hs
            finger = k.tube(f'{name}.finger', [b0, mid, tip], w * hs, hand_mat, taper=[1.05, 1.0, 0.85])
            rig.attach(finger, f'{f}.{side}')
            rig.attach(k.ellipsoid(f'{name}.knuckle', b0 + out_dir * 0.003, (w * 1.15 * hs,) * 3, hand_mat, outline=False), f'{f}.{side}')
        tb = pc + across * (0.024 * hs) - out_dir * 0.012 * hs + d * 0.006 * hs
        tdir = (d * 0.55 + across * 0.55 - out_dir * 0.6).normalized()
        rig.attach(k.tube(f'{name}.thumb', [tb, tb + tdir * 0.016 * hs, tb + tdir * 0.03 * hs + d * 0.006 * hs], 0.0082 * hs, hand_mat, taper=[1.15, 1.0, 0.85]), f'thumb.{side}')
    lg = spec['legs']
    foot_mat = k.mat(f'{name}.foot', lg['shoe'], 'gloss' if lg.get('shiny', True) else 'matte')
    for side, s in (('l', -1), ('r', 1)):
        Hp = D.p(200 + s * lg['x'], j['hips'])
        K = D.p(200 + s * lg['x'], lg['knee'])
        A = D.p(200 + s * lg['x'], lg['ankle'])
        if lg.get('visible'):
            lm = k.mat(f'{name}.legs', lg['color'], 'fabric')
            lr = lg['r'] * U
            rig.attach(k.tube(f'{name}.thigh', [Hp, K], lr, lm), f'thigh.{side}')
            rig.attach(k.ellipsoid(f'{name}.knee', K, (lr, lr, lr), lm, outline=False), f'shin.{side}')
            rig.attach(k.tube(f'{name}.shin', [K, A], lr * 0.92, lm), f'shin.{side}')
        fs_ = lg.get('foot', (0.06, 0.085, 0.04))
        shoe = k.ellipsoid(f'{name}.shoe', A + Vector((0, -0.03, -A.z + o.z + fs_[2] * 0.85)), fs_, foot_mat)
        rig.attach(shoe, f'foot.{side}')
        if lg.get('boot_top'):
            rig.attach(k.lathe(f'{name}.boot', A + Vector((0, -0.005, -0.01)), Vector((0, 0, lg['boot_top'])), [(0, fs_[0] * 0.75), (1, fs_[0] * 0.78)], foot_mat, outline=False), f'shin.{side}')

    H.ctx = ctx
    H.rig.pose({})
    H.mouth('rest')
    if look_at is not None:
        H.look_at(look_at)
    return H


def arm_pose(side, raise_side=0.0, forward=0.0, elbow=0.0, twist=0.0):
    """A readable arm pose in degrees: lift sideways, swing forward, bend the elbow."""
    s = -1 if side == 'l' else 1
    return {
        f'upper_arm.{side}': (-forward, -s * raise_side, twist),
        f'forearm.{side}': (-elbow, 0, 0),
    }


def hand_pose(side, curl=0.0, point=False, thumb=0.0):
    """Fingers: curl 0 (open) .. 1 (fist); point = index straight, others curled."""
    s = -1 if side == 'l' else 1
    out = {}
    for i, f in enumerate(('f1', 'f2', 'f3')):
        c = curl if not (point and i == 0) else 0.0
        out[f'{f}.{side}'] = (-80 * c, 0, 0)
    out[f'thumb.{side}'] = (-30 * thumb, 0, -s * 40 * thumb)
    return out


# whole-body poses for sheets and tests (degrees, armature axes; see rig.Rig.pose)
POSES = {
    'stand': {},
    'wave': {**arm_pose('r', raise_side=105, forward=25, elbow=55), **arm_pose('l', raise_side=8, elbow=8), 'head': (0, 6, 0)},
    'point': {**arm_pose('r', raise_side=20, forward=80, elbow=5), **hand_pose('r', curl=1, point=True, thumb=1), **arm_pose('l', raise_side=8, elbow=8)},
    'armsUp': {**arm_pose('r', raise_side=125, forward=20, elbow=10), **arm_pose('l', raise_side=125, forward=20, elbow=10), 'chest': (-6, 0, 0)},
    'magic': {**arm_pose('r', raise_side=55, forward=30, elbow=35), **arm_pose('l', raise_side=55, forward=30, elbow=35), 'chest': (-4, 0, 0)},
    'think': {**arm_pose('r', raise_side=0, forward=50, elbow=90, twist=-30), **hand_pose('r', curl=0.6, point=True), **arm_pose('l', raise_side=6, forward=35, elbow=70), 'head': (0, -8, 0)},
}
