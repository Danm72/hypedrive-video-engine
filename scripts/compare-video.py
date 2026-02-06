#!/opt/homebrew/bin/python3.14
"""Compare generated video against a visual reference profile.

Extracts frames from a video file, performs visual analysis (resolution, colors,
scenes, layout), and compares each dimension against a reference profile JSON.
Produces a scorecard with PASS/WARN/FAIL checks and an overall verdict.

Works in two modes:
  - Comparison mode: reference profile has a "visual" key -> full scorecard
  - Analysis-only mode: no "visual" key -> reports detected values without scoring

Usage:
    python scripts/compare-video.py generated.mp4 data/reference-profiles/v1-insights.json
    python scripts/compare-video.py generated.mp4 data/reference-profiles/v2-chrome-vscode.json --strict
    python scripts/compare-video.py generated.mp4 data/reference-profiles/v1-insights.json --output comparison.json

Visual reference profile structure (add as "visual" key in a reference profile):

    {
      "visual": {
        "resolution": {"width": 1920, "height": 1080},
        "background_hex": "#0A0A0A",
        "accent_hex": "#D57456",
        "expected_scene_count": {"min": 5, "max": 9},
        "expected_duration_s": {"min": 25, "max": 45},
        "brightness_range": {"min": 20, "max": 60},
        "accent_color_tolerance": 40,
        "layout_sequence": ["split", "center", "full-width", "full-width",
                            "full-width", "full-width", "split"]
      }
    }

Fields:
    resolution           - Expected width/height (must match exactly)
    background_hex       - Expected dominant background color
    accent_hex           - Expected accent color
    expected_scene_count - Range of acceptable scene counts
    expected_duration_s  - Range of acceptable durations in seconds
    brightness_range     - Range of acceptable mean brightness (0-255)
    accent_color_tolerance - Max Delta E for accent (default 40)
    layout_sequence      - Expected scene layout labels in order
"""

import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    print(
        "Error: Pillow is required. Install it with: pip install Pillow",
        file=sys.stderr,
    )
    sys.exit(1)

VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".avi", ".mkv"}


# ---------------------------------------------------------------------------
# Color utilities
# ---------------------------------------------------------------------------

def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    """Convert '#RRGGBB' to (R, G, B)."""
    h = hex_color.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def rgb_to_hex(r: int, g: int, b: int) -> str:
    """Convert (R, G, B) to '#RRGGBB'."""
    return f"#{r:02X}{g:02X}{b:02X}"


def color_distance(hex1: str, hex2: str) -> float:
    """Simple Euclidean distance in RGB space (0-100 scale)."""
    r1, g1, b1 = hex_to_rgb(hex1)
    r2, g2, b2 = hex_to_rgb(hex2)
    return ((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2) ** 0.5 / 255 * 100


def rgb_to_hsv(r: int, g: int, b: int) -> tuple[float, float, float]:
    """Convert RGB (0-255) to HSV (0-360, 0-1, 0-1)."""
    r_n, g_n, b_n = r / 255.0, g / 255.0, b / 255.0
    mx = max(r_n, g_n, b_n)
    mn = min(r_n, g_n, b_n)
    diff = mx - mn

    if diff == 0:
        h = 0.0
    elif mx == r_n:
        h = (60 * ((g_n - b_n) / diff) + 360) % 360
    elif mx == g_n:
        h = (60 * ((b_n - r_n) / diff) + 120) % 360
    else:
        h = (60 * ((r_n - g_n) / diff) + 240) % 360

    s = 0.0 if mx == 0 else diff / mx
    v = mx
    return h, s, v


# ---------------------------------------------------------------------------
# Frame extraction
# ---------------------------------------------------------------------------

def extract_frames(video_path: str, tmpdir: str, fps: int = 2) -> list[str]:
    """Extract frames from video at given fps using ffmpeg."""
    pattern = os.path.join(tmpdir, "frame_%04d.png")
    try:
        subprocess.run(
            [
                "ffmpeg", "-i", video_path,
                "-vf", f"fps={fps}",
                "-q:v", "2",
                "-y", pattern,
            ],
            capture_output=True,
            check=True,
        )
    except FileNotFoundError:
        print("Error: ffmpeg not found. Install it to analyze video files.", file=sys.stderr)
        sys.exit(1)
    except subprocess.CalledProcessError as e:
        print(f"Error extracting frames: {e.stderr.decode()}", file=sys.stderr)
        sys.exit(1)

    frames = sorted(
        os.path.join(tmpdir, f) for f in os.listdir(tmpdir)
        if f.startswith("frame_") and f.endswith(".png")
    )
    return frames


def get_video_info(video_path: str) -> dict:
    """Get resolution, duration, and fps from video using ffprobe."""
    try:
        result = subprocess.run(
            [
                "ffprobe", "-v", "quiet",
                "-print_format", "json",
                "-show_streams", "-show_format",
                video_path,
            ],
            capture_output=True,
            check=True,
            text=True,
        )
    except FileNotFoundError:
        print("Error: ffprobe not found. Install ffmpeg to analyze video files.", file=sys.stderr)
        sys.exit(1)
    except subprocess.CalledProcessError as e:
        print(f"Error probing video: {e.stderr}", file=sys.stderr)
        sys.exit(1)

    probe = json.loads(result.stdout)
    info = {"width": 0, "height": 0, "duration_s": 0.0, "fps": 0.0}

    # Find video stream
    for stream in probe.get("streams", []):
        if stream.get("codec_type") == "video":
            info["width"] = int(stream.get("width", 0))
            info["height"] = int(stream.get("height", 0))
            # Parse fps from r_frame_rate (e.g. "30/1")
            rate = stream.get("r_frame_rate", "0/1")
            if "/" in rate:
                num, den = rate.split("/")
                info["fps"] = float(num) / float(den) if float(den) != 0 else 0.0
            else:
                info["fps"] = float(rate)
            break

    # Duration from format
    fmt = probe.get("format", {})
    info["duration_s"] = float(fmt.get("duration", 0))

    return info


# ---------------------------------------------------------------------------
# Visual analysis (inlined for standalone operation)
# ---------------------------------------------------------------------------

def quantize_color(r: int, g: int, b: int) -> tuple[int, int, int]:
    """Quantize an RGB color to reduce palette. (px // 64) * 64 + 32 per channel."""
    return (
        (r // 64) * 64 + 32,
        (g // 64) * 64 + 32,
        (b // 64) * 64 + 32,
    )


def sample_edge_pixels(img: Image.Image, inset: int = 20) -> list[tuple[int, int, int]]:
    """Sample pixels from corners and edge midpoints with given inset."""
    w, h = img.size
    # Clamp inset to image size
    ix = min(inset, w // 4)
    iy = min(inset, h // 4)

    sample_points = [
        # Corners
        (ix, iy), (w - 1 - ix, iy),
        (ix, h - 1 - iy), (w - 1 - ix, h - 1 - iy),
        # Edge midpoints
        (w // 2, iy), (w // 2, h - 1 - iy),
        (ix, h // 2), (w - 1 - ix, h // 2),
    ]

    pixels = []
    for x, y in sample_points:
        px = img.getpixel((x, y))
        if len(px) >= 3:
            pixels.append(quantize_color(px[0], px[1], px[2]))
    return pixels


def detect_background(frames: list[str]) -> str:
    """Detect background color from edge samples across all frames."""
    color_counts: dict[tuple[int, int, int], int] = {}
    for frame_path in frames:
        img = Image.open(frame_path).convert("RGB")
        for color in sample_edge_pixels(img):
            color_counts[color] = color_counts.get(color, 0) + 1

    if not color_counts:
        return "#000000"

    bg = max(color_counts, key=color_counts.get)
    return rgb_to_hex(*bg)


def detect_accent(frames: list[str], bg_hex: str) -> str:
    """Detect accent color: most saturated non-gray, non-background color."""
    bg_rgb = hex_to_rgb(bg_hex)
    color_scores: dict[tuple[int, int, int], float] = {}

    for frame_path in frames:
        img = Image.open(frame_path).convert("RGB")
        # Sample a grid of pixels (every 10th pixel for speed)
        w, h = img.size
        step = max(1, min(w, h) // 50)
        for y in range(0, h, step):
            for x in range(0, w, step):
                px = img.getpixel((x, y))
                r, g, b = px[0], px[1], px[2]
                qr, qg, qb = quantize_color(r, g, b)

                # Skip if too close to background
                dist_bg = math.sqrt(
                    (qr - bg_rgb[0]) ** 2 + (qg - bg_rgb[1]) ** 2 + (qb - bg_rgb[2]) ** 2
                )
                if dist_bg < 50:
                    continue

                _, s, v = rgb_to_hsv(r, g, b)
                # Require reasonable saturation
                if s < 0.3:
                    continue

                # Score = saturation * value (prefer vivid, bright colors)
                score = s * v
                key = (qr, qg, qb)
                color_scores[key] = color_scores.get(key, 0) + score

    if not color_scores:
        return "#808080"

    accent = max(color_scores, key=color_scores.get)
    return rgb_to_hex(*accent)


def _get_pixel_data(img: Image.Image) -> list:
    """Get pixel data from image as list of pixel values/tuples.

    Uses tobytes() to avoid Pillow 13+ getdata() deprecation.
    For grayscale (L mode): returns list of int.
    For RGB: returns list of (R, G, B) tuples.
    """
    raw = img.tobytes()
    bands = len(img.getbands())
    if bands == 1:
        return list(raw)
    return [tuple(raw[i:i + bands]) for i in range(0, len(raw), bands)]


def compute_brightness(frames: list[str]) -> float:
    """Compute mean brightness across all frames (0-255)."""
    total = 0.0
    count = 0
    for frame_path in frames:
        img = Image.open(frame_path).convert("L")  # grayscale
        pixels = _get_pixel_data(img)
        total += sum(pixels)
        count += len(pixels)
    return total / count if count > 0 else 0.0


def _luminance(rgb: tuple[int, int, int]) -> float:
    """Relative luminance from sRGB tuple, range 0-1."""
    def to_lin(v: int) -> float:
        c = v / 255.0
        if c <= 0.04045:
            return c / 12.92
        return ((c + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * to_lin(r) + 0.7152 * to_lin(g) + 0.0722 * to_lin(b)


def _contrast_ratio(l1: float, l2: float) -> float:
    brighter = max(l1, l2)
    darker = min(l1, l2)
    return (brighter + 0.05) / (darker + 0.05)


def estimate_text_contrast_ratio(frames: list[str], bg_hex: str) -> float:
    """Estimate foreground/background contrast by sampling non-bg pixels."""
    bg_rgb = hex_to_rgb(bg_hex)
    contrasts: list[float] = []

    for frame_path in frames:
        img = Image.open(frame_path).convert("RGB")
        w, h = img.size
        step = max(1, min(w, h) // 120)
        fg_luma_samples: list[float] = []

        for y in range(0, h, step):
            for x in range(0, w, step):
                r, g, b = img.getpixel((x, y))
                dist_bg = abs(r - bg_rgb[0]) + abs(g - bg_rgb[1]) + abs(b - bg_rgb[2])
                if dist_bg > 45:
                    fg_luma_samples.append(_luminance((r, g, b)))

        if len(fg_luma_samples) < 20:
            continue

        fg_luma_samples.sort()
        dark = fg_luma_samples[max(0, int(len(fg_luma_samples) * 0.1) - 1)]
        light = fg_luma_samples[min(len(fg_luma_samples) - 1, int(len(fg_luma_samples) * 0.9))]
        contrasts.append(_contrast_ratio(light, dark))

    if not contrasts:
        return 1.0

    return sum(contrasts) / len(contrasts)


def detect_clipping_ratio(frames: list[str], bg_hex: str, margin_ratio: float = 0.015) -> float:
    """Estimate clipping risk by counting frames whose content touches viewport edges."""
    clipped = 0
    total = 0

    for frame_path in frames:
        img = Image.open(frame_path).convert("RGB")
        w, h = img.size
        bbox = compute_content_bbox(img, bg_hex)
        margin_x = max(2, int(w * margin_ratio))
        margin_y = max(2, int(h * margin_ratio))

        touches_edge = (
            bbox["left"] <= margin_x
            or bbox["top"] <= margin_y
            or bbox["right"] >= (w - 1 - margin_x)
            or bbox["bottom"] >= (h - 1 - margin_y)
        )

        total += 1
        if touches_edge:
            clipped += 1

    if total == 0:
        return 0.0

    return clipped / total


def _bbox_metrics(img: Image.Image, bg_hex: str) -> dict:
    bbox = compute_content_bbox(img, bg_hex)
    w, h = img.size
    width = max(1, bbox["right"] - bbox["left"] + 1)
    height = max(1, bbox["bottom"] - bbox["top"] + 1)
    area = width * height
    center_x = (bbox["left"] + bbox["right"]) / 2
    center_y = (bbox["top"] + bbox["bottom"]) / 2
    return {
        "area": area,
        "center_x": center_x,
        "center_y": center_y,
        "width": w,
        "height": h,
    }


def detect_transition_types(frames: list[str], scenes: list[dict], bg_hex: str) -> list[str]:
    """Classify transitions at scene boundaries as zoom/slide/fade heuristics."""
    if len(scenes) < 2:
        return []

    detected: list[str] = []
    for i in range(len(scenes) - 1):
        end_idx = scenes[i]["end_frame"]
        start_idx = scenes[i + 1]["start_frame"]
        if end_idx < 0 or start_idx >= len(frames):
            continue

        img_a = Image.open(frames[end_idx]).convert("RGB")
        img_b = Image.open(frames[start_idx]).convert("RGB")
        a = _bbox_metrics(img_a, bg_hex)
        b = _bbox_metrics(img_b, bg_hex)

        area_ratio = b["area"] / max(1, a["area"])
        dx_norm = abs(b["center_x"] - a["center_x"]) / max(1, a["width"])
        dy_norm = abs(b["center_y"] - a["center_y"]) / max(1, a["height"])

        if area_ratio > 1.2:
            t = "zoom-in"
        elif area_ratio < 0.8:
            t = "zoom-out"
        elif dx_norm > 0.12 or dy_norm > 0.12:
            t = "slide"
        else:
            t = "fade"

        if not detected or detected[-1] != t:
            detected.append(t)

    return detected


def detect_scenes(frames: list[str], threshold: float = 0.15) -> list[dict]:
    """Detect scene boundaries via mean absolute pixel difference > threshold.

    Returns a list of scene dicts with start_frame, end_frame indices.
    """
    if not frames:
        return []

    scenes = []
    scene_start = 0
    prev_img = Image.open(frames[0]).convert("RGB")
    prev_data = _get_pixel_data(prev_img)

    for i in range(1, len(frames)):
        curr_img = Image.open(frames[i]).convert("RGB")
        curr_data = _get_pixel_data(curr_img)

        # Mean absolute difference normalized to 0-1
        n = len(prev_data)
        if n == 0:
            diff = 0.0
        else:
            total_diff = 0.0
            for (pr, pg, pb), (cr, cg, cb) in zip(prev_data, curr_data):
                total_diff += (abs(pr - cr) + abs(pg - cg) + abs(pb - cb)) / 3.0
            diff = total_diff / n / 255.0

        if diff > threshold:
            scenes.append({"start_frame": scene_start, "end_frame": i - 1})
            scene_start = i

        prev_data = curr_data

    # Final scene
    scenes.append({"start_frame": scene_start, "end_frame": len(frames) - 1})
    return scenes


def compute_content_bbox(img: Image.Image, bg_hex: str, diff_threshold: int = 30) -> dict:
    """Compute content bounding box by scanning from edges until >5% of row/col differs from background."""
    w, h = img.size
    bg_r, bg_g, bg_b = hex_to_rgb(bg_hex)
    pixels = img.load()

    def differs(x: int, y: int) -> bool:
        px = pixels[x, y]
        return (abs(px[0] - bg_r) + abs(px[1] - bg_g) + abs(px[2] - bg_b)) > diff_threshold * 3

    # Find top edge
    top = 0
    for row in range(h):
        count = sum(1 for col in range(0, w, max(1, w // 50)) if differs(col, row))
        total_sampled = len(range(0, w, max(1, w // 50)))
        if total_sampled > 0 and count / total_sampled > 0.05:
            top = row
            break

    # Find bottom edge
    bottom = h - 1
    for row in range(h - 1, -1, -1):
        count = sum(1 for col in range(0, w, max(1, w // 50)) if differs(col, row))
        total_sampled = len(range(0, w, max(1, w // 50)))
        if total_sampled > 0 and count / total_sampled > 0.05:
            bottom = row
            break

    # Find left edge
    left = 0
    for col in range(w):
        count = sum(1 for row in range(0, h, max(1, h // 50)) if differs(col, row))
        total_sampled = len(range(0, h, max(1, h // 50)))
        if total_sampled > 0 and count / total_sampled > 0.05:
            left = col
            break

    # Find right edge
    right = w - 1
    for col in range(w - 1, -1, -1):
        count = sum(1 for row in range(0, h, max(1, h // 50)) if differs(col, row))
        total_sampled = len(range(0, h, max(1, h // 50)))
        if total_sampled > 0 and count / total_sampled > 0.05:
            right = col
            break

    return {"left": left, "top": top, "right": right, "bottom": bottom}


def classify_layout(img: Image.Image, bg_hex: str) -> str:
    """Classify scene layout based on content center-of-mass.

    Returns one of: left, center, right, full-width, split.
    """
    w, h = img.size
    bg_r, bg_g, bg_b = hex_to_rgb(bg_hex)
    pixels = img.load()
    diff_threshold = 30

    # Compute horizontal center-of-mass of non-background pixels
    total_weight = 0.0
    weighted_x = 0.0
    # Also track left/right halves for split detection
    left_weight = 0.0
    right_weight = 0.0
    center_weight = 0.0

    step = max(1, min(w, h) // 80)
    mid_left = w * 0.35
    mid_right = w * 0.65

    for y in range(0, h, step):
        for x in range(0, w, step):
            px = pixels[x, y]
            diff = abs(px[0] - bg_r) + abs(px[1] - bg_g) + abs(px[2] - bg_b)
            if diff > diff_threshold * 3:
                total_weight += 1
                weighted_x += x
                if x < mid_left:
                    left_weight += 1
                elif x > mid_right:
                    right_weight += 1
                else:
                    center_weight += 1

    if total_weight == 0:
        return "center"

    com_x = weighted_x / total_weight
    norm_x = com_x / w  # 0 = left edge, 1 = right edge

    # Check for split: significant content on both sides with gap in middle
    left_pct = left_weight / total_weight
    right_pct = right_weight / total_weight
    center_pct = center_weight / total_weight

    if left_pct > 0.2 and right_pct > 0.2 and center_pct < 0.4:
        return "split"

    # Check for full-width: content spread evenly
    bbox = compute_content_bbox(img, bg_hex)
    content_width_pct = (bbox["right"] - bbox["left"]) / w

    if content_width_pct > 0.8:
        return "full-width"

    # Center-of-mass based
    if norm_x < 0.35:
        return "left"
    elif norm_x > 0.65:
        return "right"
    else:
        return "center"


def analyze_visual(video_path: str) -> dict:
    """Run full visual analysis on a video file. Returns analysis dict."""
    path = Path(video_path).resolve()
    if not path.exists():
        print(f"Error: File not found: {path}", file=sys.stderr)
        sys.exit(1)

    if path.suffix.lower() not in VIDEO_EXTENSIONS:
        print(f"Error: Not a recognized video file: {path.suffix}", file=sys.stderr)
        sys.exit(1)

    # Get video metadata
    info = get_video_info(str(path))

    # Extract frames to temp directory
    tmpdir = tempfile.mkdtemp(prefix="compare_video_")
    try:
        frames = extract_frames(str(path), tmpdir, fps=2)
        if not frames:
            print("Error: No frames extracted from video.", file=sys.stderr)
            sys.exit(1)

        # Background color
        bg_hex = detect_background(frames)

        # Accent color
        accent_hex = detect_accent(frames, bg_hex)

        # Brightness
        brightness = compute_brightness(frames)
        contrast_ratio = estimate_text_contrast_ratio(frames, bg_hex)
        clipping_ratio = detect_clipping_ratio(frames, bg_hex)

        # Scene detection
        scenes = detect_scenes(frames)
        transition_types = detect_transition_types(frames, scenes, bg_hex)

        # Layout per scene (use middle frame of each scene)
        fps_extract = 2  # matches extraction rate
        scene_details = []
        for sc in scenes:
            mid_idx = (sc["start_frame"] + sc["end_frame"]) // 2
            if mid_idx < len(frames):
                img = Image.open(frames[mid_idx]).convert("RGB")
                layout = classify_layout(img, bg_hex)
            else:
                layout = "unknown"

            start_s = sc["start_frame"] / fps_extract
            end_s = (sc["end_frame"] + 1) / fps_extract
            scene_details.append({
                "start_s": round(start_s, 1),
                "end_s": round(end_s, 1),
                "layout": layout,
            })

    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)

    return {
        "file": str(path),
        "resolution": {"width": info["width"], "height": info["height"]},
        "fps": round(info["fps"], 1),
        "duration_s": round(info["duration_s"], 1),
        "background_hex": bg_hex,
        "accent_hex": accent_hex,
        "brightness": round(brightness, 1),
        "estimated_text_contrast_ratio": round(contrast_ratio, 2),
        "clipping_ratio": round(clipping_ratio, 3),
        "scene_count": len(scene_details),
        "scenes": scene_details,
        "layout_sequence": [s["layout"] for s in scene_details],
        "transition_types": transition_types,
    }


# ---------------------------------------------------------------------------
# Comparison logic
# ---------------------------------------------------------------------------

def score_numeric(value: float, reference: float, tolerance: float) -> str:
    """Score a numeric comparison as pass/warn/fail."""
    diff = abs(value - reference)
    if diff <= tolerance:
        return "pass"
    elif diff <= tolerance * 1.5:
        return "warn"
    else:
        return "fail"


def score_range(value: float, ref_min: float, ref_max: float, slack_pct: float = 0.0) -> str:
    """Score whether value falls within a min/max range.

    slack_pct adds percentage slack for warn zone (e.g. 0.25 = 25% slack).
    """
    if ref_min <= value <= ref_max:
        return "pass"

    span = ref_max - ref_min
    slack = span * slack_pct if span > 0 else 1.0
    if (ref_min - slack) <= value <= (ref_max + slack):
        return "warn"

    return "fail"


def match_layout_sequence(generated: list[str], expected: list[str]) -> tuple[int, int, float]:
    """Compare layout sequences. Returns (matches, total, ratio)."""
    total = min(len(generated), len(expected))
    if total == 0:
        return 0, 0, 0.0
    matches = sum(1 for g, e in zip(generated, expected) if g == e)
    return matches, total, matches / total


def _parse_resolution(value: object) -> dict | None:
    if isinstance(value, dict):
        if "width" in value and "height" in value:
            return {"width": int(value["width"]), "height": int(value["height"])}
        return None

    if isinstance(value, str) and "x" in value.lower():
        parts = value.lower().split("x")
        if len(parts) == 2 and parts[0].strip().isdigit() and parts[1].strip().isdigit():
            return {"width": int(parts[0]), "height": int(parts[1])}
    return None


def normalize_reference_visual(reference_visual: dict, root_reference: dict) -> dict:
    """Support both compact and expanded visual profile formats."""
    normalized = dict(reference_visual)

    resolution = _parse_resolution(reference_visual.get("resolution"))
    if resolution is None:
        resolution = _parse_resolution(root_reference.get("resolution"))
    if resolution is None:
        resolution = {"width": 1920, "height": 1080}
    normalized["resolution"] = resolution

    if "background_hex" not in normalized:
        normalized["background_hex"] = (
            reference_visual.get("primary_background")
            or "#000000"
        )

    if "accent_hex" not in normalized:
        accents = reference_visual.get("accent_colors", [])
        normalized["accent_hex"] = accents[0] if accents else "#808080"

    if "expected_scene_count" not in normalized:
        sc = reference_visual.get("scene_count")
        if isinstance(sc, int):
            normalized["expected_scene_count"] = {
                "min": max(1, sc - 1),
                "max": sc + 1,
            }
        else:
            normalized["expected_scene_count"] = {"min": 0, "max": 999}

    if "expected_duration_s" not in normalized:
        dur = root_reference.get("duration_s")
        if isinstance(dur, (int, float)):
            normalized["expected_duration_s"] = {
                "min": max(1, float(dur) - 3.0),
                "max": float(dur) + 3.0,
            }
        else:
            normalized["expected_duration_s"] = {"min": 0, "max": 9999}

    if "brightness_range" not in normalized:
        b = reference_visual.get("overall_brightness")
        if isinstance(b, (int, float)):
            normalized["brightness_range"] = {
                "min": max(0, int(float(b) - 25)),
                "max": min(255, int(float(b) + 25)),
            }
        else:
            normalized["brightness_range"] = {"min": 0, "max": 255}

    if "transition_types" not in normalized:
        normalized["transition_types"] = reference_visual.get("motion_types", [])

    normalized["min_contrast_ratio"] = float(
        reference_visual.get("min_contrast_ratio", 3.0),
    )
    normalized["max_clipping_ratio"] = float(
        reference_visual.get("max_clipping_ratio", 0.15),
    )
    return normalized


def compare(
    generated: dict,
    reference_visual: dict,
    strict: bool = False,
    root_reference: dict | None = None,
) -> dict:
    """Compare generated visual analysis against reference visual profile.

    Returns a comparison result dict with checks, summary, and scene details.
    """
    checks = []
    normalized = normalize_reference_visual(reference_visual, root_reference or {})

    # --- 1. Resolution (critical: must match exactly) ---
    gen_w, gen_h = generated["resolution"]["width"], generated["resolution"]["height"]
    ref_w = normalized["resolution"]["width"]
    ref_h = normalized["resolution"]["height"]
    gen_res = f"{gen_w}x{gen_h}"
    ref_res = f"{ref_w}x{ref_h}"

    if gen_w == ref_w and gen_h == ref_h:
        checks.append({
            "dimension": "resolution",
            "label": "Resolution",
            "generated": gen_res,
            "reference": ref_res,
            "status": "pass",
            "detail": "Exact match",
        })
    else:
        checks.append({
            "dimension": "resolution",
            "label": "Resolution",
            "generated": gen_res,
            "reference": ref_res,
            "status": "fail",
            "detail": "Resolution mismatch (critical)",
        })

    # --- 2. Background color ---
    gen_bg = generated["background_hex"]
    ref_bg = normalized.get("background_hex", "#000000")
    bg_delta = color_distance(gen_bg, ref_bg)
    bg_tol = 10.0 if not strict else 5.0
    bg_warn_tol = bg_tol * 1.5

    if bg_delta <= bg_tol:
        bg_status = "pass"
    elif bg_delta <= bg_warn_tol:
        bg_status = "warn"
    else:
        bg_status = "fail"

    checks.append({
        "dimension": "background_color",
        "label": "Background",
        "generated": gen_bg,
        "reference": ref_bg,
        "status": bg_status,
        "detail": f"\u0394E {bg_delta:.1f}",
    })

    # --- 3. Accent color ---
    gen_accent = generated["accent_hex"]
    ref_accent = normalized.get("accent_hex", "#808080")
    ref_accent_tol = normalized.get("accent_color_tolerance", 40)
    if strict:
        accent_tol = ref_accent_tol / 2
    else:
        accent_tol = ref_accent_tol
    accent_delta = color_distance(gen_accent, ref_accent)
    accent_warn_tol = accent_tol * 1.5

    if accent_delta <= accent_tol:
        accent_status = "pass"
    elif accent_delta <= accent_warn_tol:
        accent_status = "warn"
    else:
        accent_status = "fail"

    checks.append({
        "dimension": "accent_color",
        "label": "Accent color",
        "generated": gen_accent,
        "reference": ref_accent,
        "status": accent_status,
        "detail": f"\u0394E {accent_delta:.1f}",
    })

    # --- 4. Scene count ---
    gen_scenes = generated["scene_count"]
    ref_sc = normalized.get("expected_scene_count", {})
    sc_min = ref_sc.get("min", 0)
    sc_max = ref_sc.get("max", 999)
    # Strict: tighten range by 20%
    if strict:
        span = sc_max - sc_min
        tighten = max(1, round(span * 0.2))
        sc_min_eff = sc_min + tighten
        sc_max_eff = sc_max - tighten
        # Ensure min <= max
        if sc_min_eff > sc_max_eff:
            sc_min_eff = sc_max_eff = (sc_min + sc_max) // 2
    else:
        sc_min_eff = sc_min
        sc_max_eff = sc_max

    sc_status = score_range(gen_scenes, sc_min_eff, sc_max_eff, slack_pct=0.5)
    checks.append({
        "dimension": "scene_count",
        "label": "Scene count",
        "generated": str(gen_scenes),
        "reference": f"{sc_min}-{sc_max}",
        "status": sc_status,
        "detail": "",
    })

    # --- 5. Duration ---
    gen_dur = generated["duration_s"]
    ref_dur = normalized.get("expected_duration_s", {})
    dur_min = ref_dur.get("min", 0)
    dur_max = ref_dur.get("max", 9999)
    if strict:
        dur_span = dur_max - dur_min
        dur_tighten = dur_span * 0.2
        dur_min_eff = dur_min + dur_tighten
        dur_max_eff = dur_max - dur_tighten
        if dur_min_eff > dur_max_eff:
            dur_min_eff = dur_max_eff = (dur_min + dur_max) / 2
    else:
        dur_min_eff = dur_min
        dur_max_eff = dur_max

    dur_status = score_range(gen_dur, dur_min_eff, dur_max_eff, slack_pct=0.5)
    checks.append({
        "dimension": "duration",
        "label": "Duration",
        "generated": f"{gen_dur}s",
        "reference": f"{dur_min}-{dur_max}s",
        "status": dur_status,
        "detail": "",
    })

    # --- 6. Brightness ---
    gen_bright = generated["brightness"]
    ref_br = normalized.get("brightness_range", {})
    br_min = ref_br.get("min", 0)
    br_max = ref_br.get("max", 255)
    if strict:
        br_span = br_max - br_min
        br_tighten = br_span * 0.2
        br_min_eff = br_min + br_tighten
        br_max_eff = br_max - br_tighten
        if br_min_eff > br_max_eff:
            br_min_eff = br_max_eff = (br_min + br_max) / 2
    else:
        br_min_eff = br_min
        br_max_eff = br_max

    br_status = score_range(gen_bright, br_min_eff, br_max_eff, slack_pct=0.5)
    checks.append({
        "dimension": "brightness",
        "label": "Brightness",
        "generated": str(round(gen_bright)),
        "reference": f"{br_min}-{br_max}",
        "status": br_status,
        "detail": "",
    })

    # --- 7. Layout sequence ---
    ref_layout = normalized.get("layout_sequence", [])
    gen_layout = generated["layout_sequence"]
    matches, total, ratio = match_layout_sequence(gen_layout, ref_layout)
    layout_threshold = 0.80 if strict else 0.60

    if total == 0:
        layout_status = "pass"
        layout_detail = "No layout reference"
    elif ratio >= layout_threshold:
        layout_status = "pass"
        layout_detail = f"{ratio:.0%}"
    elif ratio >= layout_threshold * 0.75:
        layout_status = "warn"
        layout_detail = f"{ratio:.0%}"
    else:
        layout_status = "fail"
        layout_detail = f"{ratio:.0%}"

    checks.append({
        "dimension": "layout_sequence",
        "label": "Layout sequence",
        "generated": f"{matches}/{total} match",
        "reference": f"{layout_threshold:.0%} required",
        "status": layout_status,
        "detail": layout_detail,
    })

    # --- 8. Transition types ---
    expected_transitions = normalized.get("transition_types", [])
    generated_transitions = generated.get("transition_types", [])
    if not expected_transitions:
        transition_status = "pass"
        transition_detail = "No transition reference"
        transition_generated = ", ".join(generated_transitions) or "none"
        transition_reference = "none"
    else:
        overlap = len(set(generated_transitions) & set(expected_transitions))
        required = max(1, len(set(expected_transitions)))
        ratio_transitions = overlap / required
        if ratio_transitions >= 0.6:
            transition_status = "pass"
        elif ratio_transitions >= 0.35:
            transition_status = "warn"
        else:
            transition_status = "fail"
        transition_detail = f"{overlap}/{required} matched"
        transition_generated = ", ".join(generated_transitions) or "none"
        transition_reference = ", ".join(expected_transitions)

    checks.append({
        "dimension": "transition_types",
        "label": "Transitions",
        "generated": transition_generated,
        "reference": transition_reference,
        "status": transition_status,
        "detail": transition_detail,
    })

    # --- 9. Estimated text contrast ---
    generated_contrast = float(generated.get("estimated_text_contrast_ratio", 1.0))
    min_contrast = float(normalized.get("min_contrast_ratio", 3.0))
    if strict:
        min_contrast += 0.5

    if generated_contrast >= min_contrast:
        contrast_status = "pass"
    elif generated_contrast >= min_contrast * 0.85:
        contrast_status = "warn"
    else:
        contrast_status = "fail"

    checks.append({
        "dimension": "text_contrast",
        "label": "Text contrast",
        "generated": f"{generated_contrast:.2f}:1",
        "reference": f">= {min_contrast:.2f}:1",
        "status": contrast_status,
        "detail": "Estimated from foreground/background luminance",
    })

    # --- 10. Element clipping ---
    clipping_ratio = float(generated.get("clipping_ratio", 0.0))
    max_clipping_ratio = float(normalized.get("max_clipping_ratio", 0.15))
    if strict:
        max_clipping_ratio *= 0.8

    if clipping_ratio <= max_clipping_ratio:
        clipping_status = "pass"
    elif clipping_ratio <= max_clipping_ratio * 1.5:
        clipping_status = "warn"
    else:
        clipping_status = "fail"

    checks.append({
        "dimension": "element_clipping",
        "label": "Element clipping",
        "generated": f"{clipping_ratio:.1%}",
        "reference": f"<= {max_clipping_ratio:.1%}",
        "status": clipping_status,
        "detail": "Frames where content touches viewport edge",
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

    # Scene details for display
    scene_comparison = []
    for i, scene in enumerate(generated["scenes"]):
        expected_layout = ref_layout[i] if i < len(ref_layout) else None
        match = scene["layout"] == expected_layout if expected_layout else None
        scene_comparison.append({
            "index": i + 1,
            "time": f"{scene['start_s']}-{scene['end_s']}s",
            "layout": scene["layout"],
            "expected": expected_layout,
            "match": match,
        })

    ref_name = "unknown"
    return {
        "generated_file": generated["file"],
        "reference_profile": ref_name,
        "mode": "strict" if strict else "normal",
        "checks": checks,
        "summary": {
            "pass_count": pass_count,
            "warn_count": warn_count,
            "fail_count": fail_count,
            "verdict": verdict,
        },
        "scene_comparison": scene_comparison,
    }


# ---------------------------------------------------------------------------
# Output formatting
# ---------------------------------------------------------------------------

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

    print()
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"{c.BOLD}  Visual Comparison{c.RESET}")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"  Generated:  {gen_file}")
    print(f"  Reference:  {ref_name}")
    print(f"  Mode:       {mode_label}")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print()

    # Column widths
    label_w = 18
    gen_w = 15
    ref_w = 16

    header = (
        f"  {'Dimension':<{label_w}}"
        f"{'Generated':<{gen_w}}"
        f"{'Reference':<{ref_w}}"
        f"Status"
    )
    print(header)
    print(f"  \u2500" * 58)

    for check in result["checks"]:
        label = check["label"]
        generated = check["generated"]
        reference = check["reference"]
        status = check["status"]
        sym = STATUS_SYMBOLS[status]
        col = status_colors[status]
        status_text = f"{col}{sym} {status.upper()}{c.RESET}"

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
    print(f"  \u2500" * 58)

    # Overall verdict
    verdict = summary["verdict"]
    v_col = status_colors[verdict]
    v_sym = STATUS_SYMBOLS[verdict]
    print(
        f"  Overall: {v_col}{v_sym} {verdict.upper()}{c.RESET} "
        f"({summary['pass_count']} pass, {summary['warn_count']} warn, {summary['fail_count']} fail)"
    )

    # Scene details
    scene_comp = result.get("scene_comparison", [])
    if scene_comp:
        print()
        print("  Scene Details:")
        for sc in scene_comp:
            idx = sc["index"]
            time = sc["time"]
            layout = sc["layout"]
            expected = sc["expected"]
            match = sc["match"]

            if expected is None:
                print(f"    Scene {idx} ({time}): {layout}")
            elif match:
                print(f"    Scene {idx} ({time}): {layout} \u2192 Expected: {expected} {c.GREEN}\u2713{c.RESET}")
            else:
                print(f"    Scene {idx} ({time}): {layout} \u2192 Expected: {expected} {c.RED}\u2717{c.RESET}")

    print()


def print_analysis_only(analysis: dict, ref_path: str) -> None:
    """Print analysis-only mode output (no visual reference available)."""
    c = _get_colors()

    gen_file = os.path.basename(analysis["file"])
    res = analysis["resolution"]
    fps = analysis["fps"]

    print()
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"{c.BOLD}  Visual Analysis (no reference for comparison){c.RESET}")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print(f"  File: {gen_file}")
    print(f"  {c.YELLOW}\u26a0{c.RESET} Reference profile has no visual data.")
    print(f"    Add a \"visual\" key to the profile, or run:")
    print(f"    python scripts/analyze-video.py <reference-source.mp4> --output profile.json")
    print(f"{c.BOLD}\u2550" * 43 + c.RESET)
    print()

    brightness_val = round(analysis["brightness"])
    if brightness_val < 64:
        brightness_label = "dark"
    elif brightness_val < 128:
        brightness_label = "medium"
    elif brightness_val < 192:
        brightness_label = "bright"
    else:
        brightness_label = "very bright"

    print(f"  Resolution:  {res['width']}x{res['height']} @ {fps}fps")
    print(f"  Duration:    {analysis['duration_s']}s")
    print(f"  Background:  {analysis['background_hex']}")
    print(f"  Accent:      {analysis['accent_hex']}")
    print(f"  Scenes:      {analysis['scene_count']} detected")
    print(f"  Brightness:  {brightness_val} ({brightness_label})")
    print(f"  Contrast:    {analysis.get('estimated_text_contrast_ratio', 1.0)}:1 (estimated)")
    print(f"  Clipping:    {analysis.get('clipping_ratio', 0.0):.1%} frames touching edge")
    print()

    # Layout sequence
    layouts = analysis["layout_sequence"]
    if layouts:
        print("  Scene Layout Sequence:")
        line = "    "
        for i, layout in enumerate(layouts):
            entry = f"{i + 1}: {layout}"
            if i < len(layouts) - 1:
                entry += "  "
            # Wrap lines at ~60 chars
            if len(line) + len(entry) > 65:
                print(line)
                line = "    "
            line += entry
        if line.strip():
            print(line)
    if analysis.get("transition_types"):
        print(f"  Transition Types: {', '.join(analysis['transition_types'])}")

    print()


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> None:
    parser = argparse.ArgumentParser(
        description="Compare generated video against a visual reference profile.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  %(prog)s generated.mp4 data/reference-profiles/v1-insights.json\n"
            "  %(prog)s output.mp4 data/reference-profiles/v2-chrome-vscode.json --strict\n"
            "  %(prog)s output.mp4 data/reference-profiles/v1-insights.json -o comparison.json\n"
            "\n"
            'If the reference profile lacks a "visual" key, the script runs in\n'
            "analysis-only mode and reports detected values without comparison.\n"
            "\n"
            'Add a "visual" key to the profile JSON to enable full comparison.\n'
            "See --help or the module docstring for the visual profile schema.\n"
        ),
    )
    parser.add_argument(
        "generated",
        help="Path to generated video file",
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
        help="JSON output path for results",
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

    # Run visual analysis on the generated video
    if not args.json_only:
        print(f"\nAnalyzing {args.generated}...", file=sys.stderr)
    analysis = analyze_visual(args.generated)

    # Check if reference has visual data
    has_visual_ref = "visual" in reference

    if has_visual_ref:
        # Full comparison mode
        result = compare(
            analysis,
            reference["visual"],
            strict=args.strict,
            root_reference=reference,
        )
        # Set reference profile name from the JSON
        result["reference_profile"] = reference.get("name", "unknown")

        if not args.json_only:
            print_comparison(result)

        # JSON output
        if args.output:
            with open(args.output, "w") as f:
                json.dump(result, f, indent=2)
            if not args.json_only:
                print(f"  Results saved to: {args.output}\n")
        elif args.json_only:
            print(json.dumps(result, indent=2))

        # Exit with non-zero if overall verdict is fail
        if result["summary"]["verdict"] == "fail":
            sys.exit(1)

    else:
        # Analysis-only mode (no visual reference)
        if not args.json_only:
            print_analysis_only(analysis, str(ref_path))

        # Build result dict for JSON output
        result = {
            "mode": "analysis_only",
            "note": (
                "Reference profile has no visual data. "
                "Run analyze-video.py on the reference source to generate visual baseline."
            ),
            "reference_profile": reference.get("name", "unknown"),
            "analysis": analysis,
        }

        if args.output:
            with open(args.output, "w") as f:
                json.dump(result, f, indent=2)
            if not args.json_only:
                print(f"  Results saved to: {args.output}\n")
        elif args.json_only:
            print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
