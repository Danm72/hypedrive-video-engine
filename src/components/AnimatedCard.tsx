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
  bgColor = '#DADBD4',
  textColor,
  icon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  // Smart text color: detect light backgrounds and use dark text
  const resolvedTextColor = (() => {
    if (textColor) return textColor;
    if (bgColor.startsWith('#') && bgColor.length >= 7) {
      const r = parseInt(bgColor.slice(1, 3), 16);
      const g = parseInt(bgColor.slice(3, 5), 16);
      const b = parseInt(bgColor.slice(5, 7), 16);
      const avg = (r + g + b) / 3;
      return avg > 128 ? '#12120E' : '#ffffff';
    }
    return '#ffffff';
  })();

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
  const rotation = interpolate(enter, [0, 1], [-3, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        transform: `scale(${scale}) translateY(${translateY}px) rotate(${rotation}deg)`,
        opacity: enter,
        backgroundColor: bgColor,
        borderRadius: 24,
        padding: 80,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 16,
        width: 1632,
        minHeight: 756,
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
          fontFamily: 'Georgia, "Times New Roman", serif',
          color: resolvedTextColor,
          margin: 0,
          lineHeight: 1.2,
        }}
      >
        {headline}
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
          {description}
        </p>
      )}
    </div>
  );
};
