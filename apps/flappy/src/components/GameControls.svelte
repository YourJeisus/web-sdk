<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { onMount } from 'svelte';
	import { stateBet, stateConfig, stateModal } from 'state-shared';
	import { bookEventAmountToCurrencyString, numberToCurrencyString } from 'utils-shared/amount';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { stateGame } from '../game/stateGame.svelte';
	import { isAllSoundOff, toggleAllSound } from '../game/soundControls';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());

	const isCompact = $derived(canvasSizes.width < 780 || canvasSizes.height < 470);
	const isUltraShort = $derived(canvasSizes.height < 285 && canvasSizes.width > canvasSizes.height);
	const isPortraitMobile = $derived(canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width);
	const pad = $derived(isUltraShort ? 6 : isCompact ? 8 : 12);
	const chipH = $derived(isUltraShort ? 24 : isCompact ? 32 : 42);
	const chipW = $derived(isUltraShort ? 104 : isPortraitMobile ? 130 : isCompact ? 138 : 172);
	const chipGap = $derived(isUltraShort ? 5 : 8);
	const iconSize = $derived(isUltraShort ? 24 : isCompact ? 32 : 42);
	const topY = $derived(pad + chipH / 2);
	const iconY = $derived(pad + iconSize / 2);
	const showWinChip = $derived(canvasSizes.width >= 390 && !isUltraShort);
	const balanceStr = $derived(numberToCurrencyString(stateBet.balanceAmount));
	const winStr = $derived(bookEventAmountToCurrencyString(stateBet.winBookEventAmount));
	const menuDisabled = $derived(stateGame.isRoundActive);

	const isMuted = $derived(isAllSoundOff());
	const settingsOpen = $derived(stateModal.modal?.name === 'settings');

	const toggleSound = () => {
		toggleAllSound();
	};

	const toggleSettings = () => {
		if (menuDisabled) return;
		stateModal.modal = settingsOpen ? null : { name: 'settings' };
	};

	const shouldIgnoreKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented) return true;
		if (event.metaKey || event.ctrlKey || event.altKey) return true;
		const target = event.target as HTMLElement | null;
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
	};

	onMount(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.code !== 'Space' && event.key !== ' ') return;
			if (shouldIgnoreKey(event)) return;
			if (event.repeat) return;
			if (stateConfig.jurisdiction.disabledSpacebar) return;
			event.preventDefault();
			context.eventEmitter.broadcast({ type: 'birdFlap' });
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	});

	const drawChip = (g: any) => {
		g.clear();
		const r = chipH / 2;
		g.roundRect(-chipW / 2, -chipH / 2 + 4, chipW, chipH, r);
		g.fill({ color: 0x000000, alpha: 0.18 });
		g.roundRect(-chipW / 2, -chipH / 2, chipW, chipH, r);
		g.fill({ color: 0xffe9b8 });
		g.stroke({ color: 0x6b3d05, width: isCompact ? 2 : 3 });
		g.roundRect(-chipW / 2 + 4, -chipH / 2 + 3, chipW - 8, chipH * 0.36, r - 3);
		g.fill({ color: 0xffffff, alpha: 0.28 });
	};

	const drawCoin = (g: any, color = 0xffd166) => {
		g.clear();
		const r = chipH * 0.27;
		g.circle(0, 0, r);
		g.fill({ color });
		g.stroke({ color: 0x6b3d05, width: isCompact ? 1.4 : 2 });
		g.circle(-r * 0.25, -r * 0.25, r * 0.32);
		g.fill({ color: 0xffffff, alpha: 0.3 });
	};

	const labelFontSize = $derived(isUltraShort ? 6 : isCompact ? 7 : 9);
	const valueFontSize = $derived(isUltraShort ? 10 : isCompact ? 12 : 16);
	const iconTextFont = $derived(isUltraShort ? 10 : isCompact ? 14 : 18);

	$effect(() => {
		if (typeof window === 'undefined') return;
		const current = (window as any).__flappyUi ?? {};
		(window as any).__flappyUi = {
			...current,
			topHud: {
				top: pad,
				bottom: pad + Math.max(chipH, iconSize),
				left: pad,
				right: canvasSizes.width - pad,
			},
			utility: {
				menu: {
					x: canvasSizes.width - pad - iconSize * 1.5 - chipGap,
					y: iconY,
					width: iconSize,
					height: iconSize,
				},
				sound: {
					x: canvasSizes.width - pad - iconSize / 2,
					y: iconY,
					width: iconSize,
					height: iconSize,
				},
			},
		};
	});
</script>

<Container x={pad + chipW / 2} y={topY}>
	<Graphics draw={drawChip} />
	<Container x={-chipW / 2 + chipH * 0.5}>
		<Graphics draw={(g) => drawCoin(g)} />
		<Text
			text="$"
			anchor={{ x: 0.5, y: 0.5 }}
			style={{
				fontFamily: 'Bungee',
				fontSize: labelFontSize + 2,
				fontWeight: '400',
				fill: 0x6b3d05,
			}}
		/>
	</Container>
	<Text
		text={i18nDerived.balance()}
		x={-chipW / 2 + chipH * 0.86}
		y={-chipH * 0.17}
		anchor={{ x: 0, y: 0.5 }}
		style={{
			fontFamily: 'Bungee',
			fontSize: labelFontSize,
			fontWeight: '400',
			letterSpacing: 0.7,
			fill: 0x8a5a10,
		}}
	/>
	<Text
		text={balanceStr}
		x={-chipW / 2 + chipH * 0.86}
		y={chipH * 0.16}
		anchor={{ x: 0, y: 0.5 }}
		style={{
			fontFamily: 'Montserrat',
			fontSize: valueFontSize,
			fontWeight: '800',
			fill: 0x2a1a05,
		}}
	/>
</Container>

{#if showWinChip}
	<Container x={pad + chipW * 1.5 + chipGap} y={topY}>
		<Graphics draw={drawChip} />
		<Container x={-chipW / 2 + chipH * 0.5}>
			<Graphics draw={(g) => drawCoin(g, 0x6ee06a)} />
			<Text
				text="+"
				anchor={{ x: 0.5, y: 0.5 }}
				style={{
					fontFamily: 'Bungee',
					fontSize: labelFontSize + 2,
					fontWeight: '400',
					fill: 0x0d5d20,
				}}
			/>
		</Container>
		<Text
			text={i18nDerived.win()}
			x={-chipW / 2 + chipH * 0.86}
			y={-chipH * 0.17}
			anchor={{ x: 0, y: 0.5 }}
			style={{
				fontFamily: 'Bungee',
				fontSize: labelFontSize,
				fontWeight: '400',
				letterSpacing: 0.7,
				fill: 0x8a5a10,
			}}
		/>
		<Text
			text={winStr}
			x={-chipW / 2 + chipH * 0.86}
			y={chipH * 0.16}
			anchor={{ x: 0, y: 0.5 }}
			style={{
				fontFamily: 'Montserrat',
				fontSize: valueFontSize,
				fontWeight: '800',
				fill: 0x2a1a05,
			}}
		/>
	</Container>
{/if}

<Container x={canvasSizes.width - pad - iconSize * 1.5 - chipGap} y={iconY}>
	<GameButton
		width={iconSize}
		height={iconSize}
		label="≡"
		fontSize={iconTextFont}
		color={0xffd166}
		textColor={0x6b3d05}
		active={settingsOpen}
		disabled={menuDisabled}
		onclick={toggleSettings}
	/>
</Container>

<Container x={canvasSizes.width - pad - iconSize / 2} y={iconY}>
	<GameButton
		width={iconSize}
		height={iconSize}
		label={isMuted ? '♪' : '♪'}
		fontSize={iconTextFont}
		color={0xffd166}
		textColor={0x6b3d05}
		active={!isMuted}
		onclick={toggleSound}
	/>
</Container>
