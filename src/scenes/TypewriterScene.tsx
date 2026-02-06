import React from 'react';
import {AbsoluteFill} from 'remotion';
import {TypewriterText} from '../components/TypewriterText';
import type {SceneProps} from './index';

export const TypewriterScene: React.FC<SceneProps> = ({data, theme}) => {
  const text = (data.text as string) || '';
  const fontSize = (data.fontSize as number) || 48;
  const color = (data.color as string) || theme.textColor;
  const charFrames = (data.charFrames as number) || 2;
  const showCursor = data.showCursor !== false;
  const pauseAfter = (data.pauseAfter as string) || '';
  const transparent = data.transparent === true;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: transparent ? 'transparent' : theme.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
        padding: transparent ? 0 : 80,
      }}
    >
      <TypewriterText
        text={text}
        fontSize={fontSize}
        color={color}
        accentColor={theme.accentColor}
        fontFamily={theme.monoFontFamily}
        charFrames={charFrames}
        showCursor={showCursor}
        pauseAfter={pauseAfter}
      />
    </AbsoluteFill>
  );
};
