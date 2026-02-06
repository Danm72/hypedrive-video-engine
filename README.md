# video-engine

Manifest-driven video generation with [Remotion](https://www.remotion.dev/), plus a verification toolchain for visual/audio quality checks.

## Reference source

- Tweet being reproduced: [x.com/trq212/status/2019481302404042940](https://x.com/trq212/status/2019481302404042940?s=20)

## What this repo does

- Renders videos from JSON manifests (`public/manifests/*.json`)
- Supports reusable scene types, transitions, theme settings, and timing
- Optionally generates SFX/music via ElevenLabs and caches outputs
- Verifies rendered output with automated audio + visual analysis/comparison scripts

## Requirements

- Node.js 20+
- npm
- Python 3.10+
- `ffmpeg` + `ffprobe` available in `PATH`
- Python packages for verification scripts:
  - `numpy`
  - `librosa`
  - `Pillow`

Install Python deps:

```bash
python3 -m pip install numpy librosa Pillow
```

## Setup

```bash
npm install
cp .env.example .env
```

Set `ELEVENLABS_API_KEY` in `.env` only if you plan to run audio generation.

## Quick usage

Start Remotion Studio:

```bash
npm run dev
```

Validate manifest:

```bash
npm run validate -- public/manifests/twitter-insights.json
```

Render with production defaults:

```bash
scripts/render.sh public/manifests/twitter-insights.json
```

Default output goes to:

- `out/<title-slug>/<title-slug>-<timestamp>.mp4`

## Manifest basics

A manifest includes:

- `meta`: title, fps, width, height, loop
- `theme`: colors + fonts
- `music` (optional): prompt, duration, volume, cached path
- `scenes[]`: ordered scene definitions with `id`, `type`, `durationMs`, `data`, optional `transition`, optional `audio[]`

Schema source:

- `src/types/manifest.ts`

## Audio generation workflow

Generate and cache audio from manifest prompts:

```bash
npm run generate-audio -- public/manifests/twitter-insights.json
```

Useful flags:

- `--dry-run`: estimate jobs/costs without API calls
- `--yes`: skip confirmation prompt

What it updates:

- Writes generated files into `public/audio/sfx` and `public/audio/music`
- Updates `cached` fields in the manifest
- Updates `public/audio/index.json`

## Verification workflows

### End-to-end review (recommended)

Run one command after render:

```bash
python3 scripts/review-render.py out/video.mp4 --reference data/reference-profiles/v1-insights.json --output out/reviews/video-review.md
```

What it runs internally:

- `scripts/analyze-audio.py`
- `scripts/analyze-video.py`
- `scripts/compare-audio.py` (when `--reference` is provided)
- `scripts/compare-video.py` (when `--reference` is provided)

Exit behavior:

- `0` for PASS or WARN
- non-zero for FAIL

### Individual checks

Audio analysis:

```bash
python3 scripts/analyze-audio.py out/video.mp4 --output out/audits/audio.json
```

Visual analysis:

```bash
python3 scripts/analyze-video.py out/video.mp4 --output out/audits/visual.json --extract-frames out/ref-frames
```

Audio comparison against profile:

```bash
python3 scripts/compare-audio.py out/video.mp4 data/reference-profiles/v1-insights.json --output out/comparisons/audio-compare.json
```

Visual comparison against profile:

```bash
python3 scripts/compare-video.py out/video.mp4 data/reference-profiles/v1-insights.json --output out/comparisons/visual-compare.json
```

Strict comparison mode:

```bash
python3 scripts/compare-audio.py out/video.mp4 data/reference-profiles/v1-insights.json --strict
python3 scripts/compare-video.py out/video.mp4 data/reference-profiles/v1-insights.json --strict
```

Frame-by-frame visual diff between two videos:

```bash
scripts/frame-compare.sh out/generated.mp4 out/reference.mp4 review out/comparisons 30
```

Outputs:

- `out/comparisons/review/side-by-side.mp4`
- `out/comparisons/review/triptych/frame_*.jpg`

## Script index

- `scripts/render.sh`: validate + render with production settings
- `scripts/validate-manifest.ts`: schema + scene type + cached asset checks
- `scripts/generate-audio.ts`: generate/cached SFX/music from manifest prompts
- `scripts/analyze-audio.py`: detailed audio feature extraction
- `scripts/analyze-video.py`: scene/color/layout/motion visual analysis
- `scripts/compare-audio.py`: generated vs reference audio scorecard
- `scripts/compare-video.py`: generated vs reference visual scorecard
- `scripts/review-render.py`: combined markdown/json quality report
- `scripts/frame-compare.sh`: side-by-side + diff-frame artifacts
