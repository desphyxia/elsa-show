#!/usr/bin/env bash
# Elsas Vinterland, episode 1 in 3D (Linux/macOS). Stop with Ctrl+C; run again to carry on.
#   blender/render-ep01-3d.sh [eevee|cycles|preview]
set -euo pipefail
cd "$(dirname "$0")/.."
MODE="${1:-eevee}"
blender -b --factory-startup -P blender/animate3d.py -- blender/episodes/ep01/motion3d.json.gz --mode "$MODE" --size 1920x1080 --out out/3d/ep01
blender -b --factory-startup -P blender/encode3d.py -- out/3d/ep01 blender/episodes/ep01/audio.m4a out/3d/elsas-vinterland-ep01-3d.mp4
echo "Done: out/3d/elsas-vinterland-ep01-3d.mp4"
