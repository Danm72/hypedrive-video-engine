import React, {useEffect} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import {
  TransitionSeries,
  linearTiming,
  type TransitionPresentation,
  type TransitionPresentationComponentProps,
} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {preloadAudio} from '@remotion/preload';
import {makeTransform, translateY as translateYT, scale as scaleT} from '@remotion/animation-utils';
import type {VideoManifest} from '../types/manifest';
import {SCENE_REGISTRY} from '../scenes';
import {msToFrames} from '../lib/timing';
import {normalizeTheme} from '../theme/system';
import {NoiseGrain} from '../components/NoiseGrain';

type SceneOffset = {startFrame: number; durationInFrames: number};

type Props = {
  manifest: VideoManifest & {
    _sceneOffsets?: SceneOffset[];
  };
};

type ZoomTarget = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type ScaleSlideProps = {
  startScale?: number;
  exitScale?: number;
  enterTranslateY?: number;
  exitTranslateY?: number;
};

type ZoomProps = {
  mode: 'in' | 'out';
  amount?: number;
  target?: ZoomTarget;
};

const ScaleSlidePresentation: React.FC<
  TransitionPresentationComponentProps<ScaleSlideProps>
> = ({children, presentationDirection, presentationProgress, passedProps}) => {
  const entering = presentationDirection === 'entering';
  const startScale = passedProps.startScale ?? 0.96;
  const exitScale = passedProps.exitScale ?? 1.02;
  const enterTranslateY = passedProps.enterTranslateY ?? 24;
  const exitTranslateY = passedProps.exitTranslateY ?? -8;

  const scale = entering
    ? startScale + (1 - startScale) * presentationProgress
    : 1 + (exitScale - 1) * presentationProgress;
  const translateY = entering
    ? enterTranslateY * (1 - presentationProgress)
    : exitTranslateY * presentationProgress;
  const opacity = entering
    ? 0.92 + presentationProgress * 0.08
    : 1 - presentationProgress * 0.08;

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: makeTransform([translateYT(translateY), scaleT(scale)]),
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const ZoomPresentation: React.FC<
  TransitionPresentationComponentProps<ZoomProps>
> = ({children, presentationDirection, presentationProgress, passedProps}) => {
  const entering = presentationDirection === 'entering';
  const zoomAmount = passedProps.amount ?? 0.22;
  const mode = passedProps.mode;
  const target = passedProps.target;

  const originX = target
    ? `${(target.left + target.width / 2) * 100}%`
    : '50%';
  const originY = target
    ? `${(target.top + target.height / 2) * 100}%`
    : '50%';

  let scale = 1;
  if (mode === 'in') {
    scale = entering
      ? 1 + zoomAmount * (1 - presentationProgress)
      : 1 - zoomAmount * presentationProgress;
  } else {
    scale = entering
      ? 1 - zoomAmount * (1 - presentationProgress)
      : 1 + zoomAmount * presentationProgress;
  }

  const opacity = entering
    ? 0.85 + presentationProgress * 0.15
    : 1 - presentationProgress * 0.25;

  return (
    <AbsoluteFill
      style={{
        transform: makeTransform([scaleT(scale)]),
        transformOrigin: `${originX} ${originY}`,
        opacity,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const scaleSlide = (props: ScaleSlideProps = {}): TransitionPresentation<ScaleSlideProps> => ({
  component: ScaleSlidePresentation,
  props,
});

const zoom = (props: ZoomProps): TransitionPresentation<ZoomProps> => ({
  component: ZoomPresentation,
  props,
});

function getTransitionPresentation(transition: {
  type: string;
  target?: ZoomTarget;
}): TransitionPresentation<any> {
  switch (transition.type) {
    case 'slide':
      return slide({direction: 'from-right'});
    case 'wipe':
      return wipe({direction: 'from-left'});
    case 'scale-rotate':
    case 'scale-slide':
      return scaleSlide();
    case 'zoom-in':
      return zoom({mode: 'in', amount: 0.2});
    case 'zoom-out':
      return zoom({mode: 'out', amount: 0.2});
    case 'camera-zoom':
      return zoom({mode: 'in', amount: 0.25, target: transition.target});
    case 'fade':
    default:
      return fade();
  }
}

function resolveAudioSrc(src: string): string {
  if (src.startsWith('/') || src.startsWith('http')) {
    return src;
  }
  return staticFile(src);
}

export const VideoFromManifest: React.FC<Props> = ({manifest}) => {
  const {fps} = useVideoConfig();
  const theme = normalizeTheme(manifest.theme);

  useEffect(() => {
    const cleanups: (() => void)[] = [];

    if (manifest.music?.cached) {
      cleanups.push(preloadAudio(resolveAudioSrc(manifest.music.cached)));
    }

    for (const scene of manifest.scenes) {
      for (const cue of scene.audio ?? []) {
        if (cue.cached) {
          cleanups.push(preloadAudio(resolveAudioSrc(cue.cached)));
        }
      }
    }

    return () => cleanups.forEach((fn) => fn());
  }, [manifest]);

  return (
    <AbsoluteFill style={{backgroundColor: theme.bgColor}}>
      {/* Global background music */}
      {manifest.music?.cached && (
        <Audio
          src={resolveAudioSrc(manifest.music.cached)}
          volume={manifest.music.volume ?? 0.15}
        />
      )}

      {/* Scenes rendered via TransitionSeries */}
      <TransitionSeries>
        {manifest.scenes.map((scene, i) => {
          const SceneComponent = SCENE_REGISTRY[scene.type];
          if (!SceneComponent) {
            console.warn(`Unknown scene type: ${scene.type}`);
            return null;
          }

          const durationInFrames = msToFrames(scene.durationMs, fps);
          const transition = scene.transition;
          const transitionDurationInFrames = transition
            ? msToFrames(transition.durationMs, fps)
            : 0;

          return (
            <React.Fragment key={scene.id}>
              {/* Transition between scenes (not before first scene) */}
              {i > 0 &&
                transition &&
                transition.type !== 'none' &&
                transitionDurationInFrames > 0 && (
                <TransitionSeries.Transition
                  presentation={getTransitionPresentation(transition)}
                  timing={linearTiming({
                    durationInFrames: transitionDurationInFrames,
                  })}
                />
              )}

              <TransitionSeries.Sequence durationInFrames={durationInFrames}>
                <AbsoluteFill>
                  {/* Per-scene audio (SFX) */}
                  {(scene.audio ?? [])
                    .filter((cue) => cue.cached)
                    .map((cue, j) => (
                      <Sequence
                        key={`audio-${scene.id}-${j}`}
                        from={msToFrames(cue.triggerMs, fps)}
                        durationInFrames={cue.durationS != null ? Math.ceil(cue.durationS * fps) : Infinity}
                        layout="none"
                      >
                        <Audio
                          src={resolveAudioSrc(cue.cached!)}
                          volume={cue.volume}
                        />
                      </Sequence>
                    ))}

                  {/* Scene visual content */}
                  <SceneComponent
                    data={scene.data}
                    theme={theme}
                    durationMs={scene.durationMs}
                  />
                </AbsoluteFill>
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}
      </TransitionSeries>
      <NoiseGrain />
    </AbsoluteFill>
  );
};
