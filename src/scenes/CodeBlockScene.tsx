import React from 'react';
import {AbsoluteFill} from 'remotion';
import {CodeBlock} from '../components/CodeBlock';
import type {SceneProps} from './index';

export const CodeBlockScene: React.FC<SceneProps> = ({data, theme}) => {
  const code = (data.code as string) || '';
  const language = (data.language as string) || 'typescript';
  const highlightLines = (data.highlightLines as number[]) || [];
  const revealMode = (data.revealMode as 'instant' | 'typewriter' | 'line-by-line') || 'typewriter';
  const charFrames = (data.charFrames as number) || 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <CodeBlock
        code={code}
        language={language}
        highlightLines={highlightLines}
        revealMode={revealMode}
        charFrames={charFrames}
      />
    </AbsoluteFill>
  );
};
