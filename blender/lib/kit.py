"""Small building kit for the 3D version: shapes, materials in four looks, lights, camera.

Every model is built from code (no hand modelling), so a look can be changed for the whole
show in one place. Units are metres; the camera looks along +Y, so a character's front is -Y.

Looks ("styles"):
  clay  - stop-motion clay/felt: matte, soft, tiny surface dents, shallow depth of field
  film  - smooth animated-film CG: subsurface snow, glossy coal, rim light
  toon  - storybook 3D: flat colour bands and navy outlines, like the 2D show
  paper - low-poly papercraft: faceted shapes, paper fibres, crisp light
"""
import math

import bpy
from mathutils import Vector

STYLES = ('clay', 'film', 'toon', 'paper', 'filmsoft', 'filmpaint')
# mixes build on the film materials:
#   filmsoft  - film materials with clay's soft light and a gentle background blur
#   filmpaint - film characters in a painterly world (brush-stroke colour in the snow, trees and sky)
MIXES = {'filmsoft': 'film', 'filmpaint': 'film'}
NAVY = (0.169, 0.176, 0.361)  # the show's outline colour, #2B2D5C


# ---------------------------------------------------------------------- fast primitives
# The same shapes as bpy.ops.mesh.primitive_*_add, built straight into mesh data. An operator
# makes Blender refresh the whole scene each time, which grows slow with thousands of pieces
# (a quarter of a second each by the end of an episode's setup); these take a millisecond.

def _prim(name, location, make):
    import bmesh
    bm = bmesh.new()
    bm.loops.layers.uv.new('UVMap')
    make(bm)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = location
    bpy.context.collection.objects.link(ob)
    return ob


def uv_sphere(name, segments=32, ring_count=16, radius=1.0, location=(0, 0, 0)):
    import bmesh
    return _prim(name, location, lambda bm: bmesh.ops.create_uvsphere(
        bm, u_segments=segments, v_segments=ring_count, radius=radius, calc_uvs=True))


def ico_sphere(name, subdivisions=2, radius=1.0, location=(0, 0, 0)):
    import bmesh
    return _prim(name, location, lambda bm: bmesh.ops.create_icosphere(
        bm, subdivisions=subdivisions, radius=radius, calc_uvs=True))


def cone(name, vertices=32, radius1=1.0, radius2=0.0, depth=2.0, location=(0, 0, 0)):
    import bmesh
    return _prim(name, location, lambda bm: bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=vertices, radius1=radius1, radius2=radius2, depth=depth, calc_uvs=True))


def cube(name, size=2.0, location=(0, 0, 0)):
    import bmesh
    return _prim(name, location, lambda bm: bmesh.ops.create_cube(bm, size=size, calc_uvs=True))


def apply_scale(ob):
    """Bake an object's scale into its mesh (like Apply > Scale)."""
    from mathutils import Matrix
    s = ob.scale
    ob.data.transform(Matrix.Diagonal((s[0], s[1], s[2], 1.0)))
    if s[0] * s[1] * s[2] < 0:
        ob.data.flip_normals()
    ob.scale = (1, 1, 1)
    return ob


def hex_rgb(h):
    """'#F28C38' -> linear RGB (Blender works in linear colour)."""
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


class Kit:
    def __init__(self, style):
        assert style in STYLES, style
        self.look = style  # the look's name
        self.style = MIXES.get(style, style)  # the material style it builds on
        self.env = False  # True while building a place (filmpaint paints the world, not the characters)
        self.mats = {}
        self.light_dir = Vector((-0.45, -0.6, 0.66)).normalized()  # for toon shading (towards the sun)

    # ------------------------------------------------------------------ scene
    def reset(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene
        s.render.engine = 'CYCLES'
        s.cycles.device = 'CPU'
        s.cycles.use_denoising = True
        s.render.film_transparent = False
        s.view_settings.view_transform = 'Standard' if self.style == 'toon' else 'AgX'
        if self.style != 'toon':
            s.view_settings.look = {'clay': 'AgX - Medium High Contrast', 'film': 'AgX - Punchy', 'paper': 'AgX - Base Contrast',
                                    'filmsoft': 'AgX - Medium High Contrast', 'filmpaint': 'AgX - Punchy'}[self.look]
            s.view_settings.exposure = 0.35  # AgX keeps white snow from blowing out, so it can be bright
        return s

    # ------------------------------------------------------------------ materials
    def mat(self, name, color, kind='matte', **o):
        """A material for this look. kind: snow, matte, gloss, wood, fabric, glow, ground, foliage."""
        painted = self.look == 'filmpaint' and self.env and kind != 'glow'
        key = (name, self.style, painted)
        if key in self.mats:
            return self.mats[key]
        m = bpy.data.materials.new(f'{name}.{self.style}')
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        rgb = hex_rgb(color) if isinstance(color, str) else color
        if kind == 'glow':
            em = nt.nodes.new('ShaderNodeEmission')
            em.inputs['Color'].default_value = (*rgb, 1)
            em.inputs['Strength'].default_value = o.get('strength', 3.0)
            nt.links.new(em.outputs[0], out.inputs['Surface'])
        elif self.style == 'toon':
            self._toon(nt, out, rgb, kind)
        elif painted:
            self._painted(nt, out, rgb, kind)
        else:
            self._pbr(nt, out, rgb, kind, o)
        self.mats[key] = m
        return m

    def _pbr(self, nt, out, rgb, kind, o):
        p = nt.nodes.new('ShaderNodeBsdfPrincipled')
        p.inputs['Base Color'].default_value = (*rgb, 1)
        st = self.style
        rough = {'clay': 0.62, 'film': 0.4, 'paper': 0.92}[st]
        if kind == 'gloss':
            rough = {'clay': 0.35, 'film': 0.12, 'paper': 0.7}[st]
            if st == 'film':
                p.inputs['Coat Weight'].default_value = 0.6
        p.inputs['Roughness'].default_value = rough
        if kind in ('snow', 'ground') and st != 'paper':
            p.inputs['Subsurface Weight'].default_value = 0.35 if st == 'film' else 0.15
            p.inputs['Subsurface Radius'].default_value = (0.4, 0.55, 0.8)
            p.inputs['Subsurface Scale'].default_value = 0.05
        if kind == 'skin' and st != 'paper':
            # matte, warm skin: a little light under the surface, a soft velvety sheen, no wet shine
            p.inputs['Subsurface Weight'].default_value = 0.12
            p.inputs['Subsurface Radius'].default_value = (1.0, 0.4, 0.25)
            p.inputs['Subsurface Scale'].default_value = 0.01
            p.inputs['Roughness'].default_value = 0.62
            p.inputs['Specular IOR Level'].default_value = 0.3
            p.inputs['Sheen Weight'].default_value = 0.3
            p.inputs['Sheen Roughness'].default_value = 0.6
        if kind == 'ice' and st != 'paper':
            p.inputs['Transmission Weight'].default_value = 0.55 if st == 'film' else 0.3
            p.inputs['Roughness'].default_value = 0.25
        if kind == 'fabric' or (st == 'clay' and kind in ('matte', 'snow')):
            p.inputs['Sheen Weight'].default_value = 0.4 if kind == 'fabric' else 0.15
        nt.links.new(p.outputs[0], out.inputs['Surface'])
        # surface detail
        tc = nt.nodes.new('ShaderNodeTexCoord')
        if st == 'clay':
            # fingerprint dents and a gentle colour wobble, like hand-shaped clay
            n = nt.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = o.get('dent_scale', 18.0)
            n.inputs['Detail'].default_value = 6
            nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
            b = nt.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = 0.45
            b.inputs['Distance'].default_value = 0.02
            nt.links.new(n.outputs['Fac'], b.inputs['Height'])
            nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
        elif st == 'paper':
            # paper fibres
            n = nt.nodes.new('ShaderNodeTexNoise')
            n.inputs['Scale'].default_value = 220.0
            n.inputs['Detail'].default_value = 3
            nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
            b = nt.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = 0.08
            nt.links.new(n.outputs['Fac'], b.inputs['Height'])
            nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
        elif st == 'film':
            if kind in ('snow', 'ground'):
                # glitter: tiny sparkles that catch the sun
                v = nt.nodes.new('ShaderNodeTexVoronoi')
                v.inputs['Scale'].default_value = 900.0 if kind == 'ground' else 300.0
                nt.links.new(tc.outputs['Object'], v.inputs['Vector'])
                ramp = nt.nodes.new('ShaderNodeValToRGB')
                ramp.color_ramp.elements[0].position = 0.0
                ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1)
                ramp.color_ramp.elements[1].position = 0.04
                ramp.color_ramp.elements[1].color = (0.5, 0.5, 0.5, 1)
                nt.links.new(v.outputs['Distance'], ramp.inputs['Fac'])
                nt.links.new(ramp.outputs['Color'], p.inputs['Roughness'])
            elif kind == 'wood':
                w = nt.nodes.new('ShaderNodeTexWave')
                w.inputs['Scale'].default_value = 30
                w.inputs['Distortion'].default_value = 6
                nt.links.new(tc.outputs['Object'], w.inputs['Vector'])
                mix = nt.nodes.new('ShaderNodeMix')
                mix.data_type = 'RGBA'
                mix.inputs['Factor'].default_value = 0.25
                mix.inputs['A'].default_value = (*rgb, 1)
                mix.inputs['B'].default_value = (rgb[0] * 0.55, rgb[1] * 0.5, rgb[2] * 0.45, 1)
                nt.links.new(w.outputs['Fac'], mix.inputs['Factor'])
                nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])

    def _painted(self, nt, out, rgb, kind):
        """Painterly world: colour laid on in soft brush strokes (warm lights, cool lilac-blue shades)."""
        p = nt.nodes.new('ShaderNodeBsdfPrincipled')
        p.inputs['Roughness'].default_value = 0.85
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (0.35, 1.6, 0.35) if kind == 'ground' else (2.5, 2.5, 7.0)
        mp.inputs['Rotation'].default_value = (0, 0, 0.5)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = 1.2
        nz.inputs['Detail'].default_value = 2
        nz.inputs['Distortion'].default_value = 4.5
        nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'EASE'
        el = ramp.color_ramp.elements
        if kind in ('ground', 'snow'):
            cool, mid, warm = (0.6, 0.7, 0.95), rgb, (1.0, 0.9, 0.78)
        else:
            cool = (rgb[0] * 0.55, rgb[1] * 0.7, min(1, rgb[2] * 1.4))
            mid, warm = rgb, (min(1, rgb[0] * 1.5), min(1, rgb[1] * 1.3), rgb[2] * 0.75)
        # broad dabs of colour: cool shade, the colour itself, a warm light
        el[0].position, el[0].color = 0.38, (*cool, 1)
        el[1].position, el[1].color = 0.62, (*warm, 1)
        m = el.new(0.44)
        m.color = (*mid, 1)
        m2 = el.new(0.56)
        m2.color = (*mid, 1)
        nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
        # canvas-like grain
        gr = nt.nodes.new('ShaderNodeTexNoise')
        gr.inputs['Scale'].default_value = 160
        nt.links.new(tc.outputs['Object'], gr.inputs['Vector'])
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = 0.12
        nt.links.new(gr.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
        nt.links.new(p.outputs[0], out.inputs['Surface'])

    def _toon(self, nt, out, rgb, kind):
        """Flat colour bands from a fixed sun direction (works in Cycles, no lights needed)."""
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        dot = nt.nodes.new('ShaderNodeVectorMath')
        dot.operation = 'DOT_PRODUCT'
        dot.inputs[1].default_value = self.light_dir
        nt.links.new(geo.outputs['Normal'], dot.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'CONSTANT'
        el = ramp.color_ramp.elements
        shade = (0.78, 0.84, 0.95) if kind in ('snow', 'ground', 'ice') else (0.9, 0.78, 0.8) if kind == 'skin' else (0.72, 0.72, 0.8)
        el[0].position = 0.0
        el[0].color = (shade[0], shade[1], shade[2], 1)
        el[1].position = 0.62 if kind == 'ground' else 0.32
        el[1].color = (1, 1, 1, 1)
        if kind in ('snow', 'ground'):
            hi = el.new(0.9)
            hi.color = (1.06, 1.06, 1.06, 1)
        rmap = nt.nodes.new('ShaderNodeMapRange')
        rmap.inputs['From Min'].default_value = -1
        nt.links.new(dot.outputs['Value'], rmap.inputs['Value'])
        nt.links.new(rmap.outputs['Result'], ramp.inputs['Fac'])
        mul = nt.nodes.new('ShaderNodeMix')
        mul.data_type = 'RGBA'
        mul.blend_type = 'MULTIPLY'
        mul.inputs['Factor'].default_value = 1
        mul.inputs['A'].default_value = (*rgb, 1)
        nt.links.new(ramp.outputs['Color'], mul.inputs['B'])
        em = nt.nodes.new('ShaderNodeEmission')
        nt.links.new(mul.outputs['Result'], em.inputs['Color'])
        nt.links.new(em.outputs[0], out.inputs['Surface'])

    def outline_mat(self):
        """Inverted-hull outline: navy where the shell's back shows around the silhouette."""
        key = ('outline', self.style)
        if key in self.mats:
            return self.mats[key]
        m = bpy.data.materials.new('outline')
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        geo = nt.nodes.new('ShaderNodeNewGeometry')
        em = nt.nodes.new('ShaderNodeEmission')
        em.inputs['Color'].default_value = (*NAVY, 1)
        tr = nt.nodes.new('ShaderNodeBsdfTransparent')
        mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(geo.outputs['Backfacing'], mix.inputs['Fac'])
        nt.links.new(em.outputs[0], mix.inputs[1])
        nt.links.new(tr.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs['Surface'])
        self.mats[key] = m
        return m

    # ------------------------------------------------------------------ shapes
    def _finish(self, ob, mat, outline=True, smooth=True):
        ob.data.materials.append(mat)
        if self.style == 'paper':
            smooth = False
        if ob.type == 'MESH':
            for poly in ob.data.polygons:
                poly.use_smooth = smooth
        if self.style == 'toon' and outline:
            ob.data.materials.append(self.outline_mat())
            sol = ob.modifiers.new('outline', 'SOLIDIFY')
            sol.thickness = self.outline_px
            sol.use_flip_normals = True
            sol.material_offset = 1
            sol.offset = 1
        return ob

    outline_px = 0.012  # outline shell thickness in metres (toon)

    def ellipsoid(self, name, loc, radii, mat, rot=None, outline=True, seg=None):
        segs, rings = (9, 6) if self.style == 'paper' else (48, 24)
        if seg:
            segs, rings = seg
        ob = uv_sphere(name, segs, rings, 1, loc)
        ob.scale = radii
        apply_scale(ob)
        if rot is not None:
            ob.rotation_mode = 'QUATERNION'
            ob.rotation_quaternion = rot
        return self._finish(ob, mat, outline)

    def cone(self, name, base, direction, length, r0, r1, mat, outline=True):
        d = Vector(direction).normalized()
        verts = 8 if self.style == 'paper' else 32
        ob = cone(name, verts, r0, r1, length, Vector(base) + d * length / 2)
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
        return self._finish(ob, mat, outline)

    def tube(self, name, points, radius, mat, taper=None, outline=True):
        """A rounded tube through points (sticks, twigs, brows)."""
        cu = bpy.data.curves.new(name, 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = radius
        cu.bevel_resolution = 2 if self.style == 'paper' else 6
        cu.use_fill_caps = True
        sp = cu.splines.new('POLY')
        sp.points.add(len(points) - 1)
        for i, p in enumerate(points):
            sp.points[i].co = (*p, 1)
            if taper:
                sp.points[i].radius = taper[i]
        tmp = bpy.data.objects.new(name, cu)  # not in the scene: only to turn the curve into a mesh
        me = bpy.data.meshes.new_from_object(tmp)
        me.name = name
        bpy.data.objects.remove(tmp)
        bpy.data.curves.remove(cu)
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        return self._finish(ob, mat, outline)

    def mesh_from(self, name, verts, faces, mat, outline=False, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], faces)
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        return self._finish(ob, mat, outline, smooth)

    # ------------------------------------------------------------------ world, lights, camera
    def sky(self, horizon='#EAF4FB', zenith='#9CCBEB', strength=1.0, painted=False):
        w = bpy.data.worlds.new('sky')
        bpy.context.scene.world = w
        nt = w.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputWorld')
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Generated'], sep.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (*hex_rgb(horizon), 1)
        ramp.color_ramp.elements[1].position = 0.3
        ramp.color_ramp.elements[1].color = (*hex_rgb(zenith), 1)
        nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
        if painted:
            # soft painted clouds and brush texture in the sky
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
            mixc.inputs['B'].default_value = (1.0, 0.97, 0.94, 1)
            nt.links.new(ramp.outputs['Color'], mixc.inputs['A'])
            amt = nt.nodes.new('ShaderNodeMath'); amt.operation = 'MULTIPLY'; amt.inputs[1].default_value = 0.75
            nt.links.new(cl.outputs['Result'], amt.inputs[0])
            nt.links.new(amt.outputs[0], mixc.inputs['Factor'])
            ramp_out = mixc.outputs['Result']
        else:
            ramp_out = ramp.outputs['Color']
        bg = nt.nodes.new('ShaderNodeBackground')
        bg.inputs['Strength'].default_value = strength
        nt.links.new(ramp_out, bg.inputs['Color'])
        nt.links.new(bg.outputs[0], out.inputs['Surface'])

    def sun(self, direction, strength=3.5, color='#FFF1DC', angle=8):
        d = Vector(direction).normalized()
        li = bpy.data.lights.new('sun', 'SUN')
        li.energy = strength
        li.color = hex_rgb(color)
        li.angle = math.radians(angle)
        ob = bpy.data.objects.new('sun', li)
        bpy.context.collection.objects.link(ob)
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = (-d).to_track_quat('-Z', 'Y')
        return ob

    def area(self, loc, target, power=200, size=2.0, color='#FFFFFF'):
        li = bpy.data.lights.new('area', 'AREA')
        li.energy = power
        li.size = size
        li.color = hex_rgb(color)
        ob = bpy.data.objects.new('area', li)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y')
        return ob

    def camera(self, loc, target, lens=45, fstop=None, focus=None):
        cam = bpy.data.cameras.new('cam')
        cam.lens = lens
        ob = bpy.data.objects.new('cam', cam)
        bpy.context.collection.objects.link(ob)
        ob.location = loc
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y')
        if fstop:
            cam.dof.use_dof = True
            cam.dof.aperture_fstop = fstop
            cam.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length
        bpy.context.scene.camera = ob
        return ob


# ---------------------------------------------------------------------- design-space helpers
class Design:
    """Maps a character's 2D design (400x600 frame, feet at y=`ground`) to metres in 3D."""

    def __init__(self, U, origin=(0, 0, 0), ground=565, cx=200):
        self.U, self.o, self.ground, self.cx = U, Vector(origin), ground, cx

    def x(self, X):
        return (X - self.cx) * self.U

    def z(self, Y):
        return (self.ground - Y) * self.U

    def p(self, X, Y, y=0.0):
        return self.o + Vector((self.x(X), y, self.z(Y)))


def on_ellipsoid(center, radii, point_xz, lift=0.0):
    """Front-surface point of an ellipsoid at (x, z) (world), and its normal."""
    c = Vector(center)
    rx, ry, rz = radii
    x, z = point_xz[0] - c.x, point_xz[1] - c.z
    t = max(0.0, 1 - (x / rx) ** 2 - (z / rz) ** 2)
    y = -ry * math.sqrt(t)
    n = Vector((x / rx ** 2, y / ry ** 2, z / rz ** 2)).normalized()
    return c + Vector((x, y, z)) + n * lift, n


def _kit_extras():
    import random as _random

    def lathe(self, name, base, direction, profile, mat, seg=None, bend=(0.0, 0.0), ring=None, outline=True, cap=True):
        """A turned shape along `direction` from `base`: profile = [(t 0..1, radius)], t*length along the axis.
        `ring(t, angle) -> radius factor` adds grooves/folds; `bend` curves the axis sideways (x, y in the local frame)."""
        d = Vector(direction)
        length = d.length
        q = d.normalized().to_track_quat('Z', 'Y')
        seg = seg or (8 if self.style == 'paper' else 40)
        verts, faces = [], []
        for i, (t, r) in enumerate(profile):
            off = Vector((bend[0] * t * t, bend[1] * t * t, t * length))
            for j in range(seg):
                a = 2 * math.pi * j / seg
                rr = r * (ring(t, a) if ring else 1.0)
                verts.append(tuple(Vector(base) + q @ (off + Vector((math.cos(a) * rr, math.sin(a) * rr, 0)))))
        n = len(profile)
        for i in range(n - 1):
            for j in range(seg):
                a, b = i * seg + j, i * seg + (j + 1) % seg
                faces.append((a, b, b + seg, a + seg))
        if cap:
            verts.append(tuple(Vector(base) + q @ Vector((0, 0, profile[0][0] * length))))
            c0 = len(verts) - 1
            faces += [(c0, (j + 1) % seg, j) for j in range(seg)]
            off = Vector((bend[0] * profile[-1][0] ** 2, bend[1] * profile[-1][0] ** 2, profile[-1][0] * length))
            verts.append(tuple(Vector(base) + q @ off))
            c1 = len(verts) - 1
            faces += [(c1, (n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg) for j in range(seg)]
        return self.mesh_from(name, verts, faces, mat, outline=outline)

    def lump(self, name, loc, radii, mat, seed=0, rough=0.18, rot=None, outline=False, subdiv=None):
        """An irregular lump (a piece of coal, a clump of snow): a jittered icosphere."""
        sub = subdiv or (1 if self.style == 'paper' else 3)
        ob = ico_sphere(name, sub, 1, loc)
        rnd = _random.Random(seed)
        bumps = [(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized(), rnd.uniform(0.5, 1.0)) for _ in range(7)]
        for v in ob.data.vertices:
            p = v.co.normalized()
            k = sum(w * max(0.0, p.dot(b)) ** 3 for b, w in bumps) / 3
            v.co = p * (1 + rough * (k - 0.25) + rough * 0.25 * rnd.uniform(-0.3, 0.3))
        ob.scale = radii
        apply_scale(ob)
        if rot is not None:
            ob.rotation_mode = 'QUATERNION'
            ob.rotation_quaternion = rot
        return self._finish(ob, mat, outline, smooth=True)

    def snowy(self, ob, strength=0.006, scale=0.06, seed=0):
        """Packed-snow surface: gentle lumps displaced into the mesh (not just shading)."""
        if self.style in ('toon', 'paper'):
            return ob
        tex = bpy.data.textures.new(f'snowlumps{seed}', 'CLOUDS')
        tex.noise_scale = scale
        tex.noise_depth = 2
        sub = ob.modifiers.new('sub', 'SUBSURF')
        sub.levels = sub.render_levels = 1
        dm = ob.modifiers.new('lumps', 'DISPLACE')
        dm.texture = tex
        dm.texture_coords = 'GLOBAL'
        dm.strength = strength
        dm.mid_level = 0.5
        # keep outline (solidify) last
        for m in [m for m in ob.modifiers if m.type == 'SOLIDIFY']:
            ob.modifiers.move(ob.modifiers.find(m.name), len(ob.modifiers) - 1)
        return ob

    def eye(self, name, loc, radii, rot, iris, look=(0.0, 0.0), pupil='#1F2A55', iris_size=0.62, pupil_size=0.3):
        """A real eyeball: a glossy ellipsoid whose iris and pupil are part of its surface, facing `rot`'s -Y."""
        key = ('eye', name, self.style, iris)
        m = bpy.data.materials.new(f'{name}.eye')
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Object'], sep.inputs[0])
        # distance from the gaze axis (object -Y), shifted by `look`
        mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'SUBTRACT'; mx.inputs[1].default_value = look[0]
        mz = nt.nodes.new('ShaderNodeMath'); mz.operation = 'SUBTRACT'; mz.inputs[1].default_value = look[1]
        mx.name, mz.name = 'lookX', 'lookZ'  # the gaze: set later to make the eye look somewhere
        nt.links.new(sep.outputs['X'], mx.inputs[0])
        nt.links.new(sep.outputs['Z'], mz.inputs[0])
        comb = nt.nodes.new('ShaderNodeCombineXYZ')
        nt.links.new(mx.outputs[0], comb.inputs['X'])
        nt.links.new(mz.outputs[0], comb.inputs['Y'])
        ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
        nt.links.new(comb.outputs[0], ln.inputs[0])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.interpolation = 'EASE'
        el = ramp.color_ramp.elements
        dark = hex_rgb(pupil)
        ir = hex_rgb(iris)
        el[0].position, el[0].color = pupil_size - 0.02, (*dark, 1)
        el[1].position, el[1].color = pupil_size + 0.02, (min(1, ir[0] * 1.6), min(1, ir[1] * 1.3), min(1, ir[2] * 1.1), 1)
        e2 = el.new(iris_size - 0.06); e2.color = (*ir, 1)
        e3 = el.new(iris_size - 0.02); e3.color = (ir[0] * 0.45, ir[1] * 0.45, ir[2] * 0.55, 1)
        e4 = el.new(iris_size + 0.01); e4.color = (1, 1, 1, 1)
        nt.links.new(ln.outputs['Value'], ramp.inputs['Fac'])
        # only on the front half
        front = nt.nodes.new('ShaderNodeMath'); front.operation = 'GREATER_THAN'; front.inputs[1].default_value = 0.0
        nt.links.new(sep.outputs['Y'], front.inputs[0])
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        mix.inputs['B'].default_value = (1, 1, 1, 1)
        nt.links.new(front.outputs[0], mix.inputs['Factor'])
        nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
        if self.style == 'toon':
            em = nt.nodes.new('ShaderNodeEmission')
            nt.links.new(mix.outputs['Result'], em.inputs['Color'])
            nt.links.new(em.outputs[0], out.inputs['Surface'])
        else:
            p = nt.nodes.new('ShaderNodeBsdfPrincipled')
            p.inputs['Roughness'].default_value = 0.3
            p.inputs['Coat Weight'].default_value = 1.0
            p.inputs['Coat Roughness'].default_value = 0.03
            nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
            nt.links.new(p.outputs[0], out.inputs['Surface'])
        segs = (12, 8) if self.style == 'paper' else (48, 32)
        ob = uv_sphere(name, segs[0], segs[1], 1, loc)
        ob.scale = radii  # not applied: the iris pattern stays round in the eye's own space
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = rot
        ob.data.materials.append(m)
        for poly in ob.data.polygons:
            poly.use_smooth = self.style != 'paper'
        return ob

    def skin(self, name, color, kind='skin', blush=(), blush_color='#FF9FB3', stripes=None, knit=False):
        """A material with soft blush spots (object-space points) and optional stripes / knitted ribs."""
        m = self.mat(name, color, kind if kind in ('snow', 'skin') else ('fabric' if knit else 'matte'))
        nt = m.node_tree
        p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        target = p.inputs['Base Color'] if p else None
        em = next((n for n in nt.nodes if n.type == 'EMISSION'), None)
        if self.style == 'toon':
            mixnode = next((n for n in nt.nodes if n.type == 'MIX' and n.blend_type == 'MULTIPLY'), None)
            target = mixnode.inputs['A'] if mixnode else None
        if target is None:
            return m
        base = target.default_value[:]
        tc = nt.nodes.new('ShaderNodeTexCoord')
        col = None
        if blush:
            fac = None
            for (pt, r) in blush:
                d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DISTANCE'
                d.inputs[1].default_value = pt
                nt.links.new(tc.outputs['Object'], d.inputs[0])
                f = nt.nodes.new('ShaderNodeMapRange')
                f.inputs['From Min'].default_value = r
                f.inputs['From Max'].default_value = r * 0.15
                f.interpolation_type = 'SMOOTHSTEP'
                nt.links.new(d.outputs['Value'], f.inputs['Value'])
                if fac is None:
                    fac = f.outputs['Result']
                else:
                    mx = nt.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'
                    nt.links.new(fac, mx.inputs[0]); nt.links.new(f.outputs['Result'], mx.inputs[1])
                    fac = mx.outputs[0]
            mixc = nt.nodes.new('ShaderNodeMix'); mixc.data_type = 'RGBA'
            mixc.inputs['A'].default_value = base
            mixc.inputs['B'].default_value = (*hex_rgb(blush_color), 1)
            sc = nt.nodes.new('ShaderNodeMath'); sc.operation = 'MULTIPLY'; sc.inputs[1].default_value = 0.75
            nt.links.new(fac, sc.inputs[0])
            nt.links.new(sc.outputs[0], mixc.inputs['Factor'])
            col = mixc.outputs['Result']
        if stripes:
            c2, freq = stripes
            sep = nt.nodes.new('ShaderNodeSeparateXYZ')
            nt.links.new(tc.outputs['Object'], sep.inputs[0])
            w = nt.nodes.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = freq
            nt.links.new(sep.outputs['Z'], w.inputs[0])
            fr = nt.nodes.new('ShaderNodeMath'); fr.operation = 'FRACT'
            nt.links.new(w.outputs[0], fr.inputs[0])
            st = nt.nodes.new('ShaderNodeMath'); st.operation = 'GREATER_THAN'; st.inputs[1].default_value = 0.62
            nt.links.new(fr.outputs[0], st.inputs[0])
            mixs = nt.nodes.new('ShaderNodeMix'); mixs.data_type = 'RGBA'
            if col is not None:
                nt.links.new(col, mixs.inputs['A'])
            else:
                mixs.inputs['A'].default_value = base
            mixs.inputs['B'].default_value = (*hex_rgb(c2), 1)
            nt.links.new(st.outputs[0], mixs.inputs['Factor'])
            col = mixs.outputs['Result']
        if col is not None:
            nt.links.new(col, target)
        if knit and p and self.style != 'toon':
            wv = nt.nodes.new('ShaderNodeTexWave')
            wv.wave_type = 'BANDS'
            wv.bands_direction = 'X'
            wv.inputs['Scale'].default_value = 60
            nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
            b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 0.6; b.inputs['Distance'].default_value = 0.004
            nt.links.new(wv.outputs['Fac'], b.inputs['Height'])
            nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
        return m

    Kit.lathe, Kit.lump, Kit.snowy, Kit.eye, Kit.skin = lathe, lump, snowy, eye, skin


_kit_extras()


def world_bvh(ob):
    """A ray-cast tree of an object's evaluated surface in WORLD space (BVHTree.FromObject is local)."""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    verts = [ev.matrix_world @ v.co for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]
    tree = BVHTree.FromPolygons(verts, polys)
    ev.to_mesh_clear()
    return tree
