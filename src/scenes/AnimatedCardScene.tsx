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
  const icon = data.icon as string | undefined;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <AnimatedCard
        headline={headline}
        category={category}
        description={description}
        bgColor={bgColor}
        textColor={textColor}
        accentColor={theme.accentColor}
        serifFontFamily={theme.serifFontFamily}
        icon={icon}
      />
    </AbsoluteFill>
  );
};
