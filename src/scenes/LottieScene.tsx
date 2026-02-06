import React, {useCallback, useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {Lottie, type LottieAnimationData} from '@remotion/lottie';
import type {SceneProps} from './index';

function resolveSrc(src: string): string {
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('/')) {
    return src;
  }
  return staticFile(src);
}

export const LottieScene: React.FC<SceneProps> = ({data}) => {
  const src = (data.src as string) || '';
  const loop = (data.loop as boolean) ?? false;
  const speed = (data.speed as number) ?? 1;
  const style = (data.style as React.CSSProperties) ?? {};

  const [animationData, setAnimationData] = useState<LottieAnimationData | null>(null);
  const [handle] = useState(() => delayRender('Loading Lottie animation'));

  const fetchAnimation = useCallback(async () => {
    try {
      const resolvedSrc = resolveSrc(src);
      const response = await fetch(resolvedSrc);
      if (!response.ok) {
        throw new Error(`Failed to fetch Lottie animation: ${response.status} ${response.statusText}`);
      }
      const json = await response.json();
      setAnimationData(json as LottieAnimationData);
      continueRender(handle);
    } catch (err) {
      cancelRender(err instanceof Error ? err : new Error(String(err)));
    }
  }, [src, handle]);

  useEffect(() => {
    fetchAnimation();
  }, [fetchAnimation]);

  if (!animationData) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Lottie
        animationData={animationData}
        loop={loop}
        playbackRate={speed}
        style={style}
      />
    </AbsoluteFill>
  );
};
