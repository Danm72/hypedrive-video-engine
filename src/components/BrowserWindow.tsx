import React from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

type BrowserTab = {
  title: string;
  active?: boolean;
};

type FormField = {
  label: string;
  value?: string;
  placeholder?: string;
  type?: 'text' | 'password';
};

type CursorPoint = {
  x: number;
  y: number;
  atMs: number;
};

type Props = {
  url?: string;
  tabs?: BrowserTab[];
  formFields?: FormField[];
  cursorPath?: CursorPoint[];
  fontFamily?: string;
  monoFontFamily?: string;
  accentColor?: string;
  textColor?: string;
};

const defaultCursorPath: CursorPoint[] = [
  {x: 0.2, y: 0.38, atMs: 0},
  {x: 0.22, y: 0.55, atMs: 1300},
  {x: 0.25, y: 0.73, atMs: 2400},
];

function getCursorPosition(frame: number, fps: number, points: CursorPoint[]): {x: number; y: number} {
  if (points.length === 0) {
    return {x: 0.2, y: 0.35};
  }
  if (points.length === 1) {
    return {x: points[0].x, y: points[0].y};
  }

  const tMs = (frame / fps) * 1000;
  const sorted = [...points].sort((a, b) => a.atMs - b.atMs);

  if (tMs <= sorted[0].atMs) {
    return {x: sorted[0].x, y: sorted[0].y};
  }
  if (tMs >= sorted[sorted.length - 1].atMs) {
    return {
      x: sorted[sorted.length - 1].x,
      y: sorted[sorted.length - 1].y,
    };
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i];
    const to = sorted[i + 1];
    if (tMs < from.atMs || tMs > to.atMs) {
      continue;
    }

    const progress = interpolate(tMs, [from.atMs, to.atMs], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
    };
  }

  return {x: sorted[0].x, y: sorted[0].y};
}

export const BrowserWindow: React.FC<Props> = ({
  url = 'localhost:3000/login',
  tabs = [{title: 'MyApp - Sign In', active: true}],
  formFields = [
    {label: 'Email', value: 'you@example.com', placeholder: 'Email address'},
    {label: 'Password', value: '••••••••••', placeholder: 'Password', type: 'password'},
  ],
  cursorPath = defaultCursorPath,
  fontFamily = 'Inter, sans-serif',
  monoFontFamily = '"Fira Code", monospace',
  accentColor = '#D57456',
  textColor = '#ececec',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cursor = getCursorPosition(frame, fps, cursorPath);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid #2d2d2d',
        backgroundColor: '#111',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          height: 46,
          backgroundColor: '#2a2a2a',
          borderBottom: '1px solid #353535',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '0 12px',
        }}
      >
        <div style={{display: 'flex', gap: 6}}>
          <div style={{width: 11, height: 11, borderRadius: 999, backgroundColor: '#FF564B'}} />
          <div style={{width: 11, height: 11, borderRadius: 999, backgroundColor: '#FFBC13'}} />
          <div style={{width: 11, height: 11, borderRadius: 999, backgroundColor: '#1CD23A'}} />
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {tabs.map((tab, i) => (
            <div
              key={`${tab.title}-${i}`}
              style={{
                backgroundColor: tab.active ? '#1e1e1e' : '#303030',
                color: tab.active ? '#ececec' : '#9c9c9c',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 12,
                fontFamily,
                whiteSpace: 'nowrap',
              }}
            >
              {tab.title}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          height: 40,
          backgroundColor: '#1d1d1d',
          borderBottom: '1px solid #313131',
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
        }}
      >
        <div
          style={{
            width: '100%',
            borderRadius: 8,
            backgroundColor: '#2a2a2a',
            color: '#cecece',
            fontFamily: monoFontFamily,
            fontSize: 12,
            padding: '7px 10px',
          }}
        >
          {url}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          backgroundColor: '#191919',
          position: 'relative',
          padding: 22,
          fontFamily,
        }}
      >
        <div
          style={{
            maxWidth: 540,
            backgroundColor: '#222',
            borderRadius: 12,
            padding: 20,
            border: '1px solid #333',
          }}
        >
          <h3 style={{margin: 0, color: textColor, fontSize: 24}}>Sign In</h3>
          <div style={{height: 12}} />
          {formFields.map((field, i) => (
            <div key={`${field.label}-${i}`} style={{marginBottom: 12}}>
              <div style={{color: '#9fa1a7', fontSize: 13, marginBottom: 6}}>{field.label}</div>
              <div
                style={{
                  border: '1px solid #3a3a3a',
                  borderRadius: 9,
                  backgroundColor: '#151515',
                  minHeight: 40,
                  display: 'flex',
                  alignItems: 'center',
                  color: textColor,
                  padding: '0 12px',
                  fontFamily: monoFontFamily,
                  fontSize: 14,
                }}
              >
                {field.value || field.placeholder || ''}
              </div>
            </div>
          ))}

          <button
            style={{
              marginTop: 8,
              backgroundColor: accentColor,
              color: '#191919',
              border: 'none',
              borderRadius: 9,
              fontWeight: 700,
              height: 42,
              width: 120,
              cursor: 'default',
            }}
          >
            Sign in
          </button>
        </div>

        <div
          style={{
            position: 'absolute',
            left: `${cursor.x * 100}%`,
            top: `${cursor.y * 100}%`,
            width: 0,
            height: 0,
            borderLeft: '8px solid #fff',
            borderTop: '6px solid transparent',
            borderBottom: '6px solid transparent',
            filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.6))',
          }}
        />
      </div>
    </div>
  );
};
