"""All 3D characters in one place: how to build each, and how to frame it on a sheet."""
import anna3d
import elsa3d
import kristoffer3d
import olof3d

INFO = {
    # height (m), where the face is (z) and how far a face close-up camera stands
    'elsa': {'height': 1.36, 'face_z': 1.0, 'face_dist': 1.1},
    'anna': {'height': 1.32, 'face_z': 0.97, 'face_dist': 1.1},
    'kristoffer': {'height': 1.5, 'face_z': 1.08, 'face_dist': 1.15},
    'olof': {'height': 1.1, 'face_z': 0.73, 'face_dist': 1.0},
}


def build(who, k, at=(0, 0, 0), look_at=None):
    if who == 'elsa':
        return elsa3d.build(k, at=at, look_at=look_at)
    if who == 'anna':
        return anna3d.build(k, at=at, look_at=look_at)
    if who == 'kristoffer':
        return kristoffer3d.build(k, at=at, look_at=look_at)
    if who == 'olof':
        return olof3d.build(k, at=at, look_at=look_at)
    raise KeyError(who)
