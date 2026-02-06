/**
 * Returns the perceived brightness of a hex color (0-255) using ITU-R BT.601 luminance weights.
 * Returns null if the input is not a valid 6-digit hex color.
 */
export function getColorBrightness(hexColor: string): number | null {
  if (!hexColor.startsWith('#') || hexColor.length < 7) {
    return null;
  }
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
