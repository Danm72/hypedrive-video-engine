import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {fitText} from '@remotion/layout-utils';
import {SPRING_PRESETS} from '../lib/springs';
import {makeTransform, scale as scaleT, translateY as translateYT} from '@remotion/animation-utils';
import type {SceneProps} from './index';
import {getTextContainerWidth} from '../lib/useContainerWidth';
import {
  parseHighlightedText,
  renderHighlightedText,
} from '../lib/highlightText';

export const TitleCardScene: React.FC<SceneProps> = ({data, theme}) => {
  const frame = useCurrentFrame();
  const {fps, width: videoWidth} = useVideoConfig();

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

  const containerWidth = getTextContainerWidth({videoWidth, scene: 'title-card'});
  const titleFontSize = Math.min(82, Math.max(24, fitText({text: title, withinWidth: containerWidth, fontFamily: theme.fontFamily, fontWeight: 600}).fontSize));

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
            fontSize: titleFontSize,
            fontWeight: 600,
            color: theme.textColor,
            fontFamily: theme.fontFamily,
            margin: 0,
            lineHeight: 1.08,
            transform: makeTransform([scaleT(titleScale), translateYT(titleY)]),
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
              transform: makeTransform([translateYT(subtitleY)]),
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
