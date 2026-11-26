"""Rendered frames + the episode's sound -> MP4 (H.264 + AAC), inside Blender (no other tools needed).

  blender -b --factory-startup -P blender/encode3d.py -- out/3d/ep01 blender/episodes/ep01/audio.m4a out/3d/ep01.mp4 [--fps 30]

Frames are frame-NNNNN.png (from blender/animate3d.py). If only every Nth frame was rendered, each is
held for N frames, so the timing still matches the sound.
"""
import os
import re
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
frames_dir, audio, out = argv[0], argv[1], argv[2]
fps = int(argv[argv.index('--fps') + 1]) if '--fps' in argv else 30

files = sorted(f for f in os.listdir(frames_dir) if re.fullmatch(r'frame-\d{5}\.png', f))
if not files:
    sys.exit(f'no frames in {frames_dir}')
nums = [int(f[6:11]) for f in files]
first = nums[0]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = fps
scene.render.resolution_percentage = 100
ed = scene.sequence_editor_create()
# one image strip per rendered frame, each held until the next one (so gaps keep the timing)
for i, (n, f) in enumerate(zip(nums, files)):
    nxt = nums[i + 1] if i + 1 < len(nums) else n + 1
    st = ed.strips.new_image(name=f'f{n}', filepath=os.path.join(os.path.abspath(frames_dir), f), channel=1, frame_start=n - first + 1)
    st.frame_final_duration = nxt - n
    if i == 0:
        w, h = st.elements[0].orig_width, st.elements[0].orig_height
snd = ed.strips.new_sound(name='sound', filepath=os.path.abspath(audio), channel=2, frame_start=1)
scene.frame_start = 1
scene.frame_end = nums[-1] - first + 1
scene.render.resolution_x, scene.render.resolution_y = (w or 1920), (h or 1080)
im = scene.render.image_settings
im.media_type = 'VIDEO'
im.file_format = 'FFMPEG'
ff = scene.render.ffmpeg
ff.format = 'MPEG4'
ff.codec = 'H264'
ff.constant_rate_factor = 'HIGH'
ff.ffmpeg_preset = 'GOOD'
ff.audio_codec = 'AAC'
ff.audio_bitrate = 192
ff.audio_mixrate = 48000
ff.audio_channels = 'STEREO'
scene.render.filepath = os.path.abspath(out)
scene.render.use_file_extension = False
bpy.ops.render.render(animation=True)
print('WROTE', out, len(files), 'frames')
