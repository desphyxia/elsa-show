"""All 3D characters in one place: how to build each, and how to frame it on a sheet."""
import elsa3d

INFO = {
    # height (m), where the face is (z) and how far a face close-up camera stands
    'elsa': {'height': 1.36, 'face_z': 1.0, 'face_dist': 1.1},
}


def build(who, k, at=(0, 0, 0), look_at=None):
    if who == 'elsa':
        return elsa3d.build(k, at=at, look_at=look_at)
    raise KeyError(who)
