import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import type {SceneProps} from './index';

export const TitleCardScene: React.FC<SceneProps> = ({data, theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const title = (data.title as string) || '';
  const subtitle = (data.subtitle as string) || '';
  const bgColor = (data.bgColor as string) || theme.bgColor;

  const titleSpring = spring({frame, fps, config: {damping: 200}});
  const subtitleSpring = spring({frame, fps, delay: 10, config: {damping: 200}});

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
            fontSize: 72,
            fontWeight: 800,
            color: theme.textColor,
            fontFamily: theme.fontFamily,
            margin: 0,
            transform: `scale(${titleScale}) translateY(${titleY}px)`,
            opacity: titleSpring,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            style={{
              fontSize: 28,
              color: theme.primaryColor,
              fontFamily: theme.fontFamily,
              marginTop: 16,
              transform: `translateY(${subtitleY}px)`,
              opacity: subtitleSpring,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </AbsoluteFill>
  );
};
