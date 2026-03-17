<script lang="ts" module>
	import type { WinLevel } from '../game/typesEmitterEvent';

	export type EmitterEventResult =
		| { type: 'resultPanelShow' }
		| { type: 'resultPanelUpdate'; amount: number; winLevel: WinLevel }
		| { type: 'resultPanelFinal'; amount: number }
		| { type: 'resultPanelHide' };
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { Sprite, Container, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { WIN_LEVELS } from '../game/constants';
	import { i18nDerived } from '../i18n/i18nDerived';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();

	let visible = $state(false);
	let amount = $state(0);
	let displayAmount = $state(0);
	let winLevel = $state<WinLevel>(0);
	let isFinal = $state(false);
	let pulseTime = $state(0);

	// Animate amount counting up
	$effect(() => {
		if (amount === 0) {
			displayAmount = 0;
			return;
		}

		const startAmount = untrack(() => displayAmount);
		const targetAmount = amount;
		const duration = 500;
		const startTime = performance.now();
		let rafId: number;

		const animate = (now: number) => {
			const elapsed = now - startTime;
			const progress = Math.min(elapsed / duration, 1);

			// Ease out cubic
			const eased = 1 - Math.pow(1 - progress, 3);
			displayAmount = startAmount + (targetAmount - startAmount) * eased;

			if (progress < 1) {
				rafId = requestAnimationFrame(animate);
			}
		};

		rafId = requestAnimationFrame(animate);

		return () => cancelAnimationFrame(rafId);
	});

	// Pulse animation for big wins
	$effect(() => {
		if (!visible || winLevel < WIN_LEVELS.BIG) return;

		let rafId: number;
		const tick = () => {
			pulseTime = Date.now() / 1000;
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		return () => cancelAnimationFrame(rafId);
	});

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		resultPanelShow: () => {
			visible = true;
			isFinal = false;
		},
		resultPanelUpdate: (event) => {
			amount = event.amount;
			winLevel = event.winLevel;
			visible = true;
		},
		resultPanelFinal: (event) => {
			amount = event.amount;
			isFinal = true;
		},
		resultPanelHide: () => {
			visible = false;
			amount = 0;
			displayAmount = 0;
			winLevel = 0;
			isFinal = false;
		},
	});

	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const isPortraitMobile = $derived(canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width);
	const isShortLandscape = $derived(canvasSizes.height < 380 && canvasSizes.width > canvasSizes.height);

	// Win label color (warm brown, contrasts with gold board)
	const WIN_LABEL_COLOR = 0x8b4513;

	const winLabels = $derived({
		0: '',
		1: i18nDerived.niceWin(),
		2: i18nDerived.greatWin(),
		3: i18nDerived.bigWin(),
		4: i18nDerived.megaWin(),
	});

	const pulseScale = $derived(winLevel >= WIN_LEVELS.BIG ? 1 + Math.sin(pulseTime * 3) * 0.05 : 1);

	// Board inner content area (inside gold frame)
	const BOARD_W = 500;
	const BOARD_H = 315;
	const INNER_W = 400; // usable content width

	const responsiveScale = $derived.by(() => {
		if (!isPortraitMobile && !isShortLandscape) return 1;
		const maxByWidth = (canvasSizes.width * (isPortraitMobile ? 0.78 : 0.62)) / BOARD_W;
		const maxByHeight = (canvasSizes.height * (isPortraitMobile ? 0.3 : 0.26)) / BOARD_H;
		return Math.min(1, maxByWidth, maxByHeight);
	});
	const panelScale = $derived(responsiveScale * pulseScale);
	const panelY = $derived.by(() => {
		if (isPortraitMobile) return canvasSizes.height * 0.31;
		if (isShortLandscape) return canvasSizes.height * 0.44;
		return canvasSizes.height / 2;
	});

	// Scale BitmapNumber to fit within board
	const numberText = $derived(`${displayAmount.toFixed(2)}x`);
	const labelFontSize = $derived(
		isPortraitMobile ? REM * 1.45 : isShortLandscape ? REM * 1.15 : REM * 1.8,
	);
	const youWonFontSize = $derived(
		isPortraitMobile ? REM * 1.1 : isShortLandscape ? REM * 0.9 : REM * 1.35,
	);
	const baseHeight = $derived.by(() => {
		if (isPortraitMobile) return winLevel >= WIN_LEVELS.BIG ? 58 : 50;
		if (isShortLandscape) return winLevel >= WIN_LEVELS.BIG ? 42 : 36;
		return winLevel >= WIN_LEVELS.BIG ? 70 : 60;
	});
	const numberScale = $derived.by(() => {
		// Estimate total width: each char ≈ 0.8 * height, dot/x slightly different
		const charCount = numberText.length;
		const estimatedWidth = charCount * baseHeight * 0.72;
		if (estimatedWidth > INNER_W) {
			return INNER_W / estimatedWidth;
		}
		return 1;
	});
</script>

{#if visible && amount > 0}
	<Container x={canvasSizes.width / 2} y={panelY} scale={panelScale}>
		<!-- Gold table background -->
		<Sprite key="tableWin" width={BOARD_W} height={BOARD_H} anchor={0.5} />

		<!-- Win level label (above multiplier) -->
		{#if winLevel > 0}
			<Text
				y={0}
				anchor={{ x: 0.5, y: 0.5 }}
				text={winLabels[winLevel]}
				style={{
					fontFamily: 'Bungee',
					fontSize: labelFontSize,
					fontWeight: '400',
					fill: WIN_LABEL_COLOR,
					letterSpacing: 3,
				}}
			/>
		{/if}

		<!-- Bitmap multiplier display -->
		<Container y={winLevel > 0 ? 20 : -5} x={0} scale={numberScale}>
			<BitmapNumber
				text={numberText}
				height={baseHeight}
				anchor={0.5}
			/>
		</Container>

		<!-- "You Won" label below multiplier (only when no win level label) -->
		{#if winLevel === 0}
			<Text
				y={70}
				anchor={{ x: 0.5, y: 0.5 }}
				text={i18nDerived.youWon()}
				style={{
					fontFamily: 'Bungee',
					fontSize: youWonFontSize,
					fontWeight: '400',
					fill: WIN_LABEL_COLOR,
					letterSpacing: 2,
				}}
			/>
		{/if}
	</Container>
{/if}
