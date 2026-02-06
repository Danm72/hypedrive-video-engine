import React from 'react';
import {interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {makeTransform, translateY as translateYT, scale, rotate as rotateT} from '@remotion/animation-utils';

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

	// --- Sprite sheet cycling (preserved from original) ---
	const animationFrame =
		Math.floor((frame / fps) * framesPerSecond) % frameCount;
	const spriteSrc = resolveSpritePath(spriteSheet);

	// --- 1. Bouncing bob ---
	const bouncePeriod = 0.8; // seconds
	const bouncePhase = Math.sin(
		2 * Math.PI * (frame / fps) / bouncePeriod,
	);
	const bobAmplitude = 4; // pixels
	const bobY = bouncePhase * bobAmplitude;

	// --- 2. Squash & stretch (synced with bounce) ---
	// bouncePhase: +1 = top of bounce, -1 = bottom of bounce
	const squashX = interpolate(bouncePhase, [-1, 1], [1.08, 0.94], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const squashY = interpolate(bouncePhase, [-1, 1], [0.92, 1.06], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// --- 3. Wobble (different frequency) ---
	const wobblePeriod = 1.2; // seconds
	const wobbleDeg =
		Math.sin(2 * Math.PI * (frame / fps) / wobblePeriod) * 3;

	// --- 5. Reaction jump ---
	const reactionFrame =
		reactionAtMs !== undefined
			? Math.ceil((reactionAtMs / 1000) * fps)
			: -1;
	const reactionLocal = Math.max(0, frame - reactionFrame);
	const reactionSpring =
		reactionFrame >= 0 && frame >= reactionFrame
			? spring({
					frame: reactionLocal,
					fps,
					config: {damping: 8, mass: 0.3, stiffness: 200},
				})
			: 0;
	const reactionY = interpolate(
		reactionSpring,
		[0, 0.5, 1],
		[0, -12, 0],
		{
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
		},
	);

	// --- Compose mascot transform ---
	const totalTranslateY = bobY + reactionY;
	const mascotTransform = makeTransform([
		translateYT(totalTranslateY),
		scale(squashX, squashY),
		rotateT(wobbleDeg, 'deg'),
	]);

	// --- 4. Shadow ---
	const mascotWidth = frameWidth * pixelScale;
	const mascotHeight = frameHeight * pixelScale;
	const shadowWidth = mascotWidth * 0.6;
	const shadowHeight = 6;
	// Shadow scaleX: wider when mascot is higher (positive bobY), narrower when lower
	const shadowScaleX = interpolate(bouncePhase, [-1, 1], [0.7, 1.3], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	// Shadow opacity: dimmer when mascot is further away (higher)
	const shadowOpacity = interpolate(bouncePhase, [-1, 1], [0.3, 0.15], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<div
			style={{
				position: 'relative',
				width: mascotWidth,
				height: mascotHeight + shadowHeight,
			}}
		>
			{/* Shadow ellipse */}
			<div
				style={{
					position: 'absolute',
					bottom: 0,
					left: (mascotWidth - shadowWidth) / 2,
					width: shadowWidth,
					height: shadowHeight,
					borderRadius: '50%',
					backgroundColor: `rgba(0,0,0,${shadowOpacity})`,
					transform: makeTransform([scale(shadowScaleX, 1)]),
					transformOrigin: 'center center',
				}}
			/>
			{/* Mascot sprite */}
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
					transform: mascotTransform,
					transformOrigin: 'center bottom',
				}}
			/>
		</div>
	);
};
