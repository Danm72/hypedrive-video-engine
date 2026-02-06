---
title: "feat: Visual Quality Overhaul — Match Reference Videos"
type: feat
date: 2026-02-06
---

# feat: Visual Quality Overhaul — Match Reference Videos

## Overview

The current video engine produces flat, slideshow-like output with broken layouts, unreadable text contrast, and lifeless animations. This plan addresses every visual and architectural gap between the current output and the reference videos (Thariq's Claude Code launch videos), prioritized by impact.

**Reference:** `docs/reference-video-analysis.md` — frame-by-frame analysis of target quality
**Reference Videos:** `docs/Twitter Video Download.mp4` (V1 /insights), `docs/twitter-video-2.mp4` (V2 Chrome/VS Code)

## Problem Statement

Frame extraction of the latest render (`out/video-engine-demo/video-engine-demo-20260206-095058.mp4`) reveals:

| # | Issue | Root Cause | File:Line |
|---|-------|-----------|-----------|
| 1 | AnimatedCard text clipped in split layout ("-First", "Powered") | Hardcoded `width: 1632px` overflows 900px container | `src/components/AnimatedCard.tsx:73` |
| 2 | White text on light gray card — unreadable | `AnimatedCardScene` passes `theme.textColor` (#fff), bypassing auto-detect | `src/scenes/AnimatedCardScene.tsx:11` |
| 3 | All animations feel flat/dead — no bounce | Every spring uses `damping: 200` (critically overdamped) | `AnimatedCard.tsx:39`, `TitleCardScene.tsx:13-14`, `CodeBlock.tsx:23` |
| 4 | Terminal is a thin floating strip | No height control, auto-sizes to content (~80px) | `src/components/Terminal.tsx:43` |
| 5 | Outro is invisible (black on black) | `bgColor: #0a0a0a` matches outer background during fade | `public/manifests/demo.json:200` |
| 6 | No camera-zoom transitions | `TransitionSeries` renders independent rectangles, no spatial relationship | `src/compositions/VideoFromManifest.tsx:52-104` |
| 7 | No gradient card backgrounds | Only flat `bgColor` supported | `src/components/AnimatedCard.tsx:66` |
| 8 | No selective text highlighting | Text is single-color strings, no accent on key phrases | All text components |
| 9 | Intro SFX sounds like knife cut | Bad ElevenLabs generation | `public/audio/sfx/5d6bfc6bd0227787.mp3` |

**Reference vs. Current — The Core Gap:**

The reference videos are cinematic: asymmetric split layouts, camera zooms between scenes, rich UI mockups (terminal with mascot/welcome, VS Code panel), selective text highlighting, and springy animations with visible bounce. The current output is PowerPoint: centered text, flat rectangles, stock crossfades, no visual narrative.

## Proposed Solution

Four phases, ordered by impact. Each phase ships independently — Phase 1 alone makes the video dramatically better.

```
Phase 1: Fix Critical Bugs (springs, sizing, contrast, terminal)     → Immediate quality jump
Phase 2: Camera Zoom Architecture (continuous canvas, new transitions) → Cinematic transitions
Phase 3: Rich Scene Types (mascot, VS Code panel, browser, split-intro) → Reference parity
Phase 4: Polish & Demo (typography, loop points, rebuilt demo)         → Ship-ready
```

## Technical Approach

### Architecture Decision: Camera Zoom

**Decision: Hybrid approach.**

Keep `<TransitionSeries>` for simple transitions (fade, slide, wipe). For camera-zoom sequences, use a **camera transform wrapper** — a parent `<div>` with frame-driven `transform: scale() translate()` that zooms/pans across a large scene canvas.

This avoids a full rewrite while enabling the reference video's signature zoom transitions. Camera-zoom sequences are expressed as a new scene type (`camera-sequence`) that contains sub-scenes positioned on a shared canvas.

**Why not full continuous canvas:** Rendering all scenes simultaneously would be a performance problem (every component computes animations every frame even when off-camera). The hybrid avoids this — only scenes within a camera-sequence render concurrently.

**Why not pure TransitionSeries:** TransitionSeries cannot zoom into a region of one scene to reveal the next. The scenes have no spatial relationship — they just crossfade.

### Manifest Schema Decisions

| Feature | Schema Representation | Backward Compatible? |
|---------|----------------------|---------------------|
| Gradient backgrounds | `bgColor: "#4C3E8C"` (flat) or `bgColor: ["#4C3E8C", "#493C82"]` (gradient) | Yes — string stays flat |
| Text highlighting | Markdown: `"**now available**"` → renders in accent color | Yes — plain text renders normally |
| Camera zoom target | `transition: { type: "camera-zoom", target: { left: 0.33, top: 0.65, width: 0.42, height: 0.28 } }` | Yes — new type, old types unchanged |
| Spring config | Hardcoded per component type. Optional `springConfig` override per scene | Yes — no override = defaults |
| New scene types | `camera-sequence`, `sprite` added to registry. VS Code/browser deferred | Yes — additive |

### Spring Configuration (from Reference Analysis)

```typescript
// Replace ALL damping: 200 with these:

const TRANSITION_SPRING = {
  damping: 15,
  stiffness: 120,
  mass: 0.8,
};

const CARD_SPRING = {
  damping: 12,
  stiffness: 150,
  mass: 0.6,
};

const TITLE_SPRING = {
  damping: 18,
  stiffness: 100,
  mass: 1.0,
};
```

## Implementation Phases

### Phase 1: Component Quality Fixes

Fix the 5 critical bugs that make the current output look broken. No architecture changes — just component fixes.

**Estimated scope:** 8 files modified, 0 new files

#### 1.1 Fix AnimatedCard responsive sizing

**File:** `src/components/AnimatedCard.tsx`

- Remove hardcoded `width: 1632` (line 73) → `width: '100%'`
- Remove hardcoded `minHeight: 756` (line 74) → `minHeight: '60%'` or remove entirely
- Scale `padding: 80` (line 68) → use percentage or clamp: `padding: 'min(80px, 5%)'`
- Card should fill its parent container and work at any width (full-screen or split)

#### 1.2 Fix text contrast bug

**File:** `src/scenes/AnimatedCardScene.tsx`

- Line 11: Change `const textColor = (data.textColor as string) || theme.textColor` to `const textColor = (data.textColor as string) || undefined`
- This lets `AnimatedCard`'s smart auto-detect (lines 27-37) work for cards that don't specify explicit textColor
- Cards with explicit textColor in manifest data still override

#### 1.3 Update spring configs

**Files:** `AnimatedCard.tsx`, `TitleCardScene.tsx`, `CodeBlock.tsx`

- Replace every `damping: 200` with the appropriate reference config
- `AnimatedCard.tsx:39` → `config: {damping: 12, stiffness: 150, mass: 0.6}`
- `TitleCardScene.tsx:13-14` → `config: {damping: 18, stiffness: 100, mass: 1.0}`
- `CodeBlock.tsx:23` → `config: {damping: 15, stiffness: 120, mass: 0.8}`

#### 1.4 Fix Terminal height and add enter animation

**File:** `src/components/Terminal.tsx`

- Add `height` prop with default `'70%'` of parent
- Content area: `flex: 1` to fill available space (commands at top, rest is empty dark space)
- Add spring-driven enter animation: `opacity: 0 → 1`, `scale: 0.95 → 1`, `translateY: 20 → 0`
- Match reference terminal dimensions: ~505x571px in V1 split layout

#### 1.5 Add gradient background support to AnimatedCard

**File:** `src/components/AnimatedCard.tsx`

- Accept `bgColor` as `string | [string, string]`
- If array: render `background: linear-gradient(to bottom, ${bgColor[0]}, ${bgColor[1]})`
- If string: render `backgroundColor: bgColor` (current behavior)
- Update contrast detection to check both gradient endpoints (use the darker of the two)

**File:** `src/types/manifest.ts`

- No schema change needed — `data` is `z.record(z.unknown())`, bgColor already comes from scene data

#### 1.6 Fix CodeBlock background inconsistency

**File:** `src/components/CodeBlock.tsx`

- Line 50: Change `backgroundColor: '#0d1117'` → `backgroundColor: '#181716'` to match terminal bg
- Or accept `bgColor` prop with terminal default

#### 1.7 Add selective text highlighting

**Files:** `src/components/TypewriterText.tsx`, `src/scenes/TitleCardScene.tsx`

- Parse `**text**` patterns in text strings → wrap in `<span style={{color: theme.accentColor}}>`
- Simple regex: `/\*\*(.*?)\*\*/g` → extract segments, render highlighted spans
- Create shared utility: `src/lib/highlightText.tsx` — returns React nodes with accent color spans
- Apply to: title, subtitle, headline, description, typewriter text

#### 1.8 Fix Root.tsx default colors

**File:** `src/Root.tsx`

- Update default manifest colors from `#0f0f1a` / `#3b82f6` to `#0a0a0a` / `#D57456` to match reference

**Success criteria for Phase 1:**
- [ ] AnimatedCard renders correctly in both full-screen and split-layout contexts
- [ ] Light-background cards (`#DADBD4`) show dark text automatically
- [ ] All animations have visible spring bounce
- [ ] Terminal fills ~70% of parent height
- [ ] Cards support gradient backgrounds
- [ ] `**text**` renders in accent color
- [ ] Re-render demo manifest → no clipped text, no contrast issues, bouncy animations

---

### Phase 2: Camera Zoom Architecture

Add the ability for scenes to zoom into a region, creating the reference videos' cinematic transition style.

**Estimated scope:** 3 new files, 4 modified files

#### 2.1 New scene type: `camera-sequence`

**New file:** `src/scenes/CameraSequenceScene.tsx`

A `camera-sequence` is a container that holds multiple sub-scenes positioned on a shared canvas. The camera (a parent `<div>`) uses frame-driven `transform: scale() translate()` to pan and zoom between focal points.

```typescript
// Manifest shape:
{
  "type": "camera-sequence",
  "durationMs": 12000,
  "data": {
    "canvasWidth": 3840,   // 2x viewport — room to pan
    "canvasHeight": 2160,
    "keyframes": [
      {
        "atMs": 0,
        "view": { "left": 0, "top": 0, "width": 1, "height": 1 },
        "easing": "spring"
      },
      {
        "atMs": 4000,
        "view": { "left": 0.33, "top": 0.65, "width": 0.42, "height": 0.28 },
        "easing": "spring"
      },
      {
        "atMs": 8000,
        "view": { "left": 0, "top": 0, "width": 1, "height": 1 },
        "easing": "spring"
      }
    ],
    "elements": [
      {
        "id": "terminal",
        "type": "terminal",
        "position": { "left": 0.02, "top": 0.05, "width": 0.45, "height": 0.9 },
        "data": { "commands": [...], "windowTitle": "claude" },
        "enterAtMs": 0,
        "exitAtMs": null
      },
      {
        "id": "title-text",
        "type": "title-card",
        "position": { "left": 0.5, "top": 0.2, "width": 0.45, "height": 0.6 },
        "data": { "title": "Claude Code", "subtitle": "**now available**" },
        "enterAtMs": 0,
        "exitAtMs": 4000
      }
    ]
  }
}
```

**Implementation:**
- Canvas div at `canvasWidth x canvasHeight` positioned absolutely
- Elements positioned within canvas using percentage coordinates
- Camera transform computed via `interpolate()` between keyframe views
- Each element uses its own `spring()` for enter/exit based on `enterAtMs` / `exitAtMs`
- Element types resolve from `SCENE_REGISTRY` (same components, different layout context)

#### 2.2 Camera transform utility

**New file:** `src/lib/camera.ts`

```typescript
type CameraKeyframe = {
  atMs: number;
  view: { left: number; top: number; width: number; height: number };
  easing: 'spring' | 'linear' | 'ease-out';
};

function getCameraTransform(
  frame: number,
  fps: number,
  keyframes: CameraKeyframe[],
  viewportWidth: number,
  viewportHeight: number,
  canvasWidth: number,
  canvasHeight: number,
): { scale: number; translateX: number; translateY: number }
```

Uses `interpolate()` between keyframe pairs. Spring easing via `spring()` for "spring" type, `Easing.out(Easing.ease)` for "ease-out".

#### 2.3 New transition types

**File:** `src/compositions/VideoFromManifest.tsx`

Add to `getTransitionPresentation()`:
- `scale-rotate` — card-style entrance with scale 0→1 and rotation 5°→0°. Use Remotion's custom presentation API.
- `zoom-in` / `zoom-out` — experimental, wraps the outgoing/incoming scenes with scale transforms

**File:** `src/types/manifest.ts`

Add to TransitionSchema enum: `'scale-rotate'`, `'zoom-in'`, `'zoom-out'`, `'camera-zoom'`

#### 2.4 Fix transition overlap in timing calculations

**File:** `src/lib/timing.ts`

Update `computeSceneOffsets` to subtract half the transition duration from scene boundaries, matching TransitionSeries' overlap behavior. This fixes SFX trigger accuracy.

**Success criteria for Phase 2:**
- [ ] A camera-sequence scene renders: two elements on canvas, camera pans between keyframes
- [ ] Zoom transition from split intro → terminal close-up works smoothly
- [ ] Spring-based camera movement with gentle overshoot
- [ ] Existing manifests (without camera-sequence) still render identically

---

### Phase 3: Rich Scene Types

Add the scene types needed for reference-quality videos.

**Estimated scope:** 5 new files, 2 modified files

#### 3.1 Pixel mascot sprite component

**New file:** `src/components/PixelMascot.tsx`

- Renders a sprite sheet with frame-based animation
- Props: `spriteSheet` (path to image), `frameWidth`, `frameHeight`, `frameCount`, `framesPerSecond`
- Uses `useCurrentFrame()` to select sprite frame
- Default sprite: the Claude terracotta pixel mascot (`#D77554`)
- Sprite sheet asset: `public/sprites/claude-mascot.png` (needs to be created or extracted from reference)

#### 3.2 Enhanced Terminal with mascot and welcome

**File:** `src/components/Terminal.tsx` (extend)

- Add optional `mascot: boolean` prop — renders PixelMascot inside the terminal content area
- Add optional `welcomeMessage` prop — renders "Welcome to Claude Code!" style header
- Add optional `inputArea` prop — renders the bottom input bar with orange border
- Layout: titlebar → welcome box (with mascot) → content → input area
- Matches reference V1 terminal layout

#### 3.3 Split intro scene type

**New file:** `src/scenes/SplitIntroScene.tsx`

A purpose-built scene for the reference video's intro layout: text on one side, UI panel on the other.

```typescript
// Manifest shape:
{
  "type": "split-intro",
  "durationMs": 5000,
  "data": {
    "textSide": "left",           // or "right"
    "textAlign": "left",          // left-aligned text, not centered
    "title": "Claude in Chrome",
    "highlightLine": "**now available**",
    "subtitle": "in VS Code",
    "panel": {
      "type": "terminal",          // or "vscode-panel"
      "data": { ... }
    },
    "panelWidth": 0.55            // 55% of viewport
  }
}
```

- Text side: large multi-line title with selective highlighting
- Panel side: renders any scene component (terminal, VS Code panel, etc.)
- Asymmetric split with configurable ratio
- Text is aligned to the edge (left-align on left side, right-align on right side)
- Text size: 48-64px per line, with line breaks between title/highlight/subtitle

#### 3.4 VS Code panel component (Phase 3b — after 3.1-3.3)

**New file:** `src/components/VSCodePanel.tsx`

Renders a VS Code sidebar mockup:
- Tab bar with "Claude Code" tab (with icon)
- Toolbar with action icons
- Conversation area with messages and tool call badges
- Orange-bordered input field at bottom
- Mascot sprite in the conversation area

Props: `messages[]`, `toolCalls[]`, `inputText`, `showMascot`

#### 3.5 Browser window component (Phase 3b)

**New file:** `src/components/BrowserWindow.tsx`

Renders a Chrome browser mockup:
- Traffic lights, URL bar, tab strip
- Content area with form fields (for login demo)
- Animated cursor that moves between form elements

Props: `url`, `tabs[]`, `formFields[]`, `cursorPath[]`

**Success criteria for Phase 3:**
- [ ] Mascot sprite animates inside terminal and VS Code panel
- [ ] Split intro scene renders asymmetric layout matching reference frame 1
- [ ] VS Code panel looks like a real VS Code sidebar
- [ ] Browser window looks like real Chrome

---

### Phase 4: Polish & Demo

#### 4.1 Typography overhaul

- Load Playfair Display via `@remotion/google-fonts` for card headlines
- Add `serifFontFamily` to theme schema
- AnimatedCard headline: use serif font from theme
- Category labels: uppercase, letterspaced, 18px sans-serif
- Title card: light/regular weight sans-serif, larger size (64px+)

#### 4.2 Rebuild demo manifest

Recreate `public/manifests/demo.json` to showcase reference-quality output:
- Scene 1: `split-intro` — terminal (left 45%) + "Video Engine / **manifest-driven** / video generation" (right)
- Scene 2: `camera-sequence` — zoom from split into terminal input, typewriter types command
- Scene 3: `animated-card` — "6 Scene Types" on warm gray `#DADBD4` (dark text auto-detected)
- Scene 4: `animated-card` — stat card on purple gradient `["#4C3E8C", "#493C82"]`
- Scene 5: `code-block` — manifest JSON example
- Scene 6: `animated-card` — feature card on blue gradient `["#2376CA", "#2071C1"]`
- Scene 7: `split-intro` — reverse of scene 1 (loop point)

Replace the bad intro SFX with a better generation or use one of the library SFX files.

#### 4.3 Loop point support

Add optional `"loop": true` to manifest meta. When true:
- Last scene's final frame should match first scene's first frame
- Render trims the last frame to avoid duplicate when looped
- The demo manifest should loop seamlessly

#### 4.4 Update render review toolkit

- Fix `compare-video.py` KeyError on 'resolution' in reference profiles
- Add visual checks: text contrast ratio, element clipping detection
- Add transition type detection (zoom vs fade vs slide)
- Update reference profiles with new expected values

**Success criteria for Phase 4:**
- [ ] Demo video matches reference quality (asymmetric layout, camera zoom, bouncy springs, proper contrast)
- [ ] Serif headlines on stat cards
- [ ] Video loops seamlessly
- [ ] `review-render.py` runs without errors and produces meaningful comparisons

## Acceptance Criteria

### Functional Requirements
- [ ] AnimatedCard renders at any width (full-screen, 50/50 split, 40/60 split) without clipping
- [ ] Light-background cards automatically use dark text
- [ ] Camera-zoom transitions smoothly zoom from one view to another
- [ ] Split-intro scenes place text beside UI panels with asymmetric ratios
- [ ] Gradient backgrounds render on cards
- [ ] `**highlighted**` text renders in accent color
- [ ] Terminal fills its parent height with realistic chrome
- [ ] All animations have visible spring bounce matching reference timing
- [ ] Existing manifests render identically (backward compatible)

### Non-Functional Requirements
- [ ] Render time < 3 minutes for 40s video on M-series Mac
- [ ] Camera-sequence scenes with 3-4 elements render at 30fps without dropping frames
- [ ] No visual glitches at transition boundaries (no flash frames, no element pop-in)

### Quality Gates
- [ ] Demo manifest renders matching reference style (verified by frame extraction comparison)
- [ ] Phase 1 fixes verified with current demo manifest before Phase 2 begins
- [ ] Camera-zoom prototype tested with 2-scene test before full implementation

## Dependencies & Prerequisites

| Dependency | Status | Phase |
|-----------|--------|-------|
| Reference video analysis doc | Done | All |
| Current component code | Done | Phase 1 |
| Sprite sheet asset for mascot | Needed | Phase 3 |
| `@remotion/google-fonts` | Not installed | Phase 4 |
| Playfair Display font | Via google-fonts package | Phase 4 |

## Risk Analysis & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Camera-sequence performance (all elements rendering simultaneously) | Medium | Cull off-camera elements with `display: none` based on keyframe proximity |
| Spring configs look wrong at different durations | Medium | Test springs at 3s, 5s, and 8s scene durations. Adjust mass/stiffness per duration range |
| Gradient contrast detection incorrect | Low | Test with all reference gradient pairs. Use darker endpoint for contrast check |
| Mascot sprite sheet unavailable | Medium | Defer mascot to later. Use placeholder colored rectangle during development |
| Camera zoom math produces visual artifacts at edges | Medium | Clamp zoom target to viewport bounds. Add 5% padding to zoom targets |

## Future Considerations

- **Archetype B full support:** Complete VS Code panel + browser window for feature demo videos
- **Cursor animation component:** Animated mouse pointer moving between form elements
- **Tool call badge component:** VS Code-style action badges
- **Aspect ratio variants:** 1:1 (social cards), 9:16 (Reels/Shorts/TikTok)
- **Template library:** Pre-built manifests for common video types

## References

### Internal
- Reference analysis: `docs/reference-video-analysis.md`
- Reference videos: `docs/Twitter Video Download.mp4`, `docs/twitter-video-2.mp4`
- Original plan: `docs/plans/2026-02-06-feat-remotion-video-pipeline-plan.md`
- Brainstorm: `docs/brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md`
- Current demo manifest: `public/manifests/demo.json`

### Key File Locations (Issues)
- `src/components/AnimatedCard.tsx:73` — hardcoded width 1632
- `src/components/AnimatedCard.tsx:74` — hardcoded minHeight 756
- `src/components/AnimatedCard.tsx:39` — damping 200
- `src/scenes/AnimatedCardScene.tsx:11` — contrast bug
- `src/components/Terminal.tsx:43` — width 80%, no height
- `src/scenes/TitleCardScene.tsx:13-14` — damping 200
- `src/components/CodeBlock.tsx:23` — damping 200
- `src/components/CodeBlock.tsx:50` — wrong bg color
- `src/compositions/VideoFromManifest.tsx:19-29` — only 3 transition types
- `src/Root.tsx:14-19` — default colors don't match reference
