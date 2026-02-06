import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {
  parseHighlightedText,
  toPlainText,
  clipSegments,
  renderHighlightedText,
} from '../lib/highlightText';

type Props = {
  text: string;
  fontSize?: number;
  color?: string;
  accentColor?: string;
  fontFamily?: string;
  charFrames?: number;
  showCursor?: boolean;
  pauseAfter?: string;
  pauseSeconds?: number;
};

export const TypewriterText: React.FC<Props> = ({
  text,
  fontSize = 48,
  color = '#ffffff',
  accentColor = '#D57456',
  fontFamily = 'monospace',
  charFrames = 2,
  showCursor = true,
  pauseAfter = '',
  pauseSeconds = 0.5,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pauseFrames = Math.round(fps * pauseSeconds);
  const parsedSegments = parseHighlightedText(text);
  const plainText = toPlainText(parsedSegments);

  let typedChars: number;
  const pauseIndex = pauseAfter ? plainText.indexOf(pauseAfter) : -1;

  if (pauseIndex >= 0) {
    const preLen = pauseIndex + pauseAfter.length;
    const prePhaseEnd = preLen * charFrames;
    const pauseEnd = prePhaseEnd + pauseFrames;

    if (frame < prePhaseEnd) {
      typedChars = Math.floor(frame / charFrames);
    } else if (frame < pauseEnd) {
      typedChars = preLen;
    } else {
      const postFrame = frame - pauseEnd;
      typedChars = Math.min(plainText.length, preLen + Math.floor(postFrame / charFrames));
    }
  } else {
    typedChars = Math.min(plainText.length, Math.floor(frame / charFrames));
  }
  const displaySegments = clipSegments(parsedSegments, typedChars);

  // Blinking cursor
  const cursorOpacity = interpolate(
    frame % 16,
    [0, 8, 16],
    [1, 0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  return (
    <div style={{fontSize, fontWeight: 700, fontFamily, color, whiteSpace: 'pre-wrap'}}>
      <span>{renderHighlightedText(displaySegments, accentColor)}</span>
      {showCursor && (
        <span style={{opacity: cursorOpacity}}>{'\u258C'}</span>
      )}
    </div>
  );
};
