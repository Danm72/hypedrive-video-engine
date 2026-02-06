import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BrowserWindow} from '../components/BrowserWindow';
import type {SceneProps} from './index';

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

export const BrowserWindowScene: React.FC<SceneProps> = ({data, theme}) => {
  const url = (data.url as string) || 'localhost:3000/login';
  const tabs = (data.tabs as BrowserTab[]) || [{title: 'MyApp - Sign In', active: true}];
  const formFields = (data.formFields as FormField[]) || [];
  const cursorPath = (data.cursorPath as CursorPoint[]) || [];
  const bgColor = (data.bgColor as string) || theme.bgColor;
  const windowWidth = (data.windowWidth as string) || '78%';
  const windowHeight = (data.windowHeight as string) || '82%';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <div style={{width: windowWidth, height: windowHeight}}>
        <BrowserWindow
          url={url}
          tabs={tabs}
          formFields={formFields}
          cursorPath={cursorPath}
          fontFamily={theme.fontFamily}
          monoFontFamily={theme.monoFontFamily}
          accentColor={theme.accentColor}
          textColor={theme.textColor}
        />
      </div>
    </AbsoluteFill>
  );
};
