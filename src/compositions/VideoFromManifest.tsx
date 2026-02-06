import React from 'react';
import {AbsoluteFill, Audio, Sequence, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import type {VideoManifest, Scene} from '../types/manifest';
import {SCENE_REGISTRY} from '../scenes';
import {msToFrames} from '../lib/timing';

type SceneOffset = {startFrame: number; durationInFrames: number};

type Props = {
  manifest: VideoManifest & {
    _sceneOffsets?: SceneOffset[];
  };
};

function getTransitionPresentation(type: string) {
  switch (type) {
    case 'slide':
      return slide();
    case 'wipe':
      return wipe();
    case 'fade':
    default:
      return fade();
  }
}

function resolveAudioSrc(src: string): string {
  // Absolute paths are used as-is, relative paths go through public/
  if (src.startsWith('/') || src.startsWith('http')) {
    return src;
  }
  // For paths relative to public/, Remotion handles via staticFile-like resolution
  return src;
}

export const VideoFromManifest: React.FC<Props> = ({manifest}) => {
  const {fps} = useVideoConfig();

  return (
    <AbsoluteFill style={{backgroundColor: manifest.theme.bgColor}}>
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

          return (
            <React.Fragment key={scene.id}>
              {/* Transition between scenes (not before first scene) */}
              {i > 0 && transition && transition.type !== 'none' && (
                <TransitionSeries.Transition
                  presentation={getTransitionPresentation(transition.type)}
                  timing={linearTiming({
                    durationInFrames: msToFrames(transition.durationMs, fps),
                  })}
                />
              )}

              <TransitionSeries.Sequence durationInFrames={durationInFrames}>
                <AbsoluteFill>
                  {/* Per-scene audio (SFX) */}
                  {scene.audio
                    .filter((cue) => cue.cached)
                    .map((cue, j) => (
                      <Sequence
                        key={`audio-${scene.id}-${j}`}
                        from={msToFrames(cue.triggerMs, fps)}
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
                    theme={manifest.theme}
                    durationMs={scene.durationMs}
                  />
                </AbsoluteFill>
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
