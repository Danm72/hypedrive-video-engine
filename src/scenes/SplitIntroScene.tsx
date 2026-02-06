import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {renderHighlightedText, parseHighlightedText} from '../lib/highlightText';
import {SPRING_PRESETS} from '../lib/springs';
import {SCENE_REGISTRY, type SceneProps} from './index';

type PanelSpec = {
  type: string;
  data?: Record<string, unknown>;
};

export const SplitIntroScene: React.FC<SceneProps> = ({data, theme, durationMs}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const animateIn = data.animateIn !== false;
  const textSide = (data.textSide as 'left' | 'right') || 'left';
  const panelWidth = (data.panelWidth as number) || 0.55;
  const textAlign = (data.textAlign as 'left' | 'center' | 'right') || (textSide === 'left' ? 'left' : 'right');
  const title = (data.title as string) || '';
  const highlightLine = (data.highlightLine as string) || '';
  const subtitle = (data.subtitle as string) || '';
  const bgColor = (data.bgColor as string) || theme.bgColor;
  const panel = (data.panel as PanelSpec) || null;
  const gap = (data.gap as number) || 24;
  const panelPadding = (data.panelPadding as number) || 20;

  const PanelComponent = panel ? SCENE_REGISTRY[panel.type] : null;

  const introSpring = animateIn
    ? spring({
        frame,
        fps,
        config: SPRING_PRESETS.gentleEnter,
      })
    : 1;

  const textX = interpolate(introSpring, [0, 1], [textSide === 'left' ? -30 : 30, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const panelX = interpolate(introSpring, [0, 1], [textSide === 'left' ? 24 : -24, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const textNode = (
    <div
      style={{
        flex: 1 - panelWidth,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        textAlign,
        transform: `translateX(${textX}px)`,
        opacity: introSpring,
      }}
    >
      <h1
        style={{
          margin: 0,
          fontFamily: theme.fontFamily,
          fontWeight: 600,
          fontSize: 64,
          lineHeight: 1.08,
          color: theme.textColor,
          whiteSpace: 'pre-line',
        }}
      >
        {renderHighlightedText(parseHighlightedText(title), theme.accentColor)}
      </h1>
      {highlightLine && (
        <div
          style={{
            marginTop: 10,
            fontFamily: theme.fontFamily,
            fontWeight: 700,
            fontSize: 56,
            lineHeight: 1.05,
            color: theme.accentColor,
          }}
        >
          {renderHighlightedText(parseHighlightedText(highlightLine), theme.accentColor)}
        </div>
      )}
      {subtitle && (
        <div
          style={{
            marginTop: 14,
            fontFamily: theme.fontFamily,
            fontWeight: 400,
            fontSize: 40,
            color: theme.textColor,
            opacity: 0.88,
          }}
        >
          {renderHighlightedText(parseHighlightedText(subtitle), theme.accentColor)}
        </div>
      )}
    </div>
  );

  const panelNode = (
    <div
      style={{
        flex: panelWidth,
        minWidth: 0,
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 14,
        transform: `translateX(${panelX}px) scale(${0.97 + introSpring * 0.03})`,
        opacity: introSpring,
      }}
    >
      {PanelComponent && panel ? (
        <PanelComponent data={panel.data || {}} theme={theme} durationMs={durationMs} />
      ) : (
        <AbsoluteFill
          style={{
            backgroundColor: '#181716',
            justifyContent: 'center',
            alignItems: 'center',
            color: '#a7a7a7',
            fontFamily: theme.fontFamily,
          }}
        >
          Missing panel scene
        </AbsoluteFill>
      )}
    </div>
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        padding: panelPadding,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'stretch',
          gap,
          flexDirection: textSide === 'left' ? 'row' : 'row-reverse',
        }}
      >
        {textNode}
        {panelNode}
      </div>
    </AbsoluteFill>
  );
};
