import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {PixelMascot} from './PixelMascot';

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
  height?: string | number;
  mascot?: boolean;
  mascotScale?: number;
  mascotSpriteSheet?: string;
  welcomeMessage?: string;
  showInputArea?: boolean;
  inputValue?: string;
  inputPlaceholder?: string;
};

export const Terminal: React.FC<Props> = ({
  commands,
  prompt = '$ ',
  bgColor = '#181716',
  windowTitle = 'Terminal',
  height = '70%',
  mascot = false,
  mascotScale = 2,
  mascotSpriteSheet = 'sprites/claude-mascot.png',
  welcomeMessage,
  showInputArea = false,
  inputValue = '',
  inputPlaceholder = 'Type a command...',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 15, stiffness: 120, mass: 0.8}});
  const scale = interpolate(enter, [0, 1], [0.95, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(enter, [0, 1], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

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
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: enter,
        backgroundColor: bgColor,
        borderRadius: 12,
        overflow: 'hidden',
        width: '80%',
        height,
        display: 'flex',
        flexDirection: 'column',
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
          backgroundColor: '#252623',
        }}
      >
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#FF564B'}} />
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#FFBC13'}} />
        <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: '#1CD23A'}} />
        <span
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 13,
            color: 'rgba(197, 196, 193, 0.5)',
            fontFamily: 'sans-serif',
          }}
        >
          {windowTitle}
        </span>
      </div>

      {(mascot || welcomeMessage) && (
        <div
          style={{
            margin: '16px 16px 0',
            backgroundColor: '#20201d',
            border: '1px solid #2f2f2c',
            borderRadius: 10,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minHeight: 62,
          }}
        >
          {mascot && (
            <PixelMascot
              spriteSheet={mascotSpriteSheet}
              scale={mascotScale}
            />
          )}
          {welcomeMessage && (
            <div
              style={{
                color: '#C5C4C1',
                fontFamily: 'Inter, sans-serif',
                fontSize: 15,
              }}
            >
              {welcomeMessage}
            </div>
          )}
        </div>
      )}

      {/* Terminal content */}
      <div
        style={{
          padding: 24,
          fontFamily: '"Fira Code", monospace',
          fontSize: 18,
          lineHeight: 1.6,
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {commandTimings.map((cmd, i) => {
          if (frame < cmd.startFrame) return null;

          const localFrame = frame - cmd.startFrame;
          const charsToShow = cmd.isOutput
            ? cmd.text.length
            : Math.min(cmd.text.length, Math.floor(localFrame / 2));
          const displayText = cmd.text.slice(0, charsToShow);
          const isComplete = charsToShow >= cmd.text.length;

          return (
            <div key={i} style={{marginBottom: 4, color: cmd.color || (cmd.isOutput ? '#28ca41' : '#C5C4C1')}}>
              {!cmd.isOutput && (
                <span style={{color: '#D57456'}}>{prompt}</span>
              )}
              <span>{displayText}</span>
              {!cmd.isOutput && !isComplete && (
                <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>{'\u258C'}</span>
              )}
            </div>
          );
        })}
      </div>

      {showInputArea && (
        <div
          style={{
            margin: '0 16px 16px',
            border: '1px solid #D57456',
            backgroundColor: '#222220',
            borderRadius: 10,
            minHeight: 50,
            display: 'flex',
            alignItems: 'center',
            padding: '0 14px',
            fontFamily: '"Fira Code", monospace',
            color: '#DCDCDC',
            fontSize: 15,
          }}
        >
          {inputValue || (
            <span style={{color: '#8f8f8c'}}>{inputPlaceholder}</span>
          )}
        </div>
      )}
    </div>
  );
};
