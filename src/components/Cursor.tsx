import React from 'react';
import {useCurrentFrame, interpolate} from 'remotion';

type Props = {
  color?: string;
  blinkFrames?: number;
};

export const Cursor: React.FC<Props> = ({
  color = '#ffffff',
  blinkFrames = 16,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame % blinkFrames,
    [0, blinkFrames / 2, blinkFrames],
    [1, 0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
  );

  return <span style={{color, opacity}}>{'\u258C'}</span>;
};
