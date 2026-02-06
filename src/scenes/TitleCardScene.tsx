import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {SPRING_PRESETS} from '../lib/springs';
import type {SceneProps} from './index';
import {
  parseHighlightedText,
  renderHighlightedText,
} from '../lib/highlightText';

export const TitleCardScene: React.FC<SceneProps> = ({data, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const title = (data.title as string) || '';
  const subtitle = (data.subtitle as string) || '';
  const bgColor = (data.bgColor as string) || theme.bgColor;
  const titleSegments = parseHighlightedText(title);
  const subtitleSegments = parseHighlightedText(subtitle);

  const titleSpring = spring({frame, fps, config: SPRING_PRESETS.gentleEnter});
  const subtitleSpring = spring({
    frame,
    fps,
    delay: 10,
    config: SPRING_PRESETS.gentleEnter,
  });

  const titleScale = interpolate(titleSpring, [0, 1], [0.8, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const titleY = interpolate(titleSpring, [0, 1], [30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subtitleY = interpolate(subtitleSpring, [0, 1], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div style={{textAlign: 'center'}}>
        <h1
          style={{
            fontSize: 82,
            fontWeight: 600,
            color: theme.textColor,
            fontFamily: theme.fontFamily,
            margin: 0,
            lineHeight: 1.08,
            transform: `scale(${titleScale}) translateY(${titleY}px)`,
            opacity: titleSpring,
          }}
        >
          {renderHighlightedText(titleSegments, theme.accentColor)}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: 28,
              color: theme.primaryColor,
              fontFamily: theme.fontFamily,
              fontWeight: 400,
              marginTop: 16,
              transform: `translateY(${subtitleY}px)`,
              opacity: subtitleSpring,
            }}
          >
            {renderHighlightedText(subtitleSegments, theme.accentColor)}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};
