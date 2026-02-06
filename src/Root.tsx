import {Composition} from 'remotion';
import {VideoFromManifest} from './compositions/VideoFromManifest';
import {VideoManifestSchema} from './types/manifest';
import {calculateMetadata} from './calculateMetadata';

const defaultManifest = {
  meta: {
    title: 'Demo Video',
    fps: 30,
    width: 1920,
    height: 1080,
  },
  theme: {
    bgColor: '#0f0f1a',
    primaryColor: '#3b82f6',
    accentColor: '#10b981',
    textColor: '#ffffff',
    fontFamily: 'Inter',
    monoFontFamily: 'Fira Code',
  },
  scenes: [
    {
      id: 'placeholder',
      type: 'title-card',
      durationMs: 3000,
      data: {
        title: 'Video Engine',
        subtitle: 'Ready to render',
      },
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VideoFromManifest"
      component={VideoFromManifest}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
      schema={VideoManifestSchema}
      defaultProps={{manifest: defaultManifest as any}}
      calculateMetadata={calculateMetadata}
    />
  );
};
