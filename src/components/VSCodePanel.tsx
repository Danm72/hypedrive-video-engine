import React from 'react';
import {useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {makeTransform, scale as scaleT, translateY as translateYT} from '@remotion/animation-utils';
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
      className="w-full h-full bg-[#0a0a0a] border border-[#2d2d2d] rounded-xl overflow-hidden flex flex-col"
      style={{
        transform: makeTransform([scaleT(0.98 + enter * 0.02)]),
        opacity: enter,
      }}
    >
      <div
        className="flex items-center bg-[#161616] border-b border-[#2a2a2a] text-[#c9c9c9] h-[42px] px-3 text-[13px] gap-2"
        style={{fontFamily}}
      >
        <span style={{color: accentColor}}>●</span>
        <strong className="font-semibold">{title}</strong>
      </div>

      <div
        className="flex-1 overflow-hidden flex flex-col p-4 gap-2.5"
        style={{fontFamily, color: textColor}}
      >
        {showMascot && (
          <div className="flex items-center gap-3">
            <PixelMascot scale={2.5} />
            <div className="text-sm text-[#b9b9b9]">Ready to help you ship faster.</div>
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
                transform: makeTransform([translateYT((1 - reveal) * 10)]),
                fontSize: 13,
                lineHeight: 1.4,
              }}
            >
              <div className="flex items-center gap-2">
                <span style={{color: accentColor}}>●</span>
                <strong>{tool.name}</strong>
                <span className="text-[#9fa0a1]">[{tool.action}]</span>
              </div>
              {tool.result && (
                <div className="pl-[22px] text-[#8f9194]">{tool.result}</div>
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
        className="flex items-center rounded-[10px] min-h-[48px] px-3.5 m-3.5 text-sm text-[#ddd] bg-[#202020]"
        style={{
          border: `1px solid ${accentColor}`,
          fontFamily: monoFontFamily,
        }}
      >
        {inputText}
      </div>
    </div>
  );
};
