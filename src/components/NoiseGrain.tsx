import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';

type Props = {
  intensity?: number;
};

export const NoiseGrain: React.FC<Props> = ({intensity = 0.04}) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        opacity: intensity,
        mixBlendMode: 'overlay',
      }}
    >
      <svg width="100%" height="100%">
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves={3}
            seed={frame}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};
