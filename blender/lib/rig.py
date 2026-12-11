"""Rigs: a skeleton (armature) per character, with the body pieces riding on its bones.

Characters are built from separate soft pieces (like a 3D puppet), so each piece is attached to
one bone and moves rigidly with it; joints are hidden by round pieces (elbows, knees, shoulders).

Poses are given as rotations in the armature's own axes (x = sideways, y = depth, z = up), relative
to the rest pose, applied at each bone's root: {'forearm.r': (-60, 0, 0)} bends that elbow.
"""
import math

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector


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
        world = world_matrix(ob)
        rig_world = world_matrix(self.ob)
        ob.parent = self.ob
        ob.parent_type = 'BONE'
        ob.parent_bone = bone
        b = self.ob.data.bones[bone]
        # bone-parented children live in the space of the bone's tail
        ob.matrix_parent_inverse = (rig_world @ b.matrix_local @ _translate(0, b.length, 0)).inverted()
        _keep(ob, world)
        return ob

    def skin(self, ob, weights):
        """Let one soft piece bend with several bones (a body that flows into its legs).
        weights = {bone: [weight per vertex]}; call before the piece gets its outline shell."""
        world = world_matrix(ob)
        rig_world = world_matrix(self.ob)
        ob.parent = self.ob
        ob.parent_type = 'OBJECT'
        ob.matrix_parent_inverse = rig_world.inverted()
        _keep(ob, world)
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

    def pose(self, rotations, reset=True, update=True):
        """rotations: {bone: (x, y, z) degrees in armature axes, relative to rest}.
        update=False skips the scene update (when nothing reads the posed matrices right away)."""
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
        if update:
            bpy.context.view_layer.update()

    def move(self, bone, offset):
        """Move a bone (e.g. the root) by an offset in armature axes."""
        pb = self.ob.pose.bones[bone]
        pb.location = pb.bone.matrix_local.to_quaternion().inverted() @ Vector(offset)
        bpy.context.view_layer.update()


def _translate(x, y, z):
    from mathutils import Matrix
    return Matrix.Translation((x, y, z))


def pose_matrix(arm, bone):
    """A posed bone's matrix in the armature's space, worked out from the pose as it is set now
    (pose_bones[...].matrix is only right after a scene update). Bones here inherit everything
    from their parents and have no constraints."""
    pb = arm.pose.bones[bone]
    b = pb.bone
    if pb.rotation_mode == 'QUATERNION':
        rot = pb.rotation_quaternion
    elif pb.rotation_mode == 'AXIS_ANGLE':
        a = pb.rotation_axis_angle
        rot = Quaternion(Vector((a[1], a[2], a[3])), a[0])
    else:
        rot = pb.rotation_euler.to_quaternion()
    basis = Matrix.LocRotScale(pb.location, rot.normalized(), pb.scale)
    if b.parent is None:
        return b.matrix_local @ basis
    return pose_matrix(arm, b.parent.name) @ b.parent.matrix_local.inverted() @ b.matrix_local @ basis


def bone_point(arm, bone, end='tail'):
    """Where a posed bone's head or tail is in the world (no scene update needed)."""
    m = world_matrix(arm) @ pose_matrix(arm, bone)
    return m @ Vector((0, arm.pose.bones[bone].bone.length if end == 'tail' else 0, 0))


def _parent_matrix(ob):
    """The matrix an object's parent puts it in (before its parent inverse)."""
    p = ob.parent
    if ob.parent_type == 'BONE' and p.type == 'ARMATURE' and ob.parent_bone:
        b = p.data.bones[ob.parent_bone]
        return world_matrix(p) @ pose_matrix(p, ob.parent_bone) @ _translate(0, b.length, 0)
    return world_matrix(p)


def world_matrix(ob):
    """Where an object is in the world, worked out from its own and its parents' transforms.
    Reading matrix_world would need a scene update first, which is slow once the scene is big
    (thousands of pieces): building a character used to spend most of its time on them."""
    m = ob.matrix_basis.copy()
    p = ob.parent
    if ob.constraints or (p and p.constraints) or ob.parent_type not in ('OBJECT', 'BONE'):
        bpy.context.view_layer.update()
        return ob.matrix_world.copy()
    if p is None:
        return m
    return _parent_matrix(ob) @ ob.matrix_parent_inverse @ m


def _keep(ob, world):
    """Put a freshly parented object back where it was in the world."""
    ob.matrix_basis = (_parent_matrix(ob) @ ob.matrix_parent_inverse).inverted() @ world


def parent_keep(child, parent):
    """Plain object parenting that keeps the child where it is."""
    world = world_matrix(child)
    parent_world = world_matrix(parent)
    child.parent = parent
    child.matrix_parent_inverse = parent_world.inverted()
    _keep(child, world)
    return child


def origin_to_center(ob):
    """Put an object's origin at the middle of its geometry (so it turns around itself)."""
    vs = [v.co for v in ob.data.vertices]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    c = (lo + hi) / 2
    ob.data.transform(_translate(*(-c)))
    ob.matrix_basis = ob.matrix_basis @ _translate(*c)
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
