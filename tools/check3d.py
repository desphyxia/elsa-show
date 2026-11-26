"""Check an exported 3D motion file for problems that only show in 3D (no Blender needed).

  python3 tools/check3d.py out/ep01.motion3d.json  (or .json.gz)

- characters standing inside each other (3D bodies have depth; 2D drawings could overlap freely)
- characters standing in the stream (not on the bridge)
- someone talking while out of the picture
- a spell landing outside the picture
Prints each problem with its time, merged into stretches.
"""
import gzip
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'blender', 'lib'))
import lanes  # noqa: E402  (the same depth lanes the renderer uses)

MPX = lanes.MPX
STREAM = (0.48 * 1920, 0.74 * 1920)

src = sys.argv[1]
M = json.load(gzip.open(src, 'rt') if src.endswith('.gz') else open(src))
fps = M['fps']
depth = lanes.compute(M['frames'], fps)
speaking = {}
for a in M.get('audio', []):
    for f in range(a['from'], a['from'] + a['durationInFrames']):
        speaking.setdefault(f, set()).add(a['character'])
problems = {}


def note(kind, f):
    problems.setdefault(kind, []).append(f)


for fr in M['frames']:
    f, ch = fr['f'], fr['chars']
    ids = list(ch)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            dx = abs(ch[a]['x'] - ch[b]['x']) * MPX
            dd = abs(depth[a][f] - depth[b][f])
            # bodies as ellipses: inside each other when both the stage and the depth distance are small
            rx = lanes.HALF.get(a, 0.2) + lanes.HALF.get(b, 0.2)
            ry = lanes.BODY.get(a, 0.2) + lanes.BODY.get(b, 0.2)
            if (dx / rx) ** 2 + (dd / ry) ** 2 < 0.55 and ch[a].get('y', 0) == ch[b].get('y', 0):
                note(f'{a} inside {b}', f)
    if fr['bg'] == 'stream':
        for who, d in ch.items():
            if STREAM[0] + 30 < d['x'] < STREAM[1] - 30 and abs(d.get('y', 0)) < 1:
                note(f'{who} standing in the stream', f)
    cam = fr['cam']
    half_view = 960 / cam['zoom']
    for who, d in ch.items():
        if who in speaking.get(f, ()) and abs(d['x'] - cam['x']) > half_view + 40:
            note(f'{who} talking out of the picture', f)
for ev in M.get('fx', []):
    mid = ev['from'] + ev['durationInFrames'] // 2
    fr = next((x for x in M['frames'] if x['f'] == mid), None)
    if fr is None:
        continue
    tx = ev['x1'] * 1920
    if abs(tx - fr['cam']['x']) > 960 / fr['cam']['zoom'] + 100:
        note(f"{ev['kind']} lands out of the picture", mid)


def stretches(fs):
    fs = sorted(set(fs))
    out, a, b = [], fs[0], fs[0]
    for f in fs[1:]:
        if f - b > 3:
            out.append((a, b))
            a = f
        b = f
    out.append((a, b))
    return out


if not problems:
    print('No 3D problems found.')
for kind, fs in sorted(problems.items(), key=lambda kv: -len(kv[1])):
    st = [(a, b) for a, b in stretches(fs) if b - a >= 6]  # ignore blips shorter than 0.2 s
    if not st:
        continue
    total = sum(b - a + 1 for a, b in st) / fps
    print(f'{kind}: {total:.1f} s in {len(st)} stretch(es): ' + ', '.join(f'{a / fps:.1f}-{b / fps:.1f}s' for a, b in st[:8]))
