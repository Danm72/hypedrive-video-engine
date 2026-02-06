---
title: "feat: Remotion Video Pipeline (/content-video)"
type: feat
date: 2026-02-06
---

# feat: Remotion Video Pipeline (`/content-video`)

## Overview

Build a content pipeline skill (`/content-video`) that generates polished 30-40 second marketing/hype videos using Remotion (React video framework) and ElevenLabs (sound effects + background music). The tool takes a project source (local path or GitHub URL), extracts design tokens, generates a manifest-driven video with animated React components, and renders to MP4.

**Inspiration:** Thariq's Claude Code launch videos — terminal interactions, animated stat cards, sprite animations, typewriter effects, and layered audio.

**Brainstorm:** [docs/brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md](../brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md)

## Problem Statement

The content pipeline has text (blog posts), audio (podcasts), and images (OG cards) — but no video. Short-form video is the highest-engagement format on social media. Currently, creating a 30-second hype video for a project requires screen recording, manual editing, and audio sourcing. This tool automates the entire pipeline: source → manifest → audio → render → MP4.

## Proposed Solution

A manifest-driven video pipeline with four phases:

```
Phase 1: Recon       → Read project source, extract theme.json
Phase 2: Script      → AI generates scene manifest from brief + theme
Phase 3: Audio       → ElevenLabs generates SFX + music, durations update manifest
Phase 4: Render      → Remotion renders scenes from manifest → MP4
```

The Remotion rendering engine lives as a **shared sub-project** at `~/dev/ai/video-engine/` with a reusable component library. The content pipeline skill (`/content-video`) orchestrates the phases and handles the interactive review workflow.

## Technical Approach

### Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Content Pipeline Skill (/content-video)                │
│  ~/.claude/skills/content-pipeline/skills/video/SKILL.md│
├─────────────────────────────────────────────────────────┤
│                                                         │
│  init <path>  ──→  theme.json                           │
│       │                │                                │
│  script "brief" ──→  manifest.json                      │
│       │                │                                │
│  audio ──→  SFX + music files → manifest timing updated │
│       │                │                                │
│  preview ──→  Remotion Studio (localhost:3000)           │
│       │                │                                │
│  render ──→  MP4 output                                 │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Video Engine (~/dev/ai/video-engine/)                  │
│  Remotion project with component library                │
│  - src/components/ (animation primitives)               │
│  - src/scenes/ (scene renderers)                        │
│  - src/compositions/ (manifest orchestrator)            │
│  - public/ (audio, manifests, assets)                   │
└─────────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Remotion project location | Shared at `~/dev/ai/video-engine/` | Reusable across videos, one component library |
| Manifest data flow | `--props` CLI flag to `npx remotion render` | Simple, no file copying needed |
| Scene timing model | Relative (`durationMs` per scene) | Reordering is trivial, no recalculation |
| Audio strategy | SFX + music only, no narration | Matches reference videos, simpler pipeline |
| Transition overlap | Transitions overlap adjacent scenes | Matches Remotion's TransitionSeries behavior |
| Schema validation | Zod schemas for manifest + each scene type | Catches errors before render, enables Studio editing |
| Audio caching | Cache by prompt hash in `video-engine/cache/audio/` | Avoids regenerating identical SFX across videos |
| Brief input | String argument to `/content-video script` | Direct, explicit creative direction |

### Resolved Spec Gaps

**Q1: Creative brief** → User passes as argument: `/content-video script "30s hype video showcasing OpenClaw's agent orchestration"`. If no argument, skill prompts interactively. Can also derive from existing `post.md` in the same slug folder.

**Q2: Remotion project location** → Single shared project at `~/dev/ai/video-engine/`. Contains all scene components, compositions, and utilities. Individual video manifests and audio assets are passed in via props and `staticFile()` paths.

**Q3: Manifest → Remotion data flow** → Manifest JSON passed via `--props` flag. Audio files referenced in manifest via absolute paths or copied to the engine's `public/` directory before render.

**Q4: Scene type registry** → See "Scene Type Registry" section below.

**Q5: Scene timing** → Relative. Each scene has `durationMs`. Absolute frame offsets computed in `calculateMetadata`.

### Scene Type Registry

MVP (Phase 1 — Archetype A: Stats/Promo):

| Manifest Type | Component | Required Props | Optional Props |
|---------------|-----------|----------------|----------------|
| `title-card` | `<TitleCard>` | `title`, `subtitle` | `logo`, `bgColor`, `textColor`, `animation` |
| `terminal` | `<Terminal>` | `commands[]` (text, delayMs, isOutput?) | `prompt`, `bgColor`, `windowTitle` |
| `typewriter` | `<TypewriterText>` | `text` | `fontSize`, `color`, `charFrames`, `showCursor`, `pauseAfter` |
| `animated-card` | `<AnimatedCard>` | `headline` | `category`, `description`, `bgColor`, `textColor`, `icon` |
| `code-block` | `<CodeBlock>` | `code`, `language` | `highlightLines`, `revealMode`, `charFrames` |
| `split-layout` | `<SplitLayout>` | `left` (scene), `right` (scene) | `ratio`, `gap`, `dividerColor` |

Each scene also accepts:
- `durationMs` (required) — scene length in milliseconds
- `transition` (optional) — `{ type: "fade"|"slide"|"wipe"|"none", durationMs: number }`
- `audio` (optional) — array of `{ prompt: string, triggerMs: number, durationS: number, volume: number }`

Phase 2 (Archetype B: Feature Demo — future):

| Manifest Type | Component | Key Props |
|---------------|-----------|-----------|
| `vscode-panel` | `<VSCodePanel>` | `messages[]`, `toolCalls[]`, `inputText` |
| `browser-window` | `<BrowserWindow>` | `url`, `content` (React node), `navigationSteps[]` |
| `form-interaction` | `<FormInteraction>` | `fields[]`, `submitButton`, `typingSpeed` |
| `cursor-animation` | `<CursorAnimation>` | `path[]` (x,y coordinates), `clickTargets[]` |
| `split-window` | `<SplitWindow>` | `left` (scene), `right` (scene), `syncEvents[]` |
| `tool-call-badge` | `<ToolCallBadge>` | `tool`, `action`, `status` |

### Manifest Schema (Complete)

```typescript
// src/types/manifest.ts
import { z } from 'zod';

const TransitionSchema = z.object({
  type: z.enum(['fade', 'slide', 'wipe', 'none']).default('fade'),
  durationMs: z.number().default(500),
});

const AudioCueSchema = z.object({
  prompt: z.string(),              // ElevenLabs SFX prompt
  triggerMs: z.number().default(0), // when to play within scene
  durationS: z.number().optional(), // desired duration (0.5-30)
  volume: z.number().min(0).max(1).default(0.7),
  cached: z.string().optional(),    // path to cached audio file
});

const SceneSchema = z.object({
  id: z.string(),
  type: z.string(),                 // maps to component registry
  durationMs: z.number(),
  data: z.record(z.unknown()),      // scene-specific props
  transition: TransitionSchema.optional(),
  audio: z.array(AudioCueSchema).default([]),
});

export const VideoManifestSchema = z.object({
  meta: z.object({
    title: z.string(),
    fps: z.number().default(30),
    width: z.number().default(1920),
    height: z.number().default(1080),
  }),
  theme: z.object({
    bgColor: z.string().default('#0f0f1a'),
    primaryColor: z.string(),
    accentColor: z.string(),
    textColor: z.string().default('#ffffff'),
    fontFamily: z.string().default('Inter'),
    monoFontFamily: z.string().default('Fira Code'),
  }),
  music: z.object({
    prompt: z.string(),
    durationMs: z.number(),
    volume: z.number().min(0).max(1).default(0.15),
    cached: z.string().optional(),
  }).optional(),
  scenes: z.array(SceneSchema),
});

export type VideoManifest = z.infer<typeof VideoManifestSchema>;
```

### Audio Generation Pipeline

```
For each scene with audio cues:
  1. Check cache (hash of prompt + durationS)
  2. If miss → call ElevenLabs SFX API
  3. Save to video-engine/cache/audio/{hash}.mp3
  4. Measure duration with parseMedia()
  5. Update manifest audio.cached paths

For background music:
  1. Check cache (hash of prompt + durationMs)
  2. If miss → call ElevenLabs Music API
     - force_instrumental: true
     - music_length_ms: total video duration
  3. Save to video-engine/cache/audio/{hash}.mp3
  4. Update manifest music.cached path

Cost estimate per video:
  - 5-8 SFX generations: ~$0.30-0.50
  - 1 music generation: ~$0.10-0.20
  - Total audio: ~$0.40-0.70
  - Render time: ~1-3 minutes (local CPU)
```

### Rendering Pipeline

```bash
# Validation step (fast, catches errors early)
npx tsx video-engine/scripts/validate-manifest.ts manifest.json

# Copy audio assets to video-engine/public/audio/
# (or reference absolute paths in manifest)

# Render
npx remotion render \
  --props="$(cat manifest.json)" \
  --codec=h264 \
  --crf=18 \
  --audio-codec=aac \
  --audio-bitrate=192k \
  --jpeg-quality=90 \
  --color-space=bt709 \
  out/video.mp4

# Copy output to content pipeline
cp out/video.mp4 content-pipeline/drafts/{slug}/post_video.mp4
```

## Implementation Phases

### Phase 1: Video Engine Foundation (MVP)

Set up the Remotion sub-project and build the core pipeline.

**Deliverables:**
- [x] Remotion project scaffolded at `~/dev/ai/video-engine/`
  - `package.json` with remotion, @remotion/cli, @remotion/renderer, @remotion/media-parser, zod, react, typescript
  - `tsconfig.json` with Remotion-compatible settings
  - `remotion.config.ts` with default codec/format settings
  - `src/index.ts` with `registerRoot()`
  - `src/Root.tsx` with `<Composition>` registration
  - `src/types/manifest.ts` with Zod schemas
- [x] `calculateMetadata` function that computes total duration from scene durations
- [x] `VideoFromManifest` composition that orchestrates scenes via `<TransitionSeries>`
- [x] Manifest validation script (`scripts/validate-manifest.ts`)
  - Validates against Zod schema
  - Checks all scene types exist in component registry
  - Checks audio file references exist
  - Reports errors with line numbers
- [x] Render script wrapper (`scripts/render.sh`)

**Files:**
```
~/dev/ai/video-engine/
├── package.json
├── tsconfig.json
├── remotion.config.ts
├── .gitignore
├── .env                         # ELEVENLABS_API_KEY
├── src/
│   ├── index.ts
│   ├── Root.tsx
│   ├── calculateMetadata.ts
│   ├── types/
│   │   └── manifest.ts
│   ├── compositions/
│   │   └── VideoFromManifest.tsx
│   ├── scenes/                  # scene renderers (per type)
│   │   ├── index.ts             # registry: type → component
│   │   ├── TitleCardScene.tsx
│   │   ├── TerminalScene.tsx
│   │   ├── TypewriterScene.tsx
│   │   ├── AnimatedCardScene.tsx
│   │   ├── CodeBlockScene.tsx
│   │   └── SplitLayoutScene.tsx
│   ├── components/              # reusable animation primitives
│   │   ├── TypewriterText.tsx
│   │   ├── AnimatedCard.tsx
│   │   ├── Terminal.tsx
│   │   ├── CodeBlock.tsx
│   │   ├── Cursor.tsx
│   │   └── FadeTransition.tsx
│   └── lib/
│       ├── timing.ts            # ms-to-frames, scene offset calculation
│       └── colors.ts            # theme color utilities
├── scripts/
│   ├── validate-manifest.ts
│   ├── render.sh
│   └── generate-audio.ts       # ElevenLabs SFX + music generation
├── cache/
│   └── audio/                   # cached SFX and music by prompt hash
├── public/
│   ├── manifests/               # example manifests
│   │   └── demo.json
│   └── audio/                   # per-render audio (symlinked or copied)
└── out/                         # rendered output (gitignored)
```

### Phase 2: Scene Components (Archetype A)

Build the 6 MVP scene components for Stats/Promo videos.

**Deliverables:**
- [x] `<TitleCard>` — full-screen title with animated entrance (spring scale + fade)
- [x] `<Terminal>` — macOS terminal chrome with command typing animation + output reveal
- [x] `<TypewriterText>` — character-by-character text reveal with blinking cursor
- [x] `<AnimatedCard>` — stat/info card with spring entrance, colored background, category label
- [x] `<CodeBlock>` — syntax-highlighted code with line-by-line or typewriter reveal
- [x] `<SplitLayout>` — side-by-side rendering of two child scenes
- [x] `<FadeTransition>` — cross-fade between scenes (via TransitionSeries)
- [x] Demo manifest (`public/manifests/demo.json`) that exercises all 6 components
- [x] Verify in Remotion Studio: `npx remotion studio` → all scenes render correctly
- [x] Render demo video: verify MP4 output quality at 1080p 30fps

**Animation rules (from Remotion docs):**
- ALL animations via `useCurrentFrame()` — CSS transitions/Tailwind animation classes are FORBIDDEN
- Use `spring()` for organic motion, `interpolate()` for mapping ranges
- Use string slicing for typewriter effects, never per-character opacity
- `extrapolateLeft: 'clamp'` and `extrapolateRight: 'clamp'` on all interpolations
- Enter/exit pattern: `const scale = enterSpring - exitSpring;`

### Phase 3: Audio Generation

Build the ElevenLabs integration for SFX and music generation.

**Deliverables:**
- [x] `scripts/generate-audio.ts` — reads manifest, generates all audio
  - SFX generation via `POST /v1/sound-generation`
    - Model: `eleven_text_to_sound_v2`
    - Duration: 0.5-30s per clip
    - Prompt influence: 0.3 (default)
  - Music generation via `POST /v1/music`
    - Model: `music_v1`
    - `force_instrumental: true`
    - Duration: video total duration in ms
  - Caching: SHA256 hash of `{prompt}:{durationS}` → `cache/audio/{hash}.mp3`
  - Duration measurement: `parseMedia()` from `@remotion/media-parser`
  - Manifest update: writes `cached` paths back to manifest
- [x] Cost estimation before generation (show prompt count + estimated cost, require confirmation)
- [x] Retry logic: 3 retries with exponential backoff per API call
- [x] Partial failure recovery: save successfully generated audio, report failures
- [x] Audio preview: list generated files with durations for user review

**ElevenLabs API details:**

```typescript
// SFX
POST https://api.elevenlabs.io/v1/sound-generation
Headers: { "xi-api-key": ELEVENLABS_API_KEY, "Content-Type": "application/json" }
Body: { text: string, duration_seconds?: number, prompt_influence: 0.3, model_id: "eleven_text_to_sound_v2" }

// Music
POST https://api.elevenlabs.io/v1/music
Headers: { "xi-api-key": ELEVENLABS_API_KEY, "Content-Type": "application/json" }
Body: { prompt: string, music_length_ms: number, model_id: "music_v1", force_instrumental: true }
```

### Phase 4: Content Pipeline Skill

Create the `/content-video` Claude Code skill that orchestrates the pipeline.

**Deliverables:**
- [x] `~/.claude/skills/content-pipeline/skills/video/SKILL.md`
  - YAML frontmatter: `name: content-video`, `description: Generate marketing videos...`
  - Sub-commands: `init`, `script`, `audio`, `preview`, `render`
  - Permission gates before audio generation (cost) and render (compute)
  - Error handling table
  - File paths reference
  - Example session
- [x] Update parent SKILL.md to include `/content-video` in available skills table
- [x] Sub-command implementations:

**`/content-video init <path> [--url <live-url>]`**
```
1. Validate source path exists (local) or resolve (GitHub URL)
   - Local: check directory exists, look for package.json
   - GitHub: `gh repo clone` to temp dir, or use GitHub API to read files
2. Read design tokens:
   - tailwind.config.{ts,js} → colors, fonts, spacing, borderRadius
   - CSS variable files (globals.css, variables.css) → custom properties
   - package.json → framework, UI library (shadcn, chakra, etc.)
3. Generate theme.json:
   - bgColor, primaryColor, accentColor, textColor
   - fontFamily, monoFontFamily
   - borderRadius, spacing scale
4. Present theme.json for approval
5. Save to content-pipeline/drafts/{slug}/theme.json
   - Slug: derived from project directory name or asked from user
```

**`/content-video script "<brief>"`**
```
1. Check: theme.json exists (from init)
2. If brief is empty, check for post.md in same slug folder
   - If post exists, derive brief from title + excerpt
   - If not, prompt user interactively
3. Generate manifest using Claude:
   - Input: brief + theme.json + scene type registry
   - Output: VideoManifest JSON
4. Present scene list (numbered) for review:
   Scene 1: [title-card] "OpenClaw" (3.0s) — fade transition
   Scene 2: [terminal] 2 commands (8.0s) — slide transition
   Scene 3: [animated-card] "Quick Win" (5.0s) — fade transition
   ...
   Total: 35.0s | 6 scenes | Est. audio cost: ~$0.50
5. Interactive options:
   1. Approve all
   2. Edit scene [n]
   3. Reorder scenes
   4. Delete scene [n]
   5. Add new scene
   6. Regenerate all
6. Save manifest to content-pipeline/drafts/{slug}/video_manifest.json
```

**`/content-video audio`**
```
1. Check: manifest exists (from script)
2. Parse manifest for audio requirements:
   - Count SFX cues across all scenes
   - Check for music prompt
3. Show cost estimate + confirmation gate:
   "Will generate 6 SFX clips + 1 music track. Est: ~$0.60. Proceed?"
4. Generate audio (with progress):
   - [1/7] SFX: "typing sounds" (3.0s) → ✓ cached
   - [2/7] SFX: "whoosh transition" (1.0s) → ✓ generated (0.8s actual)
   - ...
   - [7/7] Music: "tech hype" (35.0s) → ✓ generated (35.2s actual)
5. Update manifest with cached audio paths + actual durations
6. Present audio summary for review
7. Save updated manifest
```

**`/content-video preview`**
```
1. Check: manifest + audio files exist
2. Copy/symlink audio to video-engine/public/audio/
3. Copy manifest to video-engine/public/manifests/current.json
4. Start Remotion Studio:
   cd ~/dev/ai/video-engine && npx remotion studio
5. Report URL: "Preview at http://localhost:3000"
6. User iterates in browser
```

**`/content-video render`**
```
1. Check: manifest + audio + components exist
2. Run validation: npx tsx scripts/validate-manifest.ts
3. If validation fails, report errors and stop
4. Run render:
   npx remotion render VideoFromManifest \
     --props="$(cat manifest.json)" \
     --codec=h264 --crf=18 \
     --audio-codec=aac --audio-bitrate=192k \
     --jpeg-quality=90 --color-space=bt709 \
     out/video.mp4
5. Copy to: content-pipeline/drafts/{slug}/post_video.mp4
6. Report: duration, file size, resolution
```

### Phase 5: Integration Testing

Verify the end-to-end pipeline works.

**Deliverables:**
- [x] Create a test manifest for a fictional project
- [x] Run full pipeline: init → script → audio → preview → render (tested all steps except live audio due to ElevenLabs quota)
- [x] Verify MP4 output quality matches reference videos (Thariq's)
- [x] Test error paths: (all sub-items tested)
  - Missing theme.json when running script
  - Invalid manifest (unknown scene type)
  - ElevenLabs API failure (mock with invalid key)
  - Remotion render failure (invalid component props)
- [ ] Test caching: re-run audio with same prompts → verify cache hits
- [ ] Test re-iteration: edit manifest after audio → verify only changed audio regenerates

## Acceptance Criteria

### Functional Requirements
- [ ] `/content-video init <path>` extracts theme from a local React+Tailwind project
- [ ] `/content-video script "brief"` generates a valid manifest with 5-8 scenes
- [ ] `/content-video audio` generates SFX + music via ElevenLabs
- [ ] `/content-video preview` opens Remotion Studio with the current video
- [ ] `/content-video render` produces a 30-40s 1080p MP4
- [ ] All 6 MVP scene components render correctly in isolation and in sequence
- [ ] Audio caching prevents redundant API calls
- [ ] Manifest validation catches errors before render

### Non-Functional Requirements
- [ ] Render time < 3 minutes for a 40s 1080p video on M-series Mac
- [ ] Output file size < 20MB for a 40s video (H.264 CRF 18)
- [ ] Audio generation completes within 30s (parallel SFX calls)
- [ ] Remotion Studio loads in < 5s for preview

### Quality Gates
- [ ] Zod schema validates all manifests before rendering
- [ ] Each scene component tested in Remotion Studio
- [ ] Demo video renders without errors
- [ ] Audio files play correctly in rendered video (no sync issues)

## Dependencies & Prerequisites

| Dependency | Type | Status |
|------------|------|--------|
| Node.js 22+ | Runtime | ✅ Installed (v22.15.0) |
| npm | Package manager | ✅ Installed (v10.9.2) |
| Remotion 4.x | Framework | ❌ Not installed |
| @remotion/cli | CLI tools | ❌ Not installed |
| @remotion/renderer | Rendering API | ❌ Not installed |
| @remotion/media-parser | Audio duration | ❌ Not installed |
| @remotion/transitions | Scene transitions | ❌ Not installed |
| zod | Schema validation | ❌ Not installed |
| ElevenLabs API key | Audio generation | ✅ In .env |
| Anthropic API key | Manifest generation | ✅ In .env |
| Chrome/Chromium | Remotion rendering | ✅ Installed |

## Risk Analysis & Mitigation

| Risk | Impact | Mitigation |
|------|--------|------------|
| Remotion rendering quality doesn't match reference videos | High | Start with demo manifest replicating Thariq's exact scenes |
| ElevenLabs SFX quality is inconsistent | Medium | Cache good results, provide prompt templates, allow manual override |
| Music doesn't match video mood | Medium | Use detailed composition plan API for structured music sections |
| Component library takes longer than expected | High | MVP with 6 components, defer Archetype B to Phase 2 |
| Manifest schema changes during development | Medium | Zod schemas provide migration path, version field in manifest |
| Audio/video sync issues | High | Use Remotion's native Audio component (frame-accurate), test with Studio |
| Large render times on slower machines | Low | H.264 CRF 18 is fast, concurrency tuning via `npx remotion benchmark` |

## Future Considerations

- **Archetype B components** (Phase 2): VSCodePanel, BrowserWindow, FormInteraction, CursorAnimation, SplitWindow, ToolCallBadge
- **Aspect ratio variants**: 1:1 (LinkedIn/Twitter cards), 9:16 (Reels/Shorts/TikTok)
- **Narration support**: Optional ElevenLabs TTS voiceover layer
- **Auto-manifest from blog post**: Parse `post.md` and generate a promo video manifest automatically
- **Template library**: Pre-built manifests for common video types (launch announcement, feature demo, stats recap)
- **Integration with `/content-prepare`**: Auto-render video during content preparation
- **Integration with `/content-post`**: Auto-upload to social platforms
- **Sprite animations**: SpriteSheet component for mascot/character animation (like Thariq's pixel character)

## References

### Internal References
- Brainstorm: `docs/brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md`
- Content pipeline plan: `docs/plans/2026-01-26-feat-content-posting-pipeline-plan.md`
- Podcast script (audio-first pattern): `scripts/generate-podcast.py`
- Skill conventions: `~/.claude/skills/content-pipeline/SKILL.md`
- Brand config: `/Users/dan/dev/frontend/dan-malone.com/scripts/brand-config.json`
- Reference videos: `data/sources/Twitter Video Download.mp4`, `data/sources/twitter-video-2.mp4`

### External References
- [Remotion Official Docs](https://www.remotion.dev/docs/)
- [Remotion Skills Repo](https://github.com/remotion-dev/skills) — official best practices
- [Remotion calculateMetadata](https://www.remotion.dev/docs/calculate-metadata)
- [Remotion TransitionSeries](https://www.remotion.dev/docs/transitions)
- [Remotion Quality Guide](https://www.remotion.dev/docs/quality)
- [Remotion CLI Render](https://www.remotion.dev/docs/cli/render)
- [ElevenLabs Sound Effects API](https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert)
- [ElevenLabs Music API](https://elevenlabs.io/docs/api-reference/music/compose-detailed)
- [parseMedia() (replaces getAudioDurationInSeconds)](https://www.remotion.dev/docs/media-parser/parse-media)

### Key Technical Notes
- `getAudioDurationInSeconds()` is **deprecated** — use `parseMedia()` from `@remotion/media-parser`
- ALL Remotion animations must use `useCurrentFrame()` — CSS transitions are **forbidden**
- Use `spring()` for organic motion, `interpolate()` for value mapping
- Always clamp interpolations: `extrapolateLeft: 'clamp', extrapolateRight: 'clamp'`
- Remotion Studio requires Zod schema on `<Composition>` for visual prop editing
- ElevenLabs SFX: 0.5-30s max, Music: 3s-600s, use `force_instrumental: true`
- Voice IDs must be alphanumeric strings, not names (gotcha from podcast pipeline)
