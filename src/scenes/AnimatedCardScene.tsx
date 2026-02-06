import React from 'react';
import {AbsoluteFill} from 'remotion';
import {AnimatedCard} from '../components/AnimatedCard';
import type {SceneProps} from './index';

export const AnimatedCardScene: React.FC<SceneProps> = ({data, theme}) => {
  const headline = (data.headline as string) || '';
  const category = data.category as string | undefined;
  const description = data.description as string | undefined;
  const bgColor = (data.bgColor as string | [string, string]) || undefined;
  const textColor = (data.textColor as string) || undefined;
  const accentColor = (data.accentColor as string) || theme.accentColor;
  const fontFamily = (data.fontFamily as string) || theme.fontFamily;
  const serifFontFamily = (data.serifFontFamily as string) || theme.serifFontFamily;
  const icon = data.icon as string | undefined;
  const stats = (data.stats as Array<{value: string; label: string}>) || undefined;

  return (
    <AbsoluteFill
      className="justify-center items-center"
      style={{backgroundColor: theme.bgColor}}
    >
      <AnimatedCard
        headline={headline}
        category={category}
        description={description}
        bgColor={bgColor}
        textColor={textColor}
        accentColor={accentColor}
        fontFamily={fontFamily}
        serifFontFamily={serifFontFamily}
        icon={icon}
        stats={stats}
      />
    </AbsoluteFill>
  );
};
