import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SCENE_REGISTRY} from './index';
import type {SceneProps} from './index';
import type {Theme} from '../types/manifest';

export const SplitLayoutScene: React.FC<SceneProps> = ({data, theme, durationMs}) => {
  const leftData = (data.left as {type: string; data: Record<string, unknown>}) || null;
  const rightData = (data.right as {type: string; data: Record<string, unknown>}) || null;
  const ratio = (data.ratio as number) || 0.5;
  const gap = (data.gap as number) || 24;

  const LeftComponent = leftData ? SCENE_REGISTRY[leftData.type] : null;
  const RightComponent = rightData ? SCENE_REGISTRY[rightData.type] : null;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bgColor,
        display: 'flex',
        flexDirection: 'row',
        gap,
        padding: 40,
      }}
    >
      <div style={{flex: ratio, position: 'relative', overflow: 'hidden'}}>
        {LeftComponent && leftData && (
          <LeftComponent data={leftData.data} theme={theme} durationMs={durationMs} />
        )}
      </div>
      <div style={{flex: 1 - ratio, position: 'relative', overflow: 'hidden'}}>
        {RightComponent && rightData && (
          <RightComponent data={rightData.data} theme={theme} durationMs={durationMs} />
        )}
      </div>
    </AbsoluteFill>
  );
};
