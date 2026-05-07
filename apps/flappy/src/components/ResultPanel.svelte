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
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { WIN_LEVELS } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();

	let visible = $state(false);
	let amount = $state(0);
	let displayAmount = $state(0);
	let winLevel = $state<WinLevel>(0);
	let isFinal = $state(false);
	let pulseTime = $state(0);

	$effect(() => {
		const startAmount = untrack(() => displayAmount);
		const targetAmount = amount;
		if (targetAmount === startAmount) return;
		const duration = 500;
		const startTime = performance.now();
		let rafId: number;

		const animate = (now: number) => {
			const elapsed = now - startTime;
			const progress = Math.min(elapsed / duration, 1);
			const eased = 1 - Math.pow(1 - progress, 3);
			displayAmount = startAmount + (targetAmount - startAmount) * eased;
			if (progress < 1) rafId = requestAnimationFrame(animate);
		};

		rafId = requestAnimationFrame(animate);
		return () => cancelAnimationFrame(rafId);
	});

	$effect(() => {
		if (!visible) return;
		let rafId: number;
		const tick = () => {
			pulseTime = Date.now() / 1000;
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(rafId);
	});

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
	const isPortraitMobile = $derived(
		canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width,
	);
	const isShortLandscape = $derived(
		canvasSizes.height < 380 && canvasSizes.width > canvasSizes.height,
	);
	const isCrash = $derived(stateGame.crashed && amount <= 0);
	const shouldShow = $derived(visible && (amount > 0 || isCrash || isFinal));
	const isBig = $derived(winLevel >= WIN_LEVELS.BIG && amount > 0);
	const panelW = $derived(isPortraitMobile ? 300 : isShortLandscape ? 340 : isBig ? 520 : 430);
	const panelH = $derived(isPortraitMobile ? 190 : isShortLandscape ? 174 : isBig ? 300 : 240);
	const scale = $derived.by(() => {
		const maxW = (canvasSizes.width * (isPortraitMobile ? 0.86 : 0.72)) / panelW;
		const maxH =
			(canvasSizes.height * (isShortLandscape ? 0.62 : isPortraitMobile ? 0.36 : 0.58)) / panelH;
		return Math.min(1, maxW, maxH) * (isBig ? 1 + Math.sin(pulseTime * 3) * 0.025 : 1);
	});
	const panelY = $derived.by(() => {
		if (isPortraitMobile) return canvasSizes.height * 0.36;
		if (isShortLandscape) return canvasSizes.height * 0.45;
		return canvasSizes.height * 0.46;
	});
	const title = $derived.by(() => {
		if (isCrash) return i18nDerived.t('CRASHED');
		if (isBig) return i18nDerived.bigWin();
		if (winLevel > 0) {
			const labels: Record<number, string> = {
				1: i18nDerived.niceWin(),
				2: i18nDerived.greatWin(),
				3: i18nDerived.bigWin(),
				4: i18nDerived.megaWin(),
			};
			return labels[winLevel] ?? i18nDerived.youWon();
		}
		return i18nDerived.t('CASHED_OUT');
	});
	const numberText = $derived(isCrash ? '0.00x' : `${displayAmount.toFixed(2)}x`);
	const numberHeight = $derived(isPortraitMobile ? 46 : isShortLandscape ? 44 : isBig ? 82 : 64);
	const titleFont = $derived(isPortraitMobile ? 18 : isShortLandscape ? 16 : isBig ? 26 : 20);
	const subFont = $derived(isPortraitMobile ? 10 : isShortLandscape ? 9 : 12);

	const drawScrim = (g: any) => {
		g.clear();
		g.rect(0, 0, canvasSizes.width, canvasSizes.height);
		g.fill({
			color: isCrash ? 0x000000 : isBig ? 0x170033 : 0x0a0818,
			alpha: isCrash ? 0.58 : isBig ? 0.5 : 0.38,
		});
	};

	const drawRays = (g: any) => {
		g.clear();
		if (!isBig) return;
		const radius = Math.max(canvasSizes.width, canvasSizes.height) * 0.75;
		for (let i = 0; i < 24; i++) {
			const a0 = (i / 24) * Math.PI * 2 + pulseTime * 0.35;
			const a1 = a0 + Math.PI / 48;
			g.poly([
				0,
				0,
				Math.cos(a0) * radius,
				Math.sin(a0) * radius,
				Math.cos(a1) * radius,
				Math.sin(a1) * radius,
			]);
			g.fill({ color: 0xffd166, alpha: 0.11 });
		}
	};

	const drawPanel = (g: any) => {
		g.clear();
		const r = isPortraitMobile || isShortLandscape ? 18 : 24;
		g.roundRect(-panelW / 2, -panelH / 2 + 8, panelW, panelH, r);
		g.fill({ color: 0x000000, alpha: 0.34 });
		g.roundRect(-panelW / 2, -panelH / 2, panelW, panelH, r);
		g.fill({ color: isCrash ? 0x4e0d08 : 0x1d1464, alpha: 0.98 });
		g.stroke({ color: isCrash ? 0xd62a1f : 0x6b3d05, width: isPortraitMobile ? 4 : 6 });
		g.roundRect(-panelW / 2 + 6, -panelH / 2 + 6, panelW - 12, panelH - 12, Math.max(4, r - 5));
		g.stroke({ color: isCrash ? 0xff5a4e : 0xffd166, width: isPortraitMobile ? 2 : 3, alpha: 0.9 });
		g.roundRect(-panelW / 2 + 10, -panelH / 2 + 10, panelW - 20, panelH * 0.28, Math.max(4, r - 8));
		g.fill({ color: 0xffffff, alpha: 0.1 });
	};
</script>

{#if shouldShow}
	<Graphics draw={drawScrim} />
	<Container x={canvasSizes.width / 2} y={canvasSizes.height / 2}>
		<Graphics draw={drawRays} />
	</Container>
	<Container x={canvasSizes.width / 2} y={panelY} {scale}>
		<Graphics draw={drawPanel} />
		{#if isBig}
			<Text
				text="★★★"
				y={-panelH * 0.34}
				anchor={{ x: 0.5, y: 0.5 }}
				style={{
					fontFamily: 'Bungee',
					fontSize: titleFont,
					fontWeight: '400',
					letterSpacing: 8,
					fill: 0xffd166,
					stroke: { color: 0x6b3d05, width: 3 },
				}}
			/>
		{/if}
		<Text
			text={title}
			y={isBig ? -panelH * 0.18 : -panelH * 0.25}
			anchor={{ x: 0.5, y: 0.5 }}
			style={{
				fontFamily: 'Bungee',
				fontSize: titleFont,
				fontWeight: '400',
				letterSpacing: isPortraitMobile ? 2 : 4,
				fill: isCrash ? 0xffd7cf : 0xffd166,
				stroke: { color: isCrash ? 0x6b1208 : 0x2a0a6b, width: 3 },
			}}
		/>
		<Container y={isBig ? panelH * 0.06 : panelH * 0.06}>
			<BitmapNumber text={numberText} height={numberHeight} anchor={0.5} />
		</Container>
		<Text
			text={isCrash ? i18nDerived.t('BET_LOST') : i18nDerived.youWon()}
			y={panelH * 0.32}
			anchor={{ x: 0.5, y: 0.5 }}
			style={{
				fontFamily: 'Bungee',
				fontSize: subFont,
				fontWeight: '400',
				letterSpacing: 2,
				fill: isCrash ? 0xffc3b9 : 0xfff8e8,
				stroke: { color: isCrash ? 0x6b1208 : 0x2a0a6b, width: 2 },
			}}
		/>
	</Container>
{/if}
