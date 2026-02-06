import React from 'react';
import {staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

type Props = {
  spriteSheet?: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
  framesPerSecond?: number;
  scale?: number;
};

function resolveSpritePath(spriteSheet: string): string {
  if (spriteSheet.startsWith('/') || spriteSheet.startsWith('http')) {
    return spriteSheet;
  }

  return staticFile(spriteSheet);
}

export const PixelMascot: React.FC<Props> = ({
  spriteSheet = 'sprites/claude-mascot.png',
  frameWidth = 32,
  frameHeight = 32,
  frameCount = 4,
  framesPerSecond = 7,
  scale = 2,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const animationFrame = Math.floor((frame / fps) * framesPerSecond) % frameCount;
  const spriteSrc = resolveSpritePath(spriteSheet);

  return (
    <div
      style={{
        width: frameWidth * scale,
        height: frameHeight * scale,
        backgroundImage: `url(${spriteSrc})`,
        backgroundRepeat: 'no-repeat',
        backgroundPositionX: `${-animationFrame * frameWidth * scale}px`,
        backgroundPositionY: '0px',
        backgroundSize: `${frameWidth * frameCount * scale}px ${frameHeight * scale}px`,
        imageRendering: 'pixelated',
      }}
    />
  );
};
