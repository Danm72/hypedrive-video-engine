import React from 'react';
import type {Theme} from '../types/manifest';
import {TitleCardScene} from './TitleCardScene';
import {TerminalScene} from './TerminalScene';
import {TypewriterScene} from './TypewriterScene';
import {AnimatedCardScene} from './AnimatedCardScene';
import {CodeBlockScene} from './CodeBlockScene';
import {SplitLayoutScene} from './SplitLayoutScene';

export type SceneProps = {
  data: Record<string, unknown>;
  theme: Theme;
  durationMs: number;
};

export const SCENE_REGISTRY: Record<string, React.FC<SceneProps>> = {
  'title-card': TitleCardScene,
  'terminal': TerminalScene,
  'typewriter': TypewriterScene,
  'animated-card': AnimatedCardScene,
  'code-block': CodeBlockScene,
  'split-layout': SplitLayoutScene,
};
