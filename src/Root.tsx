import {Composition} from 'remotion';
import {loadFont as loadCormorantGaramond, fontFamily as cormorantGaramondFontFamily} from '@remotion/google-fonts/CormorantGaramond';
import {loadFont as loadManrope, fontFamily as manropeFontFamily} from '@remotion/google-fonts/Manrope';
import {z} from 'zod';
import {VideoFromManifest} from './compositions/VideoFromManifest';
import {VideoManifestSchema} from './types/manifest';
import {calculateMetadata} from './calculateMetadata';

const {fontFamily: loadedSerifFontFamily} = loadCormorantGaramond('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const {fontFamily: loadedSansFontFamily} = loadManrope('normal', {
  weights: ['500', '600', '700'],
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
    fontFamily: loadedSansFontFamily || manropeFontFamily,
    monoFontFamily: 'Fira Code',
    serifFontFamily: loadedSerifFontFamily || cormorantGaramondFontFamily,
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
