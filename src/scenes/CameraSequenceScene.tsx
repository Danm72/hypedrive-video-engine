import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Trail} from '@remotion/motion-blur';
import {getCameraTransform, type CameraKeyframe} from '../lib/camera';
import {SPRING_PRESETS} from '../lib/springs';
import {makeTransform, scale as scaleT, translateX as translateXT, translateY as translateYT} from '@remotion/animation-utils';
import {SCENE_REGISTRY, type SceneProps} from './index';

type PositionedElement = {
  id?: string;
  type: string;
  position: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  data?: Record<string, unknown>;
  animateIn?: boolean;
  enterAtMs?: number;
  exitAtMs?: number | null;
};

const ENTRY_SPRING = SPRING_PRESETS.quickEnter;

const intersects = (
  a: {left: number; top: number; width: number; height: number},
  b: {left: number; top: number; width: number; height: number},
): boolean => {
  return (
    a.left < b.left + b.width &&
    a.left + a.width > b.left &&
    a.top < b.top + b.height &&
    a.top + a.height > b.top
  );
};

export const CameraSequenceScene: React.FC<SceneProps> = ({data, theme, durationMs}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();

  const canvasWidth = (data.canvasWidth as number) || width * 2;
  const canvasHeight = (data.canvasHeight as number) || height * 2;
  const keyframes = (data.keyframes as CameraKeyframe[]) || [];
  const elements = (data.elements as PositionedElement[]) || [];
  const backgroundColor = (data.bgColor as string) || theme.bgColor;

  const {scale, translateX, translateY, view} = getCameraTransform({
    frame,
    fps,
    keyframes,
    viewportWidth: width,
    viewportHeight: height,
    canvasWidth,
    canvasHeight,
  });

  const prevCamera = getCameraTransform({
    frame: Math.max(0, frame - 1),
    fps,
    keyframes,
    viewportWidth: width,
    viewportHeight: height,
    canvasWidth,
    canvasHeight,
  });

  const velocity = Math.abs(translateX - prevCamera.translateX) + Math.abs(translateY - prevCamera.translateY) + Math.abs(scale - prevCamera.scale) * 100;
  const isMoving = velocity > 2;

  const canvasContent = (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: canvasWidth,
        height: canvasHeight,
        transformOrigin: '0 0',
        transform: makeTransform([translateXT(translateX), translateYT(translateY), scaleT(scale)]),
      }}
    >
      {elements.map((element, i) => {
        const SceneComponent = SCENE_REGISTRY[element.type];
        if (!SceneComponent) {
          return null;
        }

        const position = element.position;
        const visibilityPadding = 0.08;
        const paddedView = {
          left: Math.max(0, view.left - visibilityPadding),
          top: Math.max(0, view.top - visibilityPadding),
          width: Math.min(1, view.width + visibilityPadding * 2),
          height: Math.min(1, view.height + visibilityPadding * 2),
        };
        const isNearCamera = intersects(position, paddedView);

        // Early exit: skip spring computation for off-camera elements that haven't entered yet
        const enterAtFrames = Math.round(((element.enterAtMs ?? 0) / 1000) * fps);
        if (!isNearCamera && frame < enterAtFrames) {
          return null;
        }

        const animateIn = element.animateIn !== false;
        const enterProgress = animateIn
          ? spring({
              frame: frame - enterAtFrames,
              fps,
              config: ENTRY_SPRING,
            })
          : 1;

        const exitAtMs = element.exitAtMs;
        const exitProgress =
          typeof exitAtMs === 'number'
            ? spring({
                frame: frame - Math.round((exitAtMs / 1000) * fps),
                fps,
                config: ENTRY_SPRING,
              })
            : 0;

        const opacity = Math.max(0, Math.min(1, enterProgress - exitProgress));
        const localScale = animateIn
          ? 0.96 + Math.max(0, Math.min(1, enterProgress)) * 0.04
          : 1;

        if (!isNearCamera && opacity <= 0.01) {
          return null;
        }

        return (
          <div
            key={element.id || `${element.type}-${i}`}
            style={{
              position: 'absolute',
              left: `${position.left * 100}%`,
              top: `${position.top * 100}%`,
              width: `${position.width * 100}%`,
              height: `${position.height * 100}%`,
              opacity,
              transform: makeTransform([scaleT(localScale)]),
              transformOrigin: 'center center',
              overflow: 'hidden',
            }}
          >
            <SceneComponent
              data={animateIn ? (element.data || {}) : {...(element.data || {}), animateIn: false}}
              theme={theme}
              durationMs={durationMs}
            />
          </div>
        );
      })}
    </div>
  );

  return (
    <AbsoluteFill style={{backgroundColor, overflow: 'hidden'}}>
      {isMoving ? (
        <Trail layers={6} lagInFrames={0.3} trailOpacity={0.5}>
          {canvasContent}
        </Trail>
      ) : (
        canvasContent
      )}
    </AbsoluteFill>
  );
};
