#!/usr/bin/env bash

set -euo pipefail

if [[ $# -lt 4 ]]; then
  cat <<'EOF'
Usage: scripts/frame-compare.sh <generated.mp4> <reference.mp4> <label> <output-dir> [fps]

Creates:
  - <output-dir>/<label>/side-by-side.mp4
  - <output-dir>/<label>/triptych/frame_00001.jpg ...

Triptych layout:
  [generated | reference | diff]
EOF
  exit 1
fi

GEN="$1"
REF="$2"
LABEL="$3"
OUT_ROOT="$4"
FPS="${5:-30}"

OUT_DIR="${OUT_ROOT}/${LABEL}"
FRAMES_DIR="${OUT_DIR}/triptych"
mkdir -p "${FRAMES_DIR}"

MIN_DURATION="$(python3 - <<'PY' "$GEN" "$REF"
import json
import subprocess
import sys

def dur(path: str) -> float:
    cmd = [
        "ffprobe",
        "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=duration",
        "-of", "json",
        path,
    ]
    raw = subprocess.check_output(cmd, text=True)
    data = json.loads(raw)
    return float(data["streams"][0]["duration"])

g = dur(sys.argv[1])
r = dur(sys.argv[2])
print(f"{min(g, r):.6f}")
PY
)"

echo "==> ${LABEL}"
echo "Generated: ${GEN}"
echo "Reference: ${REF}"
echo "Using min duration: ${MIN_DURATION}s at ${FPS} fps"

# Quick scrub video with labels
ffmpeg -y \
  -i "${GEN}" \
  -i "${REF}" \
  -filter_complex "\
    [0:v]trim=duration=${MIN_DURATION},fps=${FPS},scale=960:540,setsar=1,drawtext=text='GENERATED':x=20:y=20:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[g]; \
    [1:v]trim=duration=${MIN_DURATION},fps=${FPS},scale=960:540,setsar=1,drawtext=text='REFERENCE':x=20:y=20:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6[r]; \
    [g][r]hstack=inputs=2[out]" \
  -map "[out]" \
  -c:v libx264 \
  -pix_fmt yuv420p \
  "${OUT_DIR}/side-by-side.mp4"

# Frame-by-frame triptych images: generated | reference | diff
ffmpeg -y \
  -i "${GEN}" \
  -i "${REF}" \
  -filter_complex "\
    [0:v]trim=duration=${MIN_DURATION},fps=${FPS},scale=960:540,setsar=1[g]; \
    [1:v]trim=duration=${MIN_DURATION},fps=${FPS},scale=960:540,setsar=1[r]; \
    [g]split=2[g_for_diff][g_for_label]; \
    [r]split=2[r_for_diff][r_for_label]; \
    [g_for_diff][r_for_diff]blend=all_mode=difference,eq=contrast=2.4:brightness=0.03[diff]; \
    [g_for_label]drawtext=text='GENERATED':x=20:y=20:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6[g2]; \
    [r_for_label]drawtext=text='REFERENCE':x=20:y=20:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6[r2]; \
    [diff]drawtext=text='DIFF':x=20:y=20:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6[d2]; \
    [g2][r2][d2]hstack=inputs=3[out]" \
  -map "[out]" \
  -q:v 3 \
  "${FRAMES_DIR}/frame_%05d.jpg"

FRAME_COUNT="$(find "${FRAMES_DIR}" -type f -name 'frame_*.jpg' | wc -l | tr -d ' ')"
echo "Wrote ${FRAME_COUNT} frames to ${FRAMES_DIR}"
