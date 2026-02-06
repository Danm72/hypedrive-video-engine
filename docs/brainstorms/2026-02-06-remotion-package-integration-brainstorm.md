# Brainstorm: Remotion Package Integration

**Date:** 2026-02-06
**Status:** Approved

## What We're Building

A systematic integration of 9 newly installed Remotion packages into the video engine, organized as a foundation-first rollout in 4 phases:

1. **DX cleanup** — Replace manual transform strings, add text fitting, preload assets
2. **Tailwind migration** — Full adoption of `@remotion/tailwind` across all components
3. **New scene types** — `lottie` and `gif` scene types expanding manifest capabilities
4. **Visual effects** — Global noise grain overlay and motion blur on camera transitions

## Why This Approach

Foundation-first (Approach A) was chosen over value-first or parallel streams because:
- Tailwind migration is the biggest refactor — doing it before adding new scenes means nothing is written twice
- DX cleanup (makeTransform, fitText, preload) is low-risk and warms up the codebase
- New scene types written in Tailwind from the start
- Visual effects layer goes last as the cinematic polish pass

## Key Decisions

- **Noise grain**: Global overlay at composition level, not per-scene opt-in. Configurable intensity via manifest `meta` or theme.
- **Captions**: Dropped entirely — no narration/voiceover on roadmap.
- **Tailwind**: Full adoption — all existing components migrated, not just new code. Animation classes (`animate-*`, `transition-*`) remain forbidden per Remotion rules.
- **@remotion/mcp**: Dev-time tool only, no code changes. Configure in editor MCP settings.
- **@remotion/three, @remotion/skia, @remotion/rive**: Not installing — overkill for current scene types.

## Phase 1: DX Cleanup

### makeTransform() adoption
Replace 13 manual transform template strings across 7 files with composable `makeTransform([scale(x), translateY(y)])` from `@remotion/animation-utils`.

Files affected:
- `src/components/AnimatedCard.tsx` (1 site)
- `src/components/Terminal.tsx` (1 site)
- `src/components/CodeBlock.tsx` (1 site)
- `src/components/VSCodePanel.tsx` (2 sites)
- `src/scenes/CameraSequenceScene.tsx` (2 sites)
- `src/scenes/SplitIntroScene.tsx` (2 sites)
- `src/scenes/TitleCardScene.tsx` (2 sites)
- `src/compositions/VideoFromManifest.tsx` (2 sites — ScaleSlide + Zoom presentations)

### fitText() for overflow prevention
Add `fitText()` / `fitTextOnNLines()` from `@remotion/layout-utils` to scenes with hard-coded font sizes and variable-length text:
- `TitleCardScene` — `fontSize: 82` with no overflow handling
- `SplitIntroScene` — `fontSize: 64` / `56` / `40` with no overflow handling
- `AnimatedCard` — description text with fixed size and `maxWidth: 76%`

### preloadAudio() in VideoFromManifest
Add `preloadAudio()` calls from `@remotion/preload` for music and per-scene SFX at the composition level, before the TransitionSeries renders.

## Phase 2: Tailwind Migration

- Set up `@remotion/tailwind` (v4) in `remotion.config.ts`
- Migrate all inline `style` objects to Tailwind utility classes across all components and scenes
- Strict rule: NO `animate-*` or `transition-*` classes — only layout, spacing, typography, colors
- Components to migrate: AnimatedCard, Terminal, CodeBlock, VSCodePanel, TypewriterText, Cursor, PixelMascot, BrowserWindow
- Scenes to migrate: TitleCardScene, TerminalScene, TypewriterScene, AnimatedCardScene, CodeBlockScene, SplitIntroScene, CameraSequenceScene, SpriteScene
- Compositions: VideoFromManifest (ScaleSlide, Zoom presentations)

## Phase 3: New Scene Types

### `lottie` scene type
- New file: `src/scenes/LottieScene.tsx`
- Register as `'lottie'` in `SCENE_REGISTRY`
- Manifest data: `{ src: string, style?: object }`
- Uses `<Lottie>` component with `staticFile()` for local files or fetch for URLs
- Handles async loading with `delayRender`/`continueRender`
- Automatically embeddable in `split-layout` and `camera-sequence`

### `gif` scene type
- New file: `src/scenes/GifScene.tsx`
- Register as `'gif'` in `SCENE_REGISTRY`
- Manifest data: `{ src: string, fit?: 'contain' | 'cover' | 'fill', playbackRate?: number }`
- Uses `<Gif>` component synced to timeline
- Automatically embeddable in `split-layout` and `camera-sequence`

## Phase 4: Visual Effects

### Global noise grain overlay
- New component: `src/components/NoiseGrain.tsx`
- Uses `noise2D()` from `@remotion/noise` with frame-driven seed for deterministic grain
- Rendered as a full-screen overlay in `VideoFromManifest.tsx`, above the TransitionSeries
- Subtle opacity (~0.03-0.05) for texture without distraction
- Adds depth to the flat `#0a0a0a` backgrounds

### Motion blur on camera transitions
- Wrap fast-moving camera keyframe transitions in `<MotionBlur>` from `@remotion/motion-blur`
- Apply in `CameraSequenceScene` when velocity between keyframes exceeds a threshold
- Also consider wrapping `ScaleSlidePresentation` and `ZoomPresentation` transitions

## Open Questions

- Should noise grain intensity be configurable via manifest `meta` or `theme`? Or just a hardcoded subtle default?
- For Tailwind migration: v3 (`@remotion/tailwind`) or v4 (`@remotion/tailwind-v4`)? We installed v3; v4 may be more future-proof.
- Should `fitText()` enforce a minimum font size floor, or scale down indefinitely?

## Packages NOT Being Used

| Package | Reason |
|---------|--------|
| `@remotion/captions` | No narration/voiceover planned |
| `@remotion/three` | 3D scenes overkill for current types |
| `@remotion/skia` | Complex setup, React Native dependency |
| `@remotion/rive` | Lottie covers same use case with bigger ecosystem |
| `@remotion/animated-emoji` | Novelty, not core |
