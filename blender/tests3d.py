"""Checks for the 3D characters (run in Blender):

  blender -b --factory-startup -P blender/tests3d.py

- every character builds
- every mouth shape cuts a clean opening (the head never disappears)
- every expression applies
- the rig poses move the hands/arms where expected
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))

import bpy  # noqa: E402

import characters3d  # noqa: E402
import human3d  # noqa: E402
from kit import Kit  # noqa: E402

failures = []


def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok:
        failures.append(msg)


k = Kit('filmpaint')
k.reset()
x = 0.0
for who in ('elsa', 'anna', 'kristoffer', 'olof', 'sven', 'snowhare', 'harunge'):
    C = characters3d.build(who, k, at=(x, 0, 0), look_at=(x, -5, 1))
    x += 2.5
    check(C is not None, f'{who} builds')
    for ex in human3d.EXPRESSIONS:
        C.expression(ex)
    check(True, f'{who}: all {len(human3d.EXPRESSIONS)} expressions apply')
    if hasattr(C, 'cutter'):
        target = C.cutter.parent
        empty = []
        for shape in human3d.MOUTHS:
            C.mouth(shape)
            bpy.context.view_layer.update()
            if len(target.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices) == 0:
                empty.append(shape)
        check(not empty, f'{who}: every mouth shape cuts cleanly{" (broken: " + ", ".join(empty) + ")" if empty else ""}')
    if who in ('elsa', 'anna', 'kristoffer'):
        pb = C.rig.ob.pose.bones
        C.rig.pose({})
        rest = (C.rig.ob.matrix_world @ pb['hand.r'].tail).z
        C.rig.pose(human3d.POSES['wave'])
        up = (C.rig.ob.matrix_world @ pb['hand.r'].tail).z
        check(up > rest + 0.3, f'{who}: waving lifts the hand ({rest:.2f} -> {up:.2f} m)')
        C.rig.pose({})

print('\n' + ('ALL OK' if not failures else f'{len(failures)} FAILED'))
sys.exit(1 if failures else 0)
