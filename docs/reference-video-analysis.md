# Reference Video Analysis: Thariq's Claude Code Videos

**Date:** 2026-02-06
**Purpose:** Deep visual + audio analysis of reference videos for the video-engine Remotion pipeline

## Source Videos

| Property | Video 1 (/insights) | Video 2 (Chrome/VS Code) |
|----------|-------------------|------------------------|
| Duration | 39.4s | 27.7s |
| Resolution | 1280x720 | 1920x1080 |
| FPS | 30 | 30 |
| Audio | AAC stereo 48kHz 128kbps | AAC stereo 48kHz 128kbps |

---

## Visual Style Analysis

### Color Palette

#### Base Colors (Hex-Verified via Pixel Sampling)

| Element | Hex | Usage |
|---------|-----|-------|
| Outer background | `#0a0a0a` | Both videos - near-black canvas |
| Terminal background | `#181716` | Terminal window interior |
| Terminal title bar | `#252623` | Slightly lighter than terminal bg |
| VS Code panel bg | `#0a0a0a` | Matches outer background |
| Input field bg | `#2c2c2c` | Claude Code input area |
| Browser content area | `#191919` | Browser window content in split view |

#### Accent Color: "Claude Orange"

The **single accent color** used across both videos is a warm terracotta/coral orange:

| Context | Hex | Notes |
|---------|-----|-------|
| "/insights" text (V1) | `#d17357` | 74 pixel samples averaged |
| "now available" text (V2) | `#d67555` | 514 pixel samples averaged |
| Send button (V2) | `#d77757` | 2,315 pixel samples averaged |
| Pixel mascot body | `#d77554` | 231 pixel samples averaged |

**Consensus accent color: `#D57456`** (averaged across all contexts)

This is NOT a bright orange — it's a muted, warm terracotta. Think "burnt sienna" or "clay". This is the brand color for Claude Code's visual identity.

#### Card Background Colors (Video 1 Stat Cards)

| Card | Category | Background | Text Color |
|------|----------|------------|------------|
| Card 1 (9s) | "QUICK WIN" | `#DADBD4` warm gray | `#12120E` near-black |
| Card 2 (12s) | "TRY THIS" | `#F6F5EF` warm white | `#12120E` near-black |
| Card 3 (18s) | "WHAT'S WORKING" | Purple gradient `#4C3E8C` → `#493C82` | `#EEEBF5` warm white |
| Card 4 (24s) | "HOW YOU WORK" | Blue gradient `#2376CA` → `#2071C1` | `#FFFFFF` white |

**Pattern:** Cards alternate between warm neutrals (warm gray, warm white) and vivid gradients (purple, blue). The gradient cards use darker saturated colors, not bright/neon.

#### Terminal Chrome Colors

| Element | Hex |
|---------|-----|
| Traffic light: Close (red) | `#FF564B` |
| Traffic light: Minimize (yellow) | `#FFBC13` → `#FFC03A` |
| Traffic light: Maximize (green) | `#17D23A` → `#28C643` |
| Terminal text (primary) | `#C5C4C1` warm off-white |

### Typography

| Element | Font Style | Weight | Size (Estimated) |
|---------|-----------|--------|-------------------|
| Card headlines | **Serif** (transitional, likely Playfair Display or similar) | Bold | ~72-96px |
| Card category labels | **Sans-serif, uppercase, letterspaced** | Medium | ~18-24px |
| Card body text | Sans-serif | Regular | ~24-32px |
| Title text ("Claude Code") | Sans-serif | Light/Regular | ~64px |
| Terminal text | Monospace | Regular | ~16-18px |
| Tool call badges | Sans-serif, bold for name | Bold + Regular | ~14px |

**Key insight:** The **serif headline font** on stat cards is the most distinctive typographic choice. It creates a premium, editorial feel. The contrast between serif headlines and sans-serif body/labels creates clear visual hierarchy.

### Layout Patterns

#### Video 1 (Stats/Promo - 1280x720)

**Scene Flow:**
1. **0-3s:** Split layout — terminal (left ~45%) + title text (right ~55%)
2. **3-5s:** Same split, mascot animates (walking sprite)
3. **5-9s:** Zoom transition — terminal moves to center, zooms in, "/insights" typed
4. **9-12s:** Scale-rotate transition to full-screen stat card (warm gray, "QUICK WIN")
5. **12-18s:** Transition to next stat card (warm white, "TRY THIS")
6. **18-24s:** Transition to purple gradient card ("WHAT'S WORKING")
7. **24-33s:** Transition to blue gradient card ("HOW YOU WORK")
8. **33-39s:** Zoom back out to intro split layout (loop point)

**Card Layout (all stat cards):**
- Full-width rounded rectangle (~85% viewport width, ~75% height)
- Large border-radius (~20-24px)
- Content left-aligned with generous padding (~80-120px)
- Category label top, headline below, body text bottom
- No images/icons on cards — pure typography

#### Video 2 (Feature Demo - 1920x1080)

**Scene Flow:**
1. **0-4s:** Title card — "Claude in Chrome now available in VS Code" (left) + VS Code panel (right)
2. **4-8s:** Same, mascot animating in VS Code panel
3. **8-12s:** Zoom into VS Code input area (orange-bordered input field)
4. **12-16s:** Typewriter text "@browser test the login flow" in input field
5. **16-20s:** Split view — VS Code sidebar (left ~40%) + Chrome browser (right ~60%), showing agent thinking + navigation
6. **20-24s:** Agent fills form fields (email: typewriter, password: dots), cursor moves to "Sign in" button
7. **24-28s:** Zoom back to VS Code panel only (outro/loop)

**Split View Layout (frames 5-6):**
- VS Code sidebar: Dark bg, Claude Code chat with tool call badges
- Chrome browser: Standard chrome (traffic lights, URL bar), white content area
- Clear ~4px gap between panels
- VS Code slightly narrower (~40%) than browser (~60%)

**Tool Call Badge Pattern:**
- Orange dot indicator (Claude mascot icon)
- Bold name: "Claude in Chrome"
- Bracketed action: `[navigate]`, `[form_input]`, `[click]`
- Indented result below: "localhost:3000/login" / "Navigation completed"

### Animation Patterns

| Animation | Timing | Used For |
|-----------|--------|----------|
| Scale-rotate entrance | ~600ms spring | Card entrances |
| Zoom-to-center | ~800ms | Terminal → focused terminal |
| Fade transition | ~500ms | Between similar scenes |
| Typewriter text | ~50-80ms per char | Terminal input, form fields |
| Sprite walk cycle | ~4 frames, ~200ms/frame | Pixel mascot idle animation |
| Cursor blink | ~500ms on/off | Terminal prompt cursor |
| Zoom back out | ~800ms | Return to intro layout |

### Pixel Mascot

- **Color:** `#D77554` (same terracotta as accent)
- **Style:** 8-bit/pixel art, ~4-5 color palette (body, darker outline/features, black eyes)
- **Size:** ~60x50px in terminal view, ~120x100px in VS Code panel
- **Animation:** Simple 2-3 frame walk cycle, alternating poses
- **Placement:** Inside terminal window (V1) or VS Code panel (V2)
- The mascot appears in BOTH videos and is a recurring brand element

---

## Audio Analysis

### Audio Architecture

Both videos use a **single mixed audio track** (not separate stems). The audio consists of:
1. **Background music** — continuous lo-fi/electronic ambient
2. **Sound effects** — discrete hits on transitions and interactions

There is NO narration/voiceover in either video.

### Video 1 Audio Profile

**Structure:**
- **0-3s:** Near-silence (`-47dB` to `-50dB`). Brief low-level ticks/blips at 0.1-0.8s, then true silence at 0.8-2.5s
- **3s:** First major SFX hit — RMS jumps from `-49dB` to `-22dB` (peak at ~5.6s). This is the "whoosh + impact" sound accompanying the mascot/title entrance
- **3-5s:** Brief dip as SFX decays, RMS settles to `-38dB` range
- **5.3s → onward:** Continuous background music kicks in, steady at `-35dB` to `-38dB` RMS
- **5-39s:** Very consistent energy level. Music plays continuously with minimal variation
- **Periodic micro-dips:** Brief RMS drops of 5-10dB every ~2-3s (at 7.4s, 8.7s, 9s, 11.3s, etc.) — these are likely beat patterns in the music, not separate SFX

**Tempo estimate:** ~120-130 BPM based on the periodic energy patterns

**Character:** Chill, lo-fi electronic. Low-mid frequency focus (energy concentrated below 4kHz in spectrogram). Minimal high-frequency content suggests no harsh/bright sounds. Think "coding playlist background music."

### Video 2 Audio Profile

**Structure:**
- **0s:** Starts immediately (no silence gap like V1). RMS at `-37dB`
- **0-5s:** Intermittent audio bursts — repeating pattern of sound → brief silence → sound. Suggests discrete SFX hits (ticks, blips) rather than continuous music
- **5-6s:** Brief quieter section (`-45dB` to `-50dB`)
- **6-8s:** Major SFX event — RMS drops briefly to `-50dB` then jumps to `-35dB`. This aligns with the zoom transition into the input field
- **8-19s:** Steady background music at `-39dB` to `-43dB`. More dynamic than V1 — energy fluctuates more
- **19-20s:** Another SFX spike — RMS dips to `-33dB` (louder hit). Corresponds to form interaction or scene transition
- **20-21s:** Brief near-silence at 20s (`-57dB` to `-83dB`), then immediate recovery
- **21-27s:** Final section at `-35dB` to `-38dB`, slightly louder than mid-section

**Tempo estimate:** ~110-120 BPM. More staccato/rhythmic pattern than V1 — the music has a beat-driven feel with clear gaps between hits.

**Character:** More dynamic and interactive than V1. The audio responds to visual events (SFX hits on transitions, typing sounds). Less "background" and more "reactive."

### Audio Design Patterns (Both Videos)

| Pattern | Implementation |
|---------|---------------|
| **Intro silence/soft** | V1: 3s silence. V2: soft discrete hits. Creates anticipation |
| **Transition SFX** | Major zoom/scale transitions get a loud hit (peak -9dB to -22dB RMS). These are 200-500ms impacts |
| **Continuous music** | Steady -35dB to -38dB background. Never competes with SFX. Volume ratio: music 0.2, SFX 1.0 |
| **Beat-synced transitions** | Scene changes happen near audio beat boundaries |
| **No hard cuts** | Audio always crossfades or has SFX bridge between scenes |
| **Clean loop point** | Both videos return to intro layout at end, audio fades or returns to initial state |

### ElevenLabs Sound Design Prompts

Based on the analysis, here are suggested ElevenLabs SFX/Music API prompts:

**Background Music:**
```
ElevenLabs Music API prompt:
"Chill lo-fi electronic ambient music, minimal beats, soft synth pads,
coding playlist vibe, dark moody atmosphere, 120 BPM, instrumental only"
Duration: 30-45s
force_instrumental: true
```

**Transition SFX — Whoosh + Impact:**
```
ElevenLabs SFX API prompt:
"Digital whoosh transition with soft bass impact, futuristic UI sound,
smooth and clean, not harsh"
Duration: 0.5-1.0s
```

**Typing SFX:**
```
ElevenLabs SFX API prompt:
"Soft mechanical keyboard typing sounds, gentle key clicks,
coding atmosphere"
Duration: 2-3s
```

**Card Entrance SFX:**
```
ElevenLabs SFX API prompt:
"Soft digital card flip with gentle whoosh, UI element appearing,
subtle and clean"
Duration: 0.3-0.5s
```

**Zoom Transition SFX:**
```
ElevenLabs SFX API prompt:
"Smooth digital zoom effect sound, camera focus transition,
cinematic but subtle"
Duration: 0.5-0.8s
```

---

## Implementation Reference

### Recommended Remotion Theme Defaults

```typescript
const REFERENCE_THEME = {
  // Base
  background: '#0a0a0a',

  // Accent (Claude Orange / Terracotta)
  accent: '#D57456',

  // Terminal
  terminalBg: '#181716',
  terminalTitlebar: '#252623',
  terminalText: '#C5C4C1',

  // Card backgrounds (for stat card archetype)
  cardWarmGray: '#DADBD4',
  cardWarmWhite: '#F6F5EF',
  cardPurpleStart: '#4C3E8C',
  cardPurpleEnd: '#493C82',
  cardBlueStart: '#2376CA',
  cardBlueEnd: '#2071C1',

  // Text
  textDark: '#12120E',
  textLight: '#EEEBF5',
  textWhite: '#FFFFFF',

  // Traffic lights
  trafficRed: '#FF564B',
  trafficYellow: '#FFBC13',
  trafficGreen: '#1CD23A',

  // Mascot
  mascotBody: '#D77554',
};
```

### Audio Level Targets

| Layer | Target RMS | Notes |
|-------|-----------|-------|
| Background music | `-36dB` to `-38dB` | Steady, no compression |
| SFX transition hits | `-22dB` to `-28dB` peak | Short bursts, 200-500ms |
| Overall mix | `-35dB` average | Consistent energy |

### Scene Timing Reference

| Scene Type | Typical Duration | Transition Duration |
|------------|-----------------|-------------------|
| Title/intro | 3-5s | N/A (first scene) |
| Terminal typing | 3-6s | 500-800ms zoom |
| Stat card | 5-6s | 600ms scale-rotate |
| Split view demo | 4-6s per action | 500ms fade |
| Outro (loop back) | 3-5s | 800ms zoom-out |
