# Brainstorm: Remotion Video Pipeline (`/content-video`)

**Date:** 2026-02-06
**Status:** Brainstormed — ready for `/workflows:plan`

## What We're Building

A content pipeline skill (`/content-video`) that generates polished marketing/hype videos using Remotion + ElevenLabs. The tool takes a project (repo + live app URL), uses Chrome MCP to understand the UI, generates a manifest-driven video with animated React components, sound effects, music, and optional narration.

**Inspiration:** Thariq's Claude Code launch videos (Anthropic engineer, Feb 2026) — built entirely by Opus 4.6 using Remotion, with ElevenLabs-generated sounds. Frame analysis of his `/insights` video revealed: terminal interaction scenes, animated stat cards, sprite animations, typewriter effects, and layered audio (SFX + background music).

## Why This Approach

**Manifest-driven pipeline** selected over conversational scene-building or template-only approaches because:

- Clean separation of concerns: content (manifest) vs. presentation (components) vs. audio (ElevenLabs)
- Manifest is reviewable, editable, and replayable — you can tweak and re-render
- Matches existing content pipeline patterns (structured data flowing through stages)
- Supports interactive scene-by-scene workflow through manifest editing + Remotion Studio preview
- Enables future automation (generate manifest from blog post automatically)

## Key Decisions

### 1. Pipeline Architecture

```
Phase 1: Reconnaissance (Chrome MCP)
  → Browse live app, extract design tokens → theme.json
  → Read repo components for reuse

Phase 2: Script & Manifest (AI)
  → Write storyboard from brief + context
  → Generate scene manifest (JSON) with timing, content, transitions
  → You review/edit manifest scene-by-scene

Phase 3: Audio Generation (ElevenLabs)
  → TTS narration (if scripted)
  → Sound effects (typing, whooshes, transitions)
  → Background music
  → Measure durations → update manifest timing

Phase 4: Video Assembly (Remotion)
  → Components render scenes from manifest
  → Audio layers from Phase 3
  → Preview in Remotion Studio → iterate
  → Final render → MP4
```

### 2. Scene Component Strategy

Hybrid: reuse existing React components from target projects + build animation wrapper library.

**Reusable animation primitives:**
- `<TypewriterText>` — character-by-character text reveal
- `<AnimatedCard>` — card with scale/rotate entrance, configurable bg
- `<Terminal>` — macOS terminal chrome with input animation
- `<CodeBlock>` — syntax-highlighted code with line-by-line reveal
- `<SpriteSheet>` — frame-by-frame sprite animation
- `<FadeTransition>` / `<SlideTransition>` — scene transitions
- `<SplitLayout>` — side-by-side content (terminal + title, etc.)

**From target projects:** Import actual React components, wrap with animation choreography.

### 3. Reconnaissance Strategy

**Source code is the primary recon source.** User provides a local path or GitHub URL to the project. Chrome MCP browsing is optional, only when explicitly requested for visual reference.

**Input options:**
- Local path: `--source ~/dev/my-project`
- GitHub: `--source github.com/org/repo`
- Browser (optional): `--url http://localhost:3000`

**Source code recon extracts:**
- `tailwind.config.ts` / `tailwind.config.js` → color palette, fonts, spacing, border-radius
- CSS variable files / theme providers → design tokens
- Component source → structure, props, patterns for reuse in Remotion scenes
- Package.json → framework, dependencies (React version, UI libraries like shadcn, etc.)

**Browser recon (when requested) adds:**
- Visual layout verification
- Rendered state of specific pages/interactions
- Spacing/sizing that might differ from config

Extracted into `theme.json`, presented for approval before use.

### 4. Audio Layers

| Layer | Source | Purpose |
|-------|--------|---------|
| Narration | ElevenLabs TTS | Optional voiceover |
| SFX | ElevenLabs Sound Effects API | Typing sounds, whooshes, clicks, transitions |
| Music | ElevenLabs Music API | Background ambiance |

Audio generated BEFORE video rendering (need durations for timeline).

### 5. Manifest Schema (Draft)

```json
{
  "meta": {
    "title": "Claude Code /insights",
    "fps": 30,
    "width": 1920,
    "height": 1080
  },
  "theme": { "...from auto-detection..." },
  "audio": {
    "narration": { "src": "audio/narration.mp3", "startMs": 0 },
    "music": { "src": "audio/bg-music.mp3", "volume": 0.2 },
    "sfx": [
      { "src": "audio/typing.mp3", "triggerMs": 3000 },
      { "src": "audio/whoosh.mp3", "triggerMs": 9000 }
    ]
  },
  "scenes": [
    {
      "id": "intro",
      "type": "split-layout",
      "startMs": 0,
      "durationMs": 3000,
      "left": { "component": "Terminal", "props": { "...": "..." } },
      "right": { "component": "TitleText", "props": { "...": "..." } },
      "transition": { "type": "fade", "durationMs": 500 }
    },
    {
      "id": "typing",
      "type": "terminal-interaction",
      "startMs": 3000,
      "durationMs": 6000,
      "input": "/insights",
      "output": "Found 598 sessions. Generating your insights...",
      "transition": { "type": "zoom-to-center", "durationMs": 800 }
    },
    {
      "id": "stat-card-1",
      "type": "animated-card",
      "startMs": 9000,
      "durationMs": 5000,
      "category": "QUICK WIN",
      "headline": "Try /commit",
      "description": "With git operations as your top goal...",
      "bgColor": "#FAF7F2",
      "textColor": "#1A1A1A",
      "transition": { "type": "scale-rotate", "durationMs": 600 }
    }
  ]
}
```

### 6. Interactive Workflow

The `/content-video` skill flow:

```
/content-video init <project-path> [--url <live-url>]
  → Phase 1: Browse app, extract theme
  → Present theme.json for approval

/content-video script
  → AI generates manifest from brief
  → Present each scene for review
  → Interactive: approve / edit / reorder / delete scenes

/content-video audio
  → Generate all audio assets from manifest
  → Preview audio timeline

/content-video preview
  → Open Remotion Studio for visual preview
  → Iterate on individual scenes

/content-video render
  → Final render to MP4
  → Save to drafts/{slug}/video.mp4
```

### 7. Location & Integration

Lives as a content pipeline skill: `/content-video` alongside existing `/content-research`, `/content-generate`, etc.

Remotion project lives within the blog repo or as a sibling project — TBD in planning phase.

Output integrates with existing draft structure:
```
content-pipeline/drafts/{slug}/
  post.md
  post_podcast.mp3
  post_video.mp4          ← NEW
  video_manifest.json     ← NEW
  video/                  ← NEW (Remotion project per video)
    public/audio/
    src/scenes/
```

### 8. Video Archetypes (from Reference Analysis)

Analysis of Thariq's two videos revealed two distinct archetypes our tool should support:

**Archetype A: Stats/Promo Video** (Video 1 - `/insights`, 39s, 1280x720)
- Card-based scenes with colored backgrounds
- Stat counters, category labels, headlines
- Terminal interaction as intro/hook
- Simple transitions between cards
- Sprite animations for personality

**Archetype B: Feature Demo Video** (Video 2 - Chrome/VS Code, 28s, 1920x1080)
- Dual-panel layout (IDE/terminal + browser)
- Interactive workflow walkthrough
- Form filling with typewriter text in input fields
- Cursor animations moving to click targets
- Tool call badges showing agent actions
- Page navigation/transition within browser component
- Side-by-side windows showing cause (agent) and effect (result)

Both archetypes share:
- Dark background (#1a1a1a-ish)
- Pixel mascot sprite animation
- Continuous background music + SFX on interactions
- Clean loop back to title card at end
- Smooth zoom transitions between focal points

**Additional scene components needed (from Video 2):**

| Component | Purpose |
|-----------|---------|
| `<VSCodePanel>` | VS Code sidebar with chat messages, tool calls, input |
| `<BrowserWindow>` | Chrome browser chrome + rendered page content |
| `<FormInteraction>` | Animated form filling (typewriter in fields, dots for passwords) |
| `<ToolCallBadge>` | Agent action display ("Claude in Chrome [navigate]") |
| `<CursorAnimation>` | Animated mouse pointer moving to targets |
| `<SplitWindow>` | Side-by-side application windows |

The manifest schema should have a `type` field per scene that maps to these archetypes, allowing mixed archetype videos (e.g., start with a demo, end with stat cards).

## Resolved Questions

1. **Remotion project location** → **Separate sub-project.** Own repo/directory with the Remotion project, scene component library, and rendering pipeline. Called from the content pipeline skill but independent. This keeps the video tooling self-contained and reusable across projects.

2. **Component import strategy** → **Source code recon from local path or GitHub URL.** User provides the path to the target project. The tool reads source directly (Tailwind config, theme files, component code) rather than relying solely on Chrome MCP. Browser browsing is optional when explicitly requested.

3. **Narration vs. no narration** → **No narration by default.** SFX + background music only, matching Thariq's approach. Narration can be added later as an opt-in feature if needed.

4. **Video length targets** → **30-40 second clips**, matching Thariq's videos (28s and 39s). Short, punchy hype/demo clips suitable for Twitter/social media. Longer walkthroughs can be explored later.

5. **Remotion licensing** → **Free tier.** Using Remotion's free/open-source license. No cloud rendering (Lambda) — local CLI rendering only.

## Reference Material

- **Thariq's video analysis:** `data/sources/Twitter Video Download.mp4` — 39.4s, 1280x720, 7 scenes
- **Existing podcast pipeline:** `scripts/generate-podcast.py` — similar audio-first architecture
- **ElevenLabs capabilities:** TTS (eleven_multilingual_v2), Sound Effects API (30s max), Music API (10s-5min)
- **Remotion docs:** calculateMetadata for audio-driven duration, Sequence for timeline, Audio for layered sound
