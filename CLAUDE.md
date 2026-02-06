# Video Engine

Remotion-based video generation engine for the content pipeline. Generates polished 30-40 second marketing/hype videos with animated React components, sound effects, and background music.

## Quick Start

```bash
npm run dev          # Start Remotion Studio (localhost:3000)
npm run build        # Render default composition to out/video.mp4
npm run validate     # Validate a manifest against Zod schema
```

## Architecture

```
Manifest (JSON) → calculateMetadata → VideoFromManifest → Scene Components → MP4
```

- **Manifest-driven**: JSON manifest defines scenes, timing, audio, and theme
- **Audio-first**: Audio generated before video — durations drive the timeline
- **Component library**: Reusable animation primitives (TypewriterText, Terminal, AnimatedCard, etc.)
- **TransitionSeries**: Scenes connected via Remotion's transition system (fade, slide, wipe)

## Key Technical Rules

### Remotion Animation Rules (CRITICAL)
- ALL animations MUST use `useCurrentFrame()` — CSS transitions and Tailwind animation classes are **FORBIDDEN**
- Use `spring()` for organic motion, `interpolate()` for mapping value ranges
- Use string slicing for typewriter effects — never per-character opacity
- Always clamp interpolations: `extrapolateLeft: 'clamp', extrapolateRight: 'clamp'`
- Enter/exit pattern: `const scale = enterSpring - exitSpring`
- Prefer `makeTransform([scale(x), translateY(y)])` from `@remotion/animation-utils` over manual template strings
- Use `fitText()` from `@remotion/layout-utils` for dynamic text that may vary in length
- Spring presets are centralized in `src/lib/springs.ts` — import `SPRING_PRESETS` instead of inline configs

### Deprecated APIs
- `getAudioDurationInSeconds()` is **deprecated** — use `parseMedia()` from `@remotion/media-parser`

### Asset Loading
- Use `staticFile()` for assets in `public/` directory
- Audio files referenced in manifest via `cached` field (absolute paths or relative to public/)

## Remotion Package Toolkit

Installed packages beyond the core `remotion` + `@remotion/cli`:

| Package | API Surface | Use For |
|---------|------------|---------|
| `@remotion/transitions` | `TransitionSeries`, `fade`, `slide`, `wipe` | Scene-to-scene transitions |
| `@remotion/google-fonts` | `loadFont()`, `fontFamily` exports | Loading Google Fonts. **IMPORTANT**: Font family names may differ from Google's naming — e.g. "Source Sans 3" is registered as `"Source Sans Three"` |
| `@remotion/media-parser` | `parseMedia()` | Audio/video file metadata (replaces deprecated `getAudioDurationInSeconds`) |
| `@remotion/animation-utils` | `makeTransform`, `interpolateStyles`, `rotate`, `scale`, `translate` + 20 more transform helpers | Composable CSS transforms — replaces manual template string concatenation |
| `@remotion/layout-utils` | `measureText`, `fitText`, `fitTextOnNLines`, `fillTextBox` | Dynamic text measurement and fitting — prevents title overflow |
| `@remotion/noise` | `noise2D`, `noise3D`, `noise4D` | Perlin noise for grain overlays, organic motion. Frame-deterministic with seed |
| `@remotion/motion-blur` | `<MotionBlur>` wrapper component | Motion blur effect on fast-moving scenes (camera zooms) |
| `@remotion/preload` | Asset preloading | Prefetch audio/images ahead of timeline |
| `@remotion/captions` | Caption primitives | Subtitle/caption rendering with timing |
| `@remotion/lottie` | `<Lottie>` component | Embed Lottie JSON animations (from LottieFiles etc). Use `staticFile()` or fetch URL, pass to `animationData` prop |
| `@remotion/gif` | `<Gif>` component | Embed animated GIFs synced to timeline. Props: `src`, `fit`, `playbackRate` |
| `@remotion/tailwind` | Tailwind CSS support | Utility classes for layout/spacing/colors. **Do NOT use `animate-*` or `transition-*` classes** — only `useCurrentFrame()` animations |
| `@remotion/mcp` | `npx @remotion/mcp` CLI | MCP server that serves Remotion docs to AI editors. Not a runtime dependency |

## Project Structure

```
src/
├── index.ts                    # Entry: registerRoot()
├── Root.tsx                    # Composition registration with Zod schema
├── calculateMetadata.ts        # Dynamic duration from manifest
├── types/manifest.ts           # Zod schemas + TypeScript types
├── compositions/
│   └── VideoFromManifest.tsx   # Top-level orchestrator
├── scenes/                     # Scene renderers (one per manifest type)
│   ├── index.ts                # Registry: type string → component
│   ├── TitleCardScene.tsx
│   ├── TerminalScene.tsx
│   ├── TypewriterScene.tsx
│   ├── AnimatedCardScene.tsx
│   ├── CodeBlockScene.tsx
│   ├── SplitLayoutScene.tsx
│   ├── SplitIntroScene.tsx
│   └── CameraSequenceScene.tsx
├── components/                 # Reusable animation primitives
│   ├── TypewriterText.tsx
│   ├── AnimatedCard.tsx
│   ├── Terminal.tsx
│   ├── CodeBlock.tsx
│   ├── VSCodePanel.tsx
│   └── Cursor.tsx
└── lib/
    ├── timing.ts               # ms↔frames conversion
    ├── colors.ts               # Color utilities + theme defaults
    ├── springs.ts              # Spring animation presets
    ├── useViewportScale.ts     # Shared viewport scale hook
    └── highlightText.ts        # Highlighted text parsing
```

## Scene Type Registry

| Manifest Type | Component | Required Props |
|---------------|-----------|----------------|
| `title-card` | TitleCard | `title`, `subtitle` |
| `terminal` | Terminal | `commands[]` (text, delayMs, isOutput?) |
| `typewriter` | TypewriterText | `text` |
| `animated-card` | AnimatedCard | `headline` |
| `code-block` | CodeBlock | `code`, `language` |
| `split-layout` | SplitLayout | `left` (scene), `right` (scene) |
| `split-intro` | SplitIntro | `title`, `panel` (nested scene) |
| `camera-sequence` | CameraSequence | `keyframes[]`, `elements[]` |

## Manifest Schema

See `src/types/manifest.ts` for the full Zod schema. Key structure:

```json
{
  "meta": { "title": "...", "fps": 30, "width": 1920, "height": 1080 },
  "theme": { "bgColor": "#0f0f1a", "primaryColor": "#3b82f6", ... },
  "music": { "prompt": "...", "durationMs": 35000, "volume": 0.15 },
  "scenes": [
    { "id": "intro", "type": "title-card", "durationMs": 3000, "data": { ... } }
  ]
}
```

## ElevenLabs Integration

- **SFX**: `POST /v1/sound-generation` — 0.5-30s per clip, model `eleven_text_to_sound_v2`
- **Music**: `POST /v1/music` — 3s-600s, model `music_v1`, `force_instrumental: true`
- **API key**: `ELEVENLABS_API_KEY` in `.env` (see `.env.example`)
- **Caching**: Audio cached by prompt hash in `cache/audio/`

## Rendering

```bash
# Preview in Studio
npx remotion studio

# Render with custom manifest
npx remotion render VideoFromManifest --props='{"manifest": ...}' out/video.mp4

# Production quality render
npx remotion render VideoFromManifest \
  --codec=h264 --crf=18 \
  --audio-codec=aac --audio-bitrate=192k \
  --jpeg-quality=90 --color-space=bt709 \
  out/video.mp4
```

## Render Review Toolkit

After rendering a video, use these scripts to analyze quality and compare against reference profiles.

### Frame-by-Frame Comparison Process (Visual Style)

Use this process when tuning style parity (UI sizing, typography, camera behavior, transitions), independent of story timing.

1. Render current candidate:

```bash
npx remotion render VideoFromManifest out/video-engine-overhaul-720-v4.mp4 \
  --props='{"manifest": ...}'
```

2. Generate triptych comparison frames (`generated | reference | diff`):

```bash
bash scripts/frame-compare.sh \
  out/video-engine-overhaul-720-v4.mp4 \
  "docs/Twitter Video Download.mp4" \
  v1-720-v4 \
  out/compare-frames \
  30
```

3. Pull targeted stills from generated output for direct visual review:

```bash
mkdir -p out/review-v4
ffmpeg -y -ss 26 -i out/video-engine-overhaul-720-v4.mp4 -vframes 1 out/review-v4/generated-blue.jpg
ffmpeg -y -ss 17 -i out/video-engine-overhaul-720-v4.mp4 -vframes 1 out/review-v4/generated-purple.jpg
ffmpeg -y -ss 12 -i out/video-engine-overhaul-720-v4.mp4 -vframes 1 out/review-v4/generated-white.jpg
```

4. Review specific problem windows (example around the awkward second scene):
- `out/compare-frames/v1-720-v4/triptych/frame_00136.jpg`
- `out/compare-frames/v1-720-v4/triptych/frame_00137.jpg`
- `out/compare-frames/v1-720-v4/triptych/frame_00149.jpg`

5. Compare against reference using style criteria only:
- Continuous camera on same subject
- Transition behavior (no unintended fade/cross-scene ghosting)
- UI element sizing and placement
- Typography scale/weight/legibility
- Card margins, radius, and vertical alignment

6. Apply one focused change set, rerender, and repeat from step 2.

### Scripts

| Script | Purpose | Usage |
|--------|---------|-------|
| `scripts/analyze-audio.py` | Audio analysis (key, chords, mood, spectrum) | `python scripts/analyze-audio.py output.mp4` |
| `scripts/analyze-video.py` | Visual analysis (scenes, colors, layout, transitions) | `python scripts/analyze-video.py output.mp4` |
| `scripts/compare-audio.py` | Compare audio against reference profile | `python scripts/compare-audio.py output.mp4 data/reference-profiles/v1-insights.json` |
| `scripts/compare-video.py` | Compare visuals against reference profile | `python scripts/compare-video.py output.mp4 data/reference-profiles/v1-insights.json` |
| `scripts/review-render.py` | Full review (audio + visual + comparison + recommendations) | `python scripts/review-render.py output.mp4 -r data/reference-profiles/v1-insights.json` |

All scripts use `/opt/homebrew/bin/python3.14` and require `librosa`, `numpy`, `Pillow`.

### Reference Profiles

| Profile | Key | Mood | Use For |
|---------|-----|------|---------|
| `data/reference-profiles/v1-insights.json` | B Major, 92 BPM | Warm, confident, achievement | Stats/promo videos |
| `data/reference-profiles/v2-chrome-vscode.json` | C Major, 96 BPM | Clean, positive, optimistic | Feature demo videos |

### End-to-End Review (One Command)

```bash
python scripts/review-render.py output/my-video.mp4 \
  --reference data/reference-profiles/v1-insights.json \
  --output reviews/my-video-review.md
```

Produces a rich markdown report with:
- Audio analysis (key, chords, mood, spectrum)
- Visual analysis (scenes, colors, layout, transitions)
- Comparison scorecard (PASS/WARN/FAIL per dimension)
- Actionable recommendations for any issues found
- Raw JSON data in collapsible sections

### Agent Review Loop (Tool-Based)

When reviewing a render as a Claude Code agent, follow this iterative loop:

```
1. RENDER: npx remotion render src/index.ts VideoFromManifest --props manifest.json
2. ANALYZE: python scripts/review-render.py output.mp4 -r data/reference-profiles/v1-insights.json -o review.md
3. READ: Read review.md — check the Verdict and Recommendations sections
4. FIX: Address any FAIL/WARN items:
   - Audio mood wrong → Update ElevenLabs prompt, regenerate audio
   - Colors wrong → Update theme in manifest
   - Layout wrong → Adjust scene components
   - Timing wrong → Update scene durations in manifest
5. RE-RENDER: Go back to step 1
6. DONE: When verdict is PASS
```

**Individual tool calls for targeted investigation:**

```bash
# Quick audio mood check
python scripts/analyze-audio.py output.mp4 --json-only | python -c "
import json,sys; d=json.load(sys.stdin)
print(f'Key: {d[\"key\"][\"name\"]} {d[\"key\"][\"mode\"]}')
print(f'Mood: {d[\"mood\"][\"overall\"]}')
print(f'MFCC2: {d[\"mood\"][\"mfcc2_slope\"]:+.1f} ({\"bright\" if d[\"mood\"][\"mfcc2_slope\"] > 0 else \"dark\"})')
"

# Quick visual scene count check
python scripts/analyze-video.py output.mp4 --json-only | python -c "
import json,sys; d=json.load(sys.stdin)
print(f'Scenes: {d[\"summary\"][\"scene_count\"]}')
print(f'Background: {d[\"summary\"][\"primary_background\"]}')
print(f'Accents: {d[\"summary\"][\"accent_colors\"]}')
"

# Full comparison with exit code for CI
python scripts/compare-audio.py output.mp4 data/reference-profiles/v1-insights.json --strict
echo "Exit code: $?"
```

### What the Agent Should Check

After reading a review report, prioritize fixes in this order:

1. **Critical (FAIL):** Key mode mismatch, resolution wrong — these fundamentally break the video
2. **Important (WARN):** Wrong mood, colors off, timing issues — noticeable quality problems
3. **Nice-to-have:** Minor spectral differences, slight layout variations — polish items

**Mood is the #1 audio issue.** If the music sounds "dark" or "moody" instead of "positive" and "uplifting", the whole video feels wrong. Check:
- Key mode: Must be Major (not Minor)
- MFCC2: Must be positive (bright harmonics, not dark)
- Chord progression: Should use major chords predominantly

**Background color is the #1 visual issue.** The dark `#0A0A0A` background is the signature look. If the background is lighter or colored, everything looks off.

## Related Projects

| Project | Path | Relationship |
|---------|------|-------------|
| Blog (content pipeline) | `~/dev/ai/blog/` | Orchestrates via `/content-video` skill |
| Blog frontend | `~/dev/frontend/dan-malone.com/` | Target project for video themes |

## Plans & Docs

- Implementation plan: `docs/plans/2026-02-06-feat-remotion-video-pipeline-plan.md`
- Brainstorm: `docs/brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md`
