#!/opt/homebrew/bin/python3.14
"""
Comprehensive visual analysis of a video file using ffmpeg + Pillow.

Extracts frames, detects scenes, analyzes color palettes, layout,
motion between scenes, and brightness/contrast profiles.
"""

import argparse
import json
import subprocess
import sys
import tempfile
import shutil
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image


# ---------------------------------------------------------------------------
# Metadata
# ---------------------------------------------------------------------------

def get_metadata(video_path: str) -> dict:
    """Extract video metadata via ffprobe."""
    cmd = [
        "ffprobe", "-v", "quiet", "-print_format", "json",
        "-show_streams", "-show_format", video_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    info = json.loads(result.stdout)

    video_stream = None
    for s in info.get("streams", []):
        if s.get("codec_type") == "video":
            video_stream = s
            break

    if video_stream is None:
        sys.exit(f"Error: no video stream found in {video_path}")

    width = int(video_stream["width"])
    height = int(video_stream["height"])
    codec = video_stream.get("codec_name", "unknown")

    # FPS from r_frame_rate (e.g. "30/1")
    fps_str = video_stream.get("r_frame_rate", "30/1")
    num, den = fps_str.split("/")
    fps = round(int(num) / int(den), 2)

    duration = float(info["format"].get("duration", video_stream.get("duration", 0)))

    return {
        "width": width,
        "height": height,
        "duration_s": round(duration, 2),
        "fps": fps,
        "codec": codec,
    }


# ---------------------------------------------------------------------------
# Frame extraction
# ---------------------------------------------------------------------------

def extract_frames(video_path: str, tmpdir: str, fps: int = 2) -> list[Path]:
    """Extract frames at *fps* frequency. Returns sorted list of frame paths."""
    pattern = str(Path(tmpdir) / "frame_%04d.png")
    cmd = [
        "ffmpeg", "-v", "quiet", "-i", video_path,
        "-vf", f"fps={fps}", "-q:v", "2", pattern,
    ]
    subprocess.run(cmd, check=True)
    frames = sorted(Path(tmpdir).glob("frame_*.png"))
    return frames


# ---------------------------------------------------------------------------
# Scene detection
# ---------------------------------------------------------------------------

def detect_scenes(
    frames: list[Path],
    extraction_fps: int,
    threshold: float,
) -> list[dict]:
    """Return scene boundaries based on frame-to-frame pixel difference."""
    if not frames:
        return []

    boundaries: list[float] = [0.0]  # first scene always starts at 0
    diffs: list[dict] = []

    prev_arr = np.asarray(Image.open(frames[0]).convert("RGB"), dtype=np.float32)

    for i in range(1, len(frames)):
        cur_arr = np.asarray(Image.open(frames[i]).convert("RGB"), dtype=np.float32)
        diff = float(np.mean(np.abs(cur_arr - prev_arr)) / 255.0 * 100.0)
        ts = i / extraction_fps
        diffs.append({"index": i, "ts": round(ts, 2), "diff_pct": round(diff, 2)})
        if diff > threshold:
            boundaries.append(round(ts, 2))
        prev_arr = cur_arr

    return boundaries, diffs


def build_scene_list(
    boundaries: list[float], duration: float
) -> list[dict]:
    """Create scene dicts from boundary timestamps."""
    scenes = []
    for idx, start in enumerate(boundaries):
        end = boundaries[idx + 1] if idx + 1 < len(boundaries) else duration
        scenes.append({
            "index": idx,
            "start_s": round(start, 2),
            "end_s": round(end, 2),
            "duration_s": round(end - start, 2),
        })
    return scenes


# ---------------------------------------------------------------------------
# Color analysis
# ---------------------------------------------------------------------------

def rgb_to_hex(r: int, g: int, b: int) -> str:
    return f"#{r:02X}{g:02X}{b:02X}"


def sample_background(img: Image.Image, inset: int = 20) -> tuple[int, int, int]:
    """Sample edge pixels to determine background color."""
    w, h = img.size
    points = [
        # corners
        (inset, inset), (w - inset, inset),
        (inset, h - inset), (w - inset, h - inset),
        # edge midpoints
        (w // 2, inset), (w // 2, h - inset),
        (inset, h // 2), (w - inset, h // 2),
    ]
    colors = []
    for x, y in points:
        x = max(0, min(x, w - 1))
        y = max(0, min(y, h - 1))
        colors.append(img.getpixel((x, y))[:3])
    return Counter(colors).most_common(1)[0][0]


def quantize_color(r: int, g: int, b: int) -> tuple[int, int, int]:
    """Quantize to 64 bins (4 per channel)."""
    return ((r // 64) * 64 + 32, (g // 64) * 64 + 32, (b // 64) * 64 + 32)


def dominant_colors(img: Image.Image, top_n: int = 8) -> list[dict]:
    """Return top_n quantized colors with percentage coverage."""
    arr = np.asarray(img.convert("RGB"))
    pixels = arr.reshape(-1, 3)
    total = len(pixels)

    quantized = (pixels // 64) * 64 + 32
    # pack into single int for fast counting
    keys = quantized[:, 0].astype(np.int32) * 65536 + quantized[:, 1].astype(np.int32) * 256 + quantized[:, 2].astype(np.int32)
    unique, counts = np.unique(keys, return_counts=True)
    order = np.argsort(-counts)[:top_n]

    results = []
    for idx in order:
        val = int(unique[idx])
        r = val >> 16
        g = (val >> 8) & 0xFF
        b = val & 0xFF
        pct = round(float(counts[idx]) / total * 100, 1)
        results.append({"hex": rgb_to_hex(r, g, b), "pct": pct})
    return results


def find_accent(img: Image.Image, bg: tuple[int, int, int]) -> str | None:
    """Find the most saturated non-gray, non-background color."""
    arr = np.asarray(img.convert("RGB")).reshape(-1, 3).astype(np.float32)
    # convert to HSV-ish: compute saturation and value
    maxc = arr.max(axis=1)
    minc = arr.min(axis=1)
    val = maxc / 255.0
    sat = np.where(maxc > 0, (maxc - minc) / maxc, 0)

    mask = (sat > 0.3) & (val > 0.2)
    # exclude background hue (within tolerance)
    bg_arr = np.array(bg, dtype=np.float32)
    bg_dist = np.sqrt(np.sum((arr - bg_arr) ** 2, axis=1))
    mask &= bg_dist > 60  # far enough from background

    if not np.any(mask):
        return None

    # among qualifying pixels, pick the one with highest saturation
    filtered = arr[mask]
    sat_filtered = sat[mask]
    # quantize for grouping
    q = (filtered // 64) * 64 + 32
    q = q.astype(np.int32)
    keys = q[:, 0] * 65536 + q[:, 1] * 256 + q[:, 2]
    unique, counts = np.unique(keys, return_counts=True)

    # weight by count * mean saturation for that color
    best_key = None
    best_score = 0
    for k, c in zip(unique, counts):
        kmask = keys == k
        mean_sat = float(np.mean(sat_filtered[kmask]))
        score = c * mean_sat
        if score > best_score:
            best_score = score
            best_key = int(k)

    if best_key is None:
        return None
    r = best_key >> 16
    g = (best_key >> 8) & 0xFF
    b = best_key & 0xFF
    return rgb_to_hex(r, g, b)


def analyze_colors(img: Image.Image) -> dict:
    bg = sample_background(img)
    dom = dominant_colors(img)
    accent = find_accent(img, bg)
    return {
        "background": rgb_to_hex(*bg),
        "dominant": dom,
        "accent": accent,
    }


# ---------------------------------------------------------------------------
# Layout analysis
# ---------------------------------------------------------------------------

def content_bounding_box(
    arr: np.ndarray, bg: tuple[int, int, int], diff_thresh: int = 30
) -> dict:
    """Scan from edges inward to find content bounding box (percentage)."""
    h, w, _ = arr.shape
    bg_arr = np.array(bg, dtype=np.float32)

    # per-pixel check: differs from bg by > diff_thresh in any channel
    diff = np.max(np.abs(arr.astype(np.float32) - bg_arr), axis=2)
    is_content = diff > diff_thresh  # h x w boolean

    row_content_frac = is_content.mean(axis=1)  # per row
    col_content_frac = is_content.mean(axis=0)  # per col

    threshold_frac = 0.05

    # scan inward from top
    top = 0
    for r in range(h):
        if row_content_frac[r] > threshold_frac:
            top = r
            break

    # scan inward from bottom
    bottom = h - 1
    for r in range(h - 1, -1, -1):
        if row_content_frac[r] > threshold_frac:
            bottom = r
            break

    # scan inward from left
    left = 0
    for c in range(w):
        if col_content_frac[c] > threshold_frac:
            left = c
            break

    # scan inward from right
    right = w - 1
    for c in range(w - 1, -1, -1):
        if col_content_frac[c] > threshold_frac:
            right = c
            break

    return {
        "left": round(left / w * 100, 1),
        "top": round(top / h * 100, 1),
        "right": round(right / w * 100, 1),
        "bottom": round(bottom / h * 100, 1),
    }


def classify_position(
    arr: np.ndarray, bg: tuple[int, int, int], diff_thresh: int = 30
) -> str:
    """Classify content as left/center/right/full-width/split."""
    h, w, _ = arr.shape
    bg_arr = np.array(bg, dtype=np.float32)
    diff = np.max(np.abs(arr.astype(np.float32) - bg_arr), axis=2)
    is_content = diff > diff_thresh

    col_content = is_content.sum(axis=0).astype(np.float32)

    # check full-width: content in >80% of columns
    nonzero_cols = np.count_nonzero(col_content > (h * 0.05))
    if nonzero_cols > w * 0.8:
        return "full-width"

    # check for split: bimodal distribution
    # smooth the column histogram and look for a valley
    kernel_size = max(w // 20, 3)
    kernel = np.ones(kernel_size) / kernel_size
    smoothed = np.convolve(col_content, kernel, mode="same")

    if smoothed.max() > 0:
        normalized = smoothed / smoothed.max()
        # find peaks (above 0.3) and valleys (below 0.15)
        peaks = []
        in_peak = False
        for c in range(len(normalized)):
            if normalized[c] > 0.3 and not in_peak:
                in_peak = True
                peaks.append(c)
            elif normalized[c] < 0.15:
                in_peak = False
        if len(peaks) >= 2:
            # verify there's a real gap between peaks
            gap_start = peaks[0]
            gap_end = peaks[-1]
            mid_region = normalized[gap_start:gap_end]
            if len(mid_region) > 0 and np.min(mid_region) < 0.15:
                return "split"

    # center of mass
    xs = np.arange(w, dtype=np.float32)
    total_content = col_content.sum()
    if total_content == 0:
        return "center"
    com_x = float(np.sum(xs * col_content) / total_content)
    relative = com_x / w

    if relative < 0.33:
        return "left"
    elif relative > 0.67:
        return "right"
    else:
        return "center"


def content_coverage(
    arr: np.ndarray, bg: tuple[int, int, int], diff_thresh: int = 30
) -> float:
    """Percentage of viewport that is non-background."""
    bg_arr = np.array(bg, dtype=np.float32)
    diff = np.max(np.abs(arr.astype(np.float32) - bg_arr), axis=2)
    return round(float(np.mean(diff > diff_thresh) * 100), 1)


def analyze_layout(img: Image.Image, bg: tuple[int, int, int]) -> dict:
    arr = np.asarray(img.convert("RGB"))
    bbox = content_bounding_box(arr, bg)
    position = classify_position(arr, bg)
    coverage = content_coverage(arr, bg)
    return {
        "content_bbox_pct": bbox,
        "content_position": position,
        "content_coverage_pct": coverage,
    }


# ---------------------------------------------------------------------------
# Brightness / contrast
# ---------------------------------------------------------------------------

def analyze_brightness(img: Image.Image) -> dict:
    gray = np.asarray(img.convert("L"), dtype=np.float32)
    return {
        "mean": int(round(np.mean(gray))),
        "std": int(round(np.std(gray))),
    }


def brightness_label(mean: int) -> str:
    if mean < 50:
        return "dark"
    elif mean <= 150:
        return "mid"
    else:
        return "bright"


# ---------------------------------------------------------------------------
# Motion analysis
# ---------------------------------------------------------------------------

def analyze_motion(
    frame_before: Image.Image,
    frame_after: Image.Image,
    bg_before: tuple[int, int, int],
    bg_after: tuple[int, int, int],
    frame_diff_pct: float,
) -> dict:
    """Classify transition motion between two frames."""
    arr_a = np.asarray(frame_before.convert("RGB"))
    arr_b = np.asarray(frame_after.convert("RGB"))

    bbox_a = content_bounding_box(arr_a, bg_before)
    bbox_b = content_bounding_box(arr_b, bg_after)

    # center of content
    cx_a = (bbox_a["left"] + bbox_a["right"]) / 2
    cy_a = (bbox_a["top"] + bbox_a["bottom"]) / 2
    cx_b = (bbox_b["left"] + bbox_b["right"]) / 2
    cy_b = (bbox_b["top"] + bbox_b["bottom"]) / 2

    translate_x = round(cx_b - cx_a, 1)
    translate_y = round(cy_b - cy_a, 1)

    # scale: ratio of bounding box areas
    w_a = max(bbox_a["right"] - bbox_a["left"], 0.1)
    h_a = max(bbox_a["bottom"] - bbox_a["top"], 0.1)
    w_b = max(bbox_b["right"] - bbox_b["left"], 0.1)
    h_b = max(bbox_b["bottom"] - bbox_b["top"], 0.1)
    scale_change = round((w_b * h_b) / (w_a * h_a), 2)

    # classify
    if scale_change > 1.1:
        direction = "zoom-in"
    elif scale_change < 0.9:
        direction = "zoom-out"
    elif abs(translate_x) > 10 and abs(scale_change - 1.0) < 0.1:
        direction = "slide-right" if translate_x > 0 else "slide-left"
    elif frame_diff_pct > 10:
        direction = "crossfade"
    else:
        direction = "static"

    return {
        "direction": direction,
        "translate_x_pct": translate_x,
        "translate_y_pct": translate_y,
        "scale_change": scale_change,
    }


# ---------------------------------------------------------------------------
# Human-readable output
# ---------------------------------------------------------------------------

def print_report(report: dict) -> None:
    meta = report["metadata"]
    scenes = report["scenes"]
    transitions = report["transitions"]
    summary = report["summary"]

    bar = "=" * 45
    print(f"\n{bar}")
    print(f"  Visual Analysis: {Path(report['file']).name}")
    print(f"{bar}\n")

    print(f"Resolution:  {meta['width']}x{meta['height']} @ {meta['fps']}fps")
    print(f"Duration:    {meta['duration_s']}s")
    print(f"Codec:       {meta['codec']}")
    print()

    print(f"Scenes Detected: {len(scenes)}")
    for sc in scenes:
        b_label = brightness_label(sc["brightness"]["mean"])
        accent_str = sc["colors"]["accent"] or "none"
        # find accent pct from dominant list
        accent_pct = ""
        if sc["colors"]["accent"]:
            for d in sc["colors"]["dominant"]:
                if d["hex"] == sc["colors"]["accent"]:
                    accent_pct = f" ({d['pct']}%)"
                    break
        print(f"  Scene {sc['index'] + 1}: {sc['start_s']}-{sc['end_s']}s ({sc['duration_s']}s)")
        print(f"    Background: {sc['colors']['background']}")
        print(f"    Accent: {accent_str}{accent_pct}")
        print(f"    Layout: {sc['layout']['content_position']} ({sc['layout']['content_coverage_pct']}% coverage)")
        print(f"    Brightness: {sc['brightness']['mean']} ({b_label})")
        print()

    if transitions:
        print("Transitions:")
        for t in transitions:
            m = t["motion"]
            detail_parts = []
            if "zoom" in m["direction"]:
                detail_parts.append(f"scale {m['scale_change']}x")
            if abs(m["translate_x_pct"]) > 0.5:
                sign = "+" if m["translate_x_pct"] > 0 else ""
                detail_parts.append(f"{sign}{m['translate_x_pct']}% {'right' if m['translate_x_pct'] > 0 else 'left'}")
            if abs(m["translate_y_pct"]) > 0.5:
                sign = "+" if m["translate_y_pct"] > 0 else ""
                detail_parts.append(f"{sign}{m['translate_y_pct']}% {'down' if m['translate_y_pct'] > 0 else 'up'}")
            if m["direction"] == "crossfade":
                detail_parts.append(f"{t['frame_diff_pct']}% frame diff")

            detail = f" ({', '.join(detail_parts)})" if detail_parts else ""
            print(f"  {t['from_scene']}->{t['to_scene']} at {t['timestamp_s']}s: {m['direction']}{detail}")
        print()

    # color summary
    backgrounds = [sc["colors"]["background"] for sc in scenes]
    bg_counter = Counter(backgrounds)
    primary_bg = bg_counter.most_common(1)[0][0]
    accents = list({sc["colors"]["accent"] for sc in scenes if sc["colors"]["accent"]})

    bg_consistency = "consistent across all scenes" if len(bg_counter) == 1 else f"varies ({len(bg_counter)} unique)"
    print("Color Summary:")
    print(f"  Background: {primary_bg} ({bg_consistency})")
    if accents:
        print(f"  Accents: {', '.join(accents)}")
    print()


# ---------------------------------------------------------------------------
# Main pipeline
# ---------------------------------------------------------------------------

def get_frame_at_index(frames: list[Path], idx: int) -> Image.Image:
    """Load frame, clamping index to valid range."""
    idx = max(0, min(idx, len(frames) - 1))
    return Image.open(frames[idx]).convert("RGB")


def scene_midpoint_frame_index(scene: dict, extraction_fps: int) -> int:
    """Frame index corresponding to the midpoint of a scene."""
    mid_s = (scene["start_s"] + scene["end_s"]) / 2.0
    return int(round(mid_s * extraction_fps))


def run_analysis(
    video_path: str,
    scene_threshold: float = 15.0,
    extract_frames_dir: str | None = None,
) -> dict:
    video_path = str(Path(video_path).resolve())
    extraction_fps = 2

    # 1. Metadata
    meta = get_metadata(video_path)

    # 2. Extract frames
    tmpdir = tempfile.mkdtemp(prefix="vidanalysis_")
    try:
        frames = extract_frames(video_path, tmpdir, fps=extraction_fps)
        if not frames:
            sys.exit("Error: ffmpeg extracted 0 frames.")

        # 3. Scene detection
        boundaries, diffs = detect_scenes(frames, extraction_fps, scene_threshold)
        scenes = build_scene_list(boundaries, meta["duration_s"])

        # Build diff lookup: timestamp -> diff_pct
        diff_by_ts = {d["ts"]: d["diff_pct"] for d in diffs}

        # 4. Per-scene analysis
        scene_results = []
        scene_bg_colors = []  # (bg_tuple, scene_index)
        scene_accents = []

        for sc in scenes:
            mid_idx = scene_midpoint_frame_index(sc, extraction_fps)
            img = get_frame_at_index(frames, mid_idx)

            colors = analyze_colors(img)
            bg_tuple = sample_background(img)
            layout = analyze_layout(img, bg_tuple)
            brightness = analyze_brightness(img)

            scene_bg_colors.append(bg_tuple)
            if colors["accent"]:
                scene_accents.append(colors["accent"])

            scene_results.append({
                **sc,
                "colors": colors,
                "layout": layout,
                "brightness": brightness,
            })

        # 5. Transition / motion analysis
        transitions = []
        for i in range(len(scenes) - 1):
            sc_a = scenes[i]
            sc_b = scenes[i + 1]
            ts = sc_b["start_s"]
            frame_diff = diff_by_ts.get(ts, 0.0)

            # last frame of scene A, first frame of scene B
            last_idx_a = max(0, int(round(sc_a["end_s"] * extraction_fps)) - 1)
            first_idx_b = int(round(sc_b["start_s"] * extraction_fps))
            img_a = get_frame_at_index(frames, last_idx_a)
            img_b = get_frame_at_index(frames, first_idx_b)

            motion = analyze_motion(
                img_a, img_b,
                scene_bg_colors[i], scene_bg_colors[i + 1],
                frame_diff,
            )

            transitions.append({
                "from_scene": i,
                "to_scene": i + 1,
                "timestamp_s": ts,
                "frame_diff_pct": frame_diff,
                "motion": motion,
            })

        # 6. Optionally save keyframes
        if extract_frames_dir:
            out_dir = Path(extract_frames_dir)
            out_dir.mkdir(parents=True, exist_ok=True)
            for sc in scenes:
                mid_idx = scene_midpoint_frame_index(sc, extraction_fps)
                src = frames[max(0, min(mid_idx, len(frames) - 1))]
                dst = out_dir / f"scene_{sc['index']:02d}_{sc['start_s']:.1f}s.png"
                shutil.copy2(src, dst)

        # 7. Summary
        all_bgs = [sc["colors"]["background"] for sc in scene_results]
        primary_bg = Counter(all_bgs).most_common(1)[0][0]
        unique_accents = list(dict.fromkeys(
            sc["colors"]["accent"] for sc in scene_results if sc["colors"]["accent"]
        ))
        motion_types = list(dict.fromkeys(
            t["motion"]["direction"] for t in transitions
        ))
        avg_dur = round(meta["duration_s"] / max(len(scenes), 1), 1)
        overall_brightness = int(round(
            np.mean([sc["brightness"]["mean"] for sc in scene_results])
        ))

        summary = {
            "scene_count": len(scenes),
            "avg_scene_duration_s": avg_dur,
            "overall_brightness": overall_brightness,
            "primary_background": primary_bg,
            "accent_colors": unique_accents,
            "motion_types": motion_types,
        }

        report = {
            "file": video_path,
            "metadata": meta,
            "scenes": scene_results,
            "transitions": transitions,
            "summary": summary,
        }

        return report

    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(
        description="Comprehensive visual analysis of a video file.",
    )
    parser.add_argument("video", help="Path to the video file")
    parser.add_argument(
        "-o", "--output",
        help="JSON output path (default: {input_stem}_visual_analysis.json)",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        help="Suppress human-readable output, print JSON only",
    )
    parser.add_argument(
        "--extract-frames",
        metavar="DIR",
        help="Directory to save extracted keyframes (one per scene midpoint)",
    )
    parser.add_argument(
        "--scene-threshold",
        type=float,
        default=15.0,
        help="Frame diff threshold for scene detection (default: 15.0%%)",
    )
    args = parser.parse_args()

    video = Path(args.video)
    if not video.is_file():
        sys.exit(f"Error: file not found: {video}")

    report = run_analysis(
        str(video),
        scene_threshold=args.scene_threshold,
        extract_frames_dir=args.extract_frames,
    )

    # Determine output path
    if args.output:
        out_path = Path(args.output)
    else:
        out_path = video.with_name(f"{video.stem}_visual_analysis.json")

    # Write JSON
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w") as f:
        json.dump(report, f, indent=2)

    # Print output
    if args.json_only:
        print(json.dumps(report, indent=2))
    else:
        print_report(report)
        print(f"Report saved to: {out_path}")


if __name__ == "__main__":
    main()
