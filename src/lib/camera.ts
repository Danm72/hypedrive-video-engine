import {Easing, interpolate, spring} from 'remotion';
import {SPRING_PRESETS} from './springs';

export type CameraView = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type CameraKeyframe = {
  atMs: number;
  view: CameraView;
  easing?: 'spring' | 'linear' | 'ease-out';
};

export type CameraTransform = {
  view: CameraView;
  scale: number;
  translateX: number;
  translateY: number;
};

const DEFAULT_VIEW: CameraView = {
  left: 0,
  top: 0,
  width: 1,
  height: 1,
};

const CAMERA_SPRING = SPRING_PRESETS.standardEnter;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const clampView = (view: CameraView): CameraView => {
  const width = clamp(view.width, 0.05, 1);
  const height = clamp(view.height, 0.05, 1);
  const left = clamp(view.left, 0, 1 - width);
  const top = clamp(view.top, 0, 1 - height);
  return {left, top, width, height};
};

const lerp = (from: number, to: number, progress: number): number =>
  from + (to - from) * progress;

const interpolateView = (from: CameraView, to: CameraView, progress: number): CameraView => {
  return clampView({
    left: lerp(from.left, to.left, progress),
    top: lerp(from.top, to.top, progress),
    width: lerp(from.width, to.width, progress),
    height: lerp(from.height, to.height, progress),
  });
};

const getTransitionProgress = ({
  frame,
  startFrame,
  endFrame,
  fps,
  easing,
}: {
  frame: number;
  startFrame: number;
  endFrame: number;
  fps: number;
  easing: CameraKeyframe['easing'];
}): number => {
  const durationInFrames = Math.max(1, endFrame - startFrame);
  const localFrame = clamp(frame - startFrame, 0, durationInFrames);

  if (easing === 'spring') {
    return clamp(
      spring({
        frame: localFrame,
        fps,
        durationInFrames,
        config: CAMERA_SPRING,
      }),
      0,
      1.08,
    );
  }

  const linear = interpolate(localFrame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  if (easing === 'ease-out') {
    return Easing.out(Easing.ease)(linear);
  }

  return linear;
};

const getCameraView = (
  frame: number,
  fps: number,
  keyframes: CameraKeyframe[],
): CameraView => {
  if (keyframes.length === 0) {
    return DEFAULT_VIEW;
  }

  const sorted = [...keyframes].sort((a, b) => a.atMs - b.atMs);
  if (sorted.length === 1) {
    return clampView(sorted[0].view);
  }

  const frameMs = (frame / fps) * 1000;
  if (frameMs <= sorted[0].atMs) {
    return clampView(sorted[0].view);
  }
  if (frameMs >= sorted[sorted.length - 1].atMs) {
    return clampView(sorted[sorted.length - 1].view);
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i];
    const to = sorted[i + 1];
    if (frameMs < from.atMs || frameMs > to.atMs) {
      continue;
    }

    const startFrame = Math.round((from.atMs / 1000) * fps);
    const endFrame = Math.round((to.atMs / 1000) * fps);
    const progress = getTransitionProgress({
      frame,
      startFrame,
      endFrame,
      fps,
      easing: to.easing || 'linear',
    });

    return interpolateView(clampView(from.view), clampView(to.view), progress);
  }

  return clampView(sorted[sorted.length - 1].view);
};

export function getCameraTransform({
  frame,
  fps,
  keyframes,
  viewportWidth,
  viewportHeight,
  canvasWidth,
  canvasHeight,
}: {
  frame: number;
  fps: number;
  keyframes: CameraKeyframe[];
  viewportWidth: number;
  viewportHeight: number;
  canvasWidth: number;
  canvasHeight: number;
}): CameraTransform {
  const view = getCameraView(frame, fps, keyframes);

  const viewWidthPx = canvasWidth * view.width;
  const viewHeightPx = canvasHeight * view.height;
  const viewCenterX = (view.left + view.width / 2) * canvasWidth;
  const viewCenterY = (view.top + view.height / 2) * canvasHeight;

  const scale = Math.min(
    viewportWidth / Math.max(1, viewWidthPx),
    viewportHeight / Math.max(1, viewHeightPx),
  );

  const translateX = viewportWidth / 2 - viewCenterX * scale;
  const translateY = viewportHeight / 2 - viewCenterY * scale;

  return {
    view,
    scale,
    translateX,
    translateY,
  };
}
