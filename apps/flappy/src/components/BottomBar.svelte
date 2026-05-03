<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { stateBet, stateBetDerived, stateConfig, stateModal } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import {
		GROUND_SURFACE_Y,
		UI_DANGER_RED,
		UI_GOLD,
		UI_PIPE_GREEN,
		UI_TEXT_WHITE,
	} from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});

	let stopDisabled = $state(false);
	const isIdle = $derived(context.stateXstateDerived.isIdle() && !stateGame.isRoundActive);

	const bet = () => {
		const activeMode = stateBetDerived.activeBetMode();
		if (activeMode?.type === 'buy') stateBet.activeBetModeKey = activeMode.parent || 'easy';
		context.eventEmitter.broadcast({ type: 'bet' });
	};

	const stopBet = () => {
		if (stopDisabled) return;
		if (stateBetDerived.hasAutoBetCounter()) stateBet.autoSpinsCounter = 0;
		context.eventEmitter.broadcast({ type: 'stopButtonClick' });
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
	const betLabel = $derived(betKey.startsWith('spin') ? i18nDerived.play() : i18nDerived.stop());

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

	const smallest = $derived(stateConfig.betAmountOptions[0]);
	const biggest = $derived(stateConfig.betAmountOptions[stateConfig.betAmountOptions.length - 1]);
	const decDisabled = $derived(!isIdle || stateBet.betAmount === smallest);
	const incDisabled = $derived(!isIdle || stateBet.betAmount === biggest);

	const decreaseBet = () => {
		if (decDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => b - a)
			.find((o) => o < stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	};

	const increaseBet = () => {
		if (incDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => a - b)
			.find((o) => o > stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	};

	const openBetMenu = () => {
		if (!isIdle) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'betAmountMenu' };
	};

	const betStr = $derived(numberToCurrencyString(stateBet.betAmount));

	const isPortraitMobile = $derived(canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width);
	const isUltraShort = $derived(canvasSizes.height < 285 && canvasSizes.width > canvasSizes.height);
	const isSmallLandscape = $derived(canvasSizes.height <= 470 && canvasSizes.width <= 850);
	const isMobile = $derived(canvasSizes.width < 780 || isPortraitMobile);
	const compact = $derived(isMobile || isSmallLandscape || isUltraShort);

	const actionW = $derived(
		isUltraShort
			? 62
			: isPortraitMobile
				? clamp(canvasSizes.width * 0.22, 64, 92)
				: compact
					? 88
					: 120,
	);
	const actionH = $derived(isUltraShort ? 24 : isPortraitMobile ? 34 : compact ? 34 : 44);
	const playW = $derived(
		isUltraShort
			? 86
			: isPortraitMobile
				? clamp(canvasSizes.width * 0.28, 86, 118)
				: compact
					? 112
					: 146,
	);
	const playH = $derived(isUltraShort ? 28 : isPortraitMobile ? 40 : compact ? 42 : 52);
	const stepButton = $derived(isUltraShort ? 24 : isPortraitMobile ? 32 : compact ? 32 : 38);
	const stepperW = $derived(
		isUltraShort
			? 116
			: isPortraitMobile
				? clamp(canvasSizes.width * 0.34, 112, 142)
				: compact
					? 142
					: 176,
	);
	const stepperH = $derived(isUltraShort ? 30 : isPortraitMobile ? 40 : compact ? 40 : 48);
	const sideGap = $derived(isUltraShort ? 5 : isPortraitMobile ? 6 : compact ? 10 : 18);
	const clusterGap = $derived(isUltraShort ? 5 : compact ? 8 : 10);
	const rowWidth = $derived(actionW * 2 + stepperW + playW + sideGap * 2 + clusterGap);
	const fitScale = $derived(
		Math.min(1, Math.max(0.72, (canvasSizes.width - (isPortraitMobile ? 12 : 28)) / rowWidth)),
	);
	const rowY = $derived.by(() => {
		if (isPortraitMobile) return canvasSizes.height - 32;
		if (isUltraShort) return canvasSizes.height - 18;
		return canvasSizes.height - Math.max(34, Math.min(56, canvasSizes.height - groundScreenY - 18));
	});
	const rowH = $derived(Math.max(playH, stepperH, actionH) * fitScale);
	const rowTop = $derived(rowY - rowH / 2);
	const rowBottom = $derived(rowY + rowH / 2 + 5);
	const autoX = $derived(-rowWidth / 2 + actionW / 2);
	const stepperX = $derived(autoX + actionW / 2 + sideGap + stepperW / 2);
	const playX = $derived(stepperX + stepperW / 2 + clusterGap + playW / 2);
	const turboX = $derived(rowWidth / 2 - actionW / 2);
	const actionLabelSize = $derived(isUltraShort ? 8 : compact ? 11 : 13);
	const playLabelSize = $derived(isUltraShort ? 12 : compact ? 15 : 18);
	const stepFont = $derived(isUltraShort ? 16 : compact ? 20 : 23);
	const amountLabelFont = $derived(isUltraShort ? 6 : compact ? 7 : 8);
	const amountValueFont = $derived(isUltraShort ? 10 : compact ? 12 : 15);

	const drawStepperShell = (g: any) => {
		g.clear();
		const r = stepperH / 2;
		g.roundRect(-stepperW / 2, -stepperH / 2 + 4, stepperW, stepperH, r);
		g.fill({ color: 0x1a0e04, alpha: 0.55 });
		g.roundRect(-stepperW / 2, -stepperH / 2, stepperW, stepperH, r);
		g.fill({ color: 0x362109, alpha: 0.94 });
		g.stroke({ color: 0x6b3d05, width: compact ? 2 : 3, alpha: 0.95 });
		g.roundRect(-stepperW / 2 + 4, -stepperH / 2 + 4, stepperW - 8, stepperH * 0.34, r - 4);
		g.fill({ color: 0xffffff, alpha: 0.08 });
	};

	const drawStepButton = (g: any, disabled: boolean) => {
		g.clear();
		const r = stepButton / 2;
		const fill = disabled ? 0x676767 : UI_GOLD;
		g.circle(0, 3, r);
		g.fill({ color: disabled ? 0x333333 : 0xa9620e, alpha: 0.75 });
		g.circle(0, 0, r);
		g.fill({ color: fill });
		g.stroke({ color: disabled ? 0x343434 : 0x6b1208, width: compact ? 1.8 : 2.2 });
		g.circle(-stepButton * 0.15, -stepButton * 0.18, stepButton * 0.18);
		g.fill({ color: 0xffffff, alpha: disabled ? 0.08 : 0.25 });
	};

	const drawAmountHit = (g: any) => {
		g.clear();
		const amountW = stepperW - stepButton * 2 - 12;
		g.roundRect(-amountW / 2, -stepperH / 2 + 4, amountW, stepperH - 8, 10);
		g.fill({ color: 0x120804, alpha: isIdle ? 0.16 : 0.08 });
	};

	$effect(() => {
		if (typeof window === 'undefined') return;
		const current = (window as any).__flappyUi ?? {};
		(window as any).__flappyUi = {
			...current,
			bottomHud: {
				top: rowTop,
				bottom: rowBottom,
				limit: groundScreenY,
				scale: fitScale,
				horizontal: true,
			},
		};
	});
</script>

<Container x={canvasSizes.width / 2} y={rowY} scale={fitScale}>
	<GameButton
		x={autoX}
		width={actionW}
		height={actionH}
		label={i18nDerived.autoSpin()}
		fontSize={actionLabelSize}
		color={0xffd166}
		textColor={0x2a1a05}
		disabled={autoSpinDisabled}
		onclick={openAutoSpin}
	/>

	<Container x={stepperX}>
		<Graphics draw={drawStepperShell} />

		<Container x={-stepperW / 2 + stepButton / 2 + 5}>
			<Graphics
				eventMode={decDisabled ? 'none' : 'static'}
				cursor={decDisabled ? 'default' : 'pointer'}
				onclick={decreaseBet}
				draw={(g) => drawStepButton(g, decDisabled)}
			/>
			<Text
				text="−"
				anchor={{ x: 0.5, y: 0.5 }}
				y={-1}
				style={{
					fontFamily: 'Bungee',
					fontSize: stepFont,
					fontWeight: '400',
					fill: decDisabled ? 0x999999 : 0x2a1a05,
					stroke: { color: 0xfff3cf, width: compact ? 1.5 : 2 },
				}}
			/>
		</Container>

		<Container>
			<Graphics
				eventMode={isIdle ? 'static' : 'none'}
				cursor={isIdle ? 'pointer' : 'default'}
				onclick={openBetMenu}
				draw={drawAmountHit}
			/>
			<Text
				text={i18nDerived.betLabel()}
				anchor={{ x: 0.5, y: 0.5 }}
				y={-stepperH * 0.17}
				style={{
					fontFamily: 'Bungee',
					fontSize: amountLabelFont,
					fontWeight: '400',
					letterSpacing: 1.1,
					fill: 0xffb938,
					stroke: { color: 0x2a1a05, width: 1.5 },
				}}
			/>
			<Text
				text={betStr}
				anchor={{ x: 0.5, y: 0.5 }}
				y={stepperH * 0.14}
				style={{
					fontFamily: 'Montserrat',
					fontSize: amountValueFont,
					fontWeight: '800',
					fill: UI_TEXT_WHITE,
					stroke: { color: 0x2a1a05, width: compact ? 2 : 2.5 },
				}}
			/>
		</Container>

		<Container x={stepperW / 2 - stepButton / 2 - 5}>
			<Graphics
				eventMode={incDisabled ? 'none' : 'static'}
				cursor={incDisabled ? 'default' : 'pointer'}
				onclick={increaseBet}
				draw={(g) => drawStepButton(g, incDisabled)}
			/>
			<Text
				text="+"
				anchor={{ x: 0.5, y: 0.5 }}
				y={-1}
				style={{
					fontFamily: 'Bungee',
					fontSize: stepFont,
					fontWeight: '400',
					fill: incDisabled ? 0x999999 : 0x2a1a05,
					stroke: { color: 0xfff3cf, width: compact ? 1.5 : 2 },
				}}
			/>
		</Container>
	</Container>

	<GameButton
		x={playX}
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
		x={turboX}
		width={actionW}
		height={actionH}
		label={i18nDerived.turbo()}
		fontSize={actionLabelSize}
		color={stateBet.isTurbo ? UI_DANGER_RED : 0xffd166}
		textColor={stateBet.isTurbo ? UI_TEXT_WHITE : 0x2a1a05}
		active={stateBet.isTurbo}
		disabled={turboDisabled}
		onclick={toggleTurbo}
	/>
</Container>
