import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {SPRING_PRESETS} from '../lib/springs';
import {useViewportScale} from '../lib/useViewportScale';
import {
  parseHighlightedText,
  renderHighlightedText,
} from '../lib/highlightText';
import {getColorBrightness} from '../lib/colors';
import {DEFAULT_THEME} from '../theme/system';

type Props = {
  headline: string;
  category?: string;
  description?: string;
  bgColor?: string | [string, string];
  textColor?: string;
  accentColor?: string;
  fontFamily?: string;
  serifFontFamily?: string;
  icon?: string;
  delay?: number;
};

export const AnimatedCard: React.FC<Props> = ({
  headline,
  category,
  description,
  bgColor = '#FEFDF9',
  textColor,
  accentColor = '#D57456',
  fontFamily = DEFAULT_THEME.fontFamily,
  serifFontFamily = DEFAULT_THEME.serifFontFamily,
  icon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const viewportScale = useViewportScale();

  const headlineSegments = React.useMemo(() => parseHighlightedText(headline), [headline]);
  const descriptionSegments = React.useMemo(() => parseHighlightedText(description || ''), [description]);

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

  const enter = spring({
    frame,
    fps,
    delay,
    config: SPRING_PRESETS.cardEnter,
  });
  const exit = spring({
    frame,
    fps,
    config: SPRING_PRESETS.softExit,
    durationInFrames: 16,
    delay: Math.max(0, durationInFrames - 16),
  });

  const scale = interpolate(enter, [0, 1], [0.985, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(enter, [0, 1], [16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(enter - exit, [0, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        transform: `scale(${scale}) translateY(${translateY}px)`,
        opacity,
        background: Array.isArray(bgColor)
          ? `linear-gradient(to bottom, ${bgColor[0]}, ${bgColor[1]})`
          : bgColor,
        borderRadius: 30 * viewportScale,
        padding: `${72 * viewportScale}px ${74 * viewportScale}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'flex-start',
        gap: 22 * viewportScale,
        width: '84%',
        maxWidth: 1580,
        minHeight: '68%',
        boxSizing: 'border-box',
        boxShadow: '0 25px 80px rgba(0,0,0,0.4)',
      }}
    >
      {category && (
        <div
          style={{
            fontSize: 18 * viewportScale,
            fontWeight: 700,
            fontFamily,
            textTransform: 'uppercase',
            letterSpacing: 2.8,
            color: resolvedTextColor,
            opacity: 0.72,
          }}
        >
          {icon && <span style={{marginRight: 8}}>{icon}</span>}
          {category}
        </div>
      )}
      <h2
        style={{
          fontSize: 88 * viewportScale,
          fontWeight: 600,
          fontFamily: serifFontFamily,
          color: resolvedTextColor,
          margin: 0,
          lineHeight: 1.03,
          maxWidth: '78%',
        }}
      >
        {renderHighlightedText(headlineSegments, accentColor)}
      </h2>
      {description && (
        <p
          style={{
            fontFamily,
            fontSize: 34 * viewportScale,
            fontWeight: 500,
            color: resolvedTextColor,
            opacity: 0.94,
            margin: 0,
            lineHeight: 1.2,
            maxWidth: '76%',
          }}
        >
          {renderHighlightedText(descriptionSegments, accentColor)}
        </p>
      )}
    </div>
  );
};
