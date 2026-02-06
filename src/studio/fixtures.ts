import type { Theme } from '../types/manifest';

export type SceneFixture = {
  name: string;
  data: Record<string, unknown>;
  durationMs?: number;
  theme?: Partial<Theme>;
};

export const SCENE_FIXTURES: Record<string, SceneFixture[]> = {
  'title-card': [
    {
      name: 'Title Card',
      data: {
        title: 'Video Engine',
        subtitle: 'Remotion-powered video generation',
      },
      durationMs: 3000,
    },
  ],
  'terminal': [
    {
      name: 'Terminal',
      data: {
        commands: [
          { text: 'npx remotion render VideoFromManifest', delayMs: 800 },
          { text: 'Rendering frame 1/90...', delayMs: 400, isOutput: true },
          { text: 'Rendering frame 45/90...', delayMs: 400, isOutput: true },
          { text: 'Rendering frame 90/90...', delayMs: 400, isOutput: true },
          { text: '✓ Video rendered in 2.3s', delayMs: 200, isOutput: true },
        ],
        windowTitle: 'Terminal — render',
      },
      durationMs: 5000,
    },
  ],
  'typewriter': [
    {
      name: 'Typewriter',
      data: {
        text: 'Build stunning videos with code.',
        fontSize: 48,
        charFrames: 2,
      },
      durationMs: 3000,
    },
  ],
  'animated-card': [
    {
      name: 'Animated Card – Light',
      data: {
        headline: 'Ship 10x Faster',
        category: 'PRODUCTIVITY',
        description:
          'Automate your video pipeline with manifest-driven rendering.',
        icon: '🚀',
      },
      durationMs: 4500,
    },
    {
      name: 'Animated Card – Purple',
      data: {
        headline: 'AI-Powered Editing',
        category: 'FEATURES',
        description:
          'Generate scenes, transitions, and audio from a single JSON manifest.',
        bgColor: ['#2d1b69', '#1a1040'],
        textColor: '#f0e6ff',
        accentColor: '#a78bfa',
        icon: '✨',
      },
      durationMs: 4500,
    },
    {
      name: 'Animated Card – Blue',
      data: {
        headline: 'Production Ready',
        category: 'QUALITY',
        description:
          'H.264 output at CRF 18 with AAC audio — broadcast quality.',
        bgColor: ['#0c2d48', '#0a1628'],
        textColor: '#e0f2fe',
        accentColor: '#38bdf8',
        icon: '🎬',
      },
      durationMs: 4500,
    },
  ],
  'code-block': [
    {
      name: 'Code Block – Typewriter',
      data: {
        code: `const manifest = {\n  meta: { title: "Demo", fps: 30 },\n  scenes: [\n    { type: "title-card", durationMs: 3000 },\n    { type: "terminal", durationMs: 5000 },\n  ],\n};`,
        language: 'typescript',
        revealMode: 'typewriter',
        charFrames: 1,
      },
      durationMs: 4000,
    },
    {
      name: 'Code Block – Line by Line',
      data: {
        code: `import { renderVideo } from "./engine";\n\nawait renderVideo(manifest);\nconsole.log("Done!");`,
        language: 'typescript',
        revealMode: 'line-by-line',
        highlightLines: [3],
      },
      durationMs: 5000,
    },
  ],
  'split-layout': [
    {
      name: 'Split Layout',
      data: {
        left: {
          type: 'typewriter',
          data: {
            text: 'Left panel content',
            transparent: true,
          },
        },
        right: {
          type: 'animated-card',
          data: {
            headline: 'Right Panel',
            category: 'DEMO',
          },
        },
        ratio: 0.5,
      },
      durationMs: 5000,
    },
  ],
  'split-intro': [
    {
      name: 'Split Intro',
      data: {
        title: 'Introducing\nVideo Engine',
        highlightLine: 'Manifest-driven rendering',
        subtitle: 'From JSON to MP4 in seconds',
        panel: {
          type: 'terminal',
          data: {
            commands: [
              { text: 'npm run build', delayMs: 600 },
              { text: '✓ Done', delayMs: 300, isOutput: true },
            ],
            windowTitle: 'Build',
          },
        },
      },
      durationMs: 5000,
    },
  ],
  'camera-sequence': [
    {
      name: 'Camera Sequence',
      data: {
        canvasWidth: 3840,
        canvasHeight: 2160,
        keyframes: [
          {
            atMs: 0,
            view: { left: 0, top: 0, width: 0.5, height: 0.5 },
            easing: 'spring',
          },
          {
            atMs: 2000,
            view: { left: 0.3, top: 0.3, width: 0.4, height: 0.4 },
            easing: 'spring',
          },
          {
            atMs: 4000,
            view: { left: 0, top: 0, width: 1, height: 1 },
            easing: 'spring',
          },
        ],
        elements: [
          {
            id: 'card-1',
            type: 'animated-card',
            position: { left: 0.05, top: 0.05, width: 0.4, height: 0.4 },
            data: { headline: 'Element One', category: 'DEMO' },
            enterAtMs: 0,
          },
          {
            id: 'card-2',
            type: 'animated-card',
            position: { left: 0.55, top: 0.55, width: 0.4, height: 0.4 },
            data: { headline: 'Element Two', category: 'DEMO' },
            enterAtMs: 500,
          },
        ],
      },
      durationMs: 6000,
    },
  ],
  'vscode-panel': [
    {
      name: 'VSCode Panel',
      data: {
        title: 'Claude Code',
        messages: [
          { role: 'user', text: 'Add a login form component' },
          {
            role: 'assistant',
            text: "I'll create a LoginForm component with email and password fields.",
          },
        ],
        toolCalls: [
          {
            name: 'Write',
            action: 'src/components/LoginForm.tsx',
            result: '✓ Created',
          },
        ],
      },
      durationMs: 5000,
    },
  ],
  'browser-window': [
    {
      name: 'Browser Window',
      data: {
        url: 'https://app.example.com/dashboard',
        tabs: [
          { title: 'Dashboard', active: true },
          { title: 'Settings' },
        ],
        formFields: [
          {
            label: 'Search',
            placeholder: 'Search projects...',
            type: 'text',
          },
        ],
      },
      durationMs: 5000,
    },
  ],
  'sprite': [
    {
      name: 'Sprite',
      data: {
        spriteSheet: 'sprites/claude-mascot.png',
        frameWidth: 32,
        frameHeight: 32,
        frameCount: 4,
        framesPerSecond: 7,
        scale: 4,
      },
      durationMs: 3000,
    },
  ],
};
