<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import {
		stateBet,
		stateBetDerived,
		stateConfig,
		stateMeta,
		stateModal,
		stateSound,
		stateUrlDerived,
	} from 'state-shared';
	import {
		bookEventAmountToCurrencyString,
		numberToCompactCurrencyString,
		numberToCurrencyString,
	} from 'utils-shared/amount';

	import { getContext } from '../game/context';
	import { assetUrl, staticUrl } from '../game/assetUrl';
	import { BIRD_BASE_Y, GROUND_SURFACE_Y, WIN_LEVELS } from '../game/constants';
	import { getRandomDemoBook } from '../game/mockData';
	import { isAllSoundOff, toggleAllSound, toggleSoundChannel } from '../game/soundControls';
	import { createEmptyRoundBreakdown, stateGame } from '../game/stateGame.svelte';
	import { playBookEvents } from '../game/utils';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { WinLevel } from '../game/typesEmitterEvent';
	import type { Bet, BookEvent, FruitType } from '../game/typesBookEvent';

	import './flappyPrototype.css';

	type Props = {
		onloaded: () => void;
	};

	type Tier = 'xs' | 'sm-land' | 'sm-port' | 'md';
	type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
	type BuyKind = 'star' | 'shield';

	const props: Props = $props();
	const context = getContext();
	const modes = ['easy', 'medium', 'hard', 'expert'] as const;
	const SPACE_HOLD_TURBO_DELAY_MS = 180;
	const CARD_IMAGE_RATIO = 1421 / 971;

	const asset = (name: string) => assetUrl(`sprites/${name}`);
	const getTier = (w: number, h: number): Tier => {
		if (w < 460 && h < 300) return 'xs';
		if (w < 850 && h <= 470) return 'sm-land';
		if (w < 460) return 'sm-port';
		return 'md';
	};

	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const tier = $derived(getTier(canvas.width, canvas.height));
	const isCompact = $derived(tier === 'xs' || tier === 'sm-land' || tier === 'sm-port');
	const isNarrowMobile = $derived(canvas.width < 360 && canvas.height > canvas.width);
	const isPopoutSmall = $derived(canvas.width <= 520 && canvas.height <= 300);
	const showLoading = $derived(context.stateLayout.showLoadingScreen);
	const loadingReady = $derived(context.stateApp.loaded);
	const loadingProgress = $derived(
		Math.max(0, Math.min(100, loadingReady ? 100 : context.stateApp.loadingProgress)),
	);

	let loadingClicked = $state(false);
	let resultVisible = $state(false);
	let resultAmount = $state(0);
	let resultDisplayAmount = $state(0);
	let resultWinLevel = $state<WinLevel>(0);
	let resultIsFinal = $state(false);
	let autoSessionActive = $state(false);
	let autoSessionMachineStarted = $state(false);
	let autoSessionStartBalance = $state(0);
	let autoSessionBetAmount = $state(0);
	let autoSessionRoundsPlayed = $state(0);
	let autoSummaryVisible = $state(false);
	let autoSummaryNetAmount = $state(0);
	let autoSummaryStartBalance = $state(0);
	let autoSummaryEndBalance = $state(0);
	let autoSummaryRoundsPlayed = $state(0);
	let autoSummaryBetAmount = $state(0);
	let revealedCards = $state<boolean[]>([]);
	let bonusRevealReady = $state(false);
	let replayStarted = $state(false);
	let replayBetSnapshot = $state<Bet | null>(null);
	let replayBonusPickQueued = $state(false);
	let replayBonusRevealContinueQueued = $state(false);
	let replayBonusResultContinueQueued = $state(false);
	let resumeBetQueued = $state(false);
	let standaloneRoundRunning = $state(false);
	let stageElement = $state<HTMLDivElement | null>(null);
	let infoPage = $state(1);
	let spaceHeld = false;
	let spaceHoldTurboReady = false;
	let spaceHoldTurboTimer: number | null = null;
	let spaceHoldTurboActive = false;
	let timers: number[] = [];
	let lastInfoModalName: string | null = null;

	const activeMode = $derived(stateBetDerived.activeBetMode());
	const isIdle = $derived(context.stateXstateDerived.isIdle() && !stateGame.isRoundActive);
	const selectedDifficulty = $derived.by<Difficulty>(() => {
		const mode =
			activeMode?.type === 'buy'
				? activeMode.parent
				: activeMode?.mode || stateBet.activeBetModeKey;
		const normalized = String(mode || 'easy').toLowerCase();
		return modes.includes(normalized as Difficulty) ? (normalized as Difficulty) : 'easy';
	});
	const betStr = $derived(numberToCurrencyString(stateBet.betAmount));
	const betCompactStr = $derived(numberToCompactCurrencyString(stateBet.betAmount));
	const betAmountFitClass = $derived.by(() => {
		const visibleLength = betCompactStr.replace(/\s+/g, '').length;
		if (visibleLength >= 12) return 'xxs';
		if (visibleLength >= 9) return 'tight';
		return '';
	});
	const balanceStr = $derived(numberToCurrencyString(stateBet.balanceAmount));
	const winStr = $derived(bookEventAmountToCurrencyString(stateBet.winBookEventAmount));
	const multiplierText = $derived(`x${(stateGame.currentMultiplier / 100).toFixed(2)}`);
	const showAutoCounter = $derived(stateBet.autoSpinsCounter > 0);
	const mainActionIsStop = $derived(stateBetDerived.hasAutoBetCounter());
	const mainActionLabel = $derived(mainActionIsStop ? i18nDerived.stop() : i18nDerived.flap());
	const autoCounterWidth = $derived(
		showAutoCounter ? (tier === 'xs' ? 48 : isCompact ? 58 : 70) : 0,
	);
	const autoCounterGap = $derived(showAutoCounter ? 4 : 0);
	const autoSpinsRemainingText = $derived(
		Number.isFinite(stateBet.autoSpinsCounter) ? String(stateBet.autoSpinsCounter) : '∞',
	);
	const autoSpinsPlayedText = $derived.by(() => {
		if (!Number.isFinite(stateBet.autoSpinsInitialCounter)) return '0';
		return String(Math.max(0, stateBet.autoSpinsInitialCounter - stateBet.autoSpinsCounter));
	});
	const isReplay = $derived(stateUrlDerived.replay());
	const hasStakeEngineLaunchParams = $derived(
		Boolean(stateUrlDerived.sessionID() || stateUrlDerived.rgsUrl() || isReplay),
	);
	const isStandalone = $derived(!hasStakeEngineLaunchParams);
	const showStandaloneWinChip = $derived(
		isStandalone && isIdle && tier !== 'xs' && canvas.width >= 320,
	);
	const dijiLogoUrl = $derived(staticUrl('ui/diji_logo.png'));

	const smallestBet = $derived(stateConfig.betAmountOptions[0]);
	const biggestBet = $derived(
		stateConfig.betAmountOptions[stateConfig.betAmountOptions.length - 1],
	);
	const decDisabled = $derived(!isIdle || stateBet.betAmount === smallestBet);
	const incDisabled = $derived(!isIdle || stateBet.betAmount === biggestBet);
	const turboDisabled = $derived(stateConfig.jurisdiction.disabledTurbo);
	const autoSpinDisabled = $derived(stateConfig.jurisdiction.disabledAutoplay);
	const buyBonusDisabled = $derived(!isIdle || stateConfig.jurisdiction.disabledBuyFeature);
	const menuDisabled = $derived(stateGame.isRoundActive);
	const isMuted = $derived(isAllSoundOff());

	const resultIsCrash = $derived(stateGame.crashed && resultAmount <= 0);
	const resultIsBig = $derived(resultWinLevel >= WIN_LEVELS.BIG && resultAmount > 0);
	const resultShouldShow = $derived(
		resultVisible && (resultAmount > 0 || resultIsCrash || resultIsFinal),
	);
	const resultTitle = $derived.by(() => {
		if (resultIsCrash) return i18nDerived.t('CRASHED');
		if (resultIsBig) return i18nDerived.bigWin().toUpperCase();
		if (resultWinLevel > 0) {
			const labels: Record<number, string> = {
				1: i18nDerived.niceWin(),
				2: i18nDerived.greatWin(),
				3: i18nDerived.bigWin(),
				4: i18nDerived.megaWin(),
			};
			return (labels[resultWinLevel] ?? i18nDerived.youWon()).toUpperCase();
		}
		return i18nDerived.t('CASHED_OUT');
	});
	const resultMultiplierText = $derived(`x${resultDisplayAmount.toFixed(2)}`);
	const resultAmountText = $derived(
		numberToCurrencyString(resultIsCrash ? 0 : stateBet.wageredBetAmount * resultDisplayAmount),
	);
	const resultAmountSize = $derived.by(() => {
		if (resultAmountText.length >= 14) return 'xxs';
		if (resultAmountText.length >= 11) return 'tight';
		return '';
	});
	const resultSubText = $derived(
		`${i18nDerived.t('PLAY_AMOUNT')} ${betStr}  |  ${resultMultiplierText}  |  ${Math.max(0, stateGame.pipesPassed)} ${i18nDerived.pipes()}`,
	);
	type ResultBreakdownTone = 'good' | 'bad' | 'neutral';
	type ResultBreakdownRow = { label: string; value: string; tone: ResultBreakdownTone };
	const fruitLabelMap: Record<FruitType, string> = {
		apple: 'APPLE',
		banana: 'BANANA',
		cherry: 'CHERRY',
		strawberry: 'STRAWBERRY',
		blueberry: 'BLUEBERRY',
		golden_apple: 'GOLDEN',
		shield: 'SHIELD',
		star: 'STAR',
		rotten: 'ROTTEN',
		poison: 'POISON',
	};
	const applyBreakdownFactor = (current: number, factor: number) =>
		Math.max(0, Math.round((current * factor) / 100));
	const productFactor = (values: number[]) =>
		values.reduce((current, value) => applyBreakdownFactor(current, value), 100);
	const factorText = (value: number) => `x${(value / 100).toFixed(2).replace(/\.?0+$/, '')}`;
	const resultBreakdownRows = $derived.by<ResultBreakdownRow[]>(() => {
		if (!resultShouldShow) return [];
		const rows: ResultBreakdownRow[] = [];
		const pipeValues = stateGame.roundBreakdown.pipes.map((pipe) => pipe.value);
		if (pipeValues.length > 0) {
			rows.push({
				label: `${i18nDerived.pipes()} ${pipeValues.length}`,
				value: factorText(productFactor(pipeValues)),
				tone: 'neutral',
			});
		}

		const fruitGroups = new Map<FruitType, number[]>();
		for (const fruit of stateGame.roundBreakdown.fruits) {
			if (fruit.value === 100) continue;
			const values = fruitGroups.get(fruit.fruit) ?? [];
			values.push(fruit.value);
			fruitGroups.set(fruit.fruit, values);
		}
		for (const [fruit, values] of fruitGroups) {
			const product = productFactor(values);
			rows.push({
				label: `${fruitLabelMap[fruit]}${values.length > 1 ? ` x${values.length}` : ''}`,
				value: factorText(product),
				tone: product < 100 ? 'bad' : 'good',
			});
		}

		const bonusValues = stateGame.roundBreakdown.bonuses
			.map((bonus) => bonus.value)
			.filter((value) => value !== 100);
		if (bonusValues.length > 0) {
			rows.push({
				label: i18nDerived.bonusLabel(),
				value: factorText(productFactor(bonusValues)),
				tone: 'good',
			});
		}

		return rows;
	});
	const autoSummaryIsLoss = $derived(autoSummaryNetAmount < -0.005);
	const autoSummaryIsWin = $derived(autoSummaryNetAmount > 0.005);
	const autoSummaryTitle = $derived(
		autoSummaryIsLoss
			? i18nDerived.t('TOTAL_LOSS')
			: autoSummaryIsWin
				? i18nDerived.totalWin()
				: i18nDerived.t('BREAK_EVEN'),
	);
	const autoSummaryAmountText = $derived(
		`${autoSummaryIsLoss ? '-' : autoSummaryIsWin ? '+' : ''}${numberToCurrencyString(Math.abs(autoSummaryNetAmount))}`,
	);
	const autoSummaryAmountSize = $derived.by(() => {
		if (autoSummaryAmountText.length >= 14) return 'xxs';
		if (autoSummaryAmountText.length >= 11) return 'tight';
		return '';
	});
	const autoSummaryRoundsText = $derived(
		`${autoSummaryRoundsPlayed} ${autoSummaryRoundsPlayed === 1 ? i18nDerived.t('ROUND_COMPLETE') : i18nDerived.t('ROUNDS_COMPLETE')}`,
	);
	const autoSummaryBalanceText = $derived(
		`${i18nDerived.t('PLAY_AMOUNT')} ${numberToCurrencyString(autoSummaryBetAmount)} | ${i18nDerived.t('START')} ${numberToCurrencyString(autoSummaryStartBalance)} | ${i18nDerived.t('END')} ${numberToCurrencyString(autoSummaryEndBalance)}`,
	);

	const bonusVisible = $derived(stateGame.bonus.active);
	const bonusPhase = $derived(stateGame.bonus.phase);
	const bonusPrizes = $derived(stateGame.bonus.prizes);
	const bonusValues = $derived(
		stateGame.bonus.displayValues.length ? stateGame.bonus.displayValues : stateGame.bonus.prizes,
	);

	const groundHeight = $derived(
		tier === 'xs' ? 32 : tier === 'sm-land' ? 52 : tier === 'sm-port' ? 76 : 92,
	);
	const bottomHudHeight = $derived(
		tier === 'xs' ? 44 : tier === 'sm-land' ? 82 : tier === 'sm-port' ? 92 : isIdle ? 174 : 110,
	);
	const mainActionWidth = $derived(
		tier === 'xs'
			? Math.max(96, Math.min(106, Math.round(canvas.width * 0.26)))
			: tier === 'sm-port'
				? canvas.width < 360
					? 92
					: 104
				: tier === 'sm-land'
					? 128
					: 154,
	);
	const betStepperWidth = $derived(
		(tier === 'xs'
			? mainActionWidth + 14
			: tier === 'sm-port'
				? mainActionWidth + 20
				: tier === 'sm-land'
					? mainActionWidth + 26
					: mainActionWidth + 42) +
			Math.max(0, betCompactStr.replace(/\s+/g, '').length - 8) * (isCompact ? 6 : 9),
	);
	const sideActionWidth = $derived(
		tier === 'xs'
			? Math.max(50, Math.min(58, Math.round(canvas.width * 0.14)))
			: tier === 'sm-port'
				? canvas.width < 360
					? 44
					: 50
				: tier === 'sm-land'
					? 76
					: 96,
	);
	const actionGap = $derived(tier === 'md' ? 12 : tier === 'sm-port' && canvas.width < 360 ? 4 : 6);
	const actionNaturalWidth = $derived(
		sideActionWidth * 2 +
			autoCounterWidth +
			autoCounterGap +
			betStepperWidth +
			mainActionWidth +
			actionGap * 3,
	);
	const actionScale = $derived(
		Math.min(1, Math.max(0.78, (canvas.width - 16) / actionNaturalWidth)),
	);
	const groundSurfaceScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});
	const topHudPadding = $derived(
		tier === 'xs' ? 8 : tier === 'sm-port' ? (canvas.height >= 640 ? 14 : 12) : 12,
	);
	const topHudSideInset = $derived(
		tier === 'xs'
			? 8
			: tier === 'sm-port'
				? canvas.width < 360
					? 14
					: 18
				: tier === 'sm-land'
					? 14
					: 12,
	);
	const topHudButtonSize = $derived(tier === 'xs' ? 22 : tier === 'sm-land' ? 30 : 42);
	const bonusRailLeft = $derived(
		tier === 'xs' ? 8 : tier === 'sm-port' ? 10 : tier === 'sm-land' ? 24 : 28,
	);
	const bonusRailScale = $derived(
		isPopoutSmall ? 1 : tier === 'md' || tier === 'sm-land' ? 1.3 : 1,
	);
	const bonusRailStackHeight = $derived.by(() => {
		const cardHeight = isPopoutSmall
			? tier === 'xs'
				? 45
				: 57
			: tier === 'xs'
				? 68
				: isCompact
					? 86
					: 106;
		const stackGap = isPopoutSmall ? 6 : 10;
		return (cardHeight * 2 + stackGap) * bonusRailScale;
	});
	const bonusRailTop = $derived.by(() => {
		if (tier === 'md') return canvas.height * 0.5;
		const topHudBottom = tier === 'xs' ? 34 : tier === 'sm-land' ? 40 : 54;
		const minTop = topHudBottom + bonusRailStackHeight / 2 + 4;
		const groundTop = canvas.height - groundHeight;
		const groundGap =
			tier === 'xs'
				? 8
				: tier === 'sm-land'
					? 2
					: tier === 'sm-port'
						? isNarrowMobile
							? 89
							: 74
						: 4;
		const targetTop = groundTop - bonusRailStackHeight / 2 - groundGap;
		return Math.max(minTop, targetTop);
	});
	const difficultyFloatBottom = $derived(
		tier === 'xs'
			? groundHeight + 8
			: tier === 'sm-land'
				? groundHeight + 2
				: tier === 'sm-port'
					? Math.max(groundHeight + 10, canvas.height - groundSurfaceScreenY + 10)
					: bottomHudHeight + 44,
	);

	function clearTimers() {
		for (const timer of timers) window.clearTimeout(timer);
		timers = [];
		stopSpaceHold();
	}

	function addTimer(callback: () => void, delay: number) {
		const timer = window.setTimeout(callback, delay);
		timers = [...timers, timer];
	}

	function focusGameSurface() {
		stageElement?.focus({ preventScroll: true });
		if (typeof window !== 'undefined') window.focus();
	}

	function handleLoadingClick() {
		if (loadingClicked || !loadingReady) return;
		focusGameSurface();
		loadingClicked = true;
		addTimer(() => {
			props.onloaded();
			addTimer(focusGameSurface, 40);
		}, 180);
	}

	async function playStandaloneRound() {
		if (standaloneRoundRunning || !isIdle) return;
		standaloneRoundRunning = true;
		stateBet.wageredBetAmount = stateBet.betAmount;
		stateBet.balanceAmount = Math.max(0, stateBet.balanceAmount - stateBet.betAmount);

		const book: BookEvent[] = getRandomDemoBook().map((event) => ({ ...event }));
		try {
			await playBookEvents(book);
			const finalWin = book.find((event) => event.type === 'finalWin');
			if (finalWin?.type === 'finalWin' && finalWin.amount > 0) {
				stateBet.balanceAmount += stateBet.wageredBetAmount * (finalWin.amount / 100);
			}
		} finally {
			standaloneRoundRunning = false;
		}
	}

	function bet() {
		if (isStandalone) {
			void playStandaloneRound();
			return;
		}
		if (activeMode?.type === 'buy') stateBet.activeBetModeKey = activeMode.parent || 'easy';
		context.eventEmitter.broadcast({ type: 'bet' });
	}

	function canFlapBird() {
		return (
			stateGame.isRoundActive &&
			!stateGame.crashed &&
			stateGame.bonus.phase === 'hidden' &&
			!stateGame.worldPaused
		);
	}

	function flapBird() {
		context.eventEmitter.broadcast({ type: 'birdFlap' });
	}

	function roundCurrency(value: number) {
		return Math.round(value * 100) / 100;
	}

	function beginAutoSummarySession() {
		if (autoSessionActive) return;
		autoSessionActive = true;
		autoSessionMachineStarted = false;
		autoSessionStartBalance = stateBet.balanceAmount;
		autoSessionBetAmount = stateBet.betAmount;
		autoSessionRoundsPlayed = 0;
		autoSummaryVisible = false;
	}

	function finishAutoSummarySession() {
		const netAmount = roundCurrency(stateBet.balanceAmount - autoSessionStartBalance);
		autoSummaryNetAmount = netAmount;
		autoSummaryStartBalance = autoSessionStartBalance;
		autoSummaryEndBalance = stateBet.balanceAmount;
		autoSummaryRoundsPlayed = autoSessionRoundsPlayed;
		autoSummaryBetAmount = autoSessionBetAmount;
		autoSessionActive = false;
		autoSessionMachineStarted = false;
		resultVisible = false;
		autoSummaryVisible = autoSummaryRoundsPlayed > 0 || Math.abs(netAmount) > 0.005;
	}

	function hideAutoSummary() {
		autoSummaryVisible = false;
		addTimer(focusGameSurface, 40);
	}

	function openAutoAgain() {
		autoSummaryVisible = false;
		openAutoSpin();
	}

	function stopAutoplay() {
		if (!stateBetDerived.hasAutoBetCounter()) return;
		context.eventEmitter.broadcast({ type: 'soundPressBet' });
		stateBet.autoSpinsCounter = 0;
		stateBet.autoSpinsInitialCounter = 0;
		context.eventEmitter.broadcast({ type: 'stopButtonClick' });
		stopSpaceHold();
	}

	function clearSpaceHoldTurboTimer() {
		if (spaceHoldTurboTimer === null) return;
		window.clearTimeout(spaceHoldTurboTimer);
		spaceHoldTurboTimer = null;
	}

	function setSpaceHoldTurboActive(active: boolean) {
		if (spaceHoldTurboActive === active) return;
		spaceHoldTurboActive = active;
		stateGame.spaceHoldTurboActive = active;
		stateBetDerived.updateIsTurbo(active, { persistent: false });
	}

	function startSpaceHold() {
		if (spaceHeld) return;
		spaceHeld = true;
		clearSpaceHoldTurboTimer();
		if (turboDisabled) return;
		spaceHoldTurboTimer = window.setTimeout(() => {
			spaceHoldTurboTimer = null;
			spaceHoldTurboReady = true;
			if (!spaceHeld || !stateGame.isRoundActive) return;
			setSpaceHoldTurboActive(true);
		}, SPACE_HOLD_TURBO_DELAY_MS);
	}

	function stopSpaceHold() {
		spaceHeld = false;
		spaceHoldTurboReady = false;
		clearSpaceHoldTurboTimer();
		setSpaceHoldTurboActive(false);
	}

	$effect(() => {
		if (turboDisabled || !stateGame.isRoundActive) {
			setSpaceHoldTurboActive(false);
			return;
		}
		if (spaceHeld && spaceHoldTurboReady) {
			setSpaceHoldTurboActive(true);
		}
	});

	$effect(() => {
		if (stateBet.autoSpinsCounter > 0) beginAutoSummarySession();
		const isAutoBetting = context.stateXstateDerived.isAutoBetting();
		if (autoSessionActive && (isAutoBetting || stateGame.isRoundActive)) {
			autoSessionMachineStarted = true;
		}
		if (
			autoSessionActive &&
			autoSessionMachineStarted &&
			!isAutoBetting &&
			!stateGame.isRoundActive &&
			stateBet.autoSpinsCounter === 0 &&
			bonusPhase === 'hidden'
		) {
			finishAutoSummarySession();
		}
	});

	function onPressBet() {
		if (mainActionIsStop) {
			stopAutoplay();
			return;
		}
		if (isIdle) {
			context.eventEmitter.broadcast({ type: 'soundPressBet' });
			if (!stateBetDerived.isBetCostAvailable()) {
				showInsufficientBalanceError();
				return;
			}
			bet();
			return;
		}
		if (canFlapBird()) {
			flapBird();
		}
	}

	const betDisabled = $derived.by(() => {
		if (mainActionIsStop) return false;
		if (isIdle) return false;
		return !canFlapBird();
	});

	function showInsufficientBalanceError() {
		stateModal.modal = {
			name: 'error',
			error: {
				code: 'INSUFFICIENT_FUNDS',
				title: i18nDerived.t('INSUFFICIENT_FUNDS_TITLE'),
				userMessage: i18nDerived.t('INSUFFICIENT_BALANCE_DEPOSIT_MESSAGE'),
				requiredAmount: stateBetDerived.betCost(),
				balanceAmount: stateBet.balanceAmount,
			},
		};
	}

	function decreaseBet() {
		if (decDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => b - a)
			.find((option) => option < stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	}

	function increaseBet() {
		if (incDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		const next = [...stateConfig.betAmountOptions]
			.sort((a, b) => a - b)
			.find((option) => option > stateBet.betAmount);
		if (next !== undefined) stateBetDerived.setBetAmount(next);
	}

	function openBetMenu() {
		if (!isIdle) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'betAmountMenu' };
	}

	function toggleTurbo() {
		if (turboDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBetDerived.updateIsTurbo(!stateBet.isTurbo, { persistent: true });
	}

	function openAutoSpin() {
		if (autoSpinDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = { name: 'autoSpin' };
	}

	function selectDifficulty(mode: Difficulty) {
		if (!isIdle) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateBet.activeBetModeKey = mode;
	}

	function cloneReplayBet(bet: typeof stateBet.betToResume): Bet | null {
		if (!bet) return null;
		return JSON.parse(JSON.stringify(bet)) as Bet;
	}

	function betModeKey(kind?: BuyKind) {
		if (kind) return `${selectedDifficulty}_${kind}`;
		if (isReplay && stateUrlDerived.mode()) return stateUrlDerived.mode();
		return stateBet.activeBetModeKey || selectedDifficulty;
	}

	function modeCostMultiplier(kind?: BuyKind) {
		const key = betModeKey(kind).toUpperCase();
		const mode = stateMeta.betModeMeta?.[key];
		return mode?.type === 'buy' ? mode.costMultiplier : 1;
	}

	function modeTitle(kind?: BuyKind) {
		const key = betModeKey(kind).toUpperCase();
		const mode = stateMeta.betModeMeta?.[key];
		return mode?.text?.title || key;
	}

	function realCost(kind?: BuyKind) {
		return stateBet.betAmount * modeCostMultiplier(kind);
	}

	function costSummary(kind?: BuyKind) {
		const multiplier = modeCostMultiplier(kind);
		return `${modeTitle(kind)} | ${i18nDerived.t('PLAY_AMOUNT')} ${betStr} x${multiplier.toFixed(2)} | ${i18nDerived.t('REAL_COST')} ${numberToCurrencyString(realCost(kind))}`;
	}

	function featureAriaLabel(kind: BuyKind) {
		return `${modeTitle(kind)}. ${costSummary(kind)}`;
	}

	function buyCost(kind: BuyKind) {
		const key = `${selectedDifficulty}_${kind}`.toUpperCase();
		const mode = stateMeta.betModeMeta?.[key];
		return numberToCompactCurrencyString(stateBet.betAmount * (mode?.costMultiplier ?? 1));
	}

	function openBuyBonus(kind: BuyKind) {
		if (buyBonusDisabled) return;
		context.eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = {
			name: 'buyBonus',
			buyKind: kind,
			parentMode: selectedDifficulty,
		};
	}

	function toggleSound() {
		toggleAllSound();
	}

	function openSettings() {
		if (menuDisabled) return;
		stateModal.modal = { name: 'settings' };
	}

	function closeModal() {
		stateModal.modal = null;
	}

	function toggleVolume(key: 'music' | 'effects') {
		toggleSoundChannel(key);
	}

	function resetToStandaloneHome() {
		stateGame.isRoundActive = false;
		stateGame.crashed = false;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.pipeCount = 0;
		stateGame.pipes = [];
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.roundBreakdown = createEmptyRoundBreakdown();
		stateGame.activePipeX = 0;
		stateGame.roundSeed = Math.floor(Math.random() * 100000) || 1;
		stateGame.crashTargetY = null;
		stateGame.crashStartTime = 0;
		stateGame.crashDirection = 0;
		stateGame.crashMode = null;
		stateGame.crashPlan = null;
		stateGame.crashContact = null;
		stateGame.crashValidContact = false;
		stateGame.crashPipeIndex = -1;
		stateGame.worldPaused = false;
		stateGame.terminalWorldPaused = false;
		stateGame.shieldAvailable = false;
		stateGame.shieldArmored = false;
		stateGame.shieldRecoveryActive = false;
		stateGame.shieldGlowAlpha = 0;
		stateGame.shieldUsePipeIndex = null;
		stateGame.shieldUsedPipeIndex = null;
		stateGame.shieldPrePipes = 0;
		stateGame.shieldPostPipes = 0;
		stateGame.birdBaseY = BIRD_BASE_Y;
		stateGame.birdTargetY = BIRD_BASE_Y;
		stateGame.birdOffsetY = 0;
		stateGame.birdY = BIRD_BASE_Y;
		stateGame.bonus = {
			active: false,
			bonusId: 0,
			prizes: [],
			pickedIndex: -1,
			value: 0,
			phase: 'hidden',
			playerPick: -1,
			displayValues: [],
			pickResolve: null,
			continueResolve: null,
			continueRequested: false,
		};
		stateBet.winBookEventAmount = 0;
		context.eventEmitter.broadcast({ type: 'birdReset' });
		context.eventEmitter.broadcast({ type: 'collisionFxClear' });
	}

	function hideResult() {
		context.eventEmitter.broadcast({ type: 'resultPanelHide' });
		resetToStandaloneHome();
		addTimer(focusGameSurface, 40);
	}

	function startReplay(restart = false) {
		if (!isReplay) return;
		const source = restart ? replayBetSnapshot : stateBet.betToResume;
		const nextBet = cloneReplayBet(source);
		if (!nextBet?.state?.length) return;

		replayBetSnapshot = cloneReplayBet(nextBet);
		stateBet.betToResume = cloneReplayBet(nextBet);
		context.eventEmitter.broadcast({ type: 'resultPanelHide' });
		context.eventEmitter.broadcast({ type: 'resumeBet' });
	}

	function handleReplayAgain() {
		context.eventEmitter.broadcast({ type: 'soundPressBet' });
		startReplay(true);
	}

	function handlePlayAgain() {
		if (isReplay) {
			handleReplayAgain();
			return;
		}
		if (!stateBetDerived.isBetCostAvailable()) {
			context.eventEmitter.broadcast({ type: 'soundPressBet' });
			showInsufficientBalanceError();
			return;
		}

		context.eventEmitter.broadcast({ type: 'soundPressBet' });
		context.eventEmitter.broadcast({ type: 'resultPanelHide' });

		const sendBetWhenReady = (attempt = 0) => {
			if (context.stateXstateDerived.isIdle()) {
				bet();
				addTimer(focusGameSurface, 40);
				return;
			}
			if (attempt < 30) addTimer(() => sendBetWhenReady(attempt + 1), 100);
		};

		addTimer(() => sendBetWhenReady(), 40);
	}

	function createDisplayValues(all: number[], serverPick: number, playerChoice: number): number[] {
		const display = [...all];
		if (playerChoice !== serverPick) {
			[display[playerChoice], display[serverPick]] = [display[serverPick], display[playerChoice]];
		}
		return display;
	}

	function handleCardClick(index: number) {
		if (bonusPhase !== 'picking') return;
		const display = createDisplayValues(bonusPrizes, stateGame.bonus.pickedIndex, index);
		bonusRevealReady = false;
		stateGame.bonus.playerPick = index;
		stateGame.bonus.displayValues = display;
		stateGame.bonus.phase = 'reveal';
		revealedCards = bonusPrizes.map((_, cardIndex) => cardIndex === index);

		addTimer(() => {
			revealedCards = bonusPrizes.map(() => true);
		}, 780);

		addTimer(() => {
			if (bonusPhase !== 'reveal') return;
			bonusRevealReady = true;
			if (isReplay) addTimer(() => handleBonusRevealContinue(), 650);
		}, 1700);
	}

	function handleBonusRevealContinue() {
		if (bonusPhase !== 'reveal' || !bonusRevealReady) return;
		const resolve = stateGame.bonus.pickResolve;
		if (resolve) {
			stateGame.bonus.pickResolve = null;
			resolve();
		}
	}

	function handleBonusContinue() {
		if (bonusPhase !== 'result') return;
		const resolve = stateGame.bonus.continueResolve;
		if (resolve) {
			stateGame.bonus.continueResolve = null;
			resolve();
		}
	}

	function bonusMult(value: number) {
		return `x${(value / 100).toFixed(value % 100 === 0 ? 0 : 2)}`;
	}

	function bonusCardMultiplier(value: number) {
		return `x${(value / 100).toFixed(value % 100 === 0 ? 0 : 2)}`;
	}

	function bonusCardFontSize(cardWidth: number, multiplier: string) {
		const glyphCount = Math.max(1, multiplier.length);
		const innerWidth = cardWidth * 0.68;
		const estimatedGlyphWidth = 0.68;
		const widthLimited = innerWidth / (glyphCount * estimatedGlyphWidth);
		return Math.max(cardWidth * 0.07, Math.min(cardWidth * 0.54, widthLimited));
	}

	function cardWidth() {
		const count = Math.max(1, bonusPrizes.length || 3);
		const gap = tier === 'xs' ? 8 : 16;
		const maxByWidth = Math.floor((canvas.width - 24 - gap * Math.max(0, count - 1)) / count);
		const ideal = tier === 'xs' ? 92 : tier === 'sm-port' ? 112 : tier === 'sm-land' ? 122 : 168;
		const min = tier === 'xs' ? 70 : tier === 'sm-port' ? 84 : tier === 'sm-land' ? 92 : 118;
		return Math.max(min, Math.min(ideal, maxByWidth));
	}

	function modalWidth() {
		if (tier === 'xs') return Math.max(300, canvas.width - 16);
		if (tier === 'sm-port') return canvas.width - 24;
		return Math.min(480, canvas.width - 60);
	}

	function infoModalWidth() {
		if (tier === 'xs') return Math.max(304, canvas.width - 16);
		if (tier === 'sm-port') return canvas.width - 18;
		if (tier === 'sm-land') return Math.min(640, canvas.width - 24);
		return Math.min(700, canvas.width - 60);
	}

	function openInfoModal(page: number, name: 'gameRules' | 'payTable') {
		infoPage = page;
		stateModal.modal = { name };
	}

	function openRulesInfo() {
		openInfoModal(1, 'gameRules');
	}

	function openValuesInfo() {
		openInfoModal(3, 'payTable');
	}

	function prevInfoPage() {
		infoPage = Math.max(1, infoPage - 1);
	}

	function nextInfoPage() {
		infoPage = Math.min(infoTabs.length, infoPage + 1);
	}

	function shouldIgnoreKey(event: KeyboardEvent) {
		if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return true;
		const target = event.target as HTMLElement | null;
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
	}

	const infoTabs = [
		{ page: 1, key: 'INFO_TAB_OVERVIEW' },
		{ page: 2, key: 'INFO_TAB_MODES' },
		{ page: 3, key: 'INFO_TAB_VALUES' },
		{ page: 4, key: 'INFO_TAB_FEATURES' },
		{ page: 5, key: 'INFO_TAB_RTP' },
		{ page: 6, key: 'INFO_TAB_CONTROLS' },
	] as const;

	const paytableItems = [
		{ icon: asset('fruit_apple.png'), name: 'APPLE', mult: 'x1.04-1.05', text: 'INFO_VALUE_APPLE' },
		{ icon: asset('fruit_banana.png'), name: 'BANANA', mult: 'x1.08-1.10', text: 'INFO_VALUE_BANANA' },
		{ icon: asset('fruit_cherry.png'), name: 'CHERRY', mult: 'x1.15-1.25', text: 'INFO_VALUE_CHERRY' },
		{ icon: asset('fruit_strawberry.png'), name: 'STRAWBERRY', mult: 'x1.30-1.50', text: 'INFO_VALUE_STRAWBERRY' },
		{ icon: asset('fruit_blueberry.png'), name: 'BLUEBERRY', mult: 'x1.60-2.20', text: 'INFO_VALUE_BLUEBERRY' },
		{ icon: asset('fruit_golden_apple.png'), name: 'GOLDEN', mult: 'x3-x50', text: 'INFO_VALUE_GOLDEN' },
		{ icon: asset('fruit_rotten.png'), name: 'ROTTEN', mult: 'x0.80-0.90', text: 'INFO_VALUE_ROTTEN' },
		{ icon: asset('fruit_poison.png'), name: 'POISON', mult: 'x0.50-0.60', text: 'INFO_VALUE_POISON' },
		{ icon: asset('fruit_star.png'), name: 'STAR', mult: 'BONUS', text: 'INFO_VALUE_STAR' },
		{ icon: asset('fruit_shield.png'), name: 'SHIELD', mult: 'PROTECT', text: 'INFO_VALUE_SHIELD' },
	];

	const modeInfoCards: Array<{
		mode: Difficulty;
		pipes: string;
		pipeMult: string;
		fruits: string;
		maxWin: string;
		speed: string;
		volatility: string;
		text: string;
	}> = [
		{
			mode: 'easy',
			pipes: '6',
			pipeMult: 'x1.05-x1.35',
			fruits: '0-2',
			maxWin: '75x',
			speed: 'INFO_SPEED_NORMAL',
			volatility: 'INFO_VOL_LOW',
			text: 'INFO_MODE_EASY_TEXT',
		},
		{
			mode: 'medium',
			pipes: '8',
			pipeMult: 'x1.07-x1.78',
			fruits: '1-2',
			maxWin: '500x',
			speed: 'INFO_SPEED_NORMAL',
			volatility: 'INFO_VOL_MEDIUM',
			text: 'INFO_MODE_MEDIUM_TEXT',
		},
		{
			mode: 'hard',
			pipes: '10',
			pipeMult: 'x1.10-x2.40',
			fruits: '1-3',
			maxWin: '5,000x',
			speed: 'INFO_SPEED_FAST',
			volatility: 'INFO_VOL_HIGH',
			text: 'INFO_MODE_HARD_TEXT',
		},
		{
			mode: 'expert',
			pipes: '15',
			pipeMult: 'x1.15-x3.00',
			fruits: '1-3',
			maxWin: '25,000x',
			speed: 'INFO_SPEED_FAST',
			volatility: 'INFO_VOL_EXTREME',
			text: 'INFO_MODE_EXPERT_TEXT',
		},
	];

	const featureCards = [
		{
			icon: asset('fruit_star.png'),
			title: 'STAR',
			badge: 'INFO_FEATURE_STAR_BADGE',
			text: 'INFO_FEATURE_STAR_TEXT',
		},
		{
			icon: asset('fruit_shield.png'),
			title: 'SHIELD',
			badge: 'INFO_FEATURE_SHIELD_BADGE',
			text: 'INFO_FEATURE_SHIELD_TEXT',
		},
	];

	const featureCostRows = [
		{ mode: 'easy' as Difficulty, star: 'x6.52', shield: 'x2.66' },
		{ mode: 'medium' as Difficulty, star: 'x19.27', shield: 'x2.23' },
		{ mode: 'hard' as Difficulty, star: 'x52.18', shield: 'x3.25' },
		{ mode: 'expert' as Difficulty, star: 'x105.12', shield: 'x6.00' },
	];

	const rtpRows = [
		{ label: 'INFO_RTP_BASE_LABEL', value: '97.00%', text: 'INFO_RTP_BASE_TEXT' },
		{ label: 'INFO_RTP_FEATURE_LABEL', value: '96.50%', text: 'INFO_RTP_FEATURE_TEXT' },
		{ label: 'INFO_RTP_MAX_WIN_LABEL', value: '25,000x', text: 'INFO_RTP_MAX_WIN_TEXT' },
	];

	const flowRows = [
		{ icon: asset('bird_anim_1.png'), title: 'INFO_FLOW_PLAY_TITLE', text: 'INFO_FLOW_PLAY_TEXT' },
		{ icon: asset('pipe_cap.png'), title: 'INFO_FLOW_PIPE_TITLE', text: 'INFO_FLOW_PIPE_TEXT' },
		{ icon: asset('fruit_golden_apple.png'), title: 'INFO_FLOW_FRUIT_TITLE', text: 'INFO_FLOW_FRUIT_TEXT' },
		{ icon: asset('card_back.png'), title: 'INFO_FLOW_SETTLE_TITLE', text: 'INFO_FLOW_SETTLE_TEXT' },
	];

	const controlRows = [
		{ symbol: '≡', title: 'INFO_CONTROL_MENU_TITLE', text: 'INFO_CONTROL_MENU_TEXT' },
		{ symbol: '♪', title: 'INFO_CONTROL_SOUND_TITLE', text: 'INFO_CONTROL_SOUND_TEXT' },
		{ symbol: 'AUTO', title: 'INFO_CONTROL_AUTO_TITLE', text: 'INFO_CONTROL_AUTO_TEXT' },
		{ symbol: 'TURBO', title: 'INFO_CONTROL_TURBO_TITLE', text: 'INFO_CONTROL_TURBO_TEXT' },
		{ symbol: '+/-', title: 'INFO_CONTROL_AMOUNT_TITLE', text: 'INFO_CONTROL_AMOUNT_TEXT' },
		{ symbol: 'SPACE', title: 'INFO_CONTROL_SPACE_TITLE', text: 'INFO_CONTROL_SPACE_TEXT' },
	];

	const modeLabelMap = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};

	function modeLabel(mode: Difficulty) {
		return modeLabelMap[mode]().toUpperCase();
	}

	const infoTitle = $derived(
		i18nDerived.t(infoTabs[Math.max(0, Math.min(infoTabs.length - 1, infoPage - 1))]?.key ?? 'RULES'),
	);

	$effect(() => {
		const modalName = stateModal.modal?.name ?? null;
		if ((modalName === 'gameRules' || modalName === 'payTable') && modalName !== lastInfoModalName) {
			infoPage = modalName === 'payTable' ? 3 : 1;
		}
		lastInfoModalName = modalName;
	});

	onMount(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.code !== 'Space' && event.key !== ' ') return;
			if (shouldIgnoreKey(event)) return;
			if (stateConfig.jurisdiction.disabledSpacebar) return;
			event.preventDefault();
			event.stopPropagation();
			if (!event.repeat && !spaceHeld) onPressBet();
			startSpaceHold();
		};
		const onKeyUp = (event: KeyboardEvent) => {
			if (event.code !== 'Space' && event.key !== ' ') return;
			stopSpaceHold();
		};
		const onVisibilityChange = () => {
			if (document.visibilityState !== 'visible') stopSpaceHold();
		};
		focusGameSurface();
		window.addEventListener('keydown', onKeyDown, { capture: true });
		document.addEventListener('keydown', onKeyDown, { capture: true });
		window.addEventListener('keyup', onKeyUp, { capture: true });
		document.addEventListener('keyup', onKeyUp, { capture: true });
		window.addEventListener('blur', stopSpaceHold);
		document.addEventListener('visibilitychange', onVisibilityChange);
		return () => {
			window.removeEventListener('keydown', onKeyDown, { capture: true });
			document.removeEventListener('keydown', onKeyDown, { capture: true });
			window.removeEventListener('keyup', onKeyUp, { capture: true });
			document.removeEventListener('keyup', onKeyUp, { capture: true });
			window.removeEventListener('blur', stopSpaceHold);
			document.removeEventListener('visibilitychange', onVisibilityChange);
			stopSpaceHold();
		};
	});

	onDestroy(() => clearTimers());

	context.eventEmitter.subscribeOnMount({
		autoBet: () => beginAutoSummarySession(),
		roundEnd: () => {
			if (autoSessionActive || context.stateXstateDerived.isAutoBetting()) {
				autoSessionMachineStarted = true;
				autoSessionRoundsPlayed += 1;
			}
		},
		resultPanelShow: () => {
			resultVisible = true;
			resultIsFinal = false;
		},
		resultPanelUpdate: (event) => {
			resultAmount = event.amount;
			resultWinLevel = event.winLevel;
			resultVisible = true;
		},
		resultPanelFinal: (event) => {
			resultAmount = event.amount;
			resultIsFinal = true;
		},
		resultPanelHide: () => {
			resultVisible = false;
			resultAmount = 0;
			resultDisplayAmount = 0;
			resultWinLevel = 0;
			resultIsFinal = false;
		},
	});

	$effect(() => {
		const target = resultAmount;
		const start = resultDisplayAmount;
		if (target === start) return;
		const started = performance.now();
		const duration = 520;
		let raf = 0;
		const tick = (now: number) => {
			const progress = Math.min(1, (now - started) / duration);
			const eased = 1 - Math.pow(1 - progress, 3);
			resultDisplayAmount = start + (target - start) * eased;
			if (progress < 1) raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	$effect(() => {
		if (bonusPhase === 'picking') {
			clearTimers();
			bonusRevealReady = false;
			revealedCards = bonusPrizes.map(() => false);
		}
		if (bonusPhase === 'hidden') {
			clearTimers();
			bonusRevealReady = false;
			revealedCards = [];
		}
	});

	$effect(() => {
		if (showLoading || replayStarted || !isReplay || !stateBet.betToResume) return;
		replayStarted = true;
		addTimer(() => startReplay(false), 120);
	});

	$effect(() => {
		if (!stateBet.betToResume?.active) {
			resumeBetQueued = false;
			return;
		}
		if (showLoading || isReplay || resumeBetQueued || !context.stateXstateDerived.isIdle()) {
			return;
		}
		resumeBetQueued = true;
		addTimer(() => {
			context.eventEmitter.broadcast({ type: 'resumeBet' });
		}, 80);
	});

	$effect(() => {
		if (!isReplay || !bonusVisible || bonusPhase === 'hidden') {
			replayBonusPickQueued = false;
			replayBonusRevealContinueQueued = false;
			replayBonusResultContinueQueued = false;
			return;
		}

		if (bonusPhase === 'picking' && !replayBonusPickQueued && stateGame.bonus.pickedIndex >= 0) {
			replayBonusPickQueued = true;
			addTimer(() => handleCardClick(stateGame.bonus.pickedIndex), 450);
		}

		if (bonusPhase === 'reveal' && bonusRevealReady && !replayBonusRevealContinueQueued) {
			replayBonusRevealContinueQueued = true;
			addTimer(() => handleBonusRevealContinue(), 650);
		}

		if (bonusPhase === 'result' && !replayBonusResultContinueQueued) {
			replayBonusResultContinueQueued = true;
			addTimer(() => handleBonusContinue(), 900);
		}
	});

	$effect(() => {
		if (typeof window === 'undefined') return;
		(window as any).__flappyUi = {
			topHud: {
				top: topHudPadding,
				bottom: topHudPadding + topHudButtonSize,
				left: topHudSideInset,
				right: canvas.width - topHudSideInset,
				standaloneWinVisible: showStandaloneWinChip,
			},
			bottomHud: {
				top: canvas.height - bottomHudHeight,
				bottom: canvas.height,
				limit: canvas.height - groundHeight,
				horizontal: false,
				source: 'prototype-dom',
			},
			difficulty: {
				selectedDifficulty,
				visible: isIdle && tier !== 'xs',
			},
			shop: {
				selectedDifficulty,
				visible: isIdle && tier !== 'xs',
			},
			result: {
				visible: resultShouldShow,
				amount: resultAmount,
				winLevel: resultWinLevel,
			},
			autoSummary: {
				visible: autoSummaryVisible,
				title: autoSummaryTitle,
				netAmount: autoSummaryNetAmount,
				roundsPlayed: autoSummaryRoundsPlayed,
				startBalance: autoSummaryStartBalance,
				endBalance: autoSummaryEndBalance,
			},
			autoplay: {
				visible: showAutoCounter,
				played: autoSpinsPlayedText,
				remaining: autoSpinsRemainingText,
				initial: Number.isFinite(stateBet.autoSpinsInitialCounter)
					? String(stateBet.autoSpinsInitialCounter)
					: '∞',
			},
			mainAction: {
				label: mainActionLabel,
				disabled: betDisabled,
				action: mainActionIsStop ? 'stop' : 'flap',
			},
			bonus: {
				visible: bonusVisible,
				phase: bonusPhase,
				playerPick: stateGame.bonus.playerPick,
				revealReady: bonusRevealReady,
				continueRequested: stateGame.bonus.continueRequested,
			},
		};
	});
</script>

<div
	bind:this={stageElement}
	class="flappy-prototype-ui stage"
	class:loading={showLoading}
	class:resulting={resultShouldShow || autoSummaryVisible}
	data-tier={tier}
	data-popout-small={isPopoutSmall ? 'true' : 'false'}
	data-testid="flappy-prototype-ui"
	tabindex="-1"
	onpointerdown={focusGameSurface}
	style={`width:${canvas.width}px;height:${canvas.height}px;--ground-image:url("${asset('ground.png')}");--pipe-part-image:url("${asset('pipe_part.png')}");--bird-image:url("${asset('bird.png')}");`}
>
	{#if showLoading}
		{#if !loadingReady}
			<div class="diji-loader-wrap">
				<div class="diji-loader-content">
					<img class="diji-loader-logo" src={dijiLogoUrl} alt="DIJI" draggable="false" />
					<div class="diji-progress-container">
						<div class="diji-progress-track">
							<div class="diji-progress-fill" style={`width:${loadingProgress}%;`}></div>
						</div>
					</div>
				</div>
			</div>
		{:else}
			<button class="loading-hit" type="button" aria-label="Start" onclick={handleLoadingClick}
			></button>
			<div class="bg-layer">
				<img class="bg-img" src={asset('bg.png')} alt="" />
			</div>
			<div
				class="loading-stack"
				style={`gap:${tier === 'xs' ? 18 : tier === 'sm-port' ? 24 : 34}px;`}
			>
				<div
					class="logo-flappy"
					style={`font-size:${tier === 'xs' ? 24 : tier === 'sm-port' ? 38 : 64}px;`}
				>
					{i18nDerived.flappy()}
					<span
						class="sub"
						style={`font-size:${tier === 'xs' ? 6 : tier === 'sm-port' ? 9 : 13}px;`}
					>
						{i18nDerived.flappyMultiplier()}
					</span>
				</div>
				<div class="loading-caption">
					{i18nDerived.t('TAP_TO_PLAY')}
				</div>
			</div>
			<div class="ground-strip" style={`height:${groundHeight}px;`}></div>
		{/if}
	{:else}
		{#if !bonusVisible && !resultShouldShow && !autoSummaryVisible}
			<div class="hud-top" style={`padding:${topHudPadding}px ${topHudSideInset}px 0;`}>
				<div class="top-left-actions">
					<div class="chip" class:sm={isCompact}>
						<div class="chip-icon">$</div>
						<div>
							<div class="lbl">{i18nDerived.balance()}</div>
							<div class="val">{balanceStr}</div>
						</div>
					</div>
					{#if showStandaloneWinChip}
						<div class="chip win-chip" class:sm={isCompact}>
							<div class="chip-icon win">+</div>
							<div>
								<div class="lbl">{i18nDerived.win()}</div>
								<div class="val">{winStr}</div>
							</div>
						</div>
					{/if}
				</div>

				<div class="top-right-actions">
					{#if isReplay && canvas.width >= 520}
						<div class="replay-cost-chip" class:sm={isCompact}>
							<span>REPLAY</span>
							<strong>{costSummary()}</strong>
						</div>
					{/if}
					<button
						class={`icon-btn ${tier === 'xs' ? 'xs' : tier === 'sm-land' ? 'sm' : ''}`}
						type="button"
						aria-label="Sound"
						class:muted={isMuted}
						onclick={toggleSound}
					>
						♪
					</button>
					<button
						class={`icon-btn ${tier === 'xs' ? 'xs' : tier === 'sm-land' ? 'sm' : ''}`}
						type="button"
						aria-label="Menu"
						disabled={menuDisabled}
						onclick={openSettings}
					>
						☰
					</button>
				</div>
			</div>

			{#if stateGame.isRoundActive}
				<div
					class="multiplier-holder"
					style={`top:${tier === 'xs' ? 4 : tier === 'sm-port' ? 12 : 18}px;`}
				>
					<div class={`mult-display ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}>
						<div class="mult-label">{i18nDerived.t('MULTIPLIER')}</div>
						<div class="mult-value">{multiplierText}</div>
					</div>
				</div>
			{/if}

			{#if isIdle}
				{#if tier !== 'md'}
					<div
						class="difficulty-float"
						style={`--bottom-hud-height:${bottomHudHeight}px;--difficulty-float-bottom:${difficultyFloatBottom}px;`}
					>
						<div class={`diff-group ${isCompact ? 'sm' : ''}`}>
							{#each modes as mode}
								<button
									type="button"
									class={`diff-pill ${isCompact ? 'sm' : ''}`}
									class:active={selectedDifficulty === mode}
									onclick={() => selectDifficulty(mode)}
								>
									{modeLabel(mode)}
								</button>
							{/each}
						</div>
					</div>
				{/if}

				<div
					class="bonus-rail"
					style={`left:${bonusRailLeft}px;--bonus-rail-top:${bonusRailTop}px;--bonus-rail-scale:${bonusRailScale};`}
				>
					<button
						class={`bonus-btn ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
						type="button"
						data-testid="bonus-buy-star"
						disabled={buyBonusDisabled}
						onclick={() => openBuyBonus('star')}
						aria-label={featureAriaLabel('star')}
						title={costSummary('star')}
					>
						<span class="bonus-card">
							<span class="bonus-card-sparkle"></span>
							<span class="bonus-card-shine"></span>
						</span>
						<span class="bonus-icon" style={`background-image:url(${asset('fruit_star.png')});`}
						></span>
						<span class="bonus-cost">{buyCost('star')}</span>
					</button>
					<button
						class={`bonus-btn has-armor ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
						type="button"
						data-testid="bonus-buy-shield"
						disabled={buyBonusDisabled}
						onclick={() => openBuyBonus('shield')}
						aria-label={featureAriaLabel('shield')}
						title={costSummary('shield')}
					>
						<span class="bonus-card">
							<span class="bonus-card-sparkle"></span>
							<span class="bonus-card-shine"></span>
						</span>
						<span class="bonus-icon" style={`background-image:url(${asset('bird_armor.png')});`}
						></span>
						<span class="bonus-cost">{buyCost('shield')}</span>
					</button>
				</div>

				<div class="tap-hint-wrap">
					<div
						class="tap-hint"
						style={`font-size:${tier === 'xs' ? 10 : tier === 'sm-port' ? 14 : 22}px;`}
					>
						{i18nDerived.t('TAP_TO_FLAP')}
					</div>
				</div>
			{/if}

			<div class="hud-bottom" style={`padding:${tier === 'xs' ? 4 : tier === 'md' ? 10 : 8}px;`}>
				{#if isIdle && tier === 'md'}
					<div class="bottom-difficulty">
						<div class="diff-group">
							{#each modes as mode}
								<button
									type="button"
									class="diff-pill"
									class:active={selectedDifficulty === mode}
									onclick={() => selectDifficulty(mode)}
								>
									{modeLabel(mode)}
								</button>
							{/each}
						</div>
					</div>
				{/if}
				<div
					class="action-row"
					style={`--main-action-w:${mainActionWidth}px;--bet-stepper-w:${betStepperWidth}px;--side-action-w:${sideActionWidth}px;--auto-counter-w:${autoCounterWidth}px;--auto-counter-gap:${autoCounterGap}px;--action-gap:${actionGap}px;--action-scale:${actionScale};`}
				>
					<div class="auto-control" class:with-counter={showAutoCounter}>
						<button
							class={`sec-btn auto-btn ${isCompact ? 'sm' : ''}`}
							class:active={showAutoCounter}
							type="button"
							disabled={autoSpinDisabled}
							onclick={openAutoSpin}
						>
							{i18nDerived.autoSpin()}
						</button>
						{#if showAutoCounter}
							<div class={`auto-counter ${isCompact ? 'sm' : ''}`}>
								<span><strong>{autoSpinsPlayedText}</strong> {i18nDerived.t('DONE')}</span>
								<span><strong>{autoSpinsRemainingText}</strong> {i18nDerived.t('LEFT')}</span>
							</div>
						{/if}
					</div>
					<div class="center-cluster">
						<div class={`bet-stepper ${isCompact ? 'sm' : ''}`}>
							<button class="step" type="button" disabled={decDisabled} onclick={decreaseBet}>
								-
							</button>
							<button class="bet-amount" type="button" disabled={!isIdle} onclick={openBetMenu}>
								<span class="lbl">{i18nDerived.betLabel()}</span>
								<span class={`val ${betAmountFitClass}`}>{betCompactStr}</span>
							</button>
							<button class="step" type="button" disabled={incDisabled} onclick={increaseBet}>
								+
							</button>
						</div>
						<button
							class={`primary-btn ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							class:stop={mainActionIsStop}
							type="button"
							disabled={betDisabled}
							aria-label={mainActionLabel}
							data-testid="main-action"
							data-action={mainActionIsStop ? 'stop' : 'flap'}
							onclick={onPressBet}
						>
							{mainActionLabel}
						</button>
					</div>
					<button
						class={`sec-btn ${isCompact ? 'sm' : ''}`}
						class:active={stateBet.isTurbo}
						type="button"
						disabled={turboDisabled}
						onclick={toggleTurbo}
					>
						{i18nDerived.turbo()}
					</button>
				</div>
			</div>
		{/if}

		{#if bonusVisible}
			<div class="scrim"></div>
			{#if bonusPhase === 'result'}
				<div class="overlay-card bonus-result-card">
					<div class={`result-banner ${isCompact ? 'sm' : ''}`}>
						<div class="rb-title">{i18nDerived.t('LUCKY_PICK')}</div>
						<div class="rb-amount">{bonusMult(stateGame.bonus.value)}</div>
						<div class="rb-sub">{i18nDerived.t('BONUS_MULTIPLIER')}</div>
						<div class="rb-actions">
							<button
								class={`primary-btn green ${isCompact ? 'sm' : ''}`}
								type="button"
								onclick={handleBonusContinue}
							>
								{i18nDerived.t('CONTINUE')}
							</button>
						</div>
					</div>
				</div>
			{:else}
				{@const cw = cardWidth()}
				{@const ch = cw * CARD_IMAGE_RATIO}
				<div class="overlay-card bonus-pick-card" data-testid="bonus-pick-card">
					<div
						class="tap-hint"
						style={`font-size:${tier === 'xs' ? 13 : tier === 'sm-port' ? 20 : 26}px;margin-bottom:${tier === 'xs' ? 10 : 18}px;`}
					>
						{bonusPhase === 'picking'
							? i18nDerived.t('PICK_A_CARD_PROMPT')
							: i18nDerived.t('LUCKY_PICK_PROMPT')}
					</div>
					<div class="pick-card-row" style={`gap:${tier === 'xs' ? 8 : 16}px;`}>
						{#each bonusPrizes as prize, index}
							{@const value = bonusValues[index] ?? prize}
							{@const multiplier = bonusCardMultiplier(value)}
							<button
								type="button"
								class="pick-card"
								class:revealed={revealedCards[index]}
								class:picked-ready={bonusPhase === 'reveal' &&
									bonusRevealReady &&
									stateGame.bonus.playerPick === index}
								class:dimmed={bonusPhase !== 'picking' && stateGame.bonus.playerPick !== index}
								style={`width:${cw}px;height:${ch}px;--pcw:${cw}px;`}
								disabled={bonusPhase !== 'picking' &&
									!(bonusPhase === 'reveal' && bonusRevealReady)}
								onclick={() =>
									bonusPhase === 'picking' ? handleCardClick(index) : handleBonusRevealContinue()}
								aria-label={`Pick card ${index + 1}`}
							>
								<span class="pick-card-inner">
									<span
										class="pick-card-face pick-card-back"
										style={`background-image:url(${asset('card_back.png')});`}
									>
									</span>
									<span
										class="pick-card-face pick-card-front"
										style={`background-image:url(${asset('card_front.png')});`}
									>
										<span
											class="pick-card-prize"
											style={`--mult-font:${bonusCardFontSize(cw, multiplier)}px;`}
										>
											<span class="pcp-mult">{multiplier}</span>
										</span>
									</span>
								</span>
							</button>
						{/each}
					</div>
					{#if bonusPhase === 'reveal'}
						<button
							class="bonus-continue-hint"
							class:visible={bonusRevealReady}
							type="button"
							data-testid="bonus-tap-continue"
							disabled={!bonusRevealReady}
							onclick={handleBonusRevealContinue}
						>
							{i18nDerived.tapToContinue()}
						</button>
					{/if}
				</div>
			{/if}
		{/if}

		{#if resultShouldShow}
			<div class={`scrim ${resultIsCrash ? 'dark' : ''} ${resultIsBig ? 'bigwin' : ''}`}></div>
			{#if resultIsBig}
				<div class="rays"></div>
			{/if}
			<div class="overlay-card">
				<div
					class={`result-banner ${resultIsCrash ? 'crash' : ''} ${resultIsBig ? 'bigwin' : ''} ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
				>
					{#if resultIsBig}
						<div class="crown">★★★</div>
					{/if}
					<div class="rb-title">{resultTitle}</div>
					<div class={`rb-amount ${resultAmountSize}`}>{resultAmountText}</div>
					<div class="rb-sub">{resultSubText}</div>
					{#if resultBreakdownRows.length > 0}
						<div class="rb-breakdown" data-testid="result-breakdown">
							{#each resultBreakdownRows as row (row.label)}
								<div class={`rb-break-row ${row.tone}`}>
									<span>{row.label}</span>
									<strong>{row.value}</strong>
								</div>
							{/each}
							<div class="rb-break-row total">
								<span>{i18nDerived.t('MULTIPLIER')}</span>
								<strong>{resultMultiplierText}</strong>
							</div>
						</div>
					{/if}
					{#if isReplay}
						<div class="rb-cost">{costSummary()}</div>
					{/if}
					<div class="rb-actions">
						<button
							class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`}
							type="button"
							data-testid="result-home"
							onclick={hideResult}
						>
							{i18nDerived.t('HOME')}
						</button>
						<button
							class={`primary-btn ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							type="button"
							data-testid="result-play-again"
							onclick={handlePlayAgain}
						>
							{#if isReplay}
								{i18nDerived.t('REPLAY_EVENT')}
							{:else}
								{resultIsCrash ? i18nDerived.t('RETRY') : i18nDerived.t('PLAY_AGAIN')}
							{/if}
						</button>
					</div>
				</div>
			</div>
		{/if}

		{#if autoSummaryVisible}
			<div class={`scrim ${autoSummaryIsLoss ? 'dark' : ''}`}></div>
			<div class="overlay-card">
				<div
					class={`result-banner auto-summary ${autoSummaryIsLoss ? 'loss' : autoSummaryIsWin ? 'win' : ''} ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
					data-testid="autoplay-summary"
				>
					<div class="rb-title">{autoSummaryTitle}</div>
					<div class={`rb-amount ${autoSummaryAmountSize}`}>{autoSummaryAmountText}</div>
					<div class="rb-sub">{autoSummaryRoundsText}</div>
					<div class="rb-cost">{autoSummaryBalanceText}</div>
					<div class="rb-actions">
						<button
							class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`}
							type="button"
							data-testid="autoplay-summary-done"
							onclick={hideAutoSummary}
						>
							{i18nDerived.t('DONE').toUpperCase()}
						</button>
						<button
							class={`primary-btn green ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							type="button"
							data-testid="autoplay-summary-auto-again"
							disabled={autoSpinDisabled}
							onclick={openAutoAgain}
						>
							{i18nDerived.t('AUTO_AGAIN')}
						</button>
					</div>
				</div>
			</div>
		{/if}

		{#if stateModal.modal?.name === 'settings'}
			<button class="scrim" type="button" aria-label="Close" onclick={closeModal}></button>
			<div class="modal" style={`width:${modalWidth()}px;padding:${tier === 'xs' ? 10 : 18}px;`}>
				<button class="icon-btn sm modal-close" type="button" onclick={closeModal}>×</button>
				<div class="modal-title" style={`font-size:${tier === 'xs' ? 13 : 18}px;`}>
					{i18nDerived.t('SETTINGS')}
				</div>
				{#each [[i18nDerived.t('MUSIC'), 'music', stateSound.volumeValueMusic], [i18nDerived.t('EFFECTS'), 'effects', stateSound.volumeValueSoundEffect]] as [label, key, value]}
					<div class="modal-row" style={`padding:${tier === 'xs' ? '6px 4px' : '10px 6px'};`}>
						<span class="row-label" style={`font-size:${tier === 'xs' ? 11 : 14}px;`}>{label}</span>
						<button
							type="button"
							class="toggle"
							class:on={value > 0}
							aria-label={`Toggle ${label}`}
							onclick={() => toggleVolume(key as 'music' | 'effects')}
						></button>
					</div>
				{/each}
				<div class="modal-actions">
					<button
						class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`}
						type="button"
						onclick={openRulesInfo}
					>
						{i18nDerived.t('RULES')}
					</button>
					<button
						class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`}
						type="button"
						onclick={openValuesInfo}
					>
						{i18nDerived.t('PAYTABLE')}
					</button>
				</div>
				<button
					class={`primary-btn green modal-resume ${tier === 'xs' ? 'sm' : ''}`}
					type="button"
					onclick={closeModal}
				>
					{i18nDerived.t('RESUME')}
				</button>
			</div>
		{/if}

		{#if stateModal.modal?.name === 'payTable' || stateModal.modal?.name === 'gameRules'}
			<button class="scrim" type="button" aria-label="Close" onclick={closeModal}></button>
			<div
				class="modal game-info-modal"
				style={`width:${infoModalWidth()}px;padding:${tier === 'xs' ? 10 : 18}px;`}
			>
				<button class="icon-btn sm modal-close" type="button" onclick={closeModal}>×</button>
				<div class="info-modal-head">
					<div class="paytable-caption">
						{stateModal.modal?.name === 'payTable' ? i18nDerived.t('VALUES') : i18nDerived.t('GAME_RULES')}
					</div>
					<div class="modal-title" style={`font-size:${tier === 'xs' ? 13 : 18}px;`}>
						{infoTitle}
					</div>
					<div class="info-page-indicator">
						{i18nDerived.t('INFO_PAGE_OF')
							.replace('{current}', String(infoPage))
							.replace('{total}', String(infoTabs.length))}
					</div>
				</div>

				<div class="info-tabs" aria-label={i18nDerived.t('INFO_TABS_LABEL')}>
					{#each infoTabs as tab}
						<button
							type="button"
							class:selected={infoPage === tab.page}
							onclick={() => (infoPage = tab.page)}
						>
							{i18nDerived.t(tab.key)}
						</button>
					{/each}
				</div>

				<div class="info-scroll">
					{#if infoPage === 1}
						<div class="info-hero">
							<div class="info-hero-art" aria-hidden="true">
								<img class="hero-bird" src={asset('bird_armor.png')} alt="" />
								<img class="hero-pipe" src={asset('pipe_cap.png')} alt="" />
								<img class="hero-star" src={asset('fruit_star.png')} alt="" />
							</div>
							<div class="info-hero-copy">
								<h3>{i18nDerived.t('INFO_OVERVIEW_TITLE')}</h3>
								<p>{i18nDerived.t('INFO_OVERVIEW_TEXT')}</p>
							</div>
						</div>

						<div class="info-stat-grid">
							<div class="info-stat">
								<span>{i18nDerived.t('INFO_RTP_BASE_LABEL')}</span>
								<strong>97.00%</strong>
							</div>
							<div class="info-stat">
								<span>{i18nDerived.t('INFO_RTP_FEATURE_LABEL')}</span>
								<strong>96.50%</strong>
							</div>
							<div class="info-stat">
								<span>{i18nDerived.t('INFO_RTP_MAX_WIN_LABEL')}</span>
								<strong>25,000x</strong>
							</div>
							<div class="info-stat">
								<span>{i18nDerived.t('INFO_MODE_COUNT_LABEL')}</span>
								<strong>12</strong>
							</div>
						</div>

						<div class="info-flow">
							{#each flowRows as row}
								<article class="info-flow-row">
									<img src={row.icon} alt="" />
									<div>
										<h4>{i18nDerived.t(row.title)}</h4>
										<p>{i18nDerived.t(row.text)}</p>
									</div>
								</article>
							{/each}
						</div>
					{:else if infoPage === 2}
						<div class="mode-card-grid">
							{#each modeInfoCards as item}
								<article class={`mode-info-card ${item.mode}`}>
									<div class="mode-card-top">
										<div>
											<h3>{modeLabel(item.mode)}</h3>
											<p>{i18nDerived.t(item.text)}</p>
										</div>
									</div>
									<div class="mode-metrics">
										<span>{i18nDerived.t('INFO_PIPES_LABEL')} <strong>{item.pipes}</strong></span>
										<span>{i18nDerived.t('INFO_PIPE_MULT_LABEL')} <strong>{item.pipeMult}</strong></span>
										<span>{i18nDerived.t('INFO_FRUIT_SLOTS_LABEL')} <strong>{item.fruits}</strong></span>
										<span>{i18nDerived.t('INFO_SPEED_LABEL')} <strong>{i18nDerived.t(item.speed)}</strong></span>
										<span>{i18nDerived.t('INFO_VOLATILITY_LABEL')} <strong>{i18nDerived.t(item.volatility)}</strong></span>
										<span>{i18nDerived.t('INFO_MAX_WIN_LABEL')} <strong>{item.maxWin}</strong></span>
									</div>
								</article>
							{/each}
						</div>
					{:else if infoPage === 3}
						<div class="paytable-caption">{i18nDerived.t('BASE_RTP_CAPTION')}</div>
						<div class="paytable-grid info-value-grid">
							{#each paytableItems as item}
								<article class="paytable-cell info-value-cell">
									<div class="pt-icon" style={`background-image:url(${item.icon});`}></div>
									<div class="pt-name">{item.name}</div>
									<div class="pt-mult">{item.mult}</div>
									<p>{i18nDerived.t(item.text)}</p>
								</article>
							{/each}
						</div>
						<div class="paytable-note">
							{i18nDerived.t('VALUES_NOTE')}
						</div>
					{:else if infoPage === 4}
						<div class="feature-card-grid">
							{#each featureCards as feature}
								<article class="feature-info-card">
									<img src={feature.icon} alt="" />
									<div>
										<h3>{i18nDerived.t(feature.title)}</h3>
										<span>{i18nDerived.t(feature.badge)}</span>
										<p>{i18nDerived.t(feature.text)}</p>
									</div>
								</article>
							{/each}
						</div>

						<div class="feature-cost-table">
							<div class="feature-cost-head">
								<span>{i18nDerived.t('MODE')}</span>
								<span>{i18nDerived.t('STAR')}</span>
								<span>{i18nDerived.t('SHIELD')}</span>
							</div>
							{#each featureCostRows as row}
								<div class="feature-cost-row">
									<span>{modeLabel(row.mode)}</span>
									<strong>{row.star}</strong>
									<strong>{row.shield}</strong>
								</div>
							{/each}
						</div>
						<p class="info-note">{i18nDerived.t('INFO_FEATURE_COST_NOTE')}</p>
					{:else if infoPage === 5}
						<div class="rtp-card-grid">
							{#each rtpRows as row}
								<article class="rtp-card">
									<span>{i18nDerived.t(row.label)}</span>
									<strong>{row.value}</strong>
									<p>{i18nDerived.t(row.text)}</p>
								</article>
							{/each}
						</div>
						<div class="maxwin-strip">
							{#each modeInfoCards as item}
								<div>
									<span>{modeLabel(item.mode)}</span>
									<strong>{item.maxWin}</strong>
								</div>
							{/each}
						</div>
						<p class="info-note">{i18nDerived.t('INFO_RTP_BOOK_NOTE')}</p>
					{:else if infoPage === 6}
						<div class="control-card-grid">
							{#each controlRows as row}
								<article class="control-info-card">
									<span>{row.symbol}</span>
									<div>
										<h3>{i18nDerived.t(row.title)}</h3>
										<p>{i18nDerived.t(row.text)}</p>
									</div>
								</article>
							{/each}
						</div>
						<p class="info-note">{i18nDerived.t('INFO_DISCLAIMER')}</p>
					{/if}
				</div>

				<div class="info-nav">
					<button class="sec-btn sm" type="button" onclick={prevInfoPage} disabled={infoPage === 1}>
						{i18nDerived.t('INFO_PREV')}
					</button>
					<div class="info-dots" aria-hidden="true">
						{#each infoTabs as tab}
							<span class:active={infoPage === tab.page}></span>
						{/each}
					</div>
					<button
						class="sec-btn sm"
						type="button"
						onclick={nextInfoPage}
						disabled={infoPage === infoTabs.length}
					>
						{i18nDerived.t('INFO_NEXT')}
					</button>
				</div>
			</div>
		{/if}
	{/if}
</div>
