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
  const width = (data.width as string | number) || undefined;
  const maxWidth = (data.maxWidth as string | number) || undefined;
  const height = (data.height as string | number) || '82%';
  const mascot = data.mascot === true;
  const mascotScale = (data.mascotScale as number) || 2.6;
  const mascotSpriteSheet = (data.mascotSpriteSheet as string) || 'sprites/claude-mascot.png';
  const welcomeMessage = (data.welcomeMessage as string) || undefined;
  const showInputArea = data.showInputArea === true;
  const inputValue = (data.inputValue as string) || '';
  const inputPlaceholder = (data.inputPlaceholder as string) || 'Type a command...';
  const animateIn = data.animateIn !== false;
  const inputTypewriter = data.inputTypewriter === true;
  const inputTypewriterDelayMs = typeof data.inputTypewriterDelayMs === 'number' ? data.inputTypewriterDelayMs : undefined;

  return (
    <AbsoluteFill
      className="justify-center items-center"
      style={{backgroundColor: bgColor}}
    >
      <Terminal
        commands={commands}
        prompt={prompt}
        fontFamily={theme.fontFamily}
        monoFontFamily={theme.monoFontFamily}
        accentColor={theme.accentColor}
        textColor={theme.textColor}
        windowTitle={windowTitle}
        width={width}
        maxWidth={maxWidth}
        height={height}
        mascot={mascot}
        mascotScale={mascotScale}
        mascotSpriteSheet={mascotSpriteSheet}
        welcomeMessage={welcomeMessage}
        showInputArea={showInputArea}
        inputValue={inputValue}
        inputPlaceholder={inputPlaceholder}
        animateIn={animateIn}
        inputTypewriter={inputTypewriter}
        inputTypewriterDelayMs={inputTypewriterDelayMs}
      />
    </AbsoluteFill>
  );
};
