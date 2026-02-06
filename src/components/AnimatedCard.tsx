import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';

type Props = {
  headline: string;
  category?: string;
  description?: string;
  bgColor?: string;
  textColor?: string;
  icon?: string;
  delay?: number;
};

export const AnimatedCard: React.FC<Props> = ({
  headline,
  category,
  description,
  bgColor = 'rgba(30, 30, 50, 0.9)',
  textColor = '#ffffff',
  icon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const enter = spring({frame, fps, delay, config: {damping: 200}});
  const exit = spring({
    frame,
    fps,
    config: {damping: 200},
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

  return (
    <div
      style={{
        transform: `scale(${scale}) translateY(${translateY}px)`,
        opacity: enter,
        backgroundColor: bgColor,
        borderRadius: 16,
        padding: 48,
        border: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        maxWidth: 800,
      }}
    >
      {category && (
        <div
          style={{
            fontSize: 14,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 2,
            color: textColor,
            opacity: 0.6,
          }}
        >
          {icon && <span style={{marginRight: 8}}>{icon}</span>}
          {category}
        </div>
      )}
      <h2
        style={{
          fontSize: 42,
          fontWeight: 800,
          color: textColor,
          margin: 0,
          lineHeight: 1.2,
        }}
      >
        {headline}
      </h2>
      {description && (
        <p
          style={{
            fontSize: 20,
            color: textColor,
            opacity: 0.7,
            margin: 0,
            lineHeight: 1.5,
          }}
        >
          {description}
        </p>
      )}
    </div>
  );
};
