export function msToFrames(ms: number, fps: number): number {
  return Math.ceil((ms / 1000) * fps);
}

export function framesToMs(frames: number, fps: number): number {
  return Math.round((frames / fps) * 1000);
}

export function computeSceneOffsets(
  scenes: Array<{
    durationMs: number;
    transition?: {type?: string; durationMs?: number};
  }>,
  fps: number,
): Array<{startFrame: number; durationInFrames: number}> {
  let currentFrame = 0;
  return scenes.map((scene, index) => {
    const startFrame = currentFrame;
    const durationInFrames = msToFrames(scene.durationMs, fps);
    currentFrame += durationInFrames;

    const nextTransition = scenes[index + 1]?.transition;
    if (nextTransition && nextTransition.type !== 'none') {
      const overlapFrames = msToFrames(nextTransition.durationMs ?? 0, fps);
      currentFrame -= Math.floor(overlapFrames / 2);
    }

    return {startFrame, durationInFrames};
  });
}

export function totalDurationInFrames(
  scenes: Array<{durationMs: number}>,
  fps: number,
): number {
  return scenes.reduce((sum, scene) => sum + msToFrames(scene.durationMs, fps), 0);
}
