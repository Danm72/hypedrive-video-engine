import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {fitText} from '@remotion/layout-utils';
import {
	makeTransform,
	translateX as translateXT,
} from '@remotion/animation-utils';
import {Terminal} from '../components/Terminal';
import {renderHighlightedText, parseHighlightedText} from '../lib/highlightText';
import {SPRING_PRESETS} from '../lib/springs';
import {msToFrames} from '../lib/timing';
import {getTextContainerWidth} from '../lib/useContainerWidth';
import type {SceneProps} from './index';

/**
 * TerminalHeroScene — a combined split-intro + terminal-typing scene.
 *
 * Phase 1 (0 → slideStartMs): Split layout with text on one side, terminal on the other.
 * Phase 2 (slideStartMs → spring settles): Text fades out, terminal slides to center.
 * Phase 3 (after slide): Typewriter typing in terminal input + command output.
 */
export const TerminalHeroScene: React.FC<SceneProps> = ({data, theme, durationMs}) => {
	const frame = useCurrentFrame();
	const {fps, width: videoWidth} = useVideoConfig();

	// --- Data props with defaults ---
	const title = (data.title as string) || '';
	const highlightLine = (data.highlightLine as string) || '';
	const subtitle = (data.subtitle as string) || '';
	const textSide = (data.textSide as 'left' | 'right') || 'right';
	const textAlign =
		(data.textAlign as 'left' | 'center' | 'right') ||
		(textSide === 'left' ? 'left' : 'right');

	const terminal = (data.terminal as {
		windowTitle: string;
		prompt: string;
		mascot: boolean;
		welcomeMessage: string;
		showInputArea: boolean;
		inputPlaceholder: string;
		inputValue: string;
		inputClearAfterMs?: number;
		mascotReactionAtMs?: number;
		commands: Array<{text: string; delayMs: number; isOutput?: boolean; color?: string; typewriter?: boolean}>;
	}) || {
		windowTitle: 'Terminal',
		prompt: '$ ',
		mascot: false,
		welcomeMessage: '',
		showInputArea: false,
		inputPlaceholder: '',
		inputValue: '',
		commands: [],
	};

	const panelWidth = (data.panelWidth as number) || 0.5;
	const gap = (data.gap as number) || 22;
	const panelPadding = (data.panelPadding as number) || 20;
	const bgColor = (data.bgColor as string) || theme.bgColor;

	const slideStartMs = (data.slideStartMs as number) ?? 3000;
	const typingStartMs = (data.typingStartMs as number) ?? 3200;

	// --- Phase 1: Entrance spring (same as SplitIntroScene) ---
	const introSpring = spring({
		frame,
		fps,
		config: SPRING_PRESETS.gentleEnter,
	});

	const textEnterX = interpolate(
		introSpring,
		[0, 1],
		[textSide === 'left' ? -30 : 30, 0],
		{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
	);

	const panelEnterX = interpolate(
		introSpring,
		[0, 1],
		[textSide === 'left' ? 24 : -24, 0],
		{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
	);

	// --- Phase 2: Slide spring ---
	const slideStartFrame = msToFrames(slideStartMs, fps);
	const slideLocalFrame = Math.max(0, frame - slideStartFrame);
	const slideSpring = spring({
		frame: slideLocalFrame,
		fps,
		config: SPRING_PRESETS.standardEnter,
	});

	// Text fades out during slide
	const textOpacity = interpolate(slideSpring, [0, 1], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// Calculate how far the terminal needs to slide to reach viewport center.
	// The text side + gap occupy (textWidthPx + gap) in the flex layout.
	// Sliding by half that distance centers the terminal panel.
	// Direction depends on which side the terminal starts on.
	const containerWidth = videoWidth - 2 * panelPadding;
	const textWidthPx = containerWidth * (1 - panelWidth) - gap;

	const centerOffsetPx =
		textSide === 'right'
			? // Terminal is on LEFT, slide RIGHT
				(textWidthPx + gap) / 2
			: // Terminal is on RIGHT, slide LEFT
				-(textWidthPx + gap) / 2;

	const slideOffset = interpolate(slideSpring, [0, 1], [0, centerOffsetPx], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// --- fitText for title/highlight/subtitle (same as SplitIntroScene) ---
	const textContainerWidth = getTextContainerWidth({
		videoWidth,
		scene: 'split-intro',
		panelWidth,
		padding: panelPadding,
	});
	const titleFontSize = Math.min(
		64,
		Math.max(
			24,
			fitText({
				text: title,
				withinWidth: textContainerWidth,
				fontFamily: theme.fontFamily,
				fontWeight: 600,
			}).fontSize,
		),
	);
	const highlightFontSize = highlightLine
		? Math.min(
				56,
				Math.max(
					24,
					fitText({
						text: highlightLine,
						withinWidth: textContainerWidth,
						fontFamily: theme.fontFamily,
						fontWeight: 700,
					}).fontSize,
				),
			)
		: 56;
	const subtitleFontSize = subtitle
		? Math.min(
				40,
				Math.max(
					24,
					fitText({
						text: subtitle,
						withinWidth: textContainerWidth,
						fontFamily: theme.fontFamily,
						fontWeight: 400,
					}).fontSize,
				),
			)
		: 40;

	// --- Text node (fades out during slide) ---
	const textNode = (
		<div
			style={{
				flex: 1 - panelWidth,
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				textAlign,
				transform: makeTransform([translateXT(textEnterX)]),
				opacity: introSpring * textOpacity,
			}}
		>
			<h1
				style={{
					margin: 0,
					fontFamily: theme.fontFamily,
					fontWeight: 600,
					fontSize: titleFontSize,
					lineHeight: 1.08,
					color: theme.textColor,
					whiteSpace: 'pre-line',
				}}
			>
				{renderHighlightedText(parseHighlightedText(title), theme.accentColor)}
			</h1>
			{highlightLine && (
				<div
					style={{
						marginTop: 10,
						fontFamily: theme.fontFamily,
						fontWeight: 700,
						fontSize: highlightFontSize,
						lineHeight: 1.05,
						color: theme.accentColor,
					}}
				>
					{renderHighlightedText(
						parseHighlightedText(highlightLine),
						theme.accentColor,
					)}
				</div>
			)}
			{subtitle && (
				<div
					style={{
						marginTop: 14,
						fontFamily: theme.fontFamily,
						fontWeight: 400,
						fontSize: subtitleFontSize,
						color: theme.textColor,
						opacity: 0.88,
					}}
				>
					{renderHighlightedText(
						parseHighlightedText(subtitle),
						theme.accentColor,
					)}
				</div>
			)}
		</div>
	);

	// --- Terminal panel (slides to center) ---
	// Combine the entrance translateX with the slide translateX
	const combinedTranslateX = panelEnterX + slideOffset;

	const panelNode = (
		<div
			style={{
				flex: panelWidth,
				minWidth: 0,
				position: 'relative',
				overflow: 'hidden',
				borderRadius: 14,
				transform: makeTransform([translateXT(combinedTranslateX)]),
				opacity: introSpring,
			}}
		>
			<Terminal
				commands={terminal.commands}
				prompt={terminal.prompt}
				bgColor="#181716"
				fontFamily={theme.fontFamily}
				monoFontFamily={theme.monoFontFamily || '"Fira Code", monospace'}
				accentColor={theme.accentColor}
				textColor={theme.textColor}
				windowTitle={terminal.windowTitle}
				width="100%"
				height="100%"
				mascot={terminal.mascot}
				welcomeMessage={terminal.welcomeMessage}
				showInputArea={terminal.showInputArea}
				inputPlaceholder={terminal.inputPlaceholder}
				inputValue={terminal.inputValue}
				inputClearAfterMs={terminal.inputClearAfterMs}
				mascotReactionAtMs={terminal.mascotReactionAtMs}
				inputTypewriter
				inputTypewriterDelayMs={typingStartMs}
				animateIn={false}
			/>
		</div>
	);

	return (
		<AbsoluteFill
			style={{
				backgroundColor: bgColor,
				padding: panelPadding,
			}}
		>
			<div
				style={{
					width: '100%',
					height: '100%',
					display: 'flex',
					alignItems: 'stretch',
					gap,
					flexDirection: textSide === 'left' ? 'row' : 'row-reverse',
				}}
			>
				{textNode}
				{panelNode}
			</div>
		</AbsoluteFill>
	);
};
