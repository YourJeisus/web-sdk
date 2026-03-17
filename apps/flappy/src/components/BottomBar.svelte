<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { stateBet, stateBetDerived, stateConfig, stateModal } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import {
		GROUND_SURFACE_Y,
		UI_PIPE_GREEN,
		UI_GOLD,
		UI_DANGER_RED,
		UI_TEXT_WHITE,
	} from '../game/constants';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

	// Same groundScreenY calculation as GameField
	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});

	// Bottom bar occupies the earth area below ground surface
	const barY = $derived(groundScreenY + 12);
	const barHeight = $derived(canvasSizes.height - groundScreenY);
	const barWidth = $derived(canvasSizes.width);
	const bottomScreenY = $derived(canvasSizes.height);
	const isCompact = $derived(canvasSizes.width < 1180);
	const isMobile = $derived(canvasSizes.width < 780);
	const isNarrow = $derived(canvasSizes.width < 500);
	const isShort = $derived(canvasSizes.height < 520);
	const isUltraShort = $derived(canvasSizes.height < 320);
	const isPortraitMobile = $derived(isNarrow && canvasSizes.height > canvasSizes.width);
	const isHorizontalHud = $derived(!isPortraitMobile);
	const portraitOuterInset = $derived(barWidth <= 340 ? 8 : barWidth <= 390 ? 10 : 12);

	// ── Bet button logic (replicates ButtonBetProvider) ──
	let stopDisabled = $state(false);
	const isIdle = $derived(context.stateXstateDerived.isIdle());

	const bet = () => {
		if (stateBetDerived.activeBetMode()?.type === 'buy') stateBet.activeBetModeKey = 'BASE';
		context.eventEmitter.broadcast({ type: 'bet' });
	};

	const stopBet = () => {
		if (!stopDisabled) {
			if (stateBetDerived.hasAutoBetCounter()) stateBet.autoSpinsCounter = 0;
			context.eventEmitter.broadcast({ type: 'stopButtonClick' });
		}
	};

	const onPressBet = () => {
		context.eventEmitter.broadcast({ type: 'soundPressBet' });
		if (isIdle) bet();
		else stopBet();
	};

	type BetKey = 'spin_default' | 'spin_disabled' | 'stop_default' | 'stop_disabled';
	const betKey: BetKey = $derived.by(() => {
		if (isIdle) {
			return stateBetDerived.isBetCostAvailable() ? 'spin_default' : 'spin_disabled';
		}
		if (stopDisabled) return 'stop_disabled';
		if (stateBetDerived.hasAutoBetCounter()) return 'stop_default';
		if (stateBet.isTurbo) return 'stop_disabled';
		return 'stop_default';
	});

	const betDisabled = $derived(betKey === 'spin_disabled' || betKey === 'stop_disabled');
	const betLabel = $derived(
		betKey.startsWith('spin') ? i18nDerived.play() : i18nDerived.stop(),
	);

	// ── Turbo / Auto ──
	const turboDisabled = $derived(stateConfig.jurisdiction.disabledTurbo);
	const autoSpinDisabled = $derived(stateConfig.jurisdiction.disabledAutoplay);

	const toggleTurbo = () => {
		if (turboDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.updateIsTurbo(!stateBet.isTurbo, { persistent: true });
	};

	const openAutoSpin = () => {
		if (autoSpinDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'autoSpin' };
	};

	context.eventEmitter.subscribeOnMount({
		stopButtonClick: () => (stopDisabled = true),
		stopButtonEnable: () => (stopDisabled = false),
	});

	// ── Bet +/- logic ──
	const smallest = $derived(stateConfig.betAmountOptions[0]);
	const biggest = $derived(stateConfig.betAmountOptions[stateConfig.betAmountOptions.length - 1]);
	const decDisabled = $derived(!isIdle || stateBet.betAmount === smallest);
	const incDisabled = $derived(!isIdle || stateBet.betAmount === biggest);

	const decreaseBet = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => b - a)
			.find((o) => o < stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	};

	const increaseBet = () => {
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => a - b)
			.find((o) => o > stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	};

	// ── Display values ──
	const balanceStr = $derived(numberToCurrencyString(stateBet.balanceAmount));
	const winStr = $derived(numberToCurrencyString(stateBet.winBookEventAmount));
	const betStr = $derived(numberToCurrencyString(stateBet.betAmount));

		// ── Layout ──
		const labelFontSize = $derived(
			isUltraShort ? 6 : isPortraitMobile ? (barWidth <= 340 ? 7 : 8) : isNarrow ? 9 : isMobile || isShort ? 10 : 12,
		);
		const valueFontSize = $derived(
			isUltraShort ? 10 : isPortraitMobile ? (barWidth <= 340 ? 12 : 13) : isNarrow ? 15 : isMobile ? 16 : isShort ? 17 : 20,
		);
	const portraitControlsGap = $derived(barWidth <= 340 ? 4 : 5);
	const portraitControlsPanelPaddingX = $derived(barWidth <= 340 ? 8 : 10);
	const portraitControlsPanelPaddingY = $derived(barWidth <= 340 ? 7 : 8);
	const portraitUsableWidth = $derived(
		Math.max(180, barWidth - portraitOuterInset * 2 - portraitControlsPanelPaddingX * 2),
	);

		const actionW = $derived(
			isUltraShort
				? 60
			: isPortraitMobile
				? clamp(Math.floor(portraitUsableWidth * 0.21), 58, 88)
				: isNarrow
					? 94
					: isMobile
						? 106
						: isShort
							? 108
							: isCompact
								? 124
								: 132,
		);
		const actionH = $derived(
			isUltraShort ? 24 : isPortraitMobile ? (barWidth <= 340 ? 34 : 36) : isNarrow ? 38 : isMobile ? 40 : isShort ? 40 : 48,
		);
		const playW = $derived(
			isUltraShort
				? 84
			: isPortraitMobile
				? Math.max(
					84,
					portraitUsableWidth - clamp(Math.floor(portraitUsableWidth * 0.21), 58, 88) * 2 - clamp(Math.floor(portraitUsableWidth * 0.12), 30, 40) * 2 - portraitControlsGap * 4,
				)
				: isNarrow
					? 126
					: isMobile
						? 140
						: isShort
							? 146
							: isCompact
								? 164
								: 176,
		);
		const playH = $derived(
			isUltraShort ? 28 : isPortraitMobile ? (barWidth <= 340 ? 40 : 42) : isNarrow ? 42 : isMobile ? 46 : isShort ? 48 : 56,
		);
		const smallW = $derived(
			isUltraShort ? 24 : isPortraitMobile ? clamp(Math.floor(portraitUsableWidth * 0.12), 30, 40) : isNarrow ? 36 : isMobile ? 42 : isShort ? 44 : 52,
		);
		const smallH = $derived(
			isUltraShort ? 24 : isPortraitMobile ? (barWidth <= 340 ? 34 : 36) : isNarrow ? 36 : isMobile ? 40 : isShort ? 40 : 48,
		);
		const controlsGap = $derived(
			isUltraShort ? 4 : isPortraitMobile ? portraitControlsGap : isNarrow ? 8 : isMobile || isShort ? 10 : 14,
		);
		const sideClusterGap = $derived(
			isUltraShort ? 6 : isPortraitMobile ? 20 : isNarrow ? 18 : isMobile ? 22 : isShort ? 30 : 40,
		);
		const bottomInset = $derived(
			isUltraShort ? 6 : isPortraitMobile ? 16 : isNarrow ? 54 : isMobile ? 36 : isShort ? 30 : 38,
		);
	const rowGap = $derived(
		isUltraShort ? 4 : isPortraitMobile ? 6 : isNarrow ? 6 : isMobile || isShort ? 8 : 12,
	);
	const singleRowY = $derived(barY + Math.max(playH / 2 + bottomInset, barHeight - playH / 2 - bottomInset));
	const ultraShortRowY = $derived(
		bottomScreenY - Math.max(playH / 2 + bottomInset, controlsPanelPaddingY + playH / 2 + 6),
	);
	const stackedBottomY = $derived(
		barY + Math.max(playH / 2 + bottomInset, barHeight - playH / 2 - bottomInset),
	);
	const stackedTopY = $derived(
		stackedBottomY - (playH / 2 + actionH / 2 + rowGap),
	);
		const controlsPanelPaddingX = $derived(
			isUltraShort ? 6 : isPortraitMobile ? portraitControlsPanelPaddingX : isNarrow ? 14 : isMobile ? 18 : 22,
		);
		const controlsPanelPaddingY = $derived(
			isUltraShort ? 5 : isPortraitMobile ? portraitControlsPanelPaddingY : isNarrow ? 10 : isMobile ? 12 : 14,
		);
	const controlsPanelWidth = $derived.by(() => {
		if (isUltraShort) {
			return (
				actionW * 2 +
				playW +
				smallW * 2 +
				controlsGap * 2 +
				sideClusterGap * 2 +
				controlsPanelPaddingX * 2
			);
		}
		if (isPortraitMobile) {
			const rowWidth = playW + smallW * 2 + actionW * 2 + controlsGap * 4;
			return Math.min(barWidth - portraitOuterInset * 2, rowWidth + controlsPanelPaddingX * 2);
		}
		if (isMobile) {
			const topRowWidth = actionW * 2 + controlsGap + controlsPanelPaddingX * 2;
			const bottomRowWidth = playW + smallW * 2 + controlsGap * 2 + controlsPanelPaddingX * 2;
			return Math.max(topRowWidth, bottomRowWidth);
		}
		return actionW * 2 + playW + smallW * 2 + controlsGap * 2 + sideClusterGap * 2 + controlsPanelPaddingX * 2;
	});
	const controlsPanelHeight = $derived(
		isUltraShort
			? playH + controlsPanelPaddingY * 2
			: isPortraitMobile
				? playH + controlsPanelPaddingY * 2
				: isMobile
				? actionH + playH + rowGap + controlsPanelPaddingY * 2
				: playH + controlsPanelPaddingY * 2,
	);
	const portraitStatsBottomInset = $derived(barWidth <= 340 ? 2 : 4);
	const controlsPanelY = $derived.by(() => {
		if (isUltraShort) return ultraShortRowY;
		if (isPortraitMobile) {
			return (
				bottomScreenY -
				portraitStatsBottomInset -
				statsPanelHeight -
				statsToControlsGap -
				controlsPanelHeight / 2
			);
		}
		return isMobile ? (stackedTopY + stackedBottomY) / 2 : singleRowY;
	});
		const panelRadius = $derived(isUltraShort ? 12 : isNarrow ? 18 : 24);
		const actionLabelSize = $derived(isUltraShort ? 8 : isPortraitMobile ? 11 : isNarrow ? 12 : 14);
		const playLabelSize = $derived(isUltraShort ? 12 : isPortraitMobile ? 16 : isNarrow ? 18 : 19);
		const statsPanelWidth = $derived.by(() => {
			if (isUltraShort) return Math.min(barWidth - 20, 286);
		if (isPortraitMobile) return Math.min(barWidth - portraitOuterInset * 2, controlsPanelWidth + 6);
		if (isNarrow) return Math.min(barWidth - 24, 292);
		if (isMobile) return Math.min(barWidth - 36, 352);
		if (isShort) return 430;
		return 570;
		});
		const statsPanelHeight = $derived(
			isUltraShort ? 34 : isPortraitMobile ? (barWidth <= 340 ? 40 : 42) : isNarrow ? 58 : isMobile ? 62 : 72,
		);
		const statsInnerPaddingX = $derived(
			isUltraShort ? 12 : isPortraitMobile ? 18 : isNarrow ? 20 : isMobile ? 26 : 34,
		);
	const statsColumnOffset = $derived((statsPanelWidth - statsInnerPaddingX * 2) / 3);
		const statsLabelY = $derived(
			isUltraShort ? -5 : isPortraitMobile ? -7 : isNarrow ? -13 : isMobile ? -14 : -16,
		);
		const statsValueY = $derived(
			isUltraShort ? 5 : isPortraitMobile ? 6 : isNarrow ? 12 : isMobile ? 14 : 16,
		);
		const statsToControlsGap = $derived(
			isUltraShort ? 2 : isPortraitMobile ? 4 : isNarrow ? 8 : isMobile ? 10 : 12,
		);
		const ultraShortMinusX = $derived(-(playW / 2 + smallW / 2 + controlsGap));
		const ultraShortPlusX = $derived(playW / 2 + smallW / 2 + controlsGap);
		const ultraShortTurboX = $derived(
			ultraShortMinusX - (smallW / 2 + actionW / 2 + sideClusterGap),
		);
		const ultraShortAutoX = $derived(
			ultraShortPlusX + smallW / 2 + actionW / 2 + sideClusterGap,
		);
		const statsY = $derived.by(() => {
			if (isUltraShort) {
				return controlsPanelY - controlsPanelHeight / 2 - statsPanelHeight / 2 - statsToControlsGap;
		}
		if (isPortraitMobile) {
			return bottomScreenY - portraitStatsBottomInset - statsPanelHeight / 2;
		}
		return controlsPanelY - controlsPanelHeight / 2 - statsPanelHeight / 2 - statsToControlsGap;
	});
	const minusColor = 0x596987;
	const plusColor = 0xffc84a;
	const autoColor = 0x2bb4ff;

		const horizontalHudGap = $derived(isUltraShort ? 1 : isMobile ? 4 : 6);
		const horizontalHudTopLimit = $derived(barY + (isUltraShort ? 2 : isShort ? 4 : 6));
		const horizontalHudBottomInset = $derived(isUltraShort ? 3 : isMobile ? 6 : 10);
	const horizontalHudGroupHeight = $derived(
		statsPanelHeight + horizontalHudGap + controlsPanelHeight,
	);
	const horizontalHudScale = $derived.by(() => {
		if (!isHorizontalHud) return 1;
		const availableHeight = Math.max(
			1,
			bottomScreenY - horizontalHudBottomInset - horizontalHudTopLimit,
		);
			return Math.min(isUltraShort ? 0.84 : 0.92, availableHeight / horizontalHudGroupHeight);
	});
	const statsRenderY = $derived.by(() => {
		if (!isHorizontalHud) return statsY;
		return horizontalHudTopLimit + (statsPanelHeight * horizontalHudScale) / 2;
	});
	const controlsRenderY = $derived.by(() => {
		if (!isHorizontalHud) return controlsPanelY;
		return (
			horizontalHudTopLimit +
			(statsPanelHeight + horizontalHudGap + controlsPanelHeight / 2) * horizontalHudScale
		);
	});
	const hudRenderScale = $derived(isHorizontalHud ? horizontalHudScale : 1);
	const hudTop = $derived(statsRenderY - (statsPanelHeight * hudRenderScale) / 2);
	const hudBottom = $derived(controlsRenderY + (controlsPanelHeight * hudRenderScale) / 2);

	$effect(() => {
		if (typeof window === 'undefined') return;
		const current = (window as any).__flappyUi ?? {};
		(window as any).__flappyUi = {
			...current,
			bottomHud: {
				top: hudTop,
				bottom: hudBottom,
				limit: horizontalHudTopLimit,
				scale: hudRenderScale,
				horizontal: isHorizontalHud,
			},
		};
	});
</script>

<Container x={barWidth / 2} y={statsRenderY} scale={hudRenderScale}>
	<Graphics
		draw={(g) => {
			g.clear();
			g.roundRect(-statsPanelWidth / 2, -statsPanelHeight / 2 + 6, statsPanelWidth, statsPanelHeight, panelRadius);
			g.fill({ color: 0x120d1e, alpha: 0.28 });
			g.roundRect(-statsPanelWidth / 2, -statsPanelHeight / 2, statsPanelWidth, statsPanelHeight, panelRadius);
			g.fill({ color: 0x20314a, alpha: 0.92 });
			g.stroke({ color: UI_GOLD, width: 2, alpha: 0.55 });
			g.roundRect(
				-statsPanelWidth / 2 + 3,
				-statsPanelHeight / 2 + 3,
				statsPanelWidth - 6,
				statsPanelHeight * 0.42,
				panelRadius - 2,
			);
			g.fill({ color: 0xffffff, alpha: 0.08 });
		}}
	/>

	<!-- BALANCE -->
	<Container x={-statsColumnOffset} y={0}>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsLabelY}
			text={i18nDerived.balance()}
			style={{
				fontFamily: 'Bungee',
				fontSize: labelFontSize,
				fontWeight: '400',
				fill: 0xd8d4c3,
				letterSpacing: 1.2,
				stroke: { color: 0x162234, width: 2 },
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsValueY}
			text={balanceStr}
			style={{
				fontFamily: 'Montserrat',
				fontSize: valueFontSize,
				fontWeight: '700',
				fill: UI_TEXT_WHITE,
				stroke: { color: 0x0d1522, width: 3 },
				dropShadow: {
					color: 0x000000,
					alpha: 0.35,
					blur: 0,
					distance: 2,
				},
			}}
		/>
	</Container>

	<!-- WIN -->
	<Container x={0} y={0}>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsLabelY}
			text={i18nDerived.win()}
			style={{
				fontFamily: 'Bungee',
				fontSize: labelFontSize,
				fontWeight: '400',
				fill: 0xd8d4c3,
				letterSpacing: 1.2,
				stroke: { color: 0x162234, width: 2 },
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsValueY}
			text={winStr}
			style={{
				fontFamily: 'Montserrat',
				fontSize: valueFontSize,
				fontWeight: '700',
				fill: UI_GOLD,
				stroke: { color: 0x4a2a05, width: 3 },
				dropShadow: {
					color: 0x000000,
					alpha: 0.35,
					blur: 0,
					distance: 2,
				},
			}}
		/>
	</Container>

	<!-- BET -->
	<Container x={statsColumnOffset} y={0}>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsLabelY}
			text={i18nDerived.betLabel()}
			style={{
				fontFamily: 'Bungee',
				fontSize: labelFontSize,
				fontWeight: '400',
				fill: 0xd8d4c3,
				letterSpacing: 1.2,
				stroke: { color: 0x162234, width: 2 },
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			y={statsValueY}
			text={betStr}
			style={{
				fontFamily: 'Montserrat',
				fontSize: valueFontSize,
				fontWeight: '700',
				fill: UI_TEXT_WHITE,
				stroke: { color: 0x0d1522, width: 3 },
				dropShadow: {
					color: 0x000000,
					alpha: 0.35,
					blur: 0,
					distance: 2,
				},
			}}
		/>
	</Container>
</Container>

<Container x={barWidth / 2} y={controlsRenderY} scale={hudRenderScale}>
	<Graphics
		draw={(g) => {
			g.clear();
			g.roundRect(
				-controlsPanelWidth / 2,
				-controlsPanelHeight / 2 + 7,
				controlsPanelWidth,
				controlsPanelHeight,
				panelRadius,
			);
			g.fill({ color: 0x120d1e, alpha: 0.3 });
			g.roundRect(
				-controlsPanelWidth / 2,
				-controlsPanelHeight / 2,
				controlsPanelWidth,
				controlsPanelHeight,
				panelRadius,
			);
			g.fill({ color: 0x1e2a3e, alpha: 0.9 });
			g.stroke({ color: UI_GOLD, width: 2, alpha: 0.45 });
			g.roundRect(
				-controlsPanelWidth / 2 + 4,
				-controlsPanelHeight / 2 + 4,
				controlsPanelWidth - 8,
				controlsPanelHeight * 0.38,
				panelRadius - 3,
			);
			g.fill({ color: 0xffffff, alpha: 0.05 });
		}}
	/>
</Container>

{#if isPortraitMobile}
	<!-- Portrait mobile: wide bottom row -->
	<Container x={barWidth / 2} y={controlsRenderY} scale={hudRenderScale}>
		<GameButton
			x={-(playW / 2 + smallW + actionW / 2 + controlsGap * 2)}
			width={actionW}
			height={actionH}
			label={i18nDerived.turbo()}
			fontSize={actionLabelSize}
			color={UI_DANGER_RED}
			active={stateBet.isTurbo}
			disabled={turboDisabled}
			onclick={toggleTurbo}
		/>

		<GameButton
			x={-(playW / 2 + smallW / 2 + controlsGap)}
			width={smallW}
			height={smallH}
			label="−"
			fontSize={22}
			color={minusColor}
			disabled={decDisabled}
			onclick={decreaseBet}
		/>

		<GameButton
			x={0}
			width={playW}
			height={playH}
			label={betLabel}
			fontSize={playLabelSize}
			color={UI_PIPE_GREEN}
			textColor={UI_TEXT_WHITE}
			disabled={betDisabled}
			onclick={onPressBet}
		/>

		<GameButton
			x={playW / 2 + smallW / 2 + controlsGap}
			width={smallW}
			height={smallH}
			label="+"
			fontSize={22}
			color={plusColor}
			textColor={0x2b1b00}
			disabled={incDisabled}
			onclick={increaseBet}
		/>

		<GameButton
			x={playW / 2 + smallW + actionW / 2 + controlsGap * 2}
			width={actionW}
			height={actionH}
			label={i18nDerived.autoSpin()}
			fontSize={actionLabelSize}
			color={autoColor}
			disabled={autoSpinDisabled}
			onclick={openAutoSpin}
		/>
	</Container>
	{:else if isUltraShort}
		<!-- Ultra-short landscape / popout: one compact centered action row -->
		<Container x={barWidth / 2} y={controlsRenderY} scale={hudRenderScale}>
			<GameButton
				x={ultraShortTurboX}
				width={actionW}
				height={actionH}
				label={i18nDerived.turbo()}
			fontSize={actionLabelSize}
			color={UI_DANGER_RED}
			active={stateBet.isTurbo}
			disabled={turboDisabled}
			onclick={toggleTurbo}
		/>

			<GameButton
				x={ultraShortMinusX}
				width={smallW}
				height={smallH}
				label="−"
			fontSize={18}
			color={minusColor}
			disabled={decDisabled}
			onclick={decreaseBet}
		/>

		<GameButton
			x={0}
			width={playW}
			height={playH}
			label={betLabel}
			fontSize={playLabelSize}
			color={UI_PIPE_GREEN}
			textColor={UI_TEXT_WHITE}
			disabled={betDisabled}
			onclick={onPressBet}
		/>

			<GameButton
				x={ultraShortPlusX}
				width={smallW}
				height={smallH}
				label="+"
			fontSize={18}
			color={plusColor}
			textColor={0x2b1b00}
			disabled={incDisabled}
			onclick={increaseBet}
		/>

			<GameButton
				x={ultraShortAutoX}
				width={actionW}
				height={actionH}
				label={i18nDerived.autoSpin()}
			fontSize={actionLabelSize}
			color={autoColor}
			disabled={autoSpinDisabled}
			onclick={openAutoSpin}
		/>
	</Container>
{:else if isMobile}
	<!-- Mobile / narrow layout: action buttons stack into two centered rows -->
	<Container x={barWidth / 2} y={controlsRenderY} scale={hudRenderScale}>
		<GameButton
			x={-(actionW / 2 + controlsGap / 2)}
			y={stackedTopY - controlsPanelY}
			width={actionW}
			height={actionH}
			label={i18nDerived.turbo()}
			fontSize={actionLabelSize}
			color={UI_DANGER_RED}
			active={stateBet.isTurbo}
			disabled={turboDisabled}
			onclick={toggleTurbo}
		/>

		<GameButton
			x={actionW / 2 + controlsGap / 2}
			y={stackedTopY - controlsPanelY}
			width={actionW}
			height={actionH}
			label={i18nDerived.autoSpin()}
			fontSize={actionLabelSize}
			color={autoColor}
			disabled={autoSpinDisabled}
			onclick={openAutoSpin}
		/>
		<GameButton
			x={-(playW / 2 + smallW / 2 + controlsGap)}
			y={stackedBottomY - controlsPanelY}
			width={smallW}
			height={smallH}
			label="−"
			fontSize={22}
			color={minusColor}
			disabled={decDisabled}
			onclick={decreaseBet}
		/>

		<GameButton
			x={0}
			y={stackedBottomY - controlsPanelY}
			width={playW}
			height={playH}
			label={betLabel}
			fontSize={playLabelSize}
			color={UI_PIPE_GREEN}
			textColor={UI_TEXT_WHITE}
			disabled={betDisabled}
			onclick={onPressBet}
		/>

		<GameButton
			x={playW / 2 + smallW / 2 + controlsGap}
			y={stackedBottomY - controlsPanelY}
			width={smallW}
			height={smallH}
			label="+"
			fontSize={22}
			color={plusColor}
			textColor={0x2b1b00}
			disabled={incDisabled}
			onclick={increaseBet}
		/>
	</Container>
{:else}
	<!-- Desktop / tablet layout: one centered action row -->
	<Container x={barWidth / 2} y={controlsRenderY} scale={hudRenderScale}>
		<GameButton
			x={-(playW / 2 + smallW / 2 + actionW / 2 + controlsGap + sideClusterGap)}
			width={actionW}
			height={actionH}
			label={i18nDerived.turbo()}
			fontSize={actionLabelSize}
			color={UI_DANGER_RED}
			active={stateBet.isTurbo}
			disabled={turboDisabled}
			onclick={toggleTurbo}
		/>

		<GameButton
			x={-(playW / 2 + smallW / 2 + controlsGap)}
			width={smallW}
			height={smallH}
			label="−"
			fontSize={22}
			color={minusColor}
			disabled={decDisabled}
			onclick={decreaseBet}
		/>

		<GameButton
			x={0}
			width={playW}
			height={playH}
			label={betLabel}
			fontSize={playLabelSize}
			color={UI_PIPE_GREEN}
			textColor={UI_TEXT_WHITE}
			disabled={betDisabled}
			onclick={onPressBet}
		/>

		<GameButton
			x={playW / 2 + smallW / 2 + controlsGap}
			width={smallW}
			height={smallH}
			label="+"
			fontSize={22}
			color={plusColor}
			textColor={0x2b1b00}
			disabled={incDisabled}
			onclick={increaseBet}
		/>

		<GameButton
			x={playW / 2 + smallW / 2 + actionW / 2 + controlsGap + sideClusterGap}
			width={actionW}
			height={actionH}
			label={i18nDerived.autoSpin()}
			fontSize={actionLabelSize}
			color={autoColor}
			disabled={autoSpinDisabled}
			onclick={openAutoSpin}
		/>
	</Container>
{/if}
