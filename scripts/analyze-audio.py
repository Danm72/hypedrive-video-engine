#!/opt/homebrew/bin/python3.14
"""Comprehensive audio analysis using librosa.

Analyzes audio files (.wav, .mp3) or extracts audio from video files (.mp4, .mov, .webm)
and produces a detailed report including tempo, key, chord progression, mood indicators,
frequency band energy, tonnetz features, dynamics, and rhythmic character.

Outputs a human-readable summary to stdout and a JSON report to a file.

Usage:
    python scripts/analyze-audio.py path/to/file.mp4
    python scripts/analyze-audio.py path/to/file.wav --output report.json
    python scripts/analyze-audio.py path/to/file.mp3 --json-only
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


# Krumhansl-Kessler key profiles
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
                "ffmpeg",
                "-i",
                video_path,
                "-vn",
                "-acodec",
                "pcm_s16le",
                "-ar",
                "22050",
                "-ac",
                "1",
                "-y",
                tmp.name,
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
    """Detect musical key using Krumhansl-Kessler profiles on chroma features."""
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

        # Classify as major or minor based on major 3rd vs minor 3rd energy
        major_third = chroma_mean[(root + 4) % 12]
        minor_third = chroma_mean[(root + 3) % 12]

        if major_third > minor_third:
            chord_name = PITCH_CLASSES[root]
        else:
            chord_name = PITCH_CLASSES[root] + "m"

        chords.append(chord_name)

    # Build unique progression (collapse consecutive duplicates)
    unique = []
    for chord in chords:
        if not unique or unique[-1] != chord:
            unique.append(chord)

    major_count = sum(1 for c in chords if not c.endswith("m"))
    minor_count = sum(1 for c in chords if c.endswith("m"))
    total = major_count + minor_count

    return {
        "sequence": chords,
        "unique_progression": " \u2192 ".join(unique),
        "major_segment_count": major_count,
        "minor_segment_count": minor_count,
        "major_ratio": round(major_count / total, 2) if total > 0 else 0.0,
    }


def analyze_mood(y: np.ndarray, sr: int, major_ratio: float) -> dict:
    """Analyze mood indicators from spectral and harmonic features."""
    centroid = librosa.feature.spectral_centroid(y=y, sr=sr)
    centroid_mean = float(np.mean(centroid))

    mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=3)
    mfcc2_mean = float(np.mean(mfccs[2]))

    flatness = librosa.feature.spectral_flatness(y=y)
    flatness_mean = float(np.mean(flatness))

    harmonic, percussive = librosa.effects.hpss(y)
    harmonic_energy = float(np.sum(harmonic**2))
    percussive_energy = float(np.sum(percussive**2))
    total_energy = harmonic_energy + percussive_energy
    harmonic_ratio = harmonic_energy / total_energy if total_energy > 0 else 0.0

    # Brightness interpretation
    if centroid_mean > 3000:
        brightness = "bright"
    elif centroid_mean > 2000:
        brightness = "warm"
    else:
        brightness = "dark"

    # Overall mood
    is_major = major_ratio > 0.5
    is_bright = mfcc2_mean > 0
    if is_major and is_bright:
        overall = "positive"
    elif is_major or is_bright:
        overall = "mixed"
    else:
        overall = "dark"

    return {
        "spectral_centroid_hz": round(centroid_mean),
        "mfcc2_slope": round(mfcc2_mean, 1),
        "spectral_flatness": round(flatness_mean, 3),
        "harmonic_ratio": round(harmonic_ratio, 3),
        "brightness": brightness,
        "overall": overall,
    }


def analyze_frequency_bands(y: np.ndarray, sr: int) -> dict:
    """Compute energy distribution across frequency bands."""
    S = np.abs(librosa.stft(y))
    freqs = librosa.fft_frequencies(sr=sr)

    bass_mask = freqs < 250
    mid_mask = (freqs >= 250) & (freqs < 2000)
    high_mid_mask = (freqs >= 2000) & (freqs < 6000)
    treble_mask = freqs >= 6000

    bass_energy = float(np.sum(S[bass_mask] ** 2))
    mid_energy = float(np.sum(S[mid_mask] ** 2))
    high_mid_energy = float(np.sum(S[high_mid_mask] ** 2))
    treble_energy = float(np.sum(S[treble_mask] ** 2))

    total = bass_energy + mid_energy + high_mid_energy + treble_energy
    if total == 0:
        return {"bass_pct": 0.0, "mid_pct": 0.0, "high_mid_pct": 0.0, "treble_pct": 0.0}

    return {
        "bass_pct": round(100.0 * bass_energy / total, 1),
        "mid_pct": round(100.0 * mid_energy / total, 1),
        "high_mid_pct": round(100.0 * high_mid_energy / total, 1),
        "treble_pct": round(100.0 * treble_energy / total, 1),
    }


def analyze_tonnetz(y: np.ndarray, sr: int) -> dict:
    """Analyze tonnetz (tonal centroid) features."""
    harmonic = librosa.effects.harmonic(y)
    tonnetz = librosa.feature.tonnetz(y=harmonic, sr=sr)
    tonnetz_mean = np.mean(tonnetz, axis=1)

    # tonnetz dimensions: [fifth_x, fifth_y, minor_x, minor_y, major_x, major_y]
    fifth_mag = float(np.sqrt(tonnetz_mean[0] ** 2 + tonnetz_mean[1] ** 2))
    minor_mag = float(np.sqrt(tonnetz_mean[2] ** 2 + tonnetz_mean[3] ** 2))
    major_mag = float(np.sqrt(tonnetz_mean[4] ** 2 + tonnetz_mean[5] ** 2))

    magnitudes = {"fifth": fifth_mag, "minor_third": minor_mag, "major_third": major_mag}
    dominant = max(magnitudes, key=magnitudes.get)

    return {
        "fifth_magnitude": round(fifth_mag, 4),
        "minor_third_magnitude": round(minor_mag, 4),
        "major_third_magnitude": round(major_mag, 4),
        "dominant_interval": dominant,
    }


def analyze_dynamics(y: np.ndarray) -> dict:
    """Analyze dynamic range from RMS energy."""
    rms = librosa.feature.rms(y=y)[0]
    rms_mean = float(np.mean(rms))
    rms_min = float(np.min(rms))
    rms_max = float(np.max(rms))

    mean_db = 20.0 * np.log10(rms_mean + 1e-10)
    min_db = 20.0 * np.log10(rms_min + 1e-10)
    max_db = 20.0 * np.log10(rms_max + 1e-10)

    return {
        "rms_mean_db": round(float(mean_db), 1),
        "rms_min_db": round(float(min_db), 1),
        "rms_max_db": round(float(max_db), 1),
        "dynamic_range_db": round(float(max_db - min_db), 1),
    }


def analyze_rhythm(y: np.ndarray, sr: int, duration: float) -> dict:
    """Analyze rhythmic character from onset detection."""
    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    onset_frames = librosa.onset.onset_detect(y=y, sr=sr)
    onset_count = len(onset_frames)
    onset_mean = float(np.mean(onset_env))
    onsets_per_sec = onset_count / duration if duration > 0 else 0.0

    # Rhythmic character classification
    if onsets_per_sec > 8:
        character = "driving"
    elif onsets_per_sec > 5:
        character = "moderate_groove"
    elif onsets_per_sec > 2:
        character = "relaxed"
    else:
        character = "sparse"

    return {
        "onset_strength_mean": round(onset_mean, 2),
        "onsets_per_sec": round(onsets_per_sec, 1),
        "character": character,
    }


def format_bar(pct: float, max_width: int = 32) -> str:
    """Render a percentage as a block-character bar."""
    filled = int(round(pct / 100.0 * max_width))
    return "\u2588" * filled


def print_report(report: dict) -> None:
    """Print a human-readable analysis report to stdout."""
    filename = os.path.basename(report["file"])
    key = report["key"]
    chords = report["chords"]
    mood = report["mood"]
    bands = report["frequency_bands"]
    dynamics = report["dynamics"]
    rhythm = report["rhythm"]

    print()
    print("\u2550" * 43)
    print(f"  Audio Analysis: {filename}")
    print("\u2550" * 43)
    print()
    print(f"Duration:    {report['duration_s']:.1f}s")
    print(f"Tempo:       {report['tempo_bpm']:.0f} BPM")
    print(f"Key:         {key['name']} {key['mode']} (confidence: {key['confidence']})")
    print()
    print("Chord Progression:")
    print(f"  {chords['unique_progression']}")
    print()
    print("Mood Profile:")
    print(f"  Brightness:  {mood['spectral_centroid_hz']} Hz ({mood['brightness']})")
    sign = "+" if mood["mfcc2_slope"] >= 0 else ""
    print(f"  Timbre:      {sign}{mood['mfcc2_slope']} MFCC2 ({'bright harmonics' if mood['mfcc2_slope'] >= 0 else 'warm harmonics'})")
    print(f"  Texture:     {mood['spectral_flatness']} flatness ({'noisy' if mood['spectral_flatness'] > 0.1 else 'tonal'})")
    perc_pct = (1.0 - mood["harmonic_ratio"]) * 100
    print(f"  Harmonic:    {mood['harmonic_ratio'] * 100:.1f}% harmonic / {perc_pct:.1f}% percussive")
    print()
    print("Frequency Bands:")
    print(f"  Bass    (<250Hz):  {bands['bass_pct']:5.1f}%  {format_bar(bands['bass_pct'])}")
    print(f"  Mid   (250-2kHz):  {bands['mid_pct']:5.1f}%  {format_bar(bands['mid_pct'])}")
    print(f"  Hi-Mid  (2-6kHz):  {bands['high_mid_pct']:5.1f}%  {format_bar(bands['high_mid_pct'])}")
    print(f"  Treble   (>6kHz):  {bands['treble_pct']:5.1f}%  {format_bar(bands['treble_pct'])}")
    print()
    print("Dynamics:")
    print(f"  Mean: {dynamics['rms_mean_db']} dB | Range: {dynamics['dynamic_range_db']} dB")
    print()
    print("Rhythm:")
    print(f"  {rhythm['onsets_per_sec']} onsets/sec ({rhythm['character'].replace('_', ' ')})")
    print()


def analyze(file_path: str) -> dict:
    """Run the full audio analysis pipeline and return the report dict."""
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

    # Tempo
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    tempo_bpm = float(np.asarray(tempo).flat[0])

    # Key detection via chroma CQT
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr)
    key_info = detect_key(chroma)

    # Chords
    chord_info = detect_chords(y, sr)

    # Mood
    mood_info = analyze_mood(y, sr, chord_info["major_ratio"])

    # Frequency bands
    band_info = analyze_frequency_bands(y, sr)

    # Tonnetz
    tonnetz_info = analyze_tonnetz(y, sr)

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
        "tonnetz": tonnetz_info,
        "dynamics": dynamics_info,
        "rhythm": rhythm_info,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Comprehensive audio analysis using librosa.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  %(prog)s song.mp3\n"
            "  %(prog)s video.mp4 --output report.json\n"
            "  %(prog)s track.wav --json-only\n"
        ),
    )
    parser.add_argument("file", help="Path to audio or video file (.wav, .mp3, .mp4, .mov, .webm)")
    parser.add_argument(
        "-o",
        "--output",
        help="JSON output path (default: {input_stem}_analysis.json next to input file)",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Suppress human-readable stdout, only write JSON",
    )
    args = parser.parse_args()

    report = analyze(args.file)

    # Determine output path
    if args.output:
        json_path = args.output
    else:
        input_path = Path(args.file).resolve()
        json_path = str(input_path.parent / f"{input_path.stem}_analysis.json")

    # Write JSON
    with open(json_path, "w") as f:
        json.dump(report, f, indent=2)

    # Print human-readable report
    if not args.json_only:
        print_report(report)
        print(f"Report saved to: {json_path}")


if __name__ == "__main__":
    main()
