import React from 'react';

export type HighlightSegment = {
  text: string;
  highlighted: boolean;
};

const HIGHLIGHT_PATTERN = /\*\*(.*?)\*\*/g;

export function parseHighlightedText(input: string): HighlightSegment[] {
  if (!input) {
    return [];
  }

  HIGHLIGHT_PATTERN.lastIndex = 0;
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;
  let match = HIGHLIGHT_PATTERN.exec(input);

  while (match) {
    const fullMatch = match[0];
    const inner = match[1] ?? '';
    const index = match.index;

    if (index > lastIndex) {
      segments.push({text: input.slice(lastIndex, index), highlighted: false});
    }

    if (inner.length > 0) {
      segments.push({text: inner, highlighted: true});
    }

    lastIndex = index + fullMatch.length;
    match = HIGHLIGHT_PATTERN.exec(input);
  }

  if (lastIndex < input.length) {
    segments.push({text: input.slice(lastIndex), highlighted: false});
  }

  return segments;
}

export function toPlainText(segments: HighlightSegment[]): string {
  return segments.map((segment) => segment.text).join('');
}

export function clipSegments(
  segments: HighlightSegment[],
  visibleChars: number,
): HighlightSegment[] {
  if (visibleChars <= 0) {
    return [];
  }

  let remaining = visibleChars;
  const clipped: HighlightSegment[] = [];

  for (const segment of segments) {
    if (remaining <= 0) {
      break;
    }

    if (segment.text.length <= remaining) {
      clipped.push(segment);
      remaining -= segment.text.length;
      continue;
    }

    clipped.push({
      text: segment.text.slice(0, remaining),
      highlighted: segment.highlighted,
    });
    remaining = 0;
  }

  return clipped;
}

export function renderHighlightedText(
  segments: HighlightSegment[],
  accentColor: string,
): React.ReactNode[] {
  return segments.map((segment, i) => (
    <span key={i} style={segment.highlighted ? {color: accentColor} : undefined}>
      {segment.text}
    </span>
  ));
}
