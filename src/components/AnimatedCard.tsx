import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {fitText} from '@remotion/layout-utils';
import {SPRING_PRESETS} from '../lib/springs';
import {makeTransform, scale as scaleT, translateY as translateYT} from '@remotion/animation-utils';
import {useViewportScale} from '../lib/useViewportScale';
import {getTextContainerWidth} from '../lib/useContainerWidth';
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
  stats?: Array<{value: string; label: string}>;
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
  stats,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width: videoWidth} = useVideoConfig();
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

  const cardContainerWidth = getTextContainerWidth({videoWidth, scene: 'animated-card'});
  const headlineFontSize = Math.min(88, Math.max(24, fitText({text: headline, withinWidth: cardContainerWidth, fontFamily: serifFontFamily, fontWeight: 600}).fontSize)) * viewportScale;

  return (
    <div
      className="flex flex-col justify-center items-start w-[84%] max-w-[1580px] min-h-[68%] box-border"
      style={{
        transform: makeTransform([scaleT(scale), translateYT(translateY)]),
        opacity,
        background: Array.isArray(bgColor)
          ? `linear-gradient(to bottom, ${bgColor[0]}, ${bgColor[1]})`
          : bgColor,
        borderRadius: 30 * viewportScale,
        padding: `${72 * viewportScale}px ${74 * viewportScale}px`,
        gap: 22 * viewportScale,
        boxShadow: '0 25px 80px rgba(0,0,0,0.4)',
      }}
    >
      {category && (
        <div
          className="font-bold uppercase"
          style={{
            fontSize: 18 * viewportScale,
            fontFamily,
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
        className="font-semibold m-0 max-w-[78%]"
        style={{
          fontSize: headlineFontSize,
          fontFamily: serifFontFamily,
          color: resolvedTextColor,
          lineHeight: 1.03,
        }}
      >
        {renderHighlightedText(headlineSegments, accentColor)}
      </h2>
      {description && (
        <p
          className="font-medium m-0 max-w-[76%]"
          style={{
            fontFamily,
            fontSize: 34 * viewportScale,
            color: resolvedTextColor,
            opacity: 0.94,
            lineHeight: 1.2,
          }}
        >
          {renderHighlightedText(descriptionSegments, accentColor)}
        </p>
      )}
      {stats && stats.length > 0 && (
        <div
          className="flex mt-4"
          style={{
            gap: 48 * viewportScale,
            paddingTop: 16 * viewportScale,
          }}
        >
          {stats.map((stat, i) => (
            <div key={i} className="flex flex-col">
              <span
                style={{
                  fontFamily: serifFontFamily,
                  fontSize: 56 * viewportScale,
                  fontWeight: 600,
                  color: resolvedTextColor,
                  lineHeight: 1.1,
                }}
              >
                {stat.value}
              </span>
              <span
                className="font-semibold uppercase"
                style={{
                  fontFamily,
                  fontSize: 16 * viewportScale,
                  color: resolvedTextColor,
                  opacity: 0.6,
                  letterSpacing: 2,
                  marginTop: 4 * viewportScale,
                }}
              >
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
