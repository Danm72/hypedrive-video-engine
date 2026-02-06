import React from 'react';
import {useCurrentFrame, useVideoConfig, spring, interpolate} from 'remotion';
import {makeTransform, translateY as translateYT, scale as scaleT} from '@remotion/animation-utils';
import {SPRING_PRESETS} from '../lib/springs';
import {useViewportScale} from '../lib/useViewportScale';
import {PixelMascot} from './PixelMascot';

type Command = {
  text: string;
  delayMs: number;
  isOutput?: boolean;
  color?: string;
  typewriter?: boolean;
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
  mascotReactionAtMs?: number;
  welcomeMessage?: string;
  showInputArea?: boolean;
  inputValue?: string;
  inputPlaceholder?: string;
  inputTypewriter?: boolean;
  inputTypewriterDelayMs?: number;
  inputClearAfterMs?: number;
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
  mascotReactionAtMs,
  welcomeMessage,
  showInputArea = false,
  inputValue = '',
  inputPlaceholder = 'Type a command...',
  inputTypewriter = false,
  inputTypewriterDelayMs,
  inputClearAfterMs,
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
      const typingFrames = cmd.isOutput ? 1 : cmd.text.length * 5;
      cumulativeFrame = startFrame + delayFrames + typingFrames;
      return {...cmd, startFrame: startFrame + delayFrames, typingFrames};
    });
  }, [commands, fps]);

  const displayedInputValue = React.useMemo(() => {
    if (!inputTypewriter || !inputValue) return inputValue;
    const lastTiming = commandTimings[commandTimings.length - 1];
    const inputStartFrame = inputTypewriterDelayMs !== undefined
      ? Math.ceil((inputTypewriterDelayMs / 1000) * fps)
      : lastTiming
        ? lastTiming.startFrame + lastTiming.typingFrames
        : 0;
    if (frame < inputStartFrame) return '';
    const inputLocalFrame = frame - inputStartFrame;
    const charsToShow = Math.min(inputValue.length, Math.floor(inputLocalFrame / 5));

    // Clear input after typing completes + delay
    if (inputClearAfterMs !== undefined && charsToShow >= inputValue.length) {
      const typingDoneFrame = inputStartFrame + inputValue.length * 5;
      const clearFrame = typingDoneFrame + Math.ceil((inputClearAfterMs / 1000) * fps);
      if (frame >= clearFrame) {
        return '';
      }
    }

    return inputValue.slice(0, charsToShow);
  }, [inputTypewriter, inputValue, inputTypewriterDelayMs, inputClearAfterMs, commandTimings, fps, frame]);

  return (
    <div
      className="flex flex-col overflow-hidden rounded-xl"
      style={{
        transform: makeTransform([translateYT(translateY), scaleT(scale)]),
        opacity: enter,
        backgroundColor: bgColor,
        width: terminalWidth,
        maxWidth: maxWidth ?? 1060 * viewportScale,
        height,
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}
    >
      {/* Title bar */}
      <div
        className="flex items-center bg-[#252623]"
        style={{
          gap: 8 * viewportScale,
          padding: `${12 * viewportScale}px ${16 * viewportScale}px`,
        }}
      >
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#FF564B'}} />
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#FFBC13'}} />
        <div style={{width: 12 * viewportScale, height: 12 * viewportScale, borderRadius: '50%', backgroundColor: '#1CD23A'}} />
        <span
          className="flex-1 text-center"
          style={{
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
          className="flex items-center bg-[#20201d] border border-[#2f2f2c] rounded-[10px] mx-4 mt-4"
          style={{
            padding: `${12 * viewportScale}px ${14 * viewportScale}px`,
            gap: 12 * viewportScale,
            minHeight: 72 * viewportScale,
          }}
        >
          {mascot && (
            <PixelMascot
              spriteSheet={mascotSpriteSheet}
              scale={mascotScale}
              reactionAtMs={mascotReactionAtMs}
            />
          )}
          {welcomeMessage && (
            <div
              style={{
                color: textColor,
                fontFamily,
                fontSize: 18 * viewportScale,
                whiteSpace: 'pre-line',
              }}
            >
              {welcomeMessage}
            </div>
          )}
        </div>
      )}

      {/* Terminal content */}
      <div
        className="flex-1 overflow-hidden"
        style={{
          padding: 28 * viewportScale,
          fontFamily: monoFontFamily,
          fontSize: 24 * viewportScale,
          lineHeight: 1.6,
        }}
      >
        {commandTimings.map((cmd, i) => {
          if (frame < cmd.startFrame) return null;

          const localFrame = frame - cmd.startFrame;
          const shouldTypewrite = cmd.typewriter === true || !cmd.isOutput;
          const charsToShow = shouldTypewrite
            ? Math.min(cmd.text.length, Math.floor(localFrame / 2))
            : cmd.text.length;
          const displayText = cmd.text.slice(0, charsToShow);
          const isComplete = charsToShow >= cmd.text.length;

          return (
            <div key={i} style={{marginBottom: 4, color: cmd.color || (cmd.isOutput ? '#28ca41' : textColor)}}>
              {!cmd.isOutput && (
                <span style={{color: accentColor}}>{prompt}</span>
              )}
              <span>{displayText}</span>
              {shouldTypewrite && !isComplete && (
                <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>{'\u258C'}</span>
              )}
            </div>
          );
        })}
      </div>

      {showInputArea && (
        <div
          className="flex items-center bg-[#222220] rounded-[10px] mx-4 mb-4 text-[#DCDCDC]"
          style={{
            border: `1px solid ${accentColor}`,
            minHeight: 62 * viewportScale,
            padding: `0 ${14 * viewportScale}px`,
            fontFamily: monoFontFamily,
            fontSize: 18 * viewportScale,
          }}
        >
          <span style={{color: accentColor, marginRight: 4}}>{prompt}</span>
          {displayedInputValue ? (
            <>
              <span>{displayedInputValue}</span>
              {inputTypewriter && displayedInputValue.length < inputValue.length && (
                <span style={{opacity: frame % 16 < 8 ? 1 : 0}}>{'\u258C'}</span>
              )}
            </>
          ) : (
            <span style={{color: '#8f8f8c'}}>{inputPlaceholder}</span>
          )}
        </div>
      )}
    </div>
  );
};
