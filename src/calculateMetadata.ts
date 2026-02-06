import type {CalculateMetadataFunction} from 'remotion';
import type {VideoManifest} from './types/manifest';
import {totalDurationInFrames, computeSceneOffsets} from './lib/timing';

type Props = {
  manifest: VideoManifest;
};

export const calculateMetadata: CalculateMetadataFunction<Props> = async ({
  props,
}) => {
  const {manifest} = props;
  const fps = manifest.meta.fps;
  const durationInFrames = totalDurationInFrames(manifest.scenes, fps);
  const sceneOffsets = computeSceneOffsets(manifest.scenes, fps);

  return {
    durationInFrames,
    fps,
    width: manifest.meta.width,
    height: manifest.meta.height,
    props: {
      manifest: {
        ...manifest,
        _sceneOffsets: sceneOffsets,
      },
    },
  };
};
