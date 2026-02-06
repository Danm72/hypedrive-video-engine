type SceneType = 'title-card' | 'split-intro' | 'animated-card';

export function getTextContainerWidth(params: {
  videoWidth: number;
  scene: SceneType;
  panelWidth?: number;
  padding?: number;
}): number {
  const {videoWidth, scene, panelWidth = 0.55, padding = 0} = params;

  switch (scene) {
    case 'title-card':
      // Title card: text is centered, roughly 80% of video width
      return videoWidth * 0.8 - padding * 2;
    case 'split-intro':
      // Split intro: text side is (1 - panelWidth) of the container
      return videoWidth * (1 - panelWidth) - padding * 2 - 48; // account for padding/gap
    case 'animated-card':
      // Animated card: 84% width card, text uses maxWidth 78%
      return videoWidth * 0.84 * 0.78 - 148; // account for card padding
    default:
      return videoWidth * 0.8;
  }
}
