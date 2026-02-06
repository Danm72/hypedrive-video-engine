import {useVideoConfig} from 'remotion';

/** Reference resolution for viewport scaling. Components designed at this size scale 1:1. */
const REFERENCE_WIDTH = 1280;
const REFERENCE_HEIGHT = 720;

/**
 * Returns a scale factor based on the current viewport relative to the reference resolution.
 * Use this to scale pixel-based sizes (font sizes, padding, border radius, etc.) so they
 * render consistently across 720p, 1080p, and other output resolutions.
 */
export function useViewportScale(opts?: {min?: number; max?: number}): number {
  const {width, height} = useVideoConfig();
  const min = opts?.min ?? 0.8;
  const max = opts?.max ?? 1.35;
  return Math.max(min, Math.min(max, Math.min(width / REFERENCE_WIDTH, height / REFERENCE_HEIGHT)));
}
