import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {SPRING_PRESETS} from '../lib/springs';
import {useViewportScale} from '../lib/useViewportScale';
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
  fontFamily?: string;
  monoFontFamily?: string;
  accentColor?: string;
  textColor?: string;
  windowTitle?: string;
  width?: string | number;
  maxWidth?: string | number;
  height?: string | number;
  mascot?: boolean;
  mascotScale?: number;
  mascotSpriteSheet?: string;
  welcomeMessage?: string;
  showInputArea?: boolean;
  inputValue?: string;
  inputPlaceholder?: string;
  animateIn?: boolean;
};

export const Terminal: React.FC<Props> = ({
  commands,
  prompt = '$ ',
  bgColor = '#181716',
  fontFamily = 'Inter, sans-serif',
  monoFontFamily = '"Fira Code", monospace',
  accentColor = '#D57456',
  textColor = '#C5C4C1',
  windowTitle = 'Terminal',
  width: terminalWidth = '92%',
  maxWidth,
  height = '82%',
  mascot = false,
  mascotScale = 2.6,
  mascotSpriteSheet = 'sprites/claude-mascot.png',
  welcomeMessage,
  showInputArea = false,
  inputValue = '',
  inputPlaceholder = 'Type a command...',
  animateIn = true,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const viewportScale = useViewportScale();
  const enter = animateIn
    ? spring({frame, fps, config: SPRING_PRESETS.standardEnter})
    : 1;
  const scale = interpolate(enter, [0, 1], [0.95, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(enter, [0, 1], [20, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Pre-compute command frame timings (memoized — commands/fps don't change between frames)
  const commandTimings = React.useMemo(() => {
    let cumulativeFrame = 0;
    return commands.map((cmd) => {
      const startFrame = cumulativeFrame;
      const delayFrames = Math.ceil((cmd.delayMs / 1000) * fps);
      const typingFrames = cmd.isOutput ? 1 : cmd.text.length * 2;
      cumulativeFrame = startFrame + delayFrames + typingFrames;
      return {...cmd, startFrame: startFrame + delayFrames, typingFrames};
    });
  }, [commands, fps]);

  return (
    <div
      style={{
        transform: `translateY(${translateY}px) scale(${scale})`,
        opacity: enter,
        backgroundColor: bgColor,
        borderRadius: 12,
        overflow: 'hidden',
        width: terminalWidth,
        maxWidth: maxWidth ?? 1060 * viewportScale,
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
          gap: 8 * viewportScale,
          padding: `${12 * viewportScale}px ${16 * viewportScale}px`,
          backgroundColor: '#252623',
        }}
      >
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#FF564B'}} />
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#FFBC13'}} />
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#1CD23A'}} />
        <span
          style={{
            flex: 1,
            textAlign: 'center',
            fontSize: 14 * viewportScale,
            color: 'rgba(197, 196, 193, 0.5)',
            fontFamily,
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
            padding: `${12 * viewportScale}px ${14 * viewportScale}px`,
            display: 'flex',
            alignItems: 'center',
            gap: 12 * viewportScale,
            minHeight: 72 * viewportScale,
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
                color: textColor,
                fontFamily,
                fontSize: 18 * viewportScale,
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
          padding: 28 * viewportScale,
          fontFamily: monoFontFamily,
          fontSize: 24 * viewportScale,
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
            <div key={i} style={{marginBottom: 4, color: cmd.color || (cmd.isOutput ? '#28ca41' : textColor)}}>
              {!cmd.isOutput && (
                <span style={{color: accentColor}}>{prompt}</span>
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
            border: `1px solid ${accentColor}`,
            backgroundColor: '#222220',
            borderRadius: 10,
            minHeight: 62 * viewportScale,
            display: 'flex',
            alignItems: 'center',
            padding: `0 ${14 * viewportScale}px`,
            fontFamily: monoFontFamily,
            color: '#DCDCDC',
            fontSize: 18 * viewportScale,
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
