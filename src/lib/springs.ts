/** Shared spring configuration presets for consistent animation behavior. */
export const SPRING_PRESETS = {
  /** Standard entrance — used by Terminal, CodeBlock, VSCodePanel, camera system */
  standardEnter: {damping: 15, stiffness: 120, mass: 0.8},
  /** Gentle entrance — used by SplitIntroScene, TitleCardScene */
  gentleEnter: {damping: 18, stiffness: 100, mass: 1},
  /** Card entrance — slightly heavier than standard */
  cardEnter: {damping: 18, stiffness: 120, mass: 0.9},
  /** Quick snappy entrance — used by CameraSequenceScene elements */
  quickEnter: {damping: 12, stiffness: 150, mass: 0.6},
  /** Soft exit — used by AnimatedCard */
  softExit: {damping: 20, stiffness: 110, mass: 1},
} as const;
