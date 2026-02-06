# Render Review: video-engine-demo-20260206-095058.mp4

**Date:** 2026-02-06
**Reference:** Video 1 - /insights (Thariq, Feb 2026)
**Verdict:** PASS

---

## Errors

**Visual comparison:** Traceback (most recent call last):
  File "/Users/dan/dev/ai/video-engine/scripts/compare-video.py", line 1096, in <module>
    main()
    ~~~~^^
  File "/Users/dan/dev/ai/video-engine/scripts/compare-video.py", line 1050, in main
    result = compare(analysis, reference["visual"], strict=args.strict)
  File "/Users/dan/dev/ai/video-engine/scripts/compare-video.py", line 576, in compare
    ref_w = reference_visual["resolution"]["width"]
            ~~~~~~~~~~~~~~~~^^^^^^^^^^^^^^
KeyError: 'resolution'

---

## Video Metadata

| Property | Value |
|----------|-------|
| Duration | 35.05s |
| Resolution | 1920x1080 |
| FPS | 30.0 |
| Codec | h264 |

---

## Audio Analysis

### Key & Mood

| Property | Value | Reference | Status |
|----------|-------|-----------|--------|
| Key | G Major | B Major | PASS |
| Tempo | 117.5 BPM | 92 BPM | WARN |
| Overall Mood | positive | warm, confident, achievement, productive, bright harmonics, bass-heavy foundation | GOOD |

### Chord Progression

```
Em → C → Bm → F → C → G → Gm → F → C → G → F → C → Bm → Dm
```

Mixed major/minor progression — varied emotional character.

### Spectral Profile

| Band | Energy | Reference | Status |
|------|--------|-----------|--------|
| Bass (<250Hz) | 86.0% | 66.8% | PASS |
| Mid (250-2kHz) | 10.7% | — | — |
| High-Mid (2-6kHz) | 1.1% | — | — |
| Treble (>6kHz) | 2.2% | — | — |

### Mood Assessment

| Indicator | Value | Interpretation |
|-----------|-------|---------------|
| Spectral Centroid | 1900 Hz | dark |
| MFCC2 (timbre slope) | 46.3 | positive=bright harmonics |
| Harmonic Ratio | 0.813 | strongly melodic |
| Major/Minor Balance | 0.59 | mixed major/minor |

**Mood Summary:** Dark, positive, bass-heavy track in G Major and bright harmonic content.

### Dynamics

| Metric | Value |
|--------|-------|
| Mean RMS | -35.8 dB |
| Min RMS | -200.0 dB |
| Max RMS | -23.1 dB |
| Dynamic Range | 176.9 dB |

### Rhythm

| Metric | Value |
|--------|-------|
| Onsets/sec | 3.9 |
| Character | relaxed |
| Onset Strength | 1.68 |

---

## Visual Analysis

### Scene Breakdown

| # | Time | Duration | Background | Accent | Layout | Brightness |
|---|------|----------|------------|--------|--------|------------|
| 1 | 0.0-10.5s | 10.5s | #090909 | #602020 | left | 10 (dark) |
| 2 | 10.5-13.5s | 3.0s | #090909 | — | full-width | 132 (mid) |
| 3 | 13.5-24.0s | 10.5s | #090909 | — | split | 10 (dark) |
| 4 | 24.0-28.0s | 4.0s | #090909 | #2060E0 | full-width | 61 (mid) |
| 5 | 28.0-35.05s | 7.05s | #090909 | #E06060 | center | 11 (dark) |

### Color Palette

| Element | Hex |
|---------|-----|
| Background | #090909 |
| Primary Accent | #602020 |
| Accent 2 | #2060E0 |
| Accent 3 | #E06060 |

### Transitions

| # | Time | Type | Scale | Direction | Frame Diff |
|---|------|------|-------|-----------|------------|
| 0→1 | 10.5s | zoom-in | 2.09x | up | 40.0% |
| 1→2 | 13.5s | zoom-out | 0.05x | — | 47.9% |
| 2→3 | 24.0s | zoom-in | 2.21x | left+up | 22.1% |
| 3→4 | 28.0s | zoom-out | 0.10x | up | 24.8% |

### Layout Flow

```
Scene 1: left → Scene 2: full-width → Scene 3: split → Scene 4: full-width → Scene 5: center
```

---

## Comparison Summary

### Audio Scorecard

| Dimension | Generated | Reference | Status |
|-----------|-----------|-----------|--------|
| Key | G Major | B Major | PASS (Both Major key) |
| Tempo | 118 BPM | 92 BPM | WARN (26 BPM diff, tol ±20) |
| Brightness | 1900 Hz | 1658 Hz | PASS (242 Hz diff, tol ±800) |
| Timbre (MFCC2) | +46.3 | +44.2 | PASS (Both positive) |
| Harmonic ratio | 0.81 | 0.695 | PASS (0.118 diff, tol ±0.15) |
| Bass energy | 86.0% | 66.8% | PASS (19.2% diff, tol ±20%) |
| Major ratio | 0.59 | 0.53 | PASS (0.06 diff, tol ±0.3) |
| Music RMS | -35.8 dB | -36 dB | PASS (0.2 dB diff, tol ±8) |
| Onset rate | 3.9/sec | 5.5/sec | PASS (1.6/sec diff, tol ±3.0) |

### Overall Verdict

**PASS** — 8 pass, 1 warn, 0 fail across 9 checks

---

## Recommendations

### Issues Found

1. **Tempo: WARN** — Tempo mismatch: 118 BPM vs 92 BPM
   - **Current:** 118 BPM
   - **Expected:** 92 BPM
   - **Fix:** Tempo is 118 BPM, reference is 92 BPM. Adjust BPM in the ElevenLabs music prompt.

### Suggested Actions

- [ ] Tempo is 118 BPM, reference is 92 BPM. Adjust BPM in the ElevenLabs music prompt.

---

## Raw Data

<details>
<summary>Full Audio Analysis JSON</summary>

```json
{
  "file": "/Users/dan/dev/ai/video-engine/out/video-engine-demo/video-engine-demo-20260206-095058.mp4",
  "duration_s": 35.1,
  "tempo_bpm": 117.5,
  "key": {
    "name": "G",
    "mode": "Major",
    "confidence": 0.88
  },
  "chords": {
    "sequence": [
      "Em",
      "C",
      "Bm",
      "Bm",
      "F",
      "C",
      "G",
      "Gm",
      "F",
      "C",
      "G",
      "G",
      "F",
      "C",
      "Bm",
      "Bm",
      "Dm"
    ],
    "unique_progression": "Em \u2192 C \u2192 Bm \u2192 F \u2192 C \u2192 G \u2192 Gm \u2192 F \u2192 C \u2192 G \u2192 F \u2192 C \u2192 Bm \u2192 Dm",
    "major_segment_count": 10,
    "minor_segment_count": 7,
    "major_ratio": 0.59
  },
  "mood": {
    "spectral_centroid_hz": 1900,
    "mfcc2_slope": 46.3,
    "spectral_flatness": 0.035,
    "harmonic_ratio": 0.813,
    "brightness": "dark",
    "overall": "positive"
  },
  "frequency_bands": {
    "bass_pct": 86.0,
    "mid_pct": 10.7,
    "high_mid_pct": 1.1,
    "treble_pct": 2.2
  },
  "tonnetz": {
    "fifth_magnitude": 0.2393,
    "minor_third_magnitude": 0.1323,
    "major_third_magnitude": 0.0377,
    "dominant_interval": "fifth"
  },
  "dynamics": {
    "rms_mean_db": -35.8,
    "rms_min_db": -200.0,
    "rms_max_db": -23.1,
    "dynamic_range_db": 176.9
  },
  "rhythm": {
    "onset_strength_mean": 1.68,
    "onsets_per_sec": 3.9,
    "character": "relaxed"
  }
}
```

</details>

<details>
<summary>Full Visual Analysis JSON</summary>

```json
{
  "file": "/Users/dan/dev/ai/video-engine/out/video-engine-demo/video-engine-demo-20260206-095058.mp4",
  "metadata": {
    "width": 1920,
    "height": 1080,
    "duration_s": 35.05,
    "fps": 30.0,
    "codec": "h264"
  },
  "scenes": [
    {
      "index": 0,
      "start_s": 0.0,
      "end_s": 10.5,
      "duration_s": 10.5,
      "colors": {
        "background": "#090909",
        "dominant": [
          {
            "hex": "#202020",
            "pct": 99.9
          },
          {
            "hex": "#606060",
            "pct": 0.0
          },
          {
            "hex": "#A0A0A0",
            "pct": 0.0
          },
          {
            "hex": "#A06060",
            "pct": 0.0
          },
          {
            "hex": "#602020",
            "pct": 0.0
          },
          {
            "hex": "#E0E0E0",
            "pct": 0.0
          },
          {
            "hex": "#E06060",
            "pct": 0.0
          },
          {
            "hex": "#E0A020",
            "pct": 0.0
          }
        ],
        "accent": "#602020"
      },
      "layout": {
        "content_bbox_pct": {
          "left": 0.0,
          "top": 46.0,
          "right": 99.9,
          "bottom": 52.1
        },
        "content_position": "left",
        "content_coverage_pct": 0.2
      },
      "brightness": {
        "mean": 10,
        "std": 7
      }
    },
    {
      "index": 1,
      "start_s": 10.5,
      "end_s": 13.5,
      "duration_s": 3.0,
      "colors": {
        "background": "#090909",
        "dominant": [
          {
            "hex": "#E0E0E0",
            "pct": 59.5
          },
          {
            "hex": "#202020",
            "pct": 40.5
          },
          {
            "hex": "#606060",
            "pct": 0.0
          },
          {
            "hex": "#A0A0A0",
            "pct": 0.0
          },
          {
            "hex": "#E0E0A0",
            "pct": 0.0
          },
          {
            "hex": "#606020",
            "pct": 0.0
          },
          {
            "hex": "#A0A060",
            "pct": 0.0
          }
        ],
        "accent": null
      },
      "layout": {
        "content_bbox_pct": {
          "left": 7.5,
          "top": 15.0,
          "right": 92.4,
          "bottom": 84.9
        },
        "content_position": "full-width",
        "content_coverage_pct": 59.5
      },
      "brightness": {
        "mean": 132,
        "std": 102
      }
    },
    {
      "index": 2,
      "start_s": 13.5,
      "end_s": 24.0,
      "duration_s": 10.5,
      "colors": {
        "background": "#090909",
        "dominant": [
          {
            "hex": "#202020",
            "pct": 99.6
          },
          {
            "hex": "#606060",
            "pct": 0.4
          },
          {
            "hex": "#6060A0",
            "pct": 0.0
          },
          {
            "hex": "#206060",
            "pct": 0.0
          },
          {
            "hex": "#60A0A0",
            "pct": 0.0
          },
          {
            "hex": "#202060",
            "pct": 0.0
          },
          {
            "hex": "#A0A0A0",
            "pct": 0.0
          }
        ],
        "accent": null
      },
      "layout": {
        "content_bbox_pct": {
          "left": 11.8,
          "top": 39.4,
          "right": 21.8,
          "bottom": 59.0
        },
        "content_position": "split",
        "content_coverage_pct": 0.5
      },
      "brightness": {
        "mean": 10,
        "std": 7
      }
    },
    {
      "index": 3,
      "start_s": 24.0,
      "end_s": 28.0,
      "duration_s": 4.0,
      "colors": {
        "background": "#090909",
        "dominant": [
          {
            "hex": "#202020",
            "pct": 34.4
          },
          {
            "hex": "#6060A0",
            "pct": 32.2
          },
          {
            "hex": "#2060E0",
            "pct": 32.1
          },
          {
            "hex": "#E0E0E0",
            "pct": 0.6
          },
          {
            "hex": "#6020A0",
            "pct": 0.2
          },
          {
            "hex": "#2060A0",
            "pct": 0.1
          },
          {
            "hex": "#A0E0E0",
            "pct": 0.1
          },
          {
            "hex": "#606060",
            "pct": 0.1
          }
        ],
        "accent": "#2060E0"
      },
      "layout": {
        "content_bbox_pct": {
          "left": 2.1,
          "top": 15.0,
          "right": 97.9,
          "bottom": 84.9
        },
        "content_position": "full-width",
        "content_coverage_pct": 65.6
      },
      "brightness": {
        "mean": 61,
        "std": 41
      }
    },
    {
      "index": 4,
      "start_s": 28.0,
      "end_s": 35.05,
      "duration_s": 7.05,
      "colors": {
        "background": "#090909",
        "dominant": [
          {
            "hex": "#202020",
            "pct": 98.9
          },
          {
            "hex": "#E0E0E0",
            "pct": 0.9
          },
          {
            "hex": "#E06060",
            "pct": 0.0
          },
          {
            "hex": "#A0A0A0",
            "pct": 0.0
          },
          {
            "hex": "#606060",
            "pct": 0.0
          },
          {
            "hex": "#602020",
            "pct": 0.0
          },
          {
            "hex": "#A06060",
            "pct": 0.0
          },
          {
            "hex": "#E0A060",
            "pct": 0.0
          }
        ],
        "accent": "#E06060"
      },
      "layout": {
        "content_bbox_pct": {
          "left": 44.7,
          "top": 44.0,
          "right": 55.5,
          "bottom": 54.4
        },
        "content_position": "center",
        "content_coverage_pct": 1.1
      },
      "brightness": {
        "mean": 11,
        "std": 23
      }
    }
  ],
  "transitions": [
    {
      "from_scene": 0,
      "to_scene": 1,
      "timestamp_s": 10.5,
      "frame_diff_pct": 40.04,
      "motion": {
        "direction": "zoom-in",
        "translate_x_pct": 0.0,
        "translate_y_pct": -0.8,
        "scale_change": 2.09
      }
    },
    {
      "from_scene": 1,
      "to_scene": 2,
      "timestamp_s": 13.5,
      "frame_diff_pct": 47.91,
      "motion": {
        "direction": "zoom-out",
        "translate_x_pct": 0.0,
        "translate_y_pct": -0.1,
        "scale_change": 0.05
      }
    },
    {
      "from_scene": 2,
      "to_scene": 3,
      "timestamp_s": 24.0,
      "frame_diff_pct": 22.11,
      "motion": {
        "direction": "zoom-in",
        "translate_x_pct": -18.6,
        "translate_y_pct": -0.9,
        "scale_change": 2.21
      }
    },
    {
      "from_scene": 3,
      "to_scene": 4,
      "timestamp_s": 28.0,
      "frame_diff_pct": 24.75,
      "motion": {
        "direction": "zoom-out",
        "translate_x_pct": -0.0,
        "translate_y_pct": -1.6,
        "scale_change": 0.1
      }
    }
  ],
  "summary": {
    "scene_count": 5,
    "avg_scene_duration_s": 7.0,
    "overall_brightness": 45,
    "primary_background": "#090909",
    "accent_colors": [
      "#602020",
      "#2060E0",
      "#E06060"
    ],
    "motion_types": [
      "zoom-in",
      "zoom-out"
    ]
  }
}
```

</details>
