import React from 'react';
import {AbsoluteFill} from 'remotion';
import {PixelMascot} from '../components/PixelMascot';
import type {SceneProps} from './index';

export const SpriteScene: React.FC<SceneProps> = ({data, theme}) => {
  const spriteSheet = (data.spriteSheet as string) || 'sprites/claude-mascot.png';
  const frameWidth = (data.frameWidth as number) || 32;
  const frameHeight = (data.frameHeight as number) || 32;
  const frameCount = (data.frameCount as number) || 4;
  const framesPerSecond = (data.framesPerSecond as number) || 7;
  const scale = (data.scale as number) || 4;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <PixelMascot
        spriteSheet={spriteSheet}
        frameWidth={frameWidth}
        frameHeight={frameHeight}
        frameCount={frameCount}
        framesPerSecond={framesPerSecond}
        scale={scale}
      />
    </AbsoluteFill>
  );
};
