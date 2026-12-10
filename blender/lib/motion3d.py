"""Turning the 2D motion engine's per-frame output (tools/export-motion3d.ts) into 3D poses.

The 2D engine computes every movement as rotations in the screen plane, plus lift, lean and squash
of the whole body. Here those rotations are applied around the camera's line of sight, so seen from
the camera a 3D character moves exactly like its 2D self. When a character turns (to walk, or toward
whoever speaks), the same swing becomes a real forward/back swing of the arms and legs.
3D-only additions: characters yaw toward where they face, knees bend when a foot lifts, and arms that
cross in front of the body bend forward instead of going through it.
"""
import math

from mathutils import Euler, Matrix, Quaternion, Vector

from rig import reset_pose, set_bone

MPX = 0.0022  # metres per 2D stage pixel (at 1080p): the 2D and 3D cast have the same proportions
SVEN_SIT_TILT = 45.0  # degrees Sven tips back when he sits
SVEN_SIT_DROP = 0.28  # metres his body comes down when he sits
SEAT = 0.06  # how high the hips are above the snow when sitting (m)
YAW = 62.0  # degrees a character turns at a full 2D "turn" (keeps the face readable)

# metres per 2D design unit of each character's own frame (for lift and offsets)
UNIT = {'elsa': 0.0029, 'anna': 0.0028, 'kristoffer': 0.0032, 'olof': 0.0025, 'sven': 0.0034,
        'snowhare': 0.0014, 'harunge1': 0.0014 * 0.3 / 0.42, 'harunge2': 0.0014 * 0.26 / 0.42, 'harunge3': 0.0014 * 0.32 / 0.42}
KIND = {'elsa': 'human', 'anna': 'human', 'kristoffer': 'human', 'olof': 'snowman', 'sven': 'reindeer',
        'snowhare': 'critter', 'harunge1': 'critter', 'harunge2': 'critter', 'harunge3': 'critter'}


def about(axis, deg):
    return Quaternion(axis, math.radians(deg))


def stage_to_world(x_px, y_px, origin_px=960.0):
    """2D stage pixels -> 3D metres on the ground line (x right, z up)."""
    return Vector(((x_px - origin_px) * MPX, 0.0, -y_px * MPX))


def apply_frame(who, C, d, origin_px=960.0, depth=0.0, ground=None, cam=None):
    """Pose character C (built by characters3d) from one frame of exported motion `d`."""
    kind = KIND[who]
    U = UNIT[who]
    ob = C.rig.ob
    pose = d.get('pose', {})

    def part(name):
        v = pose.get(name)
        return (v[0], v[1], v[2]) if v else (0.0, 0.0, 0.0)

    # ---- where the character is, which way it faces, lean, lift, squash
    yaw = 0.0
    mirror = 1.0
    if kind == 'human' or kind == 'snowman':
        # walking: turn toward where they go; standing: only a small turn toward whoever talks,
        # so faces stay open to the audience (smoothly between the two)
        tn = d.get('turn', 0.0)
        a = abs(tn)
        w = max(0.0, min(1.0, (a - 0.4) / 0.4))
        yaw = tn * (22.0 + (YAW - 22.0) * w * w * (3 - 2 * w))
    else:
        mirror = -1.0 if d.get('mirror') else 1.0  # profile characters flip, as in 2D
    base = stage_to_world(d['x'], d.get('y', 0.0), origin_px) + Vector((0, depth, 0))
    # the 2D height (hills, bridges, slides) is relative to the flat ground line; keep the place's own
    # ground under the feet where it is flat in 2D but not quite in 3D (ripples, slightly different depth)
    if ground is not None and abs(d.get('y', 0.0)) < 1e-6:
        base.z += ground(base.x, base.y)
    lift = -d.get('lift', 0.0) * U
    lean = d.get('rot', 0.0)  # degrees, clockwise on screen = about +Y
    pop = max(d.get('pop', 1.0), 1e-3)  # a magic entrance starts at size 0: keep the matrices invertible
    sx, sy = d.get('sx', 1.0) * pop, d.get('sy', 1.0) * pop
    # sitting down on the snow: 2D squashes the body (and kicks the feet up); 3D sits for real,
    # hips down near the snow and legs out in front, so undo the squash and lower the body instead
    sit = d.get('sit', 0.0) if kind == 'human' else 0.0
    if sit:
        sy /= 1 - 0.18 * sit
        sx /= 1 + 0.06 * sit
        hip = C.rig.ob.data.bones['thigh.l'].head_local.z
        base.z -= max(0.0, hip - SEAT) * sy * sit
    # Sven sitting down: 2D tips him back a little around his hind legs; in 3D he sits like a dog,
    # tipped well back around his hind hooves with his rump on the snow and his front legs straight down
    sven_sit = d.get('sit', 0.0) if kind == 'reindeer' else 0.0
    pivot = Vector((0, 0, 0))
    if sven_sit:
        lean = SVEN_SIT_TILT * sven_sit * mirror
        pivot = Vector((C.rig.ob.data.bones['shin.bl'].tail_local.x * mirror * sx, 0, 0))
        base.z -= SVEN_SIT_DROP * sven_sit
    M = (Matrix.Translation(base + Vector((0, 0, lift)) + pivot) @ about((0, 1, 0), lean).to_matrix().to_4x4()
         @ Matrix.Translation(-pivot) @ about((0, 0, 1), yaw).to_matrix().to_4x4() @ Matrix.Diagonal((sx * mirror, sx, sy, 1.0)))
    ob.matrix_world = M

    # the camera's line of sight, in the character's own (yawed) frame: screen-plane rotations go around it
    cam_axis = about((0, 0, 1), -yaw) @ Vector((0, 1, 0))
    face_dir = about((0, 0, 1), yaw) @ Vector((0, -1, 0))

    def screen(bone, deg, extra=None):
        q = Quaternion(cam_axis, math.radians(deg))
        if extra is not None:
            q = q @ extra
        set_bone(C.rig, bone, q)

    def offset(bone, dx, dy, fwd=0.0):
        # a 2D offset (dx right, dy down) in the screen plane, in the character's frame (+ toward the camera)
        set_bone(C.rig, bone, offset=about((0, 0, 1), -yaw) @ Vector((dx * U, -fwd, -dy * U)))

    reset_pose(C.rig)
    hr, hx, hy = part('head')
    if kind == 'human':
        for side, s in (('l', -1), ('r', 1)):
            up, _, _ = part(f'arm-{side}-upper')
            lo, _, _ = part(f'arm-{side}-lower')
            out = -1 if side == 'l' else 1  # the screen-plane direction that swings this arm outward
            hang = getattr(C, 'hang', 12)
            up3 = up + (-hang if side == 'l' else hang)  # 3D arms rest a little out from the body; 2D arms rest straight down
            raise_ = -up * out if side == 'r' else up  # how far the arm is lifted out/up
            inward_up = max(0.0, up * out)  # how far the arm swings across the body
            # raised high: come a little forward, so the hand shows in front of the hair
            a = max(0.0, lo * out)  # how far the forearm folds across the body
            over = max(0.0, raise_ - 110)  # above this, more raise would put the hand behind the head
            fwd = max(0.0, raise_ - 70) * 0.45 + over * 1.3 + min(inward_up, 70) * 0.6 + min(a, 120) * 0.22
            screen(f'upper_arm.{side}', up3 + out * over - out * inward_up * 0.4, Euler((math.radians(-fwd), 0, 0)).to_quaternion())
            # a forearm folding across the body bends forward first, then turns in across the chest
            if a > 0:
                bend = Euler((math.radians(-min(a, 95) * 0.95), 0, 0)).to_quaternion()
                turn_in = Quaternion((0, 0, 1), math.radians(-out * min(48.0, max(0.0, a - 25) * 0.9)))  # hands stay in front
                set_bone(C.rig, f'forearm.{side}', Quaternion(cam_axis, math.radians(lo * 0.15)) @ turn_in @ bend)
            else:
                screen(f'forearm.{side}', lo)
        # legs: a lifted foot swings its leg forward (toward where the character faces) and bends the knee
        fl = -(part('foot-l')[2] or part('leg-l')[2])  # Kristoffer's feet are called legs in 2D
        fr = -(part('foot-r')[2] or part('leg-r')[2])
        walk_dir = 1.0 if yaw > 1 else -1.0 if yaw < -1 else 0.0
        for side, mine, other in (('l', fl, fr), ('r', fr, fl)):
            if sit > 0.05:
                # sitting: legs out in front, the 2D foot kicks lift them a little off the snow
                dy = part(f'foot-{side}')[2] or part(f'leg-{side}')[2]
                kick = max(0.0, min(1.0, -dy / 26.0))
                # knees up and a little apart, feet on the snow; a kick straightens the leg
                out = math.radians((-22 if side == 'l' else 22) * sit)
                lift = Euler((math.radians(-(104 + 8 * kick) * sit), 0, 0)).to_quaternion()
                set_bone(C.rig, f'thigh.{side}', Quaternion((0, 0, 1), out) @ lift)
                set_bone(C.rig, f'shin.{side}', Euler((math.radians(80 * sit * (1 - 0.7 * kick)), 0, 0)).to_quaternion())
                continue
            swing = (mine - other) * 1.7
            screen(f'thigh.{side}', -walk_dir * swing)
            set_bone(C.rig, f'shin.{side}', Euler((math.radians(max(0.0, mine) * 3.2), 0, 0)).to_quaternion())
        screen('head', hr)
        if hx or hy:
            offset('head', hx, hy)
        for name, bone in (('braid', 'braid1'), ('braid-l', 'braid1.l'), ('braid-r', 'braid1.r')):
            r, _, _ = part(name)
            if r:
                screen(bone, r)
        cr, _, _ = part('body')
        if cr or sit:
            screen('chest', cr, Euler((math.radians(-14 * sit), 0, 0)).to_quaternion() if sit else None)
    elif kind == 'snowman':
        for side in ('l', 'r'):
            r, _, _ = part(f'arm-{side}')
            screen(f'arm.{side}', r)
            _, lx, ly = part(f'leg-{side}')
            if lx or ly:
                offset(f'foot.{side}', lx, ly)
        tr, _, _ = part('torso')
        screen('torso', tr)
        br, _, _ = part('base')
        screen('base', br)
        hair, _, _ = part('hair')
        screen('hair', hair)
        screen('head', hr)
        if hx or hy:
            # a falling head (headOff) lands in front of him, not inside his own snowball,
            # and rests on top of the snow (in 2D nothing hides it; in 3D the snow would)
            fwd = max(0.0, hy) * U * 0.75
            offset('head', hx, hy, fwd=fwd)
            import bpy
            bpy.context.view_layer.update()
            ground = ob.matrix_world.translation.z
            low = min((C.head.matrix_world @ Vector(c)).z for c in C.head.bound_box)
            if low < ground + 0.01:
                offset('head', hx, hy - (ground + 0.01 - low) / U, fwd=fwd)
    elif kind == 'reindeer':
        for p2, b3 in (('neck', 'neck'), ('head', 'head'), ('tail', 'tail'), ('ear-l', 'ear.l'), ('ear-r', 'ear.r'),
                       ('leg-fl', 'leg.fl'), ('leg-fr', 'leg.fr'), ('leg-bl', 'leg.bl'), ('leg-br', 'leg.br'), ('body', 'body')):
            r, _, _ = part(p2)
            if r:
                screen(b3, r)
        if hx or hy:
            offset('head', hx, hy)
        if sven_sit:
            k = sven_sit
            for leg in ('fl', 'fr'):  # front legs straight down to the snow
                set_bone(C.rig, f'leg.{leg}', about((0, 1, 0), -SVEN_SIT_TILT * k))
                set_bone(C.rig, f'shin.{leg}', Quaternion())
            for leg in ('bl', 'br'):  # hind legs folded under him
                set_bone(C.rig, f'leg.{leg}', about((0, 1, 0), 40 * k))
                set_bone(C.rig, f'shin.{leg}', about((0, 1, 0), -150 * k))
    else:  # critter (hares)
        for p2, b3 in (('head', 'head'), ('tail', 'tail'), ('ear-l', 'ear.l'), ('ear-r', 'ear.r'), ('leg-f', 'foot.f'), ('leg-b', 'foot.b'), ('body', 'body')):
            r, _, _ = part(p2)
            if r:
                screen(b3, r)

    # ---- face: expression, lip sync, blinks, gaze
    ex = d.get('ex', 'neutral')
    mouth = d.get('mouth', 'rest')
    keep_pose = {pb.name: (pb.rotation_quaternion.copy(), pb.location.copy()) for pb in ob.pose.bones}
    C.expression(ex, mouth=mouth)
    # expression() may pose ears (Sven, hares): the 2D pose already has them, so restore ours
    for pb in ob.pose.bones:
        q, loc = keep_pose[pb.name]
        pb.rotation_quaternion, pb.location = q, loc
    from human3d import EXPRESSIONS
    lower = EXPRESSIONS[ex]['lower']
    if d.get('blink') or d.get('eyes') == 'closed':
        C.lids(1.0, lower)
    elif d.get('eyes') == 'happy':
        C.lids(EXPRESSIONS['skrattar']['lid'], EXPRESSIONS['skrattar']['lower'])  # laughing eyes
    if hasattr(C, 'cross'):
        C.cross(d.get('cross', 0.0))
    if hasattr(C, 'nose'):
        C.nose('nose' not in d.get('hidden', []))
    head = ob.matrix_world @ ob.pose.bones['head'].head
    lx, ly = d.get('look', (0, 0))
    if cam is not None:
        # eyes look out at the audience (the camera); the 2D gaze becomes a small glance around it
        cam = Vector(cam)
        side = (cam - head).cross(Vector((0, 0, 1))).normalized()
        target = cam - side * lx * 0.9 + Vector((0, 0, -ly * 0.6))
    else:
        target = head + face_dir * 3.0 + Vector((lx * 1.6, 0, -ly * 1.0 + 0.1))
    C.look_at(target)
    return head


def camera_from_2d(cam2d, origin_px=960.0, lens=35.0, width_px=1920.0):
    """The 2D camera (centre in stage px, zoom) -> a 3D camera position and aim point."""
    zoom = cam2d.get('zoom', 1.0)
    visible = width_px / zoom * MPX  # metres across at the characters: the same framing as 2D
    dist = visible * lens / 36.0
    cx = (cam2d['x'] - origin_px) * MPX
    cz = (972.0 - cam2d['y']) * MPX  # 2D ground line is at y = 972 px (0.9 of 1080)
    loc = Vector((cx, -dist, cz + 0.22))
    aim = Vector((cx, 0.0, cz - 0.05))
    return loc, aim
