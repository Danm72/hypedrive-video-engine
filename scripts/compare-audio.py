#!/opt/homebrew/bin/python3.14
"""Compare generated audio against a reference profile.

Analyzes a generated audio/video file and compares each dimension against
a reference profile JSON, producing a scorecard with PASS/WARN/FAIL checks
and an overall verdict.

Usage:
    python scripts/compare-audio.py generated.mp3 data/reference-profiles/v1-insights.json
    python scripts/compare-audio.py generated.wav data/reference-profiles/v2-chrome-vscode.json --strict
    python scripts/compare-audio.py generated.mp4 data/reference-profiles/v1-insights.json -o comparison.json
"""

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import librosa
import numpy as np

# ---------------------------------------------------------------------------
# Audio analysis (inlined from analyze-audio.py for standalone operation)
# ---------------------------------------------------------------------------

KK_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
KK_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

PITCH_CLASSES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv"}


def extract_audio_from_video(video_path: str) -> str:
    """Extract audio from a video file to a temporary WAV file using ffmpeg."""
    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
    tmp.close()
    try:
        subprocess.run(
            [
                "ffmpeg", "-i", video_path,
                "-vn", "-acodec", "pcm_s16le",
                "-ar", "22050", "-ac", "1",
                "-y", tmp.name,
            ],
            capture_output=True,
            check=True,
        )
    except FileNotFoundError:
        print("Error: ffmpeg not found. Install it to analyze video files.", file=sys.stderr)
        sys.exit(1)
    except subprocess.CalledProcessError as e:
        print(f"Error extracting audio: {e.stderr.decode()}", file=sys.stderr)
        sys.exit(1)
    return tmp.name


def detect_key(chroma: np.ndarray) -> dict:
    """Detect musical key using Krumhansl-Kessler profiles."""
    chroma_mean = np.mean(chroma, axis=1)
    best_corr = -2.0
    best_key = 0
    best_mode = "Major"

    for shift in range(12):
        rotated = np.roll(chroma_mean, -shift)
        corr_major = float(np.corrcoef(rotated, KK_MAJOR)[0, 1])
        corr_minor = float(np.corrcoef(rotated, KK_MINOR)[0, 1])

        if corr_major > best_corr:
            best_corr = corr_major
            best_key = shift
            best_mode = "Major"
        if corr_minor > best_corr:
            best_corr = corr_minor
            best_key = shift
            best_mode = "Minor"

    return {
        "name": PITCH_CLASSES[best_key],
        "mode": best_mode,
        "confidence": round(best_corr, 3),
    }


def detect_chords(y: np.ndarray, sr: int) -> dict:
    """Detect chord progression using 2-second window chroma analysis."""
    window_samples = 2 * sr
    hop = window_samples
    chords = []

    for start in range(0, len(y) - window_samples, hop):
        segment = y[start : start + window_samples]
        chroma = librosa.feature.chroma_cqt(y=segment, sr=sr)
        chroma_mean = np.mean(chroma, axis=1)
        root = int(np.argmax(chroma_mean))

        major_third = chroma_mean[(root + 4) % 12]
        minor_third = chroma_mean[(root + 3) % 12]

        if major_third > minor_third:
            chord_name = PITCH_CLASSES[root]
        else:
            chord_name = PITCH_CLASSES[root] + "m"

        chords.append(chord_name)

    major_count = sum(1 for c in chords if not c.endswith("m"))
    minor_count = sum(1 for c in chords if c.endswith("m"))
    total = major_count + minor_count

    return {
        "major_ratio": round(major_count / total, 2) if total > 0 else 0.0,
    }


def analyze_mood(y: np.ndarray, sr: int) -> dict:
    """Analyze mood indicators from spectral and harmonic features."""
    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)
    centroid_mean = float(np.mean(centroid))

    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=3)
    mfcc2_mean = float(np.mean(mfccs[2]))

    harmonic, percussive = librosa.effects.hpss(y)
    harmonic_energy = float(np.sum(harmonic**2))
    percussive_energy = float(np.sum(percussive**2))
    total_energy = harmonic_energy + percussive_energy
    harmonic_ratio = harmonic_energy / total_energy if total_energy > 0 else 0.0

    return {
        "spectral_centroid_hz": round(centroid_mean),
        "mfcc2_slope": round(mfcc2_mean, 1),
        "harmonic_ratio": round(harmonic_ratio, 3),
    }


def analyze_frequency_bands(y: np.ndarray, sr: int) -> dict:
    """Compute energy distribution across frequency bands."""
    S = np.abs(librosa.stft(y))
    freqs = librosa.fft_frequencies(sr=sr)

    bass_mask = freqs < 250
    total_energy = float(np.sum(S**2))
    if total_energy == 0:
        return {"bass_pct": 0.0}

    bass_energy = float(np.sum(S[bass_mask] ** 2))
    return {"bass_pct": round(100.0 * bass_energy / total_energy, 1)}


def analyze_dynamics(y: np.ndarray) -> dict:
    """Analyze RMS energy."""
    rms = librosa.feature.rms(y=y)[0]
    rms_mean = float(np.mean(rms))
    mean_db = 20.0 * np.log10(rms_mean + 1e-10)
    return {"rms_mean_db": round(float(mean_db), 1)}


def analyze_rhythm(y: np.ndarray, sr: int, duration: float) -> dict:
    """Analyze rhythmic character from onset detection."""
    onset_frames = librosa.onset.onset_detect(y=y, sr=sr)
    onset_count = len(onset_frames)
    onsets_per_sec = onset_count / duration if duration > 0 else 0.0
    return {"onsets_per_sec": round(onsets_per_sec, 1)}


def analyze_generated(file_path: str) -> dict:
    """Run analysis on a generated file and return comparison-ready dict."""
    path = Path(file_path).resolve()
    if not path.exists():
        print(f"Error: File not found: {path}", file=sys.stderr)
        sys.exit(1)

    # Extract audio from video if needed
    tmp_path = None
    load_path = str(path)
    if path.suffix.lower() in VIDEO_EXTENSIONS:
        tmp_path = extract_audio_from_video(str(path))
        load_path = tmp_path

    try:
        y, sr = librosa.load(load_path, sr=22050)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)

    duration = float(librosa.get_duration(y=y, sr=sr))

    # Tempo (handle double-time)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    tempo_bpm = float(np.asarray(tempo).flat[0])
    if tempo_bpm > 150:
        tempo_bpm = tempo_bpm / 2.0

    # Key
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
    key_info = detect_key(chroma)

    # Chords
    chord_info = detect_chords(y, sr)

    # Mood
    mood_info = analyze_mood(y, sr)

    # Frequency bands
    band_info = analyze_frequency_bands(y, sr)

    # Dynamics
    dynamics_info = analyze_dynamics(y)

    # Rhythm
    rhythm_info = analyze_rhythm(y, sr, duration)

    return {
        "file": str(path),
        "duration_s": round(duration, 1),
        "tempo_bpm": round(tempo_bpm, 1),
        "key": key_info,
        "chords": chord_info,
        "mood": mood_info,
        "frequency_bands": band_info,
        "dynamics": dynamics_info,
        "rhythm": rhythm_info,
    }


# ---------------------------------------------------------------------------
# Comparison logic
# ---------------------------------------------------------------------------

# Tolerances: (normal, strict) — WARN threshold is 1.5x these values
TOLERANCES = {
    "tempo_bpm":          (20.0,  10.0),
    "spectral_centroid":  (800.0, 400.0),
    "mfcc2_value":        (50.0,  50.0),   # only used for magnitude in strict
    "harmonic_ratio":     (0.15,  0.08),
    "bass_energy_pct":    (20.0,  10.0),
    "major_ratio":        (0.3,   0.15),
    "music_rms_db":       (8.0,   4.0),
    "onset_rate":         (3.0,   1.5),
}


def score_numeric(value: float, reference: float, tolerance: float) -> str:
    """Score a numeric comparison as pass/warn/fail."""
    diff = abs(value - reference)
    if diff <= tolerance:
        return "pass"
    elif diff <= tolerance * 1.5:
        return "warn"
    else:
        return "fail"


def infer_generated_mood(key_mode: str, mfcc2: float) -> str:
    """Infer a simple mood label from key mode and MFCC2 sign."""
    is_major = key_mode == "Major"
    is_bright = mfcc2 > 0
    if is_major and is_bright:
        return "positive"
    elif is_major or is_bright:
        return "mixed"
    else:
        return "dark"


def compare(generated: dict, reference: dict, strict: bool = False) -> dict:
    """Compare generated analysis against reference profile.

    Returns a comparison result dict with checks, summary, and mood match.
    """
    tol_idx = 1 if strict else 0
    checks = []

    # --- 1. Key mode (critical: must match Major/Minor) ---
    gen_mode = generated["key"]["mode"]
    ref_mode = reference["key"]["mode"]
    gen_key_display = f"{generated['key']['name']} {gen_mode}"
    ref_key_display = f"{reference['key']['name']} {ref_mode}"

    if gen_mode == ref_mode:
        checks.append({
            "dimension": "key_mode",
            "label": "Key",
            "generated": gen_key_display,
            "reference": ref_key_display,
            "status": "pass",
            "detail": f"Both {gen_mode} key",
        })
    else:
        checks.append({
            "dimension": "key_mode",
            "label": "Key",
            "generated": gen_key_display,
            "reference": ref_key_display,
            "status": "fail",
            "detail": f"Mode mismatch: {gen_mode} vs {ref_mode} (critical)",
        })

    # --- 2. Tempo BPM ---
    gen_tempo = generated["tempo_bpm"]
    ref_tempo = reference.get("tempo_bpm", 0)
    tol = TOLERANCES["tempo_bpm"][tol_idx]
    diff = abs(gen_tempo - ref_tempo)
    status = score_numeric(gen_tempo, ref_tempo, tol)
    checks.append({
        "dimension": "tempo_bpm",
        "label": "Tempo",
        "generated": f"{gen_tempo:.0f} BPM",
        "reference": f"{ref_tempo} BPM",
        "status": status,
        "detail": f"{diff:.0f} BPM diff, tol \u00b1{tol:.0f}",
    })

    # --- 3. Spectral centroid (brightness) ---
    gen_cent = generated["mood"]["spectral_centroid_hz"]
    ref_cent = reference.get("mood", {}).get("spectral_centroid_hz", 0)
    tol = TOLERANCES["spectral_centroid"][tol_idx]
    diff = abs(gen_cent - ref_cent)
    status = score_numeric(gen_cent, ref_cent, tol)
    checks.append({
        "dimension": "spectral_centroid",
        "label": "Brightness",
        "generated": f"{gen_cent} Hz",
        "reference": f"{ref_cent} Hz",
        "status": status,
        "detail": f"{diff:.0f} Hz diff, tol \u00b1{tol:.0f}",
    })

    # --- 4. MFCC2 sign (timbre) ---
    gen_mfcc2 = generated["mood"]["mfcc2_slope"]
    ref_mfcc2 = reference.get("mood", {}).get("mfcc2_slope", 0)
    gen_sign = "positive" if gen_mfcc2 >= 0 else "negative"
    ref_sign = "positive" if ref_mfcc2 >= 0 else "negative"
    gen_display = f"+{gen_mfcc2}" if gen_mfcc2 >= 0 else f"{gen_mfcc2}"
    ref_display = f"+{ref_mfcc2}" if ref_mfcc2 >= 0 else f"{ref_mfcc2}"

    if gen_sign == ref_sign:
        if strict:
            # In strict mode, also check magnitude difference within 50
            mag_diff = abs(gen_mfcc2 - ref_mfcc2)
            if mag_diff <= 50:
                mfcc_status = "pass"
                mfcc_detail = f"Both {gen_sign}, {mag_diff:.1f} apart"
            elif mag_diff <= 75:
                mfcc_status = "warn"
                mfcc_detail = f"Both {gen_sign}, {mag_diff:.1f} apart (strict tol 50)"
            else:
                mfcc_status = "fail"
                mfcc_detail = f"Both {gen_sign}, but {mag_diff:.1f} apart (strict tol 50)"
        else:
            mfcc_status = "pass"
            mfcc_detail = f"Both {gen_sign}"
    else:
        mfcc_status = "fail" if strict else "warn"
        mfcc_detail = f"Sign mismatch: {gen_sign} vs {ref_sign}"

    checks.append({
        "dimension": "mfcc2_sign",
        "label": "Timbre (MFCC2)",
        "generated": gen_display,
        "reference": ref_display,
        "status": mfcc_status,
        "detail": mfcc_detail,
    })

    # --- 5. Harmonic ratio ---
    gen_hr = generated["mood"]["harmonic_ratio"]
    ref_hr = reference.get("mood", {}).get("harmonic_ratio", 0)
    tol = TOLERANCES["harmonic_ratio"][tol_idx]
    diff = abs(gen_hr - ref_hr)
    status = score_numeric(gen_hr, ref_hr, tol)
    checks.append({
        "dimension": "harmonic_ratio",
        "label": "Harmonic ratio",
        "generated": f"{gen_hr:.2f}",
        "reference": f"{ref_hr:.3f}",
        "status": status,
        "detail": f"{diff:.3f} diff, tol \u00b1{tol}",
    })

    # --- 6. Bass energy % ---
    gen_bass = generated["frequency_bands"]["bass_pct"]
    ref_bass = reference.get("frequency_bands", {}).get("bass_pct", 0)
    tol = TOLERANCES["bass_energy_pct"][tol_idx]
    diff = abs(gen_bass - ref_bass)
    status = score_numeric(gen_bass, ref_bass, tol)
    checks.append({
        "dimension": "bass_energy_pct",
        "label": "Bass energy",
        "generated": f"{gen_bass:.1f}%",
        "reference": f"{ref_bass}%",
        "status": status,
        "detail": f"{diff:.1f}% diff, tol \u00b1{tol:.0f}%",
    })

    # --- 7. Major ratio ---
    gen_mr = generated["chords"]["major_ratio"]
    ref_mr = reference.get("chords", {}).get("major_ratio", 0)
    tol = TOLERANCES["major_ratio"][tol_idx]
    diff = abs(gen_mr - ref_mr)
    status = score_numeric(gen_mr, ref_mr, tol)
    checks.append({
        "dimension": "major_ratio",
        "label": "Major ratio",
        "generated": f"{gen_mr:.2f}",
        "reference": f"{ref_mr}",
        "status": status,
        "detail": f"{diff:.2f} diff, tol \u00b1{tol}",
    })

    # --- 8. Music RMS mean dB ---
    gen_rms = generated["dynamics"]["rms_mean_db"]
    # Reference uses audio_design.music_rms_db if available, else dynamics.rms_mean_db
    ref_rms = reference.get("audio_design", {}).get("music_rms_db")
    if ref_rms is None:
        ref_rms = reference.get("dynamics", {}).get("rms_mean_db", 0)
    tol = TOLERANCES["music_rms_db"][tol_idx]
    diff = abs(gen_rms - ref_rms)
    status = score_numeric(gen_rms, ref_rms, tol)
    checks.append({
        "dimension": "music_rms_db",
        "label": "Music RMS",
        "generated": f"{gen_rms:.1f} dB",
        "reference": f"{ref_rms} dB",
        "status": status,
        "detail": f"{diff:.1f} dB diff, tol \u00b1{tol:.0f}",
    })

    # --- 9. Onset rate ---
    gen_onset = generated["rhythm"]["onsets_per_sec"]
    ref_onset = reference.get("rhythm", {}).get("onsets_per_sec", 0)
    tol = TOLERANCES["onset_rate"][tol_idx]
    diff = abs(gen_onset - ref_onset)
    status = score_numeric(gen_onset, ref_onset, tol)
    checks.append({
        "dimension": "onset_rate",
        "label": "Onset rate",
        "generated": f"{gen_onset:.1f}/sec",
        "reference": f"{ref_onset}/sec",
        "status": status,
        "detail": f"{diff:.1f}/sec diff, tol \u00b1{tol}",
    })

    # --- Summary ---
    pass_count = sum(1 for c in checks if c["status"] == "pass")
    warn_count = sum(1 for c in checks if c["status"] == "warn")
    fail_count = sum(1 for c in checks if c["status"] == "fail")

    if fail_count > 0:
        verdict = "fail"
    elif warn_count > 2:
        verdict = "warn"
    else:
        verdict = "pass"

    # --- Mood match ---
    ref_descriptors = reference.get("mood", {}).get("descriptors", [])
    gen_mood = infer_generated_mood(
        generated["key"]["mode"],
        generated["mood"]["mfcc2_slope"],
    )

    # Simple alignment check
    ref_overall = reference.get("mood", {}).get("overall", "unknown")
    if gen_mood == ref_overall:
        alignment = "good"
    elif gen_mood == "mixed" or ref_overall == "mixed":
        alignment = "partial"
    else:
        alignment = "poor"

    # Derive reference profile name from JSON filename
    ref_profile_name = reference.get("name", "unknown")

    return {
        "generated_file": generated["file"],
        "reference_profile": ref_profile_name,
        "mode": "strict" if strict else "normal",
        "checks": checks,
        "summary": {
            "pass_count": pass_count,
            "warn_count": warn_count,
            "fail_count": fail_count,
            "verdict": verdict,
        },
        "mood_match": {
            "reference_descriptors": ref_descriptors,
            "generated_mood": gen_mood,
            "alignment": alignment,
        },
    }


# ---------------------------------------------------------------------------
# Output formatting
# ---------------------------------------------------------------------------

# Terminal colors (when supported)
class _Colors:
    GREEN = "\033[32m"
    YELLOW = "\033[33m"
    RED = "\033[31m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    RESET = "\033[0m"


class _NoColors:
    GREEN = ""
    YELLOW = ""
    RED = ""
    BOLD = ""
    DIM = ""
    RESET = ""


def _get_colors() -> _Colors | _NoColors:
    if sys.stdout.isatty():
        return _Colors()
    return _NoColors()


STATUS_SYMBOLS = {
    "pass": "\u2713",
    "warn": "\u26a0",
    "fail": "\u2717",
}


def print_comparison(result: dict) -> None:
    """Print a human-readable comparison scorecard."""
    c = _get_colors()

    status_colors = {
        "pass": c.GREEN,
        "warn": c.YELLOW,
        "fail": c.RED,
    }

    gen_file = os.path.basename(result["generated_file"])
    ref_name = result["reference_profile"]
    mode_label = result["mode"].capitalize() + " tolerances"
    summary = result["summary"]
    mood = result["mood_match"]

    print()
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"{c.BOLD}  Audio Comparison{c.RESET}")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"  Generated:  {gen_file}")
    print(f"  Reference:  {ref_name}")
    print(f"  Mode:       {mode_label}")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print()

    # Column widths
    label_w = 18
    gen_w = 12
    ref_w = 12

    header = (
        f"  {'Dimension':<{label_w}}"
        f"{'Generated':<{gen_w}}"
        f"{'Reference':<{ref_w}}"
        f"Status"
    )
    print(header)
    print(f"  \u2500" * 53)

    for check in result["checks"]:
        label = check["label"]
        generated = check["generated"]
        reference = check["reference"]
        status = check["status"]
        sym = STATUS_SYMBOLS[status]
        col = status_colors[status]
        status_text = f"{col}{sym} {status.upper()}{c.RESET}"

        # Build detail suffix
        detail_parts = []
        if check.get("detail"):
            detail_parts.append(f"{c.DIM}({check['detail']}){c.RESET}")

        row = (
            f"  {label:<{label_w}}"
            f"{generated:<{gen_w}}"
            f"{reference:<{ref_w}}"
            f"{status_text}"
        )
        if detail_parts:
            row += " " + " ".join(detail_parts)
        print(row)

    print()
    print(f"  \u2500" * 53)

    # Overall verdict
    verdict = summary["verdict"]
    v_col = status_colors[verdict]
    v_sym = STATUS_SYMBOLS[verdict]
    print(
        f"  Overall: {v_col}{v_sym} {verdict.upper()}{c.RESET} "
        f"({summary['pass_count']} pass, {summary['warn_count']} warn, {summary['fail_count']} fail)"
    )

    # Mood match section
    print()
    print("  Mood Match:")
    if mood["reference_descriptors"]:
        descriptors = ", ".join(mood["reference_descriptors"])
        print(f"    Reference mood: {descriptors}")

    gen_mood = mood["generated_mood"]
    # Build a brief explanation
    print(f"    Generated mood: {gen_mood}")

    alignment = mood["alignment"]
    alignment_sym = {
        "good": f"{c.GREEN}\u2713{c.RESET}",
        "partial": f"{c.YELLOW}\u26a0{c.RESET}",
        "poor": f"{c.RED}\u2717{c.RESET}",
    }
    print(f"    {alignment_sym.get(alignment, '?')} Mood alignment: {alignment.upper()}")
    print()


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Compare generated audio against a reference profile.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  %(prog)s generated.mp3 data/reference-profiles/v1-insights.json\n"
            "  %(prog)s output.mp4 data/reference-profiles/v2-chrome-vscode.json --strict\n"
            "  %(prog)s output.wav data/reference-profiles/v1-insights.json -o comparison.json\n"
        ),
    )
    parser.add_argument(
        "generated",
        help="Path to generated audio or video file",
    )
    parser.add_argument(
        "reference",
        help="Path to reference profile JSON",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Use tighter tolerances for comparison",
    )
    parser.add_argument(
        "-o", "--output",
        help="JSON output path for comparison results",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Suppress human-readable output, only write JSON",
    )
    args = parser.parse_args()

    # Load reference profile
    ref_path = Path(args.reference).resolve()
    if not ref_path.exists():
        print(f"Error: Reference profile not found: {ref_path}", file=sys.stderr)
        sys.exit(1)
    with open(ref_path) as f:
        reference = json.load(f)

    # Analyze generated file
    if not args.json_only:
        print(f"\nAnalyzing {args.generated}...", file=sys.stderr)
    generated = analyze_generated(args.generated)

    # Run comparison
    result = compare(generated, reference, strict=args.strict)

    # Human-readable output
    if not args.json_only:
        print_comparison(result)

    # JSON output
    if args.output:
        with open(args.output, "w") as f:
            json.dump(result, f, indent=2)
        if not args.json_only:
            print(f"  Results saved to: {args.output}\n")
    elif args.json_only:
        # If --json-only but no --output, print JSON to stdout
        print(json.dumps(result, indent=2))

    # Exit with non-zero if overall verdict is fail
    if result["summary"]["verdict"] == "fail":
        sys.exit(1)


if __name__ == "__main__":
    main()
