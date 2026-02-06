import React from 'react';
import {interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {makeTransform, translateY as translateYT, scale} from '@remotion/animation-utils';

type Props = {
	spriteSheet?: string;
	frameWidth?: number;
	frameHeight?: number;
	frameCount?: number;
	framesPerSecond?: number;
	scale?: number;
	reactionAtMs?: number;
};

function resolveSpritePath(spriteSheet: string): string {
	if (spriteSheet.startsWith('/') || spriteSheet.startsWith('http')) {
		return spriteSheet;
	}

	return staticFile(spriteSheet);
}

export const PixelMascot: React.FC<Props> = ({
	spriteSheet = 'sprites/claude-mascot.png',
	frameWidth = 32,
	frameHeight = 32,
	frameCount = 4,
	framesPerSecond = 7,
	scale: pixelScale = 2,
	reactionAtMs,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();

	// --- Sprite sheet cycling ---
	const animationFrame =
		Math.floor((frame / fps) * framesPerSecond) % frameCount;
	const spriteSrc = resolveSpritePath(spriteSheet);

	const mascotWidth = frameWidth * pixelScale;
	const mascotHeight = frameHeight * pixelScale;

	// ===== STATE 1: Idle — subtle breathing =====
	const breathePhase = Math.sin(2 * Math.PI * (frame / fps) / 2.0);
	const breatheScaleY = interpolate(breathePhase, [-1, 1], [0.98, 1.02], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// ===== STATE 2: Reaction (hop) =====
	const reactionFrame = reactionAtMs != null ? Math.ceil((reactionAtMs / 1000) * fps) : -1;
	const reactionLocal = Math.max(0, frame - reactionFrame);
	const hasReaction = reactionFrame >= 0 && frame >= reactionFrame;
	const reactionSpring = hasReaction
		? spring({
				frame: reactionLocal,
				fps,
				config: {damping: 10, mass: 0.4, stiffness: 180},
			})
		: 0;
	const reactionY = interpolate(
		reactionSpring,
		[0, 0.5, 1],
		[0, -8, 0],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		},
	);

	return (
		<div
			style={{
				position: 'relative',
				width: mascotWidth,
				height: mascotHeight,
			}}
		>
			{/* Sprite (with idle breathing + reaction) */}
			<div
				style={{
					width: mascotWidth,
					height: mascotHeight,
					backgroundImage: `url(${spriteSrc})`,
					backgroundRepeat: 'no-repeat',
					backgroundPositionX: `${-animationFrame * frameWidth * pixelScale}px`,
					backgroundPositionY: '0px',
					backgroundSize: `${frameWidth * frameCount * pixelScale}px ${frameHeight * pixelScale}px`,
					imageRendering: 'pixelated',
					transform: makeTransform([translateYT(reactionY), scale(1, breatheScaleY)]),
					transformOrigin: 'center bottom',
				}}
			/>
		</div>
	);
};
