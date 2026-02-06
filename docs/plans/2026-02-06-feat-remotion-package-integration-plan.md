---
title: "feat: Remotion Package Integration"
type: feat
date: 2026-02-06
---

# Remotion Package Integration

## Overview

Systematic integration of 9 Remotion packages into the video engine in 4 phases: DX cleanup, Tailwind migration, new scene types, and visual effects. Foundation-first approach — each phase builds on the previous.

## Problem Statement

The codebase has accumulated technical debt from rapid development:
- 13 manual CSS transform template strings that are fragile and hard to read
- Hard-coded font sizes that overflow on long text
- No asset preloading (audio stutters in Studio preview)
- Zero CSS infrastructure (all inline styles, no utility classes)
- Flat visual style with no grain/texture depth
- No Lottie or GIF scene types despite having the infrastructure to support them

## Proposed Solution

4-phase rollout using newly installed packages:

```
Phase 1 (DX) ──> Phase 2 (Tailwind) ──> Phase 3 (New Scenes) ──> Phase 4 (Effects)
```

Brainstorm: `docs/brainstorms/2026-02-06-remotion-package-integration-brainstorm.md`

---

## Phase 1: DX Cleanup

### 1.1 Replace manual transforms with `makeTransform()`

Replace 13 manual CSS transform template strings with composable `makeTransform()` from `@remotion/animation-utils`. This is a mechanical 1:1 refactor.

**Files (13 sites):**

| File | Line | Before | After |
|------|------|--------|-------|
| `src/components/AnimatedCard.tsx` | 97 | `` `scale(${s}) translateY(${y}px)` `` | `makeTransform([scale(s), translateY(y)])` |
| `src/components/Terminal.tsx` | 87 | `` `translateY(${y}px) scale(${s})` `` | `makeTransform([translateY(y), scale(s)])` |
| `src/components/CodeBlock.tsx` | 49 | `` `scale(${enter})` `` | `makeTransform([scale(enter)])` |
| `src/components/VSCodePanel.tsx` | 55 | `` `scale(${...})` `` | `makeTransform([scale(...)])` |
| `src/components/VSCodePanel.tsx` | 107 | `` `translateY(${...}px)` `` | `makeTransform([translateY(...)])` |
| `src/compositions/VideoFromManifest.tsx` | 68 | `` `translateY(${y}px) scale(${s})` `` | `makeTransform([translateY(y), scale(s)])` |
| `src/compositions/VideoFromManifest.tsx` | 109 | `` `scale(${s})` `` | `makeTransform([scale(s)])` |
| `src/scenes/CameraSequenceScene.tsx` | 66 | `` `translate(${x}px, ${y}px) scale(${s})` `` | `makeTransform([translate(x, y), scale(s)])` |
| `src/scenes/CameraSequenceScene.tsx` | 129 | `` `scale(${s})` `` | `makeTransform([scale(s)])` |
| `src/scenes/TitleCardScene.tsx` | 58 | `` `scale(${s}) translateY(${y}px)` `` | `makeTransform([scale(s), translateY(y)])` |
| `src/scenes/TitleCardScene.tsx` | 72 | `` `translateY(${y}px)` `` | `makeTransform([translateY(y)])` |
| `src/scenes/SplitIntroScene.tsx` | 56 | `` `translateX(${x}px)` `` | `makeTransform([translateX(x)])` |
| `src/scenes/SplitIntroScene.tsx` | 112 | `` `translateX(${x}px) scale(${s})` `` | `makeTransform([translateX(x), scale(s)])` |

**Acceptance criteria:**
- [ ] All 13 transform sites use `makeTransform()`
- [ ] `npx tsc --noEmit` passes
- [ ] Render demo.json — output is visually identical to before

### 1.2 Add `fitText()` for overflow prevention

Add `fitText()` from `@remotion/layout-utils` to scenes with hard-coded font sizes and variable-length text.

**New helper: `src/lib/useContainerWidth.ts`**

Each scene has a different container geometry. Create a helper that computes the available text width:

```typescript
// Returns pixel width available for text in each scene type
function getTextContainerWidth(params: {
  videoWidth: number;
  scene: 'title-card' | 'split-intro' | 'animated-card';
  panelWidth?: number;  // for split-intro (default 0.55)
  padding?: number;     // outer padding
  gap?: number;         // flex gap
}): number
```

**Apply to 3 scenes:**

| Scene | Current | With fitText |
|-------|---------|-------------|
| `TitleCardScene.tsx` | `fontSize: 82` fixed | `fitText({text, withinWidth, fontFamily, fontWeight}).fontSize` capped at max 82 |
| `SplitIntroScene.tsx` | `fontSize: 64` / `56` / `40` fixed | `fitText()` for title + highlightLine, capped at respective maxes |
| `AnimatedCard.tsx` | `fontSize: 88 * viewportScale` | `fitText()` for headline, multiplied by viewportScale, capped at max 88 |

**Rules:**
- Minimum font size floor: 24px (never illegibly small)
- Maximum stays at current hard-coded value (cap, not replace)
- `fitText()` called once per render (not per frame) — font is loaded synchronously in Root.tsx
- `withinWidth` computed from `useVideoConfig()` + scene layout params

**Acceptance criteria:**
- [ ] Long titles (50+ chars) shrink to fit without overflow
- [ ] Short titles still render at the original hard-coded max size
- [ ] Works at both 1080p and 720p

### 1.3 Add `preloadAudio()` in VideoFromManifest

Add `preloadAudio()` from `@remotion/preload` for music and per-scene SFX.

**Location:** `src/compositions/VideoFromManifest.tsx`, inside a `useEffect` hook before the return.

```typescript
useEffect(() => {
  const cleanups: (() => void)[] = [];

  if (manifest.music?.cached) {
    cleanups.push(preloadAudio(resolveAudioSrc(manifest.music.cached)));
  }

  for (const scene of manifest.scenes) {
    for (const cue of scene.audio ?? []) {
      if (cue.cached) {
        cleanups.push(preloadAudio(resolveAudioSrc(cue.cached)));
      }
    }
  }

  return () => cleanups.forEach(fn => fn());
}, [manifest]);
```

**Notes:**
- `preloadAudio()` only helps in Studio/Player preview, not CLI render
- Returns an `unpreload` cleanup function — call on unmount
- Safe with `staticFile()` paths — `resolveAudioSrc()` already handles resolution

**Acceptance criteria:**
- [ ] No errors when manifest has no audio
- [ ] Audio plays without stutter in Studio preview on first scrub

---

## Phase 2: Tailwind Migration

### 2.1 Setup `@remotion/tailwind`

**Files to create/modify:**

1. **`remotion.config.ts`** — add webpack override:
```typescript
import {enableTailwind} from '@remotion/tailwind';

Config.overrideWebpackConfig((currentConfiguration) => {
  return enableTailwind(currentConfiguration);
});
```

2. **`tailwind.config.js`** — create at project root:
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
```

3. **`src/style.css`** — create CSS entry:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

4. **`src/Root.tsx`** — import CSS entry:
```typescript
import './style.css';
```

**Spike first:** Before migrating any styles, verify the setup works:
- Add a single `className="flex"` to one element
- Confirm it renders correctly in Studio AND CLI render
- If the spike fails, investigate before proceeding

**Acceptance criteria:**
- [ ] `tailwind.config.js` exists with correct content paths
- [ ] `src/style.css` exists with Tailwind directives
- [ ] CSS imported in `src/Root.tsx`
- [ ] Spike test passes: one Tailwind class renders correctly

### 2.2 Migrate static styles to Tailwind

**Scope rules (CRITICAL — defines what migrates):**

| Style category | Migrates? | Reason |
|---------------|-----------|--------|
| Layout: `display: 'flex'`, `position: 'absolute'`, `overflow` | Yes | Pure static, no runtime values |
| Spacing: `padding: 20`, `margin: 0`, `gap: 24` when hardcoded | Yes | Static pixel values |
| Typography: `fontWeight: 600`, `textAlign: 'center'`, `lineHeight: 1.08` | Yes | Static values |
| Hardcoded colors: `backgroundColor: '#181716'`, `color: '#8b949e'` | Yes | Not from theme |
| Border radius: `borderRadius: 14` | Yes | Static |
| Theme colors: `theme.bgColor`, `theme.textColor`, `theme.accentColor` | **No** | Runtime manifest values |
| Viewport-scaled: `fontSize: 24 * viewportScale` | **No** | Runtime computed |
| Frame-animated: `transform`, `opacity` from spring/interpolate | **No** | Changes every frame |
| Dynamic position: `left: '${x}%'`, `width: '${w}%'` | **No** | Runtime computed |

**When an element has BOTH static and dynamic styles:**
- If mostly dynamic (3+ dynamic props) → keep ALL styles inline for co-location
- If mostly static with 1-2 dynamic props → split: static to `className`, dynamic to `style`
- Wrapper/container divs with purely static styles → always migrate to `className`

**Estimated scope:** ~25-30 style sites across 20 files (reduced from initial 50 estimate after excluding theme colors, viewport-scaled values, and mixed elements).

**Migration order** (by complexity, simplest first):
1. Scene wrapper files (1 style each): TerminalScene, AnimatedCardScene, TypewriterScene, CodeBlockScene, SpriteScene, VSCodePanelScene, BrowserWindowScene
2. Composition-level: VideoFromManifest outer `<AbsoluteFill>`
3. Components with mixed styles: Terminal, AnimatedCard, CodeBlock, VSCodePanel, TypewriterText, BrowserWindow
4. Scenes with layout: TitleCardScene, SplitIntroScene, SplitLayoutScene, CameraSequenceScene

**FORBIDDEN classes:** `animate-*`, `transition-*`, `duration-*`, `ease-*`, `delay-*` — anything time-based

**Acceptance criteria:**
- [ ] All purely-static wrapper styles use Tailwind classes
- [ ] Mixed elements follow the splitting rule above
- [ ] No `animate-*` or `transition-*` classes anywhere
- [ ] `npx tsc --noEmit` passes
- [ ] Render demo.json — output is visually identical to pre-migration

---

## Phase 3: New Scene Types

### 3.1 `lottie` scene type

**New file:** `src/scenes/LottieScene.tsx`

**Manifest data schema:**
```json
{
  "type": "lottie",
  "data": {
    "src": "animations/confetti.json",
    "loop": false,
    "speed": 1,
    "style": { "width": "50%", "height": "50%" }
  }
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `src` | string | required | Path to Lottie JSON (via `staticFile()`) or full URL |
| `loop` | boolean | `false` | Whether to loop the animation |
| `speed` | number | `1` | Playback speed multiplier |
| `style` | object | `{}` | Optional CSS styles passed to `<Lottie>` |

**Implementation pattern:**
- Uses `delayRender('Loading Lottie animation')` + `continueRender(handle)` — first async loader in the codebase
- `cancelRender(err)` on fetch failure — fail fast in CI
- Timeout: use Remotion's default 30s (sufficient for local files, reasonable for CDN)
- For `staticFile()` paths: fetch from resolved URL (same pattern as remote)
- Wrapped in `<AbsoluteFill>` with centering, respects `data.style` overrides

**Registration:** Add `'lottie': LottieScene` to `SCENE_REGISTRY` in `src/scenes/index.ts`

**Acceptance criteria:**
- [ ] Renders a local Lottie JSON from `public/` directory
- [ ] Renders a remote Lottie JSON from URL
- [ ] Gracefully fails with `cancelRender` on fetch error
- [ ] Works nested inside `split-layout` and `camera-sequence`
- [ ] Respects `loop`, `speed`, and `style` props

### 3.2 `gif` scene type

**New file:** `src/scenes/GifScene.tsx`

**Manifest data schema:**
```json
{
  "type": "gif",
  "data": {
    "src": "gifs/screen-recording.gif",
    "fit": "contain",
    "playbackRate": 1
  }
}
```

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `src` | string | required | Path to GIF (via `staticFile()`) or full URL |
| `fit` | `'contain'` \| `'cover'` \| `'fill'` | `'contain'` | How GIF fits container |
| `playbackRate` | number | `1` | Playback speed multiplier |

**Implementation pattern:**
- `<Gif>` handles its own loading internally — no `delayRender` needed
- Wrapped in `<AbsoluteFill>` with `useVideoConfig()` for width/height
- GIF playback is synced to Remotion's timeline automatically

**Registration:** Add `'gif': GifScene` to `SCENE_REGISTRY` in `src/scenes/index.ts`

**Acceptance criteria:**
- [ ] Renders a local GIF from `public/` directory
- [ ] Renders a remote GIF from URL
- [ ] `fit` modes work correctly (contain, cover, fill)
- [ ] `playbackRate` changes GIF speed
- [ ] Works nested inside `split-layout` and `camera-sequence`

---

## Phase 4: Visual Effects

### 4.1 Global noise grain overlay

**New file:** `src/components/NoiseGrain.tsx`

**Rendering technique: SVG `<feTurbulence>` filter**

Do NOT use `noise2D()` per-pixel — that would create thousands of DOM elements and be catastrophically slow. Instead, use the browser's built-in SVG turbulence filter, which is GPU-accelerated:

```tsx
const NoiseGrain: React.FC<{intensity?: number}> = ({intensity = 0.04}) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: intensity, mixBlendMode: 'overlay'}}>
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="3"
            seed={frame}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
```

- `seed={frame}` makes grain animate per-frame (deterministic, same frame = same grain)
- `opacity: 0.04` for subtle texture
- `mixBlendMode: 'overlay'` blends naturally with dark backgrounds
- `pointerEvents: 'none'` so it doesn't interfere with any interactive elements
- GPU-accelerated — no performance impact vs per-pixel noise

**Location in render tree:** After `</TransitionSeries>` in `VideoFromManifest.tsx`:

```tsx
<AbsoluteFill style={{backgroundColor: theme.bgColor}}>
  <Audio ... />
  <TransitionSeries>...</TransitionSeries>
  <NoiseGrain />  {/* ← here, on top of everything */}
</AbsoluteFill>
```

**Configuration:** Hardcoded intensity for v1. If manifest-level control is needed later, add to `manifest.meta` or `manifest.theme`.

**Acceptance criteria:**
- [ ] Subtle grain visible on dark backgrounds
- [ ] Grain animates (not static) — changes every frame
- [ ] No visible grain on light-colored cards (opacity is subtle enough)
- [ ] Render time impact < 10% vs no grain
- [ ] Works at both 1080p and 720p

### 4.2 Motion trail on camera transitions

**Package API:** `@remotion/motion-blur` exports `<Trail>`, not `<MotionBlur>`.

**Apply in:** `src/scenes/CameraSequenceScene.tsx`

**Strategy:** Wrap the camera canvas div with `<Trail>` only when the camera is actively moving. Detect movement by computing velocity between current frame and the nearest keyframes.

```tsx
import {Trail} from '@remotion/motion-blur';

// In CameraSequenceScene render:
const isMoving = cameraVelocity > VELOCITY_THRESHOLD;
const canvasContent = <div style={cameraTransformStyle}>...elements...</div>;

return isMoving
  ? <Trail layers={6} lagInFrames={0.3}>{canvasContent}</Trail>
  : canvasContent;
```

**Performance tuning:**
- `layers: 6` (not default 50) — renders children 6 times per frame
- `lagInFrames: 0.3` — each trail layer is 0.3 frames behind the previous
- Only active during camera movement — no cost when camera is stationary
- Velocity threshold: compute from keyframe `atMs` differences

**Acceptance criteria:**
- [ ] Trail effect visible during fast camera pans/zooms
- [ ] No trail when camera is stationary
- [ ] Render time impact < 20% on camera-sequence scenes
- [ ] Layer count tuned to balance smoothness vs performance

---

## Risk Analysis & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Tailwind webpack config fails silently | Medium | High | Phase 2.1 spike test before full migration |
| fitText returns wrong size for flex layouts | Medium | Medium | Container width helper with per-scene logic |
| NoiseGrain too heavy at 1080p | Low | High | Using feTurbulence (GPU), not per-pixel noise |
| Trail layers too many, slow render | Medium | High | Start at 6 layers, profile before shipping |
| Lottie fetch timeout in CI | Low | Medium | cancelRender on failure, 30s timeout |
| No test coverage for regressions | High | High | Visual comparison: render demo.json before/after each phase |

## Visual Regression Strategy

Since no test suite exists, use the render review toolkit as a safety net:

```bash
# Before Phase 1: capture reference
npx remotion render VideoFromManifest out/reference.mp4

# After each phase: render and compare
npx remotion render VideoFromManifest out/post-phase-N.mp4
python scripts/review-render.py out/post-phase-N.mp4 -r data/reference-profiles/v1-insights.json
```

Phases 1 and 2 should produce visually identical output. Phases 3 and 4 add new visuals.

## Dependencies & Prerequisites

All packages already installed:
- `@remotion/animation-utils` — Phase 1.1
- `@remotion/layout-utils` — Phase 1.2
- `@remotion/preload` — Phase 1.3
- `@remotion/tailwind` (v3) — Phase 2
- `@remotion/lottie` — Phase 3.1
- `@remotion/gif` — Phase 3.2
- `@remotion/noise` — Phase 4.1 (for future non-grain noise effects; grain uses feTurbulence)
- `@remotion/motion-blur` — Phase 4.2

**Not used:** `@remotion/captions` (no voiceover planned), `@remotion/mcp` (dev tool only, no code changes)

## Open Questions

1. **Tailwind v3 vs v4?** Installed `@remotion/tailwind` (v3). `@remotion/tailwind-v4` available but not installed. v4 has different config (CSS-based, no `tailwind.config.js`). Recommend staying with v3 — it's stable and well-documented.
2. **Noise grain manifest-configurable?** Start hardcoded, add to manifest later if needed.
3. **fitText minimum font size floor?** Plan says 24px — review after testing with real content.

## File Changes Summary

### New files
- `src/lib/useContainerWidth.ts` — container width helper for fitText
- `tailwind.config.js` — Tailwind configuration
- `src/style.css` — Tailwind CSS entry
- `src/scenes/LottieScene.tsx` — Lottie scene type
- `src/scenes/GifScene.tsx` — GIF scene type
- `src/components/NoiseGrain.tsx` — Grain overlay component

### Modified files (Phase 1)
- `src/components/AnimatedCard.tsx` — makeTransform + fitText
- `src/components/Terminal.tsx` — makeTransform
- `src/components/CodeBlock.tsx` — makeTransform
- `src/components/VSCodePanel.tsx` — makeTransform (2 sites)
- `src/compositions/VideoFromManifest.tsx` — makeTransform (2 sites) + preloadAudio + NoiseGrain
- `src/scenes/CameraSequenceScene.tsx` — makeTransform (2 sites) + Trail
- `src/scenes/TitleCardScene.tsx` — makeTransform (2 sites) + fitText
- `src/scenes/SplitIntroScene.tsx` — makeTransform (2 sites) + fitText

### Modified files (Phase 2)
- `remotion.config.ts` — enableTailwind webpack override
- `src/Root.tsx` — import style.css
- All 20 component/scene files — static styles → Tailwind classes

### Modified files (Phase 3)
- `src/scenes/index.ts` — register lottie + gif

## References

- Brainstorm: `docs/brainstorms/2026-02-06-remotion-package-integration-brainstorm.md`
- Existing plan (visual overhaul): `docs/plans/2026-02-06-feat-visual-quality-overhaul-plan.md`
- Spring presets: `src/lib/springs.ts`
- Scene registry: `src/scenes/index.ts`
- Manifest schema: `src/types/manifest.ts`
