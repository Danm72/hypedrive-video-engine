import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {
  parseHighlightedText,
  renderHighlightedText,
} from '../lib/highlightText';

type Props = {
  headline: string;
  category?: string;
  description?: string;
  bgColor?: string | [string, string];
  textColor?: string;
  accentColor?: string;
  serifFontFamily?: string;
  icon?: string;
  delay?: number;
};

export const AnimatedCard: React.FC<Props> = ({
  headline,
  category,
  description,
  bgColor = '#DADBD4',
  textColor,
  accentColor = '#D57456',
  serifFontFamily = 'Playfair Display, Georgia, serif',
  icon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const headlineSegments = parseHighlightedText(headline);
  const descriptionSegments = parseHighlightedText(description || '');

  const getColorBrightness = (hexColor: string): number | null => {
    if (!(hexColor.startsWith('#') && hexColor.length >= 7)) {
      return null;
    }

    const r = parseInt(hexColor.slice(1, 3), 16);
    const g = parseInt(hexColor.slice(3, 5), 16);
    const b = parseInt(hexColor.slice(5, 7), 16);
    return (r + g + b) / 3;
  };

  // Smart text color: detect light backgrounds and use dark text
  const resolvedTextColor = (() => {
    if (textColor) return textColor;

    if (Array.isArray(bgColor)) {
      const first = getColorBrightness(bgColor[0]);
      const second = getColorBrightness(bgColor[1]);
      if (first !== null && second !== null) {
        const darker = Math.min(first, second);
        return darker > 128 ? '#12120E' : '#ffffff';
      }
    }

    if (typeof bgColor === 'string') {
      const brightness = getColorBrightness(bgColor);
      if (brightness !== null) {
        return brightness > 128 ? '#12120E' : '#ffffff';
      }
    }

    return '#ffffff';
  })();

  const enter = spring({frame, fps, delay, config: {damping: 12, stiffness: 150, mass: 0.6}});
  const exit = spring({
    frame,
    fps,
    config: {damping: 15, stiffness: 120, mass: 0.8},
    durationInFrames: 20,
    delay: Math.max(0, durationInFrames - 20),
  });

  const scale = interpolate(enter - exit, [-1, 0, 1], [0, 0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(enter, [0, 1], [40, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rotation = interpolate(enter, [0, 1], [-3, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        transform: `scale(${scale}) translateY(${translateY}px) rotate(${rotation}deg)`,
        opacity: enter,
        background: Array.isArray(bgColor)
          ? `linear-gradient(to bottom, ${bgColor[0]}, ${bgColor[1]})`
          : bgColor,
        borderRadius: 24,
        padding: 'min(80px, 5%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 16,
        width: '100%',
        maxWidth: '100%',
        minHeight: '60%',
        boxSizing: 'border-box',
        boxShadow: '0 25px 80px rgba(0,0,0,0.4)',
      }}
    >
      {category && (
        <div
          style={{
            fontSize: 18,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 2,
            color: resolvedTextColor,
            opacity: 0.6,
          }}
        >
          {icon && <span style={{marginRight: 8}}>{icon}</span>}
          {category}
        </div>
      )}
      <h2
        style={{
          fontSize: 80,
          fontWeight: 800,
          fontFamily: serifFontFamily,
          color: resolvedTextColor,
          margin: 0,
          lineHeight: 1.2,
        }}
      >
        {renderHighlightedText(headlineSegments, accentColor)}
      </h2>
      {description && (
        <p
          style={{
            fontSize: 24,
            color: resolvedTextColor,
            opacity: 0.7,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {renderHighlightedText(descriptionSegments, accentColor)}
        </p>
      )}
    </div>
  );
};
