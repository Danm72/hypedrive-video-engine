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

### Tonal & Mood Analysis (librosa)

Deep harmonic analysis using chroma features, Krumhansl-Kessler key profiles, MFCC timbre, and tonnetz harmonic space.

#### Key Detection

| Property | Video 1 | Video 2 |
|----------|---------|---------|
| **Estimated Key** | B Major | C Major |
| **Dominant Pitch** | F# (perfect 5th of B) | G (perfect 5th of C) |
| **Key Confidence** | 0.946 | 0.859 |
| **Major segments** | 4 of 9 (mixed with G#min, E Maj) | 6 of 6 (100% major) |
| **Harmonic energy** | 69.5% harmonic, 30.5% percussive | 68.7% harmonic, 31.3% percussive |

**Both videos are in MAJOR keys** — this is the most important mood signal. Major = bright, positive, uplifting.

#### Chord Progressions

**Video 1 (B Major family):**
```
F# → B → F#m → E → Em → F# → G#m → F#m → Em → E → F# → D#m → B → F# → G#m → C#m
```
Complex progression with frequent movement between related major and minor chords. The F#-B-E axis (V-I-IV in B Major) provides the stable "home" feel, while minor diversions (G#m, F#m, Em) add depth without losing the overall brightness.

**Video 2 (C Major — "4 Chords" progression):**
```
C → G → Am → F → G → C → G
```
This is essentially the **I-V-vi-IV** progression — the most universally "feel-good" chord pattern in popular music (the "Axis of Awesome" progression). Simple, clean, immediately positive. The Am (vi) adds warmth without darkness.

#### Timbre & Texture

| Feature | Video 1 | Video 2 |
|---------|---------|---------|
| **Spectral Centroid** | 1657 Hz (warm) | 1383 Hz (warmer) |
| **MFCC2 (spectral slope)** | +101.1 (bright) | +135.3 (brighter) |
| **Bass energy (<250Hz)** | 79.9% | 64.0% |
| **Onset rate** | 5.5/sec (moderate groove) | 6.3/sec (moderate groove) |
| **Spectral Flatness** | 0.014 (tonal) | 0.012 (tonal) |

**Key insight:** Both videos are **bass-heavy in spectral energy** but **bright in harmonic timbre** (positive MFCC2). The heavy bass provides warmth and body — like a warm hug, not a dark cloud. The harmonics riding on top of that bass foundation are distinctly bright and major-key.

#### Perfect 5th Dominance

Both videos have extremely strong perfect 5th intervals (F#-B in V1, G-C in V2). The perfect 5th is the most consonant interval in Western music — it creates a sense of **stability, openness, and confidence**. This is the harmonic signature of "achievement" and "positivity" in these tracks.

#### Mood Summary

| Descriptor | Applies? | Instead of... |
|-----------|----------|---------------|
| **Major key** | YES | minor/dark |
| **Warm** | YES (bass-heavy foundation) | cold/sterile |
| **Bright** | YES (harmonic content) | muddy/muted |
| **Positive/uplifting** | YES | moody/melancholic |
| **Confident/steady** | YES | anxious/driving |
| **Productive energy** | YES | ambient/dreamy |
| **Achievement vibe** | YES | introspective/sad |

### ElevenLabs Sound Design Prompts

Based on the analysis, here are suggested ElevenLabs SFX/Music API prompts:

**Background Music (CORRECTED based on tonal analysis):**

The original prompt used "dark moody atmosphere" which is WRONG for these reference videos. The actual mood is warm, bright, and positive.

*V1-style prompt (B Major, warm & confident):*
```
ElevenLabs Music API prompt:
"Warm uplifting lo-fi electronic beats, major key, gentle bass-heavy
groove with bright synth pads, positive productivity vibe, steady
confident rhythm, coding music that feels like an achievement unlocked,
92 BPM, instrumental only"
Duration: 40-45s
force_instrumental: true
```

*V2-style prompt (C Major, clean & positive):*
```
ElevenLabs Music API prompt:
"Clean positive lo-fi beats in C major, gentle electronic production,
warm bass foundation with bright melodic touches, optimistic and
productive energy, simple repeating I-V-vi-IV chord progression,
chill but upbeat, 96 BPM, instrumental only"
Duration: 30-35s
force_instrumental: true
```

*Key mood words for prompts:*
- USE: warm, bright, uplifting, positive, confident, productive, achievement, chill, major key
- AVOID: dark, moody, atmospheric, dreamy, melancholic, sad, minor, introspective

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

## Animation Direction & Movement

Detailed motion analysis based on frame-by-frame pixel measurement and transition frame extraction.

### Video 1 (/insights) — Transition Map

#### Transition 1: Intro → Terminal Focus (3-5s)

**Title text ("Claude Code / /insights"):**
- Motion: **Opacity fade out** (1.0 → 0.0)
- At 3.5s: Title text at ~50% opacity (ghost visible, same position)
- At 4.0s: Title fully gone (opacity 0)
- Duration: ~1000ms
- Direction: In-place fade, no positional movement

**Terminal window:**
- Motion: **Horizontal slide RIGHT** to viewport center
- Start position: Left-aligned, center at (319, 359) — occupies left ~45% of viewport
- End position: Centered, center at (639, 359) — occupies center of viewport
- Translation: `translateX(+320px)` — **pure horizontal, zero vertical movement**
- Scale: **None** (505×571px → 505×571px, ratio 1.00x)
- At 3.5s: Terminal still at start position, typewriter showing "/insi" (typing concurrent with title fade)
- At 4.0s: Terminal partway right (center-left), slightly wider (~20% through slide)
- Duration: ~800ms
- Easing: Smooth deceleration (spring or ease-out)

**Key insight:** Title fade and terminal slide happen **simultaneously** — two parallel animations. The typewriter typing also begins during the slide, creating three concurrent motions.

#### Transition 2: Terminal Focus → Card 1 (8-9s)

**Terminal window:**
- Motion: **Crossfade out** (opacity 1.0 → 0.0)
- At 8.5s: Terminal is a ghost image — content ("Welcome to Claude Code!", mascot, "/insights" input) visible at ~30% opacity **through** the incoming card
- Duration: ~600ms

**Card 1 (QUICK WIN - warm gray):**
- Motion: **Scale-rotate entrance** from center
- Start: scale(0) at viewport center with slight rotation (~5° clockwise)
- End: scale(1) at (67, 67)-(1212, 652), centered — 89% viewport width × 81% height
- At 8.5s: Card at ~70% scale, overlapping ghost terminal (card is in FRONT, terminal behind)
- Rotation settles from ~5° → 0° during entrance
- Duration: ~600ms spring animation
- Direction: **Center outward** (expands from center point)

**Key insight:** This is a **crossfade + scale** composite transition. The terminal fades while the card scales in simultaneously. Frame 8.5s clearly shows both elements overlapping — the terminal's text content is ghosted behind the card's foreground.

#### Transition 3: Card → Card (9-33s, repeated)

Each card-to-card transition follows the same pattern:

**Outgoing card:**
- Motion: **Opacity fade** (1.0 → 0.0) with slight **scale down** (1.0 → 0.95)
- Duration: ~600ms

**Incoming card:**
- Motion: **Scale-rotate entrance** from center (same as Transition 2)
- Start: scale(0) with ~3-5° rotation
- End: scale(1) with 0° rotation, occupying same centered rectangle position
- Duration: ~600ms spring animation

**Pattern:** All 4 stat cards occupy the **exact same screen position** — only the content and background color change. This creates a "card stack" illusion where cards flip/rotate into position.

#### Transition 4: Final Card → Outro (33-39s)

**Reverse of Transition 1 + 2:**

**Card (blue gradient "HOW YOU WORK"):**
- Motion: **Scale down + fade** (reverse of card entrance)
- scale(1) → scale(0), opacity 1.0 → 0.0
- Duration: ~600ms

**Terminal window:**
- Motion: **Horizontal slide LEFT** from center back to start position
- Start: Centered at (639, 359)
- End: Left-aligned at (319, 359)
- Translation: `translateX(-320px)` — **exact reverse of Transition 1**
- Duration: ~800ms

**Title text:**
- Motion: **Opacity fade in** (0.0 → 1.0)
- Duration: ~500ms
- Returns to exact start position (right side of viewport)

**At 32.5s:** Frame is **pixel-identical** to the intro (Frame 1) — perfect loop achieved.

### Video 2 (Chrome/VS Code) — Transition Map

#### Transition 1: Title Card → Zoom to Input (4-8s)

**Title text ("Claude in Chrome / now available / in VS Code"):**
- Motion: **Opacity fade out** (1.0 → 0.0)
- Same pattern as V1 title fade
- Duration: ~500ms

**VS Code panel → Input area:**
- Motion: **Camera zoom IN** toward bottom of VS Code panel (dolly forward + tilt down)
- Start: VS Code panel right-aligned at (640, 38)-(1853, 1039), center at (1246, 538) — ~63% viewport width
- End: Input area fills viewport at (120, 330)-(1800, 655) — zoomed into JUST the orange-bordered input field
- The zoom targets the **bottom edge** of the panel (the input area at y≈700-780 in the original panel)
- At 6.0s: Only the input field visible — placeholder "⌘ Esc to focus or unfocus Claude" centered, orange border sharp. Everything above (mascot, "Claude Code" text, conversation area) has zoomed out of frame
- Scale factor: ~3-4x zoom into the input region
- Duration: ~800ms
- Direction: **Forward + down** (toward bottom-right of VS Code panel)
- Easing: Spring animation with gentle overshoot

**Key insight:** This is a "camera" zoom, not an element resize. The VS Code panel doesn't change — the viewport camera moves INTO it, focusing on the input field. This creates a natural "let me show you what happens when you type" narrative beat.

#### Transition 2: Typing in Input (8-12s)

**Frame is stable** — no camera or element movement during typing.

**Typewriter text:**
- Motion: Characters appear **LEFT → RIGHT**, one at a time
- At 6.0s: Empty input (placeholder visible)
- At 7.0s: "@browser t" typed — 10 characters visible
- Speed: ~50-80ms per character
- Orange cursor (`|`) blinks at insertion point (~500ms on/off cycle)
- Text appears in white against dark input background

**No camera movement** — the zoom holds steady throughout the typing sequence. This creates focus and lets the viewer read the command being typed.

#### Transition 3: Zoomed Input → Split View (12-16s)

**VS Code input/panel:**
- Motion: **Shrink + slide LEFT** from fullscreen to sidebar position
- Start: Near-fullscreen zoomed input view
- End: VS Code sidebar occupying left ~40% of viewport
- The content also transitions: empty input → full conversation with tool call badges and chat messages
- Direction: **Shrink toward left edge**

**Chrome browser window:**
- Motion: **Slide in from RIGHT** (off-screen → right 60% of viewport)
- Start: Off-screen right (x > 1920)
- End: Right side at approximately x=420 to x=960 (in 960px half-viewport), showing "MyApp - Sign In" at localhost:3000/login
- Duration: ~600ms
- Direction: **RIGHT → CENTER-RIGHT**
- Easing: Spring with slight overshoot

**At 15.0s:** Full split view established:
- VS Code sidebar: Left ~40%, showing conversation with tool call badges ("Claude in Chrome [navigate]"), chat messages, orange input at bottom
- Chrome browser: Right ~60%, standard chrome (traffic lights, URL bar, tab), white content area with login form
- ~4px gap between panels

#### Transition 4: Split View Interactions (16-24s)

**Frame layout is stable** — split view maintained throughout.

**Within VS Code sidebar (LEFT panel):**
- Tool call badges appear **top-to-bottom** (sequential reveal, ~200ms each)
- Chat messages appear with **fade-in** below tool calls
- Orange dots pulse briefly on each new action

**Within Chrome browser (RIGHT panel):**
- **Form typewriter:** Email field fills left-to-right ("you@example.com" style), then password field fills with dots
- **Cursor animation:** Mouse pointer moves from element to element (smooth bezier path, ~300ms per move)
- Cursor moves: email field → password field → "Sign in" button
- Button gets hover state highlight when cursor arrives

**Key insight:** During the interaction phase, the TWO panels animate independently but in coordination — the VS Code sidebar shows WHAT the agent is doing (tool calls), while the browser shows the RESULT (form filling). This cause-and-effect relationship is the narrative core of the demo.

#### Transition 5: Split View → Outro (24-28s)

**Chrome browser window:**
- Motion: **Slide out to RIGHT** (exits off-screen right)
- Start: Right ~60% of viewport
- End: Off-screen right (x > 1920)
- Duration: ~600ms
- Direction: **CENTER-RIGHT → OFF-SCREEN RIGHT**

**VS Code panel:**
- Motion: **Content clears + panel repositions**
- At 25.0s: VS Code panel on left ~30-35% of viewport, conversation content cleared/empty, just header ("Claude Code" tab) and orange input at bottom. Right side is dark/empty.
- The panel appears to slide slightly toward center but primarily stays on the left
- At final frame (F7): Panel at left position, ~30% viewport width, empty content area, orange input at bottom
- Duration: ~800ms

**Key insight:** The outro does NOT perfectly mirror the intro (unlike V1). V1 loops back to pixel-identical start frame. V2's outro is a simplified version — just the VS Code panel without the title text, creating a "ready for next interaction" ending rather than a perfect loop.

### Motion Summary Table

| Transition | Video | Motion Type | Direction | Duration | Easing |
|-----------|-------|-------------|-----------|----------|--------|
| Title text fade out | V1+V2 | Opacity | In-place (1.0→0.0) | ~500-1000ms | Ease-out |
| Terminal slide to center | V1 | TranslateX | LEFT → CENTER (+320px) | ~800ms | Spring |
| Terminal slide back | V1 | TranslateX | CENTER → LEFT (-320px) | ~800ms | Spring |
| Card scale-rotate in | V1 | Scale + Rotate | Center outward (0→1, 5°→0°) | ~600ms | Spring |
| Card crossfade | V1 | Opacity + Scale | In-place (outgoing shrinks, incoming grows) | ~600ms | Spring |
| Camera zoom to input | V2 | Scale (camera) | Forward + down into panel | ~800ms | Spring |
| Typewriter text | V1+V2 | Character reveal | LEFT → RIGHT | ~50-80ms/char | Linear |
| Panel shrink to sidebar | V2 | Scale + TranslateX | CENTER → LEFT (shrink) | ~600ms | Spring |
| Browser slide in | V2 | TranslateX | OFF-RIGHT → RIGHT | ~600ms | Spring |
| Browser slide out | V2 | TranslateX | RIGHT → OFF-RIGHT | ~600ms | Spring |
| Title text fade in | V1 | Opacity | In-place (0.0→1.0) | ~500ms | Ease-in |
| Cursor movement | V2 | Translate (bezier) | Element to element | ~300ms | Ease-in-out |

### Remotion Implementation Notes

**Spring config recommendation (based on observed motion):**
```typescript
// Most transitions use a gentle spring with slight overshoot
const TRANSITION_SPRING = {
  fps: 30,
  config: {
    damping: 15,
    stiffness: 120,
    mass: 0.8,
  },
};

// Card entrances have more bounce
const CARD_SPRING = {
  fps: 30,
  config: {
    damping: 12,
    stiffness: 150,
    mass: 0.6,
  },
};
```

**Key Remotion patterns needed:**
1. `interpolate()` with `Easing.out(Easing.ease)` for opacity fades
2. `spring()` for all positional/scale movements — nothing uses linear easing
3. **Parallel animations:** Use multiple `interpolate()` calls in the same component for concurrent motions (e.g., title fading + terminal sliding + typewriter typing all at once)
4. `<TransitionSeries>` with `linearTiming()` for card-to-card crossfades
5. Absolute positioning with `transform: translate()` + `scale()` for compound motions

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

**Mood targeting:** Generate in major keys (B Major or C Major). Reject generations that sound minor/dark. The harmonic brightness (MFCC2 > 0, strong perfect 5ths) is more important than the spectral brightness (centroid can be low/warm).

### Scene Timing Reference

| Scene Type | Typical Duration | Transition Duration |
|------------|-----------------|-------------------|
| Title/intro | 3-5s | N/A (first scene) |
| Terminal typing | 3-6s | 500-800ms zoom |
| Stat card | 5-6s | 600ms scale-rotate |
| Split view demo | 4-6s per action | 500ms fade |
| Outro (loop back) | 3-5s | 800ms zoom-out |
