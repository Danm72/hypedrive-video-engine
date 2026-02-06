#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

usage() {
  cat <<EOF
Usage: $(basename "$0") [MANIFEST] [OUTPUT]

Render a Remotion video from a JSON manifest with production quality settings.

Arguments:
  MANIFEST  Path to manifest JSON file (default: public/manifests/demo.json)
  OUTPUT    Output video path (default: out/{title-slug}/{title-slug}-{timestamp}.mp4)

Options:
  -h, --help  Show this help message

Examples:
  $(basename "$0")                                    # auto-named output
  $(basename "$0") public/manifests/custom.json       # auto-named from manifest title
  $(basename "$0") public/manifests/custom.json out/custom.mp4  # explicit output
EOF
}

# Handle --help / -h anywhere in args
for arg in "$@"; do
  if [[ "$arg" == "--help" || "$arg" == "-h" ]]; then
    usage
    exit 0
  fi
done

MANIFEST="${1:-public/manifests/demo.json}"

# Resolve manifest path from project root
cd "$PROJECT_DIR"
if [[ "$MANIFEST" != /* ]]; then
  MANIFEST="$PROJECT_DIR/$MANIFEST"
fi

# Determine output path
if [[ -n "${2:-}" ]]; then
  OUTPUT="$2"
else
  TITLE=$(jq -r '.meta.title // "untitled"' "$MANIFEST" 2>/dev/null || echo "untitled")
  SLUG=$(echo "$TITLE" | tr '[:upper:]' '[:lower:]' | tr ' ' '-' | sed 's/[^a-z0-9-]//g' | sed 's/--*/-/g' | sed 's/^-//;s/-$//')
  SLUG="${SLUG:-untitled}"
  TIMESTAMP=$(date +"%Y%m%d-%H%M%S")
  OUTPUT="out/${SLUG}/${SLUG}-${TIMESTAMP}.mp4"
fi

if [[ "$OUTPUT" != /* ]]; then
  OUTPUT="$PROJECT_DIR/$OUTPUT"
fi

# Verify manifest exists
if [[ ! -f "$MANIFEST" ]]; then
  echo "Error: Manifest not found: $MANIFEST" >&2
  exit 1
fi

# Create output directory if needed
OUTPUT_DIR="$(dirname "$OUTPUT")"
mkdir -p "$OUTPUT_DIR"

echo "==> Validating manifest: $MANIFEST"
if ! npx tsx scripts/validate-manifest.ts "$MANIFEST"; then
  echo "Error: Manifest validation failed" >&2
  exit 1
fi

echo "==> Rendering video..."
echo "    Manifest: $MANIFEST"
echo "    Output:   $OUTPUT"
echo ""

npx remotion render VideoFromManifest \
  --props="$(jq -c '{manifest: .}' "$MANIFEST")" \
  --codec=h264 \
  --crf=18 \
  --audio-codec=aac \
  --audio-bitrate=192k \
  --jpeg-quality=90 \
  --color-space=bt709 \
  "$OUTPUT"

echo ""
echo "==> Render complete"

# Report file size
if [[ -f "$OUTPUT" ]]; then
  FILE_SIZE=$(du -h "$OUTPUT" | cut -f1)
  echo "    File: $OUTPUT"
  echo "    Size: $FILE_SIZE"

  # Report duration via ffprobe if available
  if command -v ffprobe &>/dev/null; then
    DURATION=$(ffprobe -v error -show_entries format=duration \
      -of default=noprint_wrappers=1:nokey=1 "$OUTPUT" 2>/dev/null || true)
    if [[ -n "$DURATION" ]]; then
      printf "    Duration: %.1fs\n" "$DURATION"
    fi
  fi
fi
