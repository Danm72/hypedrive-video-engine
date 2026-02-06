import React from 'react';
import {AbsoluteFill} from 'remotion';
import {VSCodePanel} from '../components/VSCodePanel';
import type {SceneProps} from './index';

type ToolCall = {
  name: string;
  action: string;
  result?: string;
};

type Message = {
  role: 'user' | 'assistant';
  text: string;
};

export const VSCodePanelScene: React.FC<SceneProps> = ({data, theme}) => {
  const toolCalls = (data.toolCalls as ToolCall[]) || [];
  const messages = (data.messages as Message[]) || [];
  const inputText = (data.inputText as string) || '';
  const title = (data.title as string) || 'Claude Code';
  const showMascot = data.showMascot !== false;
  const bgColor = (data.bgColor as string) || theme.bgColor;
  const panelWidth = (data.panelWidth as string) || '72%';
  const panelHeight = (data.panelHeight as string) || '82%';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div style={{width: panelWidth, height: panelHeight}}>
        <VSCodePanel
          toolCalls={toolCalls}
          messages={messages}
          inputText={inputText}
          showMascot={showMascot}
          title={title}
          fontFamily={theme.fontFamily}
          monoFontFamily={theme.monoFontFamily}
          accentColor={theme.accentColor}
          textColor={theme.textColor}
        />
      </div>
    </AbsoluteFill>
  );
};
