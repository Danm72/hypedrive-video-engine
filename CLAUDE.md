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

### Deprecated APIs
- `getAudioDurationInSeconds()` is **deprecated** — use `parseMedia()` from `@remotion/media-parser`

### Asset Loading
- Use `staticFile()` for assets in `public/` directory
- Audio files referenced in manifest via `cached` field (absolute paths or relative to public/)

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
│   └── SplitLayoutScene.tsx
├── components/                 # Reusable animation primitives
│   ├── TypewriterText.tsx
│   ├── AnimatedCard.tsx
│   ├── Terminal.tsx
│   ├── CodeBlock.tsx
│   └── Cursor.tsx
└── lib/
    ├── timing.ts               # ms↔frames conversion
    └── colors.ts               # Color utilities + theme defaults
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

## Related Projects

| Project | Path | Relationship |
|---------|------|-------------|
| Blog (content pipeline) | `~/dev/ai/blog/` | Orchestrates via `/content-video` skill |
| Blog frontend | `~/dev/frontend/dan-malone.com/` | Target project for video themes |

## Plans & Docs

- Implementation plan: `docs/plans/2026-02-06-feat-remotion-video-pipeline-plan.md`
- Brainstorm: `docs/brainstorms/2026-02-06-remotion-video-pipeline-brainstorm.md`
