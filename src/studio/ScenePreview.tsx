import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SCENE_REGISTRY} from '../scenes';
import type {Theme} from '../types/manifest';

type PreviewProps = {
  sceneType: string;
  data: Record<string, unknown>;
  theme: Theme;
  durationMs: number;
};

export const ScenePreview: React.FC<PreviewProps> = ({sceneType, data, theme, durationMs}) => {
  const Component = SCENE_REGISTRY[sceneType];
  if (!Component) {
    return (
      <AbsoluteFill
        style={{
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#0a0a0a',
          color: '#ff4444',
          fontFamily: 'monospace',
          fontSize: 24,
        }}
      >
        Unknown scene type: {sceneType}
      </AbsoluteFill>
    );
  }
  return <Component data={data} theme={theme} durationMs={durationMs} />;
};
