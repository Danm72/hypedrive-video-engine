import React from 'react';
import {useCurrentFrame, useVideoConfig, spring} from 'remotion';
import {makeTransform, scale as scaleT} from '@remotion/animation-utils';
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
      className="bg-[#181716] rounded-xl overflow-hidden w-4/5 font-mono text-base leading-relaxed"
      style={{
        transform: makeTransform([scaleT(enter)]),
        opacity: enter,
        padding: 24,
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}
    >
      <div
        className="text-[#8b949e] text-xs mb-3 uppercase tracking-wide"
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
          <span className="text-[#6e7681] mr-4 select-none">
            {String(i + 1).padStart(3)}
          </span>
          {line}
        </div>
      ))}
    </div>
  );
};
