#!/usr/bin/env bash
# Elsas Vinterland, episode 1 in 3D (Linux/macOS). Stop with Ctrl+C; run again to carry on.
#   blender/render-ep01-3d.sh [eevee|cycles|preview]
#   blender/render-ep01-3d.sh test [eevee|cycles|preview]   # first 11 s only: check the look and the s/frame
set -euo pipefail
cd "$(dirname "$0")/.."
MODE="${1:-eevee}"
if [ "$MODE" = test ]; then
  blender -b --factory-startup --python-exit-code 1 -P blender/animate3d.py -- blender/episodes/ep01/motion3d.json.gz --mode "${2:-eevee}" --size 1920x1080 --to 329 --redo --out out/3d/ep01-test
  blender -b --factory-startup --python-exit-code 1 -P blender/encode3d.py -- out/3d/ep01-test blender/episodes/ep01/audio.m4a out/3d/ep01-test.mp4
  echo "Done: out/3d/ep01-test.mp4 (seconds per frame x 11900 = the time for the whole episode)"
  exit 0
fi
blender -b --factory-startup --python-exit-code 1 -P blender/animate3d.py -- blender/episodes/ep01/motion3d.json.gz --mode "$MODE" --size 1920x1080 --out out/3d/ep01
blender -b --factory-startup --python-exit-code 1 -P blender/encode3d.py -- out/3d/ep01 blender/episodes/ep01/audio.m4a out/3d/elsas-vinterland-ep01-3d.mp4
echo "Done: out/3d/elsas-vinterland-ep01-3d.mp4"
