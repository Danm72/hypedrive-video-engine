import React from 'react';
import {useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {SPRING_PRESETS} from '../lib/springs';
import {PixelMascot} from './PixelMascot';

type ToolCall = {
  name: string;
  action: string;
  result?: string;
};

type Message = {
  role: 'user' | 'assistant';
  text: string;
};

type Props = {
  toolCalls?: ToolCall[];
  messages?: Message[];
  inputText?: string;
  showMascot?: boolean;
  title?: string;
  fontFamily?: string;
  monoFontFamily?: string;
  accentColor?: string;
  textColor?: string;
};

export const VSCodePanel: React.FC<Props> = ({
  toolCalls = [],
  messages = [],
  inputText = '@browser test the login flow',
  showMascot = true,
  title = 'Claude Code',
  fontFamily = 'Inter, sans-serif',
  monoFontFamily = '"Fira Code", monospace',
  accentColor = '#D57456',
  textColor = '#d7d7d7',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: SPRING_PRESETS.standardEnter});

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#0a0a0a',
        border: '1px solid #2d2d2d',
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transform: `scale(${0.98 + enter * 0.02})`,
        opacity: enter,
      }}
    >
      <div
        style={{
          height: 42,
          backgroundColor: '#161616',
          borderBottom: '1px solid #2a2a2a',
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
          fontFamily,
          fontSize: 13,
          color: '#c9c9c9',
          gap: 8,
        }}
      >
        <span style={{color: accentColor}}>●</span>
        <strong style={{fontWeight: 600}}>{title}</strong>
      </div>

      <div
        style={{
          padding: 16,
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          fontFamily,
          color: textColor,
        }}
      >
        {showMascot && (
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            <PixelMascot scale={2.5} />
            <div style={{fontSize: 14, color: '#b9b9b9'}}>Ready to help you ship faster.</div>
          </div>
        )}

        {toolCalls.map((tool, i) => {
          const reveal = spring({
            frame: frame - i * 6,
            fps,
            config: {damping: 17, stiffness: 120, mass: 0.9},
          });
          return (
            <div
              key={`${tool.name}-${tool.action}-${i}`}
              style={{
                opacity: reveal,
                transform: `translateY(${(1 - reveal) * 10}px)`,
                fontSize: 13,
                lineHeight: 1.4,
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <span style={{color: accentColor}}>●</span>
                <strong>{tool.name}</strong>
                <span style={{color: '#9fa0a1'}}>[{tool.action}]</span>
              </div>
              {tool.result && (
                <div style={{paddingLeft: 22, color: '#8f9194'}}>{tool.result}</div>
              )}
            </div>
          );
        })}

        {messages.map((message, i) => (
          <div
            key={`${message.role}-${i}`}
            style={{
              fontSize: 14,
              color: message.role === 'assistant' ? textColor : '#b9bcc2',
            }}
          >
            {message.text}
          </div>
        ))}
      </div>

      <div
        style={{
          margin: 14,
          border: `1px solid ${accentColor}`,
          borderRadius: 10,
          minHeight: 48,
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
          fontFamily: monoFontFamily,
          color: '#ddd',
          fontSize: 14,
          backgroundColor: '#202020',
        }}
      >
        {inputText}
      </div>
    </div>
  );
};
