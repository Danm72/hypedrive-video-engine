# Remotion Playbook (Video Engine)

This playbook is the default operating guide for building polished videos in this repo.
It is optimized for the current manifest-based architecture and scene registry.

## 1) Ground Rules

1. Drive all animation from frame math (`useCurrentFrame`, `interpolate`, `spring`).
2. Prefer deterministic rendering. Avoid CSS animations and runtime randomness.
3. Build scenes as modular units, then compose with transitions in the manifest.
4. Keep visuals readable: one focal action per scene, consistent timing cadence.
5. Validate manifests before rendering.

## 2) Current Engine Capabilities

Composition:
- `VideoFromManifest` in `/Users/dan/dev/ai/video-engine/src/compositions/VideoFromManifest.tsx`

Manifest schema:
- `/Users/dan/dev/ai/video-engine/src/types/manifest.ts`

Registered scene types:
- `title-card`
- `terminal`
- `typewriter`
- `animated-card`
- `code-block`
- `split-layout`
- `camera-sequence`
- `split-intro`
- `vscode-panel`
- `browser-window`
- `sprite`

Supported transition types:
- `fade`
- `slide`
- `wipe`
- `none`
- `scale-rotate`
- `zoom-in`
- `zoom-out`
- `camera-zoom` (with `target`)

## 3) Build Flow

1. Define narrative beats (7-30 seconds each scene).
2. Map beats to scene types in a manifest.
3. Add transitions only where movement is needed.
4. Add per-scene SFX and optional global music.
5. Run validation.
6. Render and review.

Commands:

```bash
npm run validate -- public/manifests/demo.json
npm run dev
npm run render -- VideoFromManifest out/video.mp4 --props='{"manifest":{/* ... */}}'
```

## 4) Manifest Pattern

Use this as a baseline:

```json
{
  "meta": {
    "title": "My Demo",
    "fps": 30,
    "width": 1920,
    "height": 1080,
    "loop": false
  },
  "theme": {
    "bgColor": "#0a0a0a",
    "primaryColor": "#D57456",
    "accentColor": "#D57456",
    "textColor": "#ffffff",
    "fontFamily": "Inter",
    "monoFontFamily": "Fira Code",
    "serifFontFamily": "Playfair Display, Georgia, serif"
  },
  "music": {
    "prompt": "Lo-fi instrumental, calm, no vocals",
    "durationMs": 30000,
    "volume": 0.14,
    "cached": "audio/music/bed.mp3"
  },
  "scenes": [
    {
      "id": "intro",
      "type": "title-card",
      "durationMs": 2600,
      "data": {
        "title": "Ship Faster",
        "subtitle": "with deterministic video generation"
      },
      "transition": {
        "type": "fade",
        "durationMs": 450
      },
      "audio": []
    }
  ]
}
```

## 5) Transition Recipes

Use these defaults unless you have a reason not to:

1. `fade` (`350-500ms`): neutral cut for most scenes.
2. `slide` (`500-650ms`): directional movement between UI states.
3. `wipe` (`450-650ms`): stronger section changes.
4. `scale-rotate` (`450-550ms`): emphasis transitions, use sparingly.
5. `zoom-in` / `zoom-out` (`450-700ms`): pseudo-camera movement.
6. `camera-zoom` (`550-800ms`): focus move into a target box.

`camera-zoom.target` rules:
- `left`, `top`: `0..1`
- `width`, `height`: `0.01..1`
- Treat values as normalized viewport coordinates.

## 6) Scene Design Rules

1. Keep each scene to one core message.
2. Start with action by frame ~6-10.
3. Reserve final ~8-12 frames for settling before transition.
4. Use text hierarchy: title, support line, detail line.
5. Avoid over-layering motion in the same 12-frame window.

Cadence guideline at 30fps:
- Fast accent: `6-12` frames
- Primary entrance: `14-24` frames
- Hold/read window: `40-90` frames
- Exit prep: `8-16` frames

## 7) Audio Rules

1. Keep music bed low (`0.10-0.18`) when voice is present.
2. Use SFX only to punctuate transitions, not every event.
3. Align audio cue trigger frames to visible motion peaks.
4. Reuse cached audio paths for reproducibility.

## 8) Performance Rules

1. Benchmark concurrency per machine before scaling.
2. Avoid excessive blur/shadow/filter stacks in heavy scenes.
3. Prefer pre-baked assets for expensive repeated effects.
4. Keep per-frame computations simple and memoize where needed.

## 9) QA Checklist (Before Shipping)

1. `npm run validate` passes without errors.
2. No unknown scene types in manifest.
3. No missing cached audio files.
4. Scene timing feels intentional at 1x speed.
5. No clipped text at 1080p.
6. Transitions do not hide critical information.
7. Audio levels are balanced and not peaking.

## 10) Claude Prompt Templates

Use these with Claude/Codex when generating manifests or scene refinements.

### A) Generate a full manifest

```txt
Create a valid JSON manifest for this Remotion engine.
Constraints:
- Use composition id: VideoFromManifest
- Allowed scene types: title-card, terminal, typewriter, animated-card, code-block, split-layout, camera-sequence, split-intro, vscode-panel, browser-window, sprite
- Allowed transition types: fade, slide, wipe, none, scale-rotate, zoom-in, zoom-out, camera-zoom
- Target output: 1920x1080, 30fps, total duration ~35s
- Style: cinematic product demo, clean typography, smooth flow
- Include global music with low volume and 2-4 scene SFX cues
- Return JSON only
Story beats:
1) Problem
2) Product capability
3) Feature walkthrough
4) Outcome + CTA
```

### B) Refine transitions only

```txt
Given this manifest JSON, optimize only transition objects for smoother continuity.
Rules:
- Keep scene order and durations unchanged
- Use camera-zoom targets only when focusing a specific UI region
- Avoid overusing scale-rotate
- Keep transition durations between 350ms and 800ms
Return full updated JSON.
```

### C) Improve readability pass

```txt
Improve scene data for readability and pacing without changing brand voice.
Rules:
- Shorter headlines (3-6 words)
- Support line max 12 words
- Keep technical accuracy
- Do not add new scenes
Return full updated JSON.
```

## 11) Suggested Next Enhancements

1. Add a `docs/manifest-examples/` folder with 3 curated manifests (short, medium, long).
2. Add a script to lint transition duration ranges and text-length constraints.
3. Add scene-specific schema refinements (per `scene.type`) for stronger validation.
