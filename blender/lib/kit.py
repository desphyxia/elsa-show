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

STYLES = ('clay', 'film', 'toon', 'paper')
NAVY = (0.169, 0.176, 0.361)  # the show's outline colour, #2B2D5C


def hex_rgb(h):
    """'#F28C38' -> linear RGB (Blender works in linear colour)."""
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


class Kit:
    def __init__(self, style):
        assert style in STYLES, style
        self.style = style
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
            s.view_settings.look = {'clay': 'AgX - Medium High Contrast', 'film': 'AgX - Punchy', 'paper': 'AgX - Base Contrast'}[self.style]
            s.view_settings.exposure = 0.35  # AgX keeps white snow from blowing out, so it can be bright
        return s

    # ------------------------------------------------------------------ materials
    def mat(self, name, color, kind='matte', **o):
        """A material for this look. kind: snow, matte, gloss, wood, fabric, glow, ground, foliage."""
        key = (name, self.style)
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
        shade = (0.78, 0.84, 0.95) if kind in ('snow', 'ground') else (0.72, 0.72, 0.8)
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
        bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=1, location=loc)
        ob = bpy.context.object
        ob.name = name
        ob.scale = radii
        if rot is not None:
            ob.rotation_mode = 'QUATERNION'
            ob.rotation_quaternion = rot
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        return self._finish(ob, mat, outline)

    def cone(self, name, base, direction, length, r0, r1, mat, outline=True):
        d = Vector(direction).normalized()
        verts = 8 if self.style == 'paper' else 32
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=length, location=Vector(base) + d * length / 2)
        ob = bpy.context.object
        ob.name = name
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
        ob = bpy.data.objects.new(name, cu)
        bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.convert(target='MESH')
        ob = bpy.context.object
        return self._finish(ob, mat, outline)

    def mesh_from(self, name, verts, faces, mat, outline=False, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], faces)
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        return self._finish(ob, mat, outline, smooth)

    # ------------------------------------------------------------------ world, lights, camera
    def sky(self, horizon='#EAF4FB', zenith='#9CCBEB', strength=1.0):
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
        bg = nt.nodes.new('ShaderNodeBackground')
        bg.inputs['Strength'].default_value = strength
        nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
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
