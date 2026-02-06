import React from 'react';
import {AbsoluteFill, staticFile, useVideoConfig} from 'remotion';
import {Gif} from '@remotion/gif';
import type {SceneProps} from './index';

function resolveSrc(src: string): string {
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
    return src;
  }
  return staticFile(src);
}

export const GifScene: React.FC<SceneProps> = ({data}) => {
  const src = (data.src as string) || '';
  const fit = (data.fit as 'contain' | 'cover' | 'fill') ?? 'contain';
  const playbackRate = (data.playbackRate as number) ?? 1;
  const {width, height} = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Gif
        src={resolveSrc(src)}
        width={width}
        height={height}
        fit={fit}
        playbackRate={playbackRate}
      />
    </AbsoluteFill>
  );
};
