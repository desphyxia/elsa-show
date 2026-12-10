"""Rigs: a skeleton (armature) per character, with the body pieces riding on its bones.

Characters are built from separate soft pieces (like a 3D puppet), so each piece is attached to
one bone and moves rigidly with it; joints are hidden by round pieces (elbows, knees, shoulders).

Poses are given as rotations in the armature's own axes (x = sideways, y = depth, z = up), relative
to the rest pose, applied at each bone's root: {'forearm.r': (-60, 0, 0)} bends that elbow.
"""
import math

import bpy
from mathutils import Euler, Quaternion, Vector


class Rig:
    def __init__(self, name, origin=(0, 0, 0)):
        self.name = name
        arm = bpy.data.armatures.new(f'{name}.rig')
        arm.display_type = 'STICK'
        self.ob = bpy.data.objects.new(f'{name}.rig', arm)
        bpy.context.collection.objects.link(self.ob)
        self.specs = []
        self.built = False

    def add(self, name, head, tail, parent=None):
        self.specs.append((name, Vector(head), Vector(tail), parent))
        return name

    def build(self):
        bpy.context.view_layer.objects.active = self.ob
        for o in bpy.context.selected_objects:
            o.select_set(False)
        self.ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        eb = self.ob.data.edit_bones
        for name, head, tail, parent in self.specs:
            b = eb.new(name)
            b.head, b.tail = head, tail
            b.roll = 0.0
            if parent:
                b.parent = eb[parent]
        bpy.ops.object.mode_set(mode='OBJECT')
        for pb in self.ob.pose.bones:
            pb.rotation_mode = 'QUATERNION'
        self.built = True

    def attach(self, ob, bone):
        """Let a piece ride on a bone, keeping where it is now (rest pose)."""
        bpy.context.view_layer.update()  # make sure matrix_world reflects the latest location/scale
        world = ob.matrix_world.copy()
        ob.parent = self.ob
        ob.parent_type = 'BONE'
        ob.parent_bone = bone
        b = self.ob.data.bones[bone]
        # bone-parented children live in the space of the bone's tail
        ob.matrix_parent_inverse = (self.ob.matrix_world @ b.matrix_local @ _translate(0, b.length, 0)).inverted()
        ob.matrix_world = world
        return ob

    def skin(self, ob, weights):
        """Let one soft piece bend with several bones (a body that flows into its legs).
        weights = {bone: [weight per vertex]}; call before the piece gets its outline shell."""
        bpy.context.view_layer.update()
        world = ob.matrix_world.copy()
        ob.parent = self.ob
        ob.parent_type = 'OBJECT'
        ob.matrix_parent_inverse = self.ob.matrix_world.inverted()
        ob.matrix_world = world
        for bone, ws in weights.items():
            vg = ob.vertex_groups.new(name=bone)
            for i, w in enumerate(ws):
                if w > 1e-4:
                    vg.add([i], min(w, 1.0), 'REPLACE')
        mod = ob.modifiers.new('rig', 'ARMATURE')
        mod.object = self.ob
        mod.use_vertex_groups = True
        mod.use_bone_envelopes = False
        i = ob.modifiers.find('rig')
        if i > 0:
            ob.modifiers.move(i, 0)  # bend first, then any outline shell
        return ob

    def pose(self, rotations, reset=True):
        """rotations: {bone: (x, y, z) degrees in armature axes, relative to rest}."""
        if reset:
            for pb in self.ob.pose.bones:
                pb.rotation_quaternion = (1, 0, 0, 0)
                pb.location = (0, 0, 0)
        for bone, r in rotations.items():
            pb = self.ob.pose.bones.get(bone)
            if pb is None:
                continue
            rest = pb.bone.matrix_local.to_quaternion()
            q = Euler([math.radians(a) for a in r], 'XYZ').to_quaternion()
            pb.rotation_quaternion = rest.inverted() @ q @ rest
        bpy.context.view_layer.update()

    def move(self, bone, offset):
        """Move a bone (e.g. the root) by an offset in armature axes."""
        pb = self.ob.pose.bones[bone]
        pb.location = pb.bone.matrix_local.to_quaternion().inverted() @ Vector(offset)
        bpy.context.view_layer.update()


def _translate(x, y, z):
    from mathutils import Matrix
    return Matrix.Translation((x, y, z))


def parent_keep(child, parent):
    """Plain object parenting that keeps the child where it is."""
    bpy.context.view_layer.update()
    world = child.matrix_world.copy()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    child.matrix_world = world
    return child


def origin_to_center(ob):
    """Put an object's origin at the middle of its geometry (so it turns around itself)."""
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')
    return ob


def axis_angle_quat(axis, degrees):
    return Quaternion(Vector(axis).normalized(), math.radians(degrees))


def set_bone(rig, bone, q=None, offset=None):
    """Pose one bone: q = rotation (Quaternion) in the armature's own axes; offset = move (armature axes)."""
    pb = rig.ob.pose.bones.get(bone)
    if pb is None:
        return
    rest = pb.bone.matrix_local.to_quaternion()
    if q is not None:
        pb.rotation_quaternion = rest.inverted() @ q @ rest
    if offset is not None:
        pb.location = rest.inverted() @ Vector(offset)


def reset_pose(rig):
    for pb in rig.ob.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
