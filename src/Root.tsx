import './style.css';
import {Composition, Folder} from 'remotion';
import {loadFont as loadDMSerifDisplay, fontFamily as dmSerifDisplayFontFamily} from '@remotion/google-fonts/DMSerifDisplay';
import {loadFont as loadCormorantGaramond, fontFamily as cormorantGaramondFontFamily} from '@remotion/google-fonts/CormorantGaramond';
import {loadFont as loadFiraCode, fontFamily as firaCodeFontFamily} from '@remotion/google-fonts/FiraCode';
import {loadFont as loadManrope, fontFamily as manropeFontFamily} from '@remotion/google-fonts/Manrope';
import {loadFont as loadSourceSans3, fontFamily as sourceSans3FontFamily} from '@remotion/google-fonts/SourceSans3';
import {z} from 'zod';
import {VideoFromManifest} from './compositions/VideoFromManifest';
import {VideoManifestSchema} from './types/manifest';
import {calculateMetadata} from './calculateMetadata';
import {DEFAULT_THEME} from './theme/system';
import {ScenePreview} from './studio/ScenePreview';
import {SCENE_FIXTURES} from './studio/fixtures';

const {fontFamily: loadedDmSerifFontFamily} = loadDMSerifDisplay('normal', {
  weights: ['400'],
  subsets: ['latin'],
});
const {fontFamily: loadedCormorantFontFamily} = loadCormorantGaramond('normal', {
  weights: ['600', '700'],
  subsets: ['latin'],
});
const {fontFamily: loadedSourceSansFontFamily} = loadSourceSans3('normal', {
  weights: ['400', '600', '700'],
  subsets: ['latin'],
});
const {fontFamily: loadedManropeFontFamily} = loadManrope('normal', {
  weights: ['500', '600', '700'],
  subsets: ['latin'],
});
const {fontFamily: loadedMonoFontFamily} = loadFiraCode('normal', {
  weights: ['400', '500', '700'],
  subsets: ['latin'],
});

const defaultTheme = {
  ...DEFAULT_THEME,
  fontFamily:
    loadedSourceSansFontFamily ||
    sourceSans3FontFamily ||
    loadedManropeFontFamily ||
    manropeFontFamily,
  monoFontFamily: loadedMonoFontFamily || firaCodeFontFamily || DEFAULT_THEME.monoFontFamily,
  serifFontFamily:
    loadedDmSerifFontFamily ||
    dmSerifDisplayFontFamily ||
    loadedCormorantFontFamily ||
    cormorantGaramondFontFamily,
};

const defaultManifest = {
  meta: {
    title: 'Demo Video',
    fps: 30,
    width: 1920,
    height: 1080,
    loop: false,
  },
  theme: defaultTheme,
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
    <>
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
      <Folder name="Scenes">
        {Object.entries(SCENE_FIXTURES).flatMap(([sceneType, fixtures]) =>
          fixtures.map((fixture) => {
            const fps = 30;
            const durationMs = fixture.durationMs ?? 3000;
            const durationInFrames = Math.round((durationMs / 1000) * fps);
            const id = fixture.name.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
            return (
              <Composition
                key={id}
                id={id}
                component={ScenePreview}
                durationInFrames={durationInFrames}
                fps={fps}
                width={1920}
                height={1080}
                defaultProps={{
                  sceneType,
                  data: fixture.data,
                  theme: {...defaultTheme, ...(fixture.theme || {})} as any,
                  durationMs,
                }}
              />
            );
          }),
        )}
      </Folder>
    </>
  );
};
