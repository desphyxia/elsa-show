"""All 3D characters in one place: how to build each, and how to frame it on a sheet."""
import anna3d
import elsa3d
import kristoffer3d
import olof3d
import sven3d
import hare3d

INFO = {
    # height (m), where the face is (z) and how far a face close-up camera stands
    'elsa': {'height': 1.36, 'face_z': 1.0, 'face_dist': 1.1},
    'anna': {'height': 1.32, 'face_z': 0.97, 'face_dist': 1.1},
    'kristoffer': {'height': 1.5, 'face_z': 1.08, 'face_dist': 1.15},
    'olof': {'height': 1.1, 'face_z': 0.73, 'face_dist': 1.0},
    'snowhare': {'height': 0.62, 'face_z': 0.27, 'face_dist': 0.55, 'face_x': -0.09},
    'harunge': {'height': 0.48, 'face_z': 0.2, 'face_dist': 0.45, 'face_x': -0.07},
    'sven': {'height': 1.55, 'face_z': 1.1, 'face_dist': 1.35, 'face_x': -0.3, 'cx': 0.05},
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
    if who == 'sven':
        return sven3d.build(k, at=at, look_at=look_at)
    if who == 'snowhare':
        return hare3d.build(k, at=at, look_at=look_at, kind='snowhare', size=1.0)
    if who == 'harunge':
        return hare3d.build(k, at=at, look_at=look_at, kind='harunge', size=0.75)
    raise KeyError(who)
