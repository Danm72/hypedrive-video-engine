import {Composition} from 'remotion';
import {loadFont as loadDMSerifDisplay, fontFamily as dmSerifDisplayFontFamily} from '@remotion/google-fonts/DMSerifDisplay';
import {loadFont as loadSourceSans3, fontFamily as sourceSans3FontFamily} from '@remotion/google-fonts/SourceSans3';
import {z} from 'zod';
import {VideoFromManifest} from './compositions/VideoFromManifest';
import {VideoManifestSchema} from './types/manifest';
import {calculateMetadata} from './calculateMetadata';

const {fontFamily: loadedSerifFontFamily} = loadDMSerifDisplay('normal', {
  weights: ['400'],
  subsets: ['latin'],
});
const {fontFamily: loadedSansFontFamily} = loadSourceSans3('normal', {
  weights: ['400', '600', '700'],
  subsets: ['latin'],
});

const defaultManifest = {
  meta: {
    title: 'Demo Video',
    fps: 30,
    width: 1920,
    height: 1080,
    loop: false,
  },
  theme: {
    bgColor: '#0a0a0a',
    primaryColor: '#D57456',
    accentColor: '#D57456',
    textColor: '#ffffff',
    fontFamily: loadedSansFontFamily || sourceSans3FontFamily,
    monoFontFamily:
      'Fira Code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    serifFontFamily: loadedSerifFontFamily || dmSerifDisplayFontFamily,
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

const VideoFromManifestCompositionSchema = z.object({
  manifest: VideoManifestSchema,
});

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="VideoFromManifest"
      component={VideoFromManifest}
      durationInFrames={300}
      fps={30}
      width={1920}
      height={1080}
      schema={VideoFromManifestCompositionSchema}
      defaultProps={{manifest: defaultManifest as any}}
      calculateMetadata={calculateMetadata}
    />
  );
};
