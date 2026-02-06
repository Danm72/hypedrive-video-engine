import React from 'react';
import {useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {SPRING_PRESETS} from '../lib/springs';

type Props = {
  code: string;
  language: string;
  highlightLines?: number[];
  revealMode?: 'instant' | 'typewriter' | 'line-by-line';
  charFrames?: number;
};

export const CodeBlock: React.FC<Props> = ({
  code,
  language,
  highlightLines = [],
  revealMode = 'typewriter',
  charFrames = 1,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const lines = code.split('\n');

  const enter = spring({frame, fps, config: SPRING_PRESETS.standardEnter});

  let visibleLines: string[];

  if (revealMode === 'instant') {
    visibleLines = lines;
  } else if (revealMode === 'typewriter') {
    const totalChars = Math.floor(frame / charFrames);
    let remaining = totalChars;
    visibleLines = [];
    for (const line of lines) {
      if (remaining <= 0) break;
      visibleLines.push(line.slice(0, remaining));
      remaining -= line.length + 1;
    }
  } else {
    // line-by-line
    const lineFrames = Math.ceil(fps * 0.3);
    const visibleCount = Math.min(lines.length, Math.floor(frame / lineFrames) + 1);
    visibleLines = lines.slice(0, visibleCount);
  }

  return (
    <div
      style={{
        transform: `scale(${enter})`,
        opacity: enter,
        backgroundColor: '#181716',
        borderRadius: 12,
        padding: 24,
        fontFamily: '"Fira Code", monospace',
        fontSize: 16,
        lineHeight: 1.6,
        overflow: 'hidden',
        width: '80%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}
    >
      <div
        style={{
          color: '#8b949e',
          fontSize: 12,
          marginBottom: 12,
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        {language}
      </div>
      {visibleLines.map((line, i) => (
        <div
          key={i}
          style={{
            color: highlightLines.includes(i + 1) ? '#f0f6fc' : '#c9d1d9',
            backgroundColor: highlightLines.includes(i + 1)
              ? 'rgba(56,139,253,0.15)'
              : 'transparent',
            padding: '0 8px',
          }}
        >
          <span style={{color: '#6e7681', marginRight: 16, userSelect: 'none'}}>
            {String(i + 1).padStart(3)}
          </span>
          {line}
        </div>
      ))}
    </div>
  );
};
