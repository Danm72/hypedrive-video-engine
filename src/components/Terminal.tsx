import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';

type Command = {
  text: string;
  delayMs: number;
  isOutput?: boolean;
  color?: string;
};

type Props = {
  commands: Command[];
  prompt?: string;
  bgColor?: string;
  windowTitle?: string;
};

export const Terminal: React.FC<Props> = ({
  commands,
  prompt = '$ ',
  bgColor = '#1a1a2e',
  windowTitle = 'Terminal',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Pre-compute command frame timings
  let cumulativeFrame = 0;
  const commandTimings = commands.map((cmd) => {
    const startFrame = cumulativeFrame;
    const delayFrames = Math.ceil((cmd.delayMs / 1000) * fps);
    const typingFrames = cmd.isOutput ? 1 : cmd.text.length * 2;
    cumulativeFrame = startFrame + delayFrames + typingFrames;
    return {...cmd, startFrame: startFrame + delayFrames, typingFrames};
  });

  return (
    <div
      style={{
        backgroundColor: bgColor,
        borderRadius: 12,
        overflow: 'hidden',
        width: '80%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}
    >
      {/* Title bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px',
          backgroundColor: 'rgba(255,255,255,0.05)',
        }}
      >
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#ff5f57'}} />
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#ffbd2e'}} />
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#28ca41'}} />
        <span
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 13,
            color: 'rgba(255,255,255,0.4)',
            fontFamily: 'sans-serif',
          }}
        >
          {windowTitle}
        </span>
      </div>

      {/* Terminal content */}
      <div style={{padding: 24, fontFamily: '"Fira Code", monospace', fontSize: 18, lineHeight: 1.6}}>
        {commandTimings.map((cmd, i) => {
          if (frame < cmd.startFrame) return null;

          const localFrame = frame - cmd.startFrame;
          const charsToShow = cmd.isOutput
            ? cmd.text.length
            : Math.min(cmd.text.length, Math.floor(localFrame / 2));
          const displayText = cmd.text.slice(0, charsToShow);
          const isComplete = charsToShow >= cmd.text.length;

          return (
            <div key={i} style={{marginBottom: 4, color: cmd.color || (cmd.isOutput ? '#28ca41' : '#e0e0e0')}}>
              {!cmd.isOutput && (
                <span style={{color: '#4361ee'}}>{prompt}</span>
              )}
              <span>{displayText}</span>
              {!cmd.isOutput && !isComplete && (
                <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>{'\u258C'}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
