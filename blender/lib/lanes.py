"""Depth lanes: how far in front of / behind the walking line each character stands, frame by frame.

In 2D, characters can overlap freely; in 3D they would stand inside each other. Each character has a
preferred depth; when two come close along the stage, they step apart in depth (smoothly, over
about half a second), so they stand next to each other instead. Pure Python (no Blender), so the
checker (tools/check3d.py) uses exactly what the renderer uses.
"""
import math

MPX = 0.0022
HALF = {'elsa': 0.22, 'anna': 0.22, 'kristoffer': 0.25, 'olof': 0.18, 'sven': 0.55, 'snowhare': 0.14, 'harunge1': 0.1, 'harunge2': 0.09, 'harunge3': 0.1}
BODY = {'elsa': 0.26, 'anna': 0.25, 'kristoffer': 0.22, 'olof': 0.17, 'sven': 0.26, 'snowhare': 0.12, 'harunge1': 0.08, 'harunge2': 0.07, 'harunge3': 0.08}
PREF = {'sven': 0.45, 'kristoffer': 0.2, 'anna': 0.05, 'elsa': -0.1, 'olof': -0.25, 'snowhare': -0.35, 'harunge1': -0.15, 'harunge2': 0.1, 'harunge3': -0.3}
LIMIT = (-0.9, 1.1)


def compute(frames, fps, smooth_s=0.45):
    """frames: the exported motion frames. Returns {who: {frame: depth}} (metres, + = away from the camera)."""
    raw = {}
    for fr in frames:
        ch = fr['chars']
        ids = sorted(ch, key=lambda w: PREF.get(w, 0.0))
        d = {w: PREF.get(w, 0.0) for w in ids}
        for _ in range(4):  # a few passes to settle groups of three or more
            for i, a in enumerate(ids):
                for b in ids[i + 1:]:
                    if ch[a].get('y', 0) != ch[b].get('y', 0):
                        continue  # one is on a bridge/slide/snowball: different heights
                    dx = abs(ch[a]['x'] - ch[b]['x']) * MPX
                    reach = HALF.get(a, 0.2) + HALF.get(b, 0.2)
                    if dx >= reach:
                        continue
                    need = (BODY.get(a, 0.2) + BODY.get(b, 0.2)) * (1 - dx / reach) ** 0.5
                    gap = d[b] - d[a]  # b prefers to be further back
                    if gap < need:
                        push = (need - gap) / 2
                        d[a] = max(LIMIT[0], d[a] - push)
                        d[b] = min(LIMIT[1], d[b] + push)
        raw[fr['f']] = d
    # look ahead and behind (~0.5 s): step aside before someone arrives, step back after they've passed;
    # then smooth, so it is a gentle move, not a jump
    out = {}
    fs = [fr['f'] for fr in frames]
    win = max(1, int(0.5 * fps))
    k = 1 - math.exp(-1 / (fps * 0.25))
    whos = {w for d in raw.values() for w in d}
    for w in whos:
        pref = PREF.get(w, 0.0)
        vals = [raw[f].get(w) for f in fs]
        held = []
        for i, v in enumerate(vals):
            if v is None:
                held.append(None)
                continue
            best = v
            for j in range(max(0, i - win), min(len(vals), i + win + 1)):
                u = vals[j]
                if u is not None and abs(u - pref) > abs(best - pref):
                    best = u
            held.append(best)
        sm, cur = [], None
        for v in held:
            cur = None if v is None else (v if cur is None else cur + (v - cur) * k)
            sm.append(cur)
        out[w] = {f: v for f, v in zip(fs, sm) if v is not None}
    return out
