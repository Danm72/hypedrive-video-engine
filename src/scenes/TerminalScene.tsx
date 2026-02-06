import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Terminal} from '../components/Terminal';
import type {SceneProps} from './index';

type Command = {
  text: string;
  delayMs: number;
  isOutput?: boolean;
  color?: string;
};

export const TerminalScene: React.FC<SceneProps> = ({data, theme}) => {
  const commands = (data.commands as Command[]) || [];
  const prompt = (data.prompt as string) || '$ ';
  const bgColor = (data.bgColor as string) || theme.bgColor;
  const windowTitle = (data.windowTitle as string) || 'Terminal';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Terminal
        commands={commands}
        prompt={prompt}
        windowTitle={windowTitle}
      />
    </AbsoluteFill>
  );
};
