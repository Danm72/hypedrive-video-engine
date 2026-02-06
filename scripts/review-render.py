#!/opt/homebrew/bin/python3.14
"""Comprehensive render review — runs audio + visual analysis, optional reference
comparison, and produces a rich markdown report with interpretations and actionable
recommendations.

This is the single command to run after rendering a video to get a complete
quality assessment.

Usage:
    # Full review with reference comparison
    python scripts/review-render.py output/my-video.mp4 \\
        --reference data/reference-profiles/v1-insights.json

    # Analysis only (no comparison)
    python scripts/review-render.py output/my-video.mp4

    # Output to specific file
    python scripts/review-render.py output/my-video.mp4 \\
        --reference data/reference-profiles/v2-chrome-vscode.json \\
        --output reviews/my-video-review.md

    # JSON output only
    python scripts/review-render.py output/my-video.mp4 --json-only --output review.json
"""

import argparse
import datetime
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path


SCRIPTS_DIR = Path(os.path.dirname(os.path.abspath(__file__)))
PYTHON = sys.executable


# ---------------------------------------------------------------------------
# Subprocess helpers
# ---------------------------------------------------------------------------

def run_script(script_name: str, args: list[str], label: str) -> tuple[bool, str]:
    """Run a sibling script and return (success, stderr_or_error).

    The script is expected to write its JSON output to a file specified
    via --output in *args*. Returns True on success.
    """
    script_path = str(SCRIPTS_DIR / script_name)
    cmd = [PYTHON, script_path, *args]
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=300,
        )
        if result.returncode != 0:
            return False, result.stderr.strip() or result.stdout.strip()
        return True, ""
    except FileNotFoundError:
        return False, f"Script not found: {script_path}"
    except subprocess.TimeoutExpired:
        return False, f"{label} timed out after 300s"
    except Exception as e:
        return False, str(e)


def load_json(path: str) -> dict | None:
    """Load a JSON file, returning None on failure."""
    try:
        with open(path) as f:
            return json.load(f)
    except (OSError, json.JSONDecodeError) as e:
        print(f"Warning: Failed to load {path}: {e}", file=sys.stderr)
        return None


# ---------------------------------------------------------------------------
# Interpretation helpers
# ---------------------------------------------------------------------------

def brightness_word(centroid_hz: float) -> str:
    if centroid_hz > 3000:
        return "bright"
    elif centroid_hz > 2000:
        return "warm"
    return "dark"


def mfcc2_word(val: float) -> str:
    if val >= 0:
        return "positive=bright harmonics"
    return "negative=warm/dark"


def harmonic_word(ratio: float) -> str:
    if ratio > 0.7:
        return "strongly melodic"
    elif ratio > 0.5:
        return "melodic"
    return "percussive"


def major_minor_word(ratio: float) -> str:
    if ratio > 0.7:
        return "predominantly major"
    elif ratio > 0.4:
        return "mixed major/minor"
    return "predominantly minor"


def mood_summary_sentence(audio: dict) -> str:
    """Generate a one-sentence mood summary from the audio analysis."""
    mood = audio.get("mood", {})
    key = audio.get("key", {})
    bands = audio.get("frequency_bands", {})
    chords = audio.get("chords", {})

    brightness = mood.get("brightness", "warm")
    overall = mood.get("overall", "mixed")
    key_str = f"{key.get('name', '?')} {key.get('mode', '?')}"
    bass_pct = bands.get("bass_pct", 0)
    major_ratio = chords.get("major_ratio", 0.5)

    parts = []
    # Brightness/warmth
    if brightness == "bright":
        parts.append("Bright")
    elif brightness == "warm":
        parts.append("Warm")
    else:
        parts.append("Dark")

    # Overall mood
    if overall == "positive":
        parts.append("positive")
    elif overall == "mixed":
        parts.append("mixed-mood")
    else:
        parts.append("dark-toned")

    # Bass character
    if bass_pct > 60:
        parts.append("bass-heavy")
    elif bass_pct > 40:
        parts.append("balanced-bass")

    # Build sentence
    descriptor = ", ".join(parts)
    sentence = f"{descriptor} track in {key_str}"
    if major_ratio > 0.7:
        sentence += " with predominantly major chord voicing"
    elif major_ratio < 0.4:
        sentence += " with minor-leaning chord voicing"

    mfcc2 = mood.get("mfcc2_slope", 0)
    if mfcc2 > 0:
        sentence += " and bright harmonic content."
    else:
        sentence += " and warm harmonic content."

    return sentence


def brightness_label(mean: int) -> str:
    if mean < 50:
        return "dark"
    elif mean <= 150:
        return "mid"
    return "bright"


STATUS_ICON = {"pass": "PASS", "warn": "WARN", "fail": "FAIL"}


def status_md(status: str) -> str:
    """Return a markdown-friendly status string."""
    if status == "pass":
        return "PASS"
    elif status == "warn":
        return "WARN"
    elif status == "fail":
        return "FAIL"
    return status.upper()


# ---------------------------------------------------------------------------
# Recommendation engine
# ---------------------------------------------------------------------------

def generate_recommendations(
    audio_data: dict | None,
    visual_data: dict | None,
    audio_comparison: dict | None,
    visual_comparison: dict | None,
) -> list[dict]:
    """Generate actionable recommendations from comparison results.

    Each recommendation is a dict with keys: dimension, status, description,
    current, expected, fix.
    """
    recs = []

    # Audio comparison issues
    if audio_comparison:
        for check in audio_comparison.get("checks", []):
            if check["status"] in ("warn", "fail"):
                rec = _audio_recommendation(check, audio_data)
                if rec:
                    recs.append(rec)

        # Mood alignment
        mood_match = audio_comparison.get("mood_match", {})
        if mood_match.get("alignment") == "poor":
            recs.append({
                "dimension": "Mood alignment",
                "status": "FAIL",
                "description": "Generated mood does not match reference mood",
                "current": mood_match.get("generated_mood", "?"),
                "expected": ", ".join(mood_match.get("reference_descriptors", [])) or "positive",
                "fix": (
                    "Regenerate music with mood-appropriate prompts. "
                    "Use words like 'bright', 'uplifting', 'major key', 'positive' "
                    "and avoid 'dark', 'moody', 'atmospheric'."
                ),
            })

    # Visual comparison issues
    if visual_comparison and "checks" in visual_comparison:
        for check in visual_comparison.get("checks", []):
            if check["status"] in ("warn", "fail"):
                rec = _visual_recommendation(check, visual_data)
                if rec:
                    recs.append(rec)

    return recs


def _audio_recommendation(check: dict, audio_data: dict | None) -> dict | None:
    dim = check["dimension"]
    status = status_md(check["status"])
    generated = check["generated"]
    reference = check["reference"]

    if dim == "key_mode":
        return {
            "dimension": "Key mode",
            "status": status,
            "description": "Music is in the wrong mode (Major vs Minor)",
            "current": generated,
            "expected": reference,
            "fix": (
                f"Music is in {generated}. Regenerate with ElevenLabs prompt "
                f"emphasizing '{reference.split()[-1].lower()} key, "
                f"{'bright, positive' if 'Major' in reference else 'minor, atmospheric'}'. "
                f"Reference uses {reference}."
            ),
        }
    elif dim == "tempo_bpm":
        return {
            "dimension": "Tempo",
            "status": status,
            "description": f"Tempo mismatch: {generated} vs {reference}",
            "current": generated,
            "expected": reference,
            "fix": f"Tempo is {generated}, reference is {reference}. Adjust BPM in the ElevenLabs music prompt.",
        }
    elif dim == "spectral_centroid":
        return {
            "dimension": "Brightness (spectral)",
            "status": status,
            "description": "Spectral brightness differs from reference",
            "current": generated,
            "expected": reference,
            "fix": (
                "Spectral centroid mismatch. Adjust timbral brightness in the music prompt. "
                "Use 'bright synth pads' for brighter, or 'warm bass' for warmer."
            ),
        }
    elif dim == "mfcc2_sign":
        return {
            "dimension": "Timbre (MFCC2)",
            "status": status,
            "description": "Timbre slope sign mismatch",
            "current": generated,
            "expected": reference,
            "fix": (
                "Timbre is too warm/dark. Add 'bright synth pads' or 'airy' to the music prompt. "
                "Avoid 'dark', 'moody', 'atmospheric'."
            ),
        }
    elif dim == "harmonic_ratio":
        return {
            "dimension": "Harmonic ratio",
            "status": status,
            "description": "Harmonic vs percussive balance differs",
            "current": generated,
            "expected": reference,
            "fix": "Adjust the harmonic/percussive balance in the music prompt. More melodic = add 'melodic pads'. More percussive = add 'rhythmic beats'.",
        }
    elif dim == "bass_energy_pct":
        return {
            "dimension": "Bass energy",
            "status": status,
            "description": "Bass frequency energy differs from reference",
            "current": generated,
            "expected": reference,
            "fix": f"Bass energy at {generated} vs {reference} reference. Try lighter/heavier bass in the music prompt.",
        }
    elif dim == "major_ratio":
        return {
            "dimension": "Major/minor balance",
            "status": status,
            "description": "Chord voicing major/minor ratio differs",
            "current": generated,
            "expected": reference,
            "fix": "Adjust chord voicing. Emphasize 'major key' or 'minor key' in the ElevenLabs prompt.",
        }
    elif dim == "music_rms_db":
        return {
            "dimension": "Music volume (RMS)",
            "status": status,
            "description": "Overall music volume differs from reference",
            "current": generated,
            "expected": reference,
            "fix": "Adjust music volume level in the mix. Reference target is shown in the expected column.",
        }
    elif dim == "onset_rate":
        return {
            "dimension": "Rhythmic density",
            "status": status,
            "description": "Onset rate (rhythmic density) differs",
            "current": generated,
            "expected": reference,
            "fix": "Adjust rhythmic density. More onsets = add 'rhythmic, driving'. Fewer = add 'sparse, ambient'.",
        }
    return None


def _visual_recommendation(check: dict, visual_data: dict | None) -> dict | None:
    dim = check["dimension"]
    status = status_md(check["status"])
    generated = check["generated"]
    reference = check["reference"]

    if dim == "resolution":
        return {
            "dimension": "Resolution",
            "status": status,
            "description": f"Output is {generated} but reference is {reference}",
            "current": generated,
            "expected": reference,
            "fix": f"Output is {generated} but reference is {reference}. Update meta.width/height in the manifest.",
        }
    elif dim == "background_color":
        return {
            "dimension": "Background color",
            "status": status,
            "description": f"Background color mismatch ({check.get('detail', '')})",
            "current": generated,
            "expected": reference,
            "fix": f"Background color {generated} doesn't match reference {reference}. Update theme.background in the manifest.",
        }
    elif dim == "accent_color":
        return {
            "dimension": "Accent color",
            "status": status,
            "description": f"Accent color mismatch ({check.get('detail', '')})",
            "current": generated,
            "expected": reference,
            "fix": f"Accent color {generated} differs from reference {reference}. Update theme.accent in the manifest.",
        }
    elif dim == "scene_count":
        return {
            "dimension": "Scene count",
            "status": status,
            "description": f"Video has {generated} scenes, reference expects {reference}",
            "current": generated,
            "expected": reference,
            "fix": f"Video has {generated} scenes, reference expects {reference}. Review the manifest scene list.",
        }
    elif dim == "duration":
        return {
            "dimension": "Duration",
            "status": status,
            "description": f"Duration {generated} outside reference range {reference}",
            "current": generated,
            "expected": reference,
            "fix": f"Duration {generated} outside expected {reference}. Adjust scene durations in the manifest.",
        }
    elif dim == "brightness":
        return {
            "dimension": "Brightness",
            "status": status,
            "description": f"Mean brightness {generated} outside reference range {reference}",
            "current": generated,
            "expected": reference,
            "fix": "Adjust background/theme brightness in the manifest or rendering settings.",
        }
    elif dim == "layout_sequence":
        return {
            "dimension": "Layout sequence",
            "status": status,
            "description": f"Layout match rate: {check.get('detail', generated)}",
            "current": generated,
            "expected": reference,
            "fix": "Layout sequence doesn't match reference. Review scene layout types in the manifest.",
        }
    elif dim == "transition_types":
        return {
            "dimension": "Transition types",
            "status": status,
            "description": f"Transition match: {check.get('detail', generated)}",
            "current": generated,
            "expected": reference,
            "fix": "Adjust scene transition.type values to include expected zoom/slide/fade motion.",
        }
    elif dim == "text_contrast":
        return {
            "dimension": "Text contrast",
            "status": status,
            "description": f"Estimated contrast {generated} below target {reference}",
            "current": generated,
            "expected": reference,
            "fix": "Increase foreground/background contrast (textColor, bgColor, gradients) in the manifest and scene styles.",
        }
    elif dim == "element_clipping":
        return {
            "dimension": "Element clipping",
            "status": status,
            "description": f"Clipping risk is {generated}, target {reference}",
            "current": generated,
            "expected": reference,
            "fix": "Reduce oversized element widths/heights or increase scene padding to keep content away from viewport edges.",
        }
    return None


# ---------------------------------------------------------------------------
# Markdown report generation
# ---------------------------------------------------------------------------

def generate_markdown(
    video_path: str,
    audio_data: dict | None,
    visual_data: dict | None,
    audio_comparison: dict | None,
    visual_comparison: dict | None,
    reference_path: str | None,
    errors: dict[str, str],
) -> str:
    """Generate the full markdown review report."""
    filename = os.path.basename(video_path)
    today = datetime.date.today().isoformat()
    ref_name = "None"
    if reference_path:
        ref_json = load_json(reference_path)
        if ref_json:
            ref_name = ref_json.get("name", os.path.basename(reference_path))
        else:
            ref_name = os.path.basename(reference_path)

    # Compute overall verdict
    verdict = _compute_overall_verdict(audio_comparison, visual_comparison, reference_path)

    lines: list[str] = []

    def w(line: str = "") -> None:
        lines.append(line)

    # Header
    w(f"# Render Review: {filename}")
    w()
    w(f"**Date:** {today}")
    w(f"**Reference:** {ref_name}")
    w(f"**Verdict:** {verdict}")
    w()
    w("---")
    w()

    # Errors section (if any scripts failed)
    if errors:
        w("## Errors")
        w()
        for step, err in errors.items():
            w(f"**{step}:** {err}")
            w()
        w("---")
        w()

    # Video Metadata
    _write_metadata_section(w, visual_data, audio_data)

    # Audio Analysis
    if audio_data:
        _write_audio_section(w, audio_data, audio_comparison, reference_path)

    # Visual Analysis
    if visual_data:
        _write_visual_section(w, visual_data, visual_comparison, reference_path)

    # Comparison Summary
    if reference_path and (audio_comparison or visual_comparison):
        _write_comparison_summary(w, audio_comparison, visual_comparison)

    # Recommendations
    recs = generate_recommendations(audio_data, visual_data, audio_comparison, visual_comparison)
    _write_recommendations(w, recs, verdict)

    # Raw data
    _write_raw_data(w, audio_data, visual_data)

    return "\n".join(lines)


def _compute_overall_verdict(
    audio_comparison: dict | None,
    visual_comparison: dict | None,
    reference_path: str | None,
) -> str:
    if not reference_path:
        return "Analysis Only"

    total_pass = 0
    total_warn = 0
    total_fail = 0

    for comp in (audio_comparison, visual_comparison):
        if comp and "summary" in comp:
            s = comp["summary"]
            total_pass += s.get("pass_count", 0)
            total_warn += s.get("warn_count", 0)
            total_fail += s.get("fail_count", 0)

    if total_fail > 0:
        return "FAIL"
    elif total_warn > 2:
        return "WARN"
    elif total_pass > 0:
        return "PASS"
    return "Analysis Only"


def _write_metadata_section(w, visual_data: dict | None, audio_data: dict | None) -> None:
    w("## Video Metadata")
    w()

    if visual_data and "metadata" in visual_data:
        meta = visual_data["metadata"]
        w("| Property | Value |")
        w("|----------|-------|")
        w(f"| Duration | {meta.get('duration_s', '?')}s |")
        w(f"| Resolution | {meta.get('width', '?')}x{meta.get('height', '?')} |")
        w(f"| FPS | {meta.get('fps', '?')} |")
        w(f"| Codec | {meta.get('codec', '?')} |")
    elif visual_data and "resolution" in visual_data:
        # compare-video style output
        res = visual_data.get("resolution", {})
        w("| Property | Value |")
        w("|----------|-------|")
        w(f"| Duration | {visual_data.get('duration_s', '?')}s |")
        w(f"| Resolution | {res.get('width', '?')}x{res.get('height', '?')} |")
        w(f"| FPS | {visual_data.get('fps', '?')} |")
    elif audio_data:
        w("| Property | Value |")
        w("|----------|-------|")
        w(f"| Duration | {audio_data.get('duration_s', '?')}s |")

    w()
    w("---")
    w()


def _write_audio_section(
    w,
    audio: dict,
    comparison: dict | None,
    reference_path: str | None,
) -> None:
    w("## Audio Analysis")
    w()

    key = audio.get("key", {})
    chords = audio.get("chords", {})
    mood = audio.get("mood", {})
    bands = audio.get("frequency_bands", {})
    dynamics = audio.get("dynamics", {})
    rhythm = audio.get("rhythm", {})

    has_ref = reference_path is not None and comparison is not None

    # --- Key & Mood ---
    w("### Key & Mood")
    w()

    if has_ref:
        w("| Property | Value | Reference | Status |")
        w("|----------|-------|-----------|--------|")
        checks_by_dim = {c["dimension"]: c for c in comparison.get("checks", [])}

        key_check = checks_by_dim.get("key_mode", {})
        w(f"| Key | {key.get('name', '?')} {key.get('mode', '?')} | "
          f"{key_check.get('reference', '\u2014')} | "
          f"{status_md(key_check.get('status', '\u2014'))} |")

        tempo_check = checks_by_dim.get("tempo_bpm", {})
        w(f"| Tempo | {audio.get('tempo_bpm', '?')} BPM | "
          f"{tempo_check.get('reference', '\u2014')} | "
          f"{status_md(tempo_check.get('status', '\u2014'))} |")

        mood_overall = mood.get("overall", "?")
        mood_match = comparison.get("mood_match", {})
        ref_mood = mood_match.get("reference_descriptors", [])
        ref_mood_str = ", ".join(ref_mood) if ref_mood else "\u2014"
        alignment = mood_match.get("alignment", "?")
        w(f"| Overall Mood | {mood_overall} | {ref_mood_str} | {alignment.upper()} |")
    else:
        w("| Property | Value |")
        w("|----------|-------|")
        w(f"| Key | {key.get('name', '?')} {key.get('mode', '?')} (confidence: {key.get('confidence', '?')}) |")
        w(f"| Tempo | {audio.get('tempo_bpm', '?')} BPM |")
        w(f"| Overall Mood | {mood.get('overall', '?')} |")

    w()

    # --- Chord Progression ---
    w("### Chord Progression")
    w()
    progression = chords.get("unique_progression", "")
    if progression:
        w("```")
        w(progression)
        w("```")
    else:
        sequence = chords.get("sequence", [])
        if sequence:
            w("```")
            w(" \u2192 ".join(sequence[:20]))
            if len(sequence) > 20:
                w(f"... ({len(sequence)} chords total)")
            w("```")

    w()
    major_ratio = chords.get("major_ratio", 0.5)
    if major_ratio > 0.8:
        w("Strongly major-key progression \u2014 bright, positive, uplifting feel.")
    elif major_ratio > 0.6:
        w("Mostly major with some minor color \u2014 positive with depth.")
    elif major_ratio > 0.4:
        w("Mixed major/minor progression \u2014 varied emotional character.")
    else:
        w("Minor-leaning progression \u2014 darker, more atmospheric feel.")
    w()

    # --- Spectral Profile ---
    w("### Spectral Profile")
    w()
    if has_ref:
        checks_by_dim = {c["dimension"]: c for c in comparison.get("checks", [])}
        bass_check = checks_by_dim.get("bass_energy_pct", {})

        w("| Band | Energy | Reference | Status |")
        w("|------|--------|-----------|--------|")
        w(f"| Bass (<250Hz) | {bands.get('bass_pct', '?')}% | "
          f"{bass_check.get('reference', '\u2014')} | "
          f"{status_md(bass_check.get('status', '\u2014'))} |")
        w(f"| Mid (250-2kHz) | {bands.get('mid_pct', '?')}% | \u2014 | \u2014 |")
        w(f"| High-Mid (2-6kHz) | {bands.get('high_mid_pct', '?')}% | \u2014 | \u2014 |")
        w(f"| Treble (>6kHz) | {bands.get('treble_pct', '?')}% | \u2014 | \u2014 |")
    else:
        w("| Band | Energy |")
        w("|------|--------|")
        w(f"| Bass (<250Hz) | {bands.get('bass_pct', '?')}% |")
        w(f"| Mid (250-2kHz) | {bands.get('mid_pct', '?')}% |")
        w(f"| High-Mid (2-6kHz) | {bands.get('high_mid_pct', '?')}% |")
        w(f"| Treble (>6kHz) | {bands.get('treble_pct', '?')}% |")
    w()

    # --- Mood Assessment ---
    w("### Mood Assessment")
    w()
    centroid = mood.get("spectral_centroid_hz", 0)
    mfcc2 = mood.get("mfcc2_slope", 0)
    hratio = mood.get("harmonic_ratio", 0)

    w("| Indicator | Value | Interpretation |")
    w("|-----------|-------|---------------|")
    w(f"| Spectral Centroid | {centroid} Hz | {brightness_word(centroid)} |")
    w(f"| MFCC2 (timbre slope) | {mfcc2} | {mfcc2_word(mfcc2)} |")
    w(f"| Harmonic Ratio | {hratio} | {harmonic_word(hratio)} |")
    w(f"| Major/Minor Balance | {major_ratio:.2f} | {major_minor_word(major_ratio)} |")
    w()
    w(f"**Mood Summary:** {mood_summary_sentence(audio)}")
    w()

    # --- Dynamics ---
    if dynamics:
        w("### Dynamics")
        w()
        w(f"| Metric | Value |")
        w(f"|--------|-------|")
        w(f"| Mean RMS | {dynamics.get('rms_mean_db', '?')} dB |")
        w(f"| Min RMS | {dynamics.get('rms_min_db', '?')} dB |")
        w(f"| Max RMS | {dynamics.get('rms_max_db', '?')} dB |")
        w(f"| Dynamic Range | {dynamics.get('dynamic_range_db', '?')} dB |")
        w()

    # --- Rhythm ---
    if rhythm:
        w("### Rhythm")
        w()
        w(f"| Metric | Value |")
        w(f"|--------|-------|")
        w(f"| Onsets/sec | {rhythm.get('onsets_per_sec', '?')} |")
        w(f"| Character | {rhythm.get('character', '?')} |")
        if "onset_strength_mean" in rhythm:
            w(f"| Onset Strength | {rhythm.get('onset_strength_mean', '?')} |")
        w()

    w("---")
    w()


def _write_visual_section(
    w,
    visual: dict,
    comparison: dict | None,
    reference_path: str | None,
) -> None:
    w("## Visual Analysis")
    w()

    has_ref = reference_path is not None and comparison is not None and "checks" in (comparison or {})

    # Scene Breakdown
    scenes = visual.get("scenes", [])
    if scenes:
        w("### Scene Breakdown")
        w()
        w("| # | Time | Duration | Background | Accent | Layout | Brightness |")
        w("|---|------|----------|------------|--------|--------|------------|")
        for i, sc in enumerate(scenes):
            start = sc.get("start_s", "?")
            end = sc.get("end_s", "?")
            dur = sc.get("duration_s", "?")

            # Color info — scenes from analyze-video have nested colors dict
            colors = sc.get("colors", {})
            bg = colors.get("background", sc.get("background_hex", "\u2014"))
            accent = colors.get("accent", sc.get("accent_hex", "\u2014")) or "\u2014"

            # Layout
            layout_info = sc.get("layout", {})
            if isinstance(layout_info, dict):
                layout = layout_info.get("content_position", "?")
            else:
                layout = layout_info or "?"

            # Brightness
            bright_info = sc.get("brightness", {})
            if isinstance(bright_info, dict):
                bright_val = bright_info.get("mean", "?")
                bright_str = f"{bright_val} ({brightness_label(bright_val)})" if isinstance(bright_val, (int, float)) else str(bright_val)
            else:
                bright_str = str(bright_info) if bright_info else "\u2014"

            w(f"| {i + 1} | {start}-{end}s | {dur}s | {bg} | {accent} | {layout} | {bright_str} |")
        w()

    # Color Palette
    summary = visual.get("summary", {})
    primary_bg = summary.get("primary_background", visual.get("background_hex", "\u2014"))
    accent_colors = summary.get("accent_colors", [])
    detected_accent = visual.get("accent_hex")
    if not accent_colors and detected_accent:
        accent_colors = [detected_accent]

    w("### Color Palette")
    w()
    if has_ref:
        checks_by_dim = {c["dimension"]: c for c in comparison.get("checks", [])}
        bg_check = checks_by_dim.get("background_color", {})
        accent_check = checks_by_dim.get("accent_color", {})

        w("| Element | Hex | Reference | Status |")
        w("|---------|-----|-----------|--------|")
        w(f"| Background | {primary_bg} | {bg_check.get('reference', '\u2014')} | "
          f"{status_md(bg_check.get('status', '\u2014'))} ({bg_check.get('detail', '')}) |")
        if accent_colors:
            acc = accent_colors[0] if accent_colors else "\u2014"
            w(f"| Primary Accent | {acc} | {accent_check.get('reference', '\u2014')} | "
              f"{status_md(accent_check.get('status', '\u2014'))} ({accent_check.get('detail', '')}) |")
    else:
        w("| Element | Hex |")
        w("|---------|-----|")
        w(f"| Background | {primary_bg} |")
        for i, acc in enumerate(accent_colors):
            label = "Primary Accent" if i == 0 else f"Accent {i + 1}"
            w(f"| {label} | {acc} |")
    w()

    # Transitions
    transitions = visual.get("transitions", [])
    if transitions:
        w("### Transitions")
        w()
        w("| # | Time | Type | Scale | Direction | Frame Diff |")
        w("|---|------|------|-------|-----------|------------|")
        for t in transitions:
            from_sc = t.get("from_scene", "?")
            to_sc = t.get("to_scene", "?")
            ts = t.get("timestamp_s", "?")
            motion = t.get("motion", {})
            direction = motion.get("direction", "?")
            scale = f"{motion.get('scale_change', 1.0):.2f}x"
            translate = ""
            tx = motion.get("translate_x_pct", 0)
            ty = motion.get("translate_y_pct", 0)
            if abs(tx) > 0.5 or abs(ty) > 0.5:
                parts = []
                if abs(tx) > 0.5:
                    parts.append(f"{'right' if tx > 0 else 'left'}")
                if abs(ty) > 0.5:
                    parts.append(f"{'down' if ty > 0 else 'up'}")
                translate = "+".join(parts)
            frame_diff = f"{t.get('frame_diff_pct', 0):.1f}%"
            w(f"| {from_sc}\u2192{to_sc} | {ts}s | {direction} | {scale} | {translate or '\u2014'} | {frame_diff} |")
        w()

    # Layout Flow
    layout_seq = visual.get("layout_sequence", [])
    if not layout_seq and scenes:
        for sc in scenes:
            layout_info = sc.get("layout", {})
            if isinstance(layout_info, dict):
                layout_seq.append(layout_info.get("content_position", "?"))
            elif isinstance(layout_info, str):
                layout_seq.append(layout_info)

    if layout_seq:
        w("### Layout Flow")
        w()
        parts = [f"Scene {i + 1}: {l}" for i, l in enumerate(layout_seq)]
        w("```")
        w(" \u2192 ".join(parts))
        w("```")
        w()

    w("---")
    w()


def _write_comparison_summary(
    w,
    audio_comparison: dict | None,
    visual_comparison: dict | None,
) -> None:
    w("## Comparison Summary")
    w()

    # Audio scorecard
    if audio_comparison and "checks" in audio_comparison:
        w("### Audio Scorecard")
        w()
        w("| Dimension | Generated | Reference | Status |")
        w("|-----------|-----------|-----------|--------|")
        for check in audio_comparison["checks"]:
            detail = f" ({check['detail']})" if check.get("detail") else ""
            w(f"| {check['label']} | {check['generated']} | {check['reference']} | "
              f"{status_md(check['status'])}{detail} |")
        w()

    # Visual scorecard
    if visual_comparison and "checks" in visual_comparison:
        w("### Visual Scorecard")
        w()
        w("| Dimension | Generated | Reference | Status |")
        w("|-----------|-----------|-----------|--------|")
        for check in visual_comparison["checks"]:
            detail = f" ({check['detail']})" if check.get("detail") else ""
            w(f"| {check['label']} | {check['generated']} | {check['reference']} | "
              f"{status_md(check['status'])}{detail} |")
        w()

        # Scene comparison details
        scene_comp = visual_comparison.get("scene_comparison", [])
        if scene_comp:
            w("### Scene Layout Details")
            w()
            w("| Scene | Time | Layout | Expected | Match |")
            w("|-------|------|--------|----------|-------|")
            for sc in scene_comp:
                expected = sc.get("expected", "\u2014") or "\u2014"
                match = sc.get("match")
                if match is True:
                    match_str = "PASS"
                elif match is False:
                    match_str = "FAIL"
                else:
                    match_str = "\u2014"
                w(f"| {sc['index']} | {sc['time']} | {sc['layout']} | {expected} | {match_str} |")
            w()

    # Overall
    total_pass = 0
    total_warn = 0
    total_fail = 0
    total_checks = 0
    for comp in (audio_comparison, visual_comparison):
        if comp and "summary" in comp:
            s = comp["summary"]
            total_pass += s.get("pass_count", 0)
            total_warn += s.get("warn_count", 0)
            total_fail += s.get("fail_count", 0)
    total_checks = total_pass + total_warn + total_fail

    if total_fail > 0:
        verdict = "FAIL"
    elif total_warn > 2:
        verdict = "WARN"
    elif total_pass > 0:
        verdict = "PASS"
    else:
        verdict = "N/A"

    w(f"### Overall Verdict")
    w()
    w(f"**{verdict}** \u2014 {total_pass} pass, {total_warn} warn, {total_fail} fail across {total_checks} checks")
    w()
    w("---")
    w()


def _write_recommendations(w, recs: list[dict], verdict: str) -> None:
    w("## Recommendations")
    w()

    if not recs:
        if verdict == "PASS" or verdict == "Analysis Only":
            w("All checks passed. The render matches the reference profile across audio and visual dimensions.")
        else:
            w("No specific recommendations generated.")
        w()
        w("---")
        w()
        return

    w("### Issues Found")
    w()
    for i, rec in enumerate(recs, 1):
        w(f"{i}. **{rec['dimension']}: {rec['status']}** \u2014 {rec['description']}")
        w(f"   - **Current:** {rec['current']}")
        w(f"   - **Expected:** {rec['expected']}")
        w(f"   - **Fix:** {rec['fix']}")
        w()

    w("### Suggested Actions")
    w()
    # Prioritize: FAILs first, then WARNs
    fails = [r for r in recs if r["status"] == "FAIL"]
    warns = [r for r in recs if r["status"] == "WARN"]
    all_ordered = fails + warns
    for rec in all_ordered:
        w(f"- [ ] {rec['fix']}")
    w()
    w("---")
    w()


def _write_raw_data(w, audio_data: dict | None, visual_data: dict | None) -> None:
    w("## Raw Data")
    w()

    if audio_data:
        w("<details>")
        w("<summary>Full Audio Analysis JSON</summary>")
        w()
        w("```json")
        w(json.dumps(audio_data, indent=2))
        w("```")
        w()
        w("</details>")
        w()

    if visual_data:
        w("<details>")
        w("<summary>Full Visual Analysis JSON</summary>")
        w()
        w("```json")
        w(json.dumps(visual_data, indent=2))
        w("```")
        w()
        w("</details>")
        w()


# ---------------------------------------------------------------------------
# Combined JSON report
# ---------------------------------------------------------------------------

def build_combined_json(
    video_path: str,
    audio_data: dict | None,
    visual_data: dict | None,
    audio_comparison: dict | None,
    visual_comparison: dict | None,
    reference_path: str | None,
    errors: dict[str, str],
) -> dict:
    """Build a combined JSON report from all analysis results."""
    ref_name = None
    if reference_path:
        ref_json = load_json(reference_path)
        if ref_json:
            ref_name = ref_json.get("name", os.path.basename(reference_path))
        else:
            ref_name = os.path.basename(reference_path)

    verdict = _compute_overall_verdict(audio_comparison, visual_comparison, reference_path)
    recs = generate_recommendations(audio_data, visual_data, audio_comparison, visual_comparison)

    return {
        "file": video_path,
        "date": datetime.date.today().isoformat(),
        "reference": ref_name,
        "verdict": verdict,
        "audio_analysis": audio_data,
        "visual_analysis": visual_data,
        "audio_comparison": audio_comparison,
        "visual_comparison": visual_comparison,
        "recommendations": recs,
        "errors": errors if errors else None,
    }


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Comprehensive render review — audio + visual analysis with optional reference comparison.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  %(prog)s output/my-video.mp4\n"
            "  %(prog)s output/my-video.mp4 --reference data/reference-profiles/v1-insights.json\n"
            "  %(prog)s output/my-video.mp4 -r data/reference-profiles/v2-chrome-vscode.json -o review.md\n"
            "  %(prog)s output/my-video.mp4 --json-only --output review.json\n"
        ),
    )
    parser.add_argument(
        "video",
        help="Path to the rendered video file",
    )
    parser.add_argument(
        "-r", "--reference",
        help="Reference profile JSON path (enables comparison mode)",
    )
    parser.add_argument(
        "-o", "--output",
        help="Output path for the report (default: {input_stem}_review.md next to input)",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Output JSON instead of markdown",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Use strict tolerances for comparison",
    )
    parser.add_argument(
        "--extract-frames",
        metavar="DIR",
        help="Directory to save keyframe images alongside the report",
    )
    args = parser.parse_args()

    video_path = str(Path(args.video).resolve())
    if not Path(video_path).is_file():
        print(f"Error: Video file not found: {video_path}", file=sys.stderr)
        sys.exit(1)

    if args.reference:
        ref_path = str(Path(args.reference).resolve())
        if not Path(ref_path).is_file():
            print(f"Error: Reference profile not found: {ref_path}", file=sys.stderr)
            sys.exit(1)
    else:
        ref_path = None

    # Determine output path
    if args.output:
        output_path = args.output
    else:
        stem = Path(video_path).stem
        ext = ".json" if args.json_only else ".md"
        output_path = str(Path(video_path).parent / f"{stem}_review{ext}")

    # Results and errors
    audio_data = None
    visual_data = None
    audio_comparison = None
    visual_comparison = None
    errors: dict[str, str] = {}

    with tempfile.TemporaryDirectory(prefix="review_render_") as tmpdir:
        audio_json_path = os.path.join(tmpdir, "audio.json")
        visual_json_path = os.path.join(tmpdir, "visual.json")
        audio_comp_json_path = os.path.join(tmpdir, "audio_comparison.json")
        visual_comp_json_path = os.path.join(tmpdir, "visual_comparison.json")

        # Step 1: Audio analysis
        print("Running audio analysis...", file=sys.stderr)
        ok, err = run_script(
            "analyze-audio.py",
            [video_path, "--output", audio_json_path, "--json-only"],
            "Audio analysis",
        )
        if ok:
            audio_data = load_json(audio_json_path)
            if audio_data is None:
                errors["Audio analysis"] = "Script succeeded but JSON output was invalid"
        else:
            errors["Audio analysis"] = err
            print(f"  Warning: Audio analysis failed: {err}", file=sys.stderr)

        # Step 2: Visual analysis
        print("Running visual analysis...", file=sys.stderr)
        extract_args = []
        if args.extract_frames:
            extract_args = ["--extract-frames", args.extract_frames]
        ok, err = run_script(
            "analyze-video.py",
            [video_path, "--output", visual_json_path, "--json-only", *extract_args],
            "Visual analysis",
        )
        if ok:
            visual_data = load_json(visual_json_path)
            if visual_data is None:
                errors["Visual analysis"] = "Script succeeded but JSON output was invalid"
        else:
            errors["Visual analysis"] = err
            print(f"  Warning: Visual analysis failed: {err}", file=sys.stderr)

        # Step 3: Audio comparison (if reference provided)
        if ref_path:
            print("Running audio comparison...", file=sys.stderr)
            strict_args = ["--strict"] if args.strict else []
            ok, err = run_script(
                "compare-audio.py",
                [video_path, ref_path, "--output", audio_comp_json_path, "--json-only", *strict_args],
                "Audio comparison",
            )
            if ok:
                audio_comparison = load_json(audio_comp_json_path)
                if audio_comparison is None:
                    errors["Audio comparison"] = "Script succeeded but JSON output was invalid"
            else:
                # compare-* scripts may exit non-zero when checks fail but still write JSON.
                audio_comparison = load_json(audio_comp_json_path)
                if audio_comparison is None:
                    errors["Audio comparison"] = err
                    print(f"  Warning: Audio comparison failed: {err}", file=sys.stderr)
                else:
                    print(
                        "  Warning: Audio comparison returned non-zero status (using JSON output anyway).",
                        file=sys.stderr,
                    )

            # Step 4: Visual comparison
            print("Running visual comparison...", file=sys.stderr)
            ok, err = run_script(
                "compare-video.py",
                [video_path, ref_path, "--output", visual_comp_json_path, "--json-only", *strict_args],
                "Visual comparison",
            )
            if ok:
                visual_comparison = load_json(visual_comp_json_path)
                if visual_comparison is None:
                    errors["Visual comparison"] = "Script succeeded but JSON output was invalid"
            else:
                visual_comparison = load_json(visual_comp_json_path)
                if visual_comparison is None:
                    errors["Visual comparison"] = err
                    print(f"  Warning: Visual comparison failed: {err}", file=sys.stderr)
                else:
                    print(
                        "  Warning: Visual comparison returned non-zero status (using JSON output anyway).",
                        file=sys.stderr,
                    )

    # Generate output
    if args.json_only:
        combined = build_combined_json(
            video_path, audio_data, visual_data,
            audio_comparison, visual_comparison,
            ref_path, errors,
        )
        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        with open(output_path, "w") as f:
            json.dump(combined, f, indent=2)
        print(f"\nJSON report saved to: {output_path}", file=sys.stderr)
    else:
        report = generate_markdown(
            video_path, audio_data, visual_data,
            audio_comparison, visual_comparison,
            ref_path, errors,
        )
        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        with open(output_path, "w") as f:
            f.write(report)
        print(f"\nMarkdown report saved to: {output_path}", file=sys.stderr)

    # Exit code based on verdict
    verdict = _compute_overall_verdict(audio_comparison, visual_comparison, ref_path)
    if verdict == "FAIL":
        sys.exit(1)
    elif verdict == "WARN":
        sys.exit(0)  # warnings are non-fatal
    sys.exit(0)


if __name__ == "__main__":
    main()
