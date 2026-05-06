<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { stateBet, stateBetDerived, stateConfig, stateMeta, stateModal, stateSound, stateUrlDerived } from 'state-shared';
	import {
		bookEventAmountToCurrencyString,
		numberToCompactCurrencyString,
		numberToCurrencyString,
	} from 'utils-shared/amount';

	import { getContext } from '../game/context';
	import { assetUrl } from '../game/assetUrl';
	import { BIRD_BASE_Y, GROUND_SURFACE_Y, WIN_LEVELS } from '../game/constants';
	import { getRandomDemoBook } from '../game/mockData';
	import { stateGame } from '../game/stateGame.svelte';
	import { playBookEvents } from '../game/utils';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { WinLevel } from '../game/typesEmitterEvent';
	import type { Bet, BookEvent } from '../game/typesBookEvent';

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
	const loadingProgress = $derived(
		Math.max(0, Math.min(100, context.stateApp.loadingProgress || context.stateApp.progress || 0))
	);
	const loadingReady = $derived(context.stateApp.loaded);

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
	let replayBonusContinueQueued = $state(false);
	let standaloneRoundRunning = $state(false);
	let stageElement = $state<HTMLDivElement | null>(null);
	let spaceHeld = false;
	let spaceHoldTurboReady = false;
	let spaceHoldTurboTimer: number | null = null;
	let spaceHoldTurboActive = false;
	let timers: number[] = [];

	const activeMode = $derived(stateBetDerived.activeBetMode());
	const isIdle = $derived(context.stateXstateDerived.isIdle() && !stateGame.isRoundActive);
	const selectedDifficulty = $derived.by<Difficulty>(() => {
		const mode = activeMode?.type === 'buy'
			? activeMode.parent
			: activeMode?.mode || stateBet.activeBetModeKey;
		const normalized = String(mode || 'easy').toLowerCase();
		return modes.includes(normalized as Difficulty) ? normalized as Difficulty : 'easy';
	});
	const selectedDifficultyLabel = $derived(selectedDifficulty.toUpperCase());
	const betStr = $derived(numberToCurrencyString(stateBet.betAmount));
	const betCompactStr = $derived(numberToCompactCurrencyString(stateBet.betAmount));
	const balanceStr = $derived(numberToCurrencyString(stateBet.balanceAmount));
	const winStr = $derived(bookEventAmountToCurrencyString(stateBet.winBookEventAmount));
	const multiplierText = $derived(`x${(stateGame.currentMultiplier / 100).toFixed(2)}`);
	const showAutoCounter = $derived(stateBet.autoSpinsCounter > 0);
	const mainActionIsStop = $derived(stateBetDerived.hasAutoBetCounter());
	const mainActionLabel = $derived(mainActionIsStop ? 'STOP' : 'FLAP');
	const autoCounterWidth = $derived(
		showAutoCounter ? tier === 'xs' ? 48 : isCompact ? 58 : 70 : 0,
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
	const showStandaloneWinChip = $derived(isStandalone && isIdle && tier !== 'xs' && canvas.width >= 320);
	const dijiLogoUrl = $derived(
		typeof document === 'undefined'
			? './ui/diji_logo.png'
			: new URL('./ui/diji_logo.png', document.baseURI).href
	);

	const smallestBet = $derived(stateConfig.betAmountOptions[0]);
	const biggestBet = $derived(stateConfig.betAmountOptions[stateConfig.betAmountOptions.length - 1]);
	const decDisabled = $derived(!isIdle || stateBet.betAmount === smallestBet);
	const incDisabled = $derived(!isIdle || stateBet.betAmount === biggestBet);
	const turboDisabled = $derived(stateConfig.jurisdiction.disabledTurbo);
	const autoSpinDisabled = $derived(stateConfig.jurisdiction.disabledAutoplay);
	const buyBonusDisabled = $derived(!isIdle || stateConfig.jurisdiction.disabledBuyFeature);
	const menuDisabled = $derived(stateGame.isRoundActive);
	const isMuted = $derived(stateSound.volumeValueMaster === 0);

	const resultIsCrash = $derived(stateGame.crashed && resultAmount <= 0);
	const resultIsBig = $derived(resultWinLevel >= WIN_LEVELS.BIG && resultAmount > 0);
	const resultShouldShow = $derived(resultVisible && (resultAmount > 0 || resultIsCrash || resultIsFinal));
	const resultTitle = $derived.by(() => {
		if (resultIsCrash) return 'CRASHED';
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
		return 'CASHED OUT';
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
	const resultSubText = $derived(`BET ${betStr}  |  ${resultMultiplierText}  |  ${Math.max(0, stateGame.pipesPassed)} PIPES`);
	const autoSummaryIsLoss = $derived(autoSummaryNetAmount < -0.005);
	const autoSummaryIsWin = $derived(autoSummaryNetAmount > 0.005);
	const autoSummaryTitle = $derived(
		autoSummaryIsLoss ? 'TOTAL LOSS' : autoSummaryIsWin ? 'TOTAL WIN' : 'BREAK EVEN',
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
		`${autoSummaryRoundsPlayed} ROUND${autoSummaryRoundsPlayed === 1 ? '' : 'S'} COMPLETE`,
	);
	const autoSummaryBalanceText = $derived(
		`BET ${numberToCurrencyString(autoSummaryBetAmount)} | START ${numberToCurrencyString(autoSummaryStartBalance)} | END ${numberToCurrencyString(autoSummaryEndBalance)}`,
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
				? canvas.width < 360 ? 92 : 104
				: tier === 'sm-land' ? 128 : 154,
	);
	const betStepperWidth = $derived(
		tier === 'xs'
			? mainActionWidth + 14
			: tier === 'sm-port'
				? mainActionWidth + 20
				: tier === 'sm-land' ? mainActionWidth + 26 : mainActionWidth + 42,
	);
	const sideActionWidth = $derived(
		tier === 'xs'
			? Math.max(50, Math.min(58, Math.round(canvas.width * 0.14)))
			: tier === 'sm-port'
				? canvas.width < 360 ? 44 : 50
				: tier === 'sm-land' ? 76 : 96,
	);
	const actionGap = $derived(tier === 'md' ? 12 : tier === 'sm-port' && canvas.width < 360 ? 4 : 6);
	const actionNaturalWidth = $derived(
		sideActionWidth * 2 + autoCounterWidth + autoCounterGap + betStepperWidth + mainActionWidth + actionGap * 3,
	);
	const actionScale = $derived(Math.min(1, Math.max(0.78, (canvas.width - 16) / actionNaturalWidth)));
	const groundSurfaceScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});
	const topHudPadding = $derived(
		tier === 'xs'
			? 8
			: tier === 'sm-port'
				? canvas.height >= 640
					? 14
					: 12
				: 12,
	);
	const topHudSideInset = $derived(
		tier === 'xs'
			? 8
			: tier === 'sm-port'
				? canvas.width < 360 ? 14 : 18
				: tier === 'sm-land'
					? 14
					: 12,
	);
	const topHudButtonSize = $derived(tier === 'xs' ? 22 : tier === 'sm-land' ? 30 : 42);
	const bonusRailLeft = $derived(tier === 'xs' ? 8 : tier === 'sm-port' ? 10 : tier === 'sm-land' ? 24 : 28);
	const bonusRailScale = $derived(isPopoutSmall ? 1 : tier === 'md' || tier === 'sm-land' ? 1.3 : 1);
	const bonusRailStackHeight = $derived.by(() => {
		const cardHeight = isPopoutSmall ? (tier === 'xs' ? 45 : 57) : tier === 'xs' ? 68 : isCompact ? 86 : 106;
		const stackGap = isPopoutSmall ? 6 : 10;
		return (cardHeight * 2 + stackGap) * bonusRailScale;
	});
	const bonusRailTop = $derived.by(() => {
		if (tier === 'md') return canvas.height * 0.5;
		const topHudBottom = tier === 'xs' ? 34 : tier === 'sm-land' ? 40 : 54;
		const minTop = topHudBottom + bonusRailStackHeight / 2 + 4;
		const groundTop = canvas.height - groundHeight;
		const groundGap = tier === 'xs'
			? 8
			: tier === 'sm-land'
				? 2
				: tier === 'sm-port'
					? isNarrowMobile ? 89 : 74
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
			autoSessionActive
			&& autoSessionMachineStarted
			&& !isAutoBetting
			&& !stateGame.isRoundActive
			&& stateBet.autoSpinsCounter === 0
			&& bonusPhase === 'hidden'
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
			bet();
			return;
		}
		if (canFlapBird()) {
			flapBird();
		}
	}

	const betDisabled = $derived.by(() => {
		if (mainActionIsStop) return false;
		if (isIdle) return !stateBetDerived.isBetCostAvailable();
		return !canFlapBird();
	});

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
		return `${modeTitle(kind)} | BET ${betStr} x${multiplier.toFixed(2)} | REAL COST ${numberToCurrencyString(realCost(kind))}`;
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
		stateSound.volumeValueMaster = isMuted ? 50 : 0;
	}

	function openSettings() {
		if (menuDisabled) return;
		stateModal.modal = { name: 'settings' };
	}

	function closeModal() {
		stateModal.modal = null;
	}

	function toggleVolume(key: 'master' | 'music' | 'effects') {
		if (key === 'master') stateSound.volumeValueMaster = stateSound.volumeValueMaster === 0 ? 50 : 0;
		if (key === 'music') stateSound.volumeValueMusic = stateSound.volumeValueMusic === 0 ? 50 : 0;
		if (key === 'effects') stateSound.volumeValueSoundEffect = stateSound.volumeValueSoundEffect === 0 ? 50 : 0;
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
		if (!stateBetDerived.isBetCostAvailable()) return;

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
			stateGame.bonus.continueRequested = true;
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

	function shouldIgnoreKey(event: KeyboardEvent) {
		if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return true;
		const target = event.target as HTMLElement | null;
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
	}

	const paytableItems = [
		{ icon: asset('fruit_apple.png'), name: 'APPLE', mult: 'x1.04-1.05' },
		{ icon: asset('fruit_banana.png'), name: 'BANANA', mult: 'x1.08-1.10' },
		{ icon: asset('fruit_strawberry.png'), name: 'BERRY', mult: 'x1.30-2.20' },
		{ icon: asset('fruit_star.png'), name: 'STAR', mult: 'BONUS' },
		{ icon: asset('fruit_golden_apple.png'), name: 'GOLDEN', mult: 'x3-x50' },
		{ icon: asset('bird_armor.png'), name: 'SHIELD', mult: 'PROTECT' },
		{ icon: asset('fruit_rotten.png'), name: 'ROTTEN', mult: 'x0.80-0.90' },
		{ icon: asset('fruit_poison.png'), name: 'POISON', mult: 'x0.50-0.60' },
	];

	const ruleRows = [
		['FLIGHT', 'The flight path is resolved by the server book. Pass pipes to grow the multiplier.'],
		['FRUITS', 'Good fruits increase the multiplier; bad fruits reduce it or can crash the round.'],
		['BONUS BUY', 'Star opens the card bonus. Shield absorbs one crash and resumes the flight.'],
		['AUTO / TURBO', 'Autoplay uses the SDK settings. Turbo only changes animation speed.'],
	];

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
		if (!isReplay || !bonusVisible || bonusPhase === 'hidden') {
			replayBonusPickQueued = false;
			replayBonusContinueQueued = false;
			return;
		}

		if (bonusPhase === 'picking' && !replayBonusPickQueued && stateGame.bonus.pickedIndex >= 0) {
			replayBonusPickQueued = true;
			addTimer(() => handleCardClick(stateGame.bonus.pickedIndex), 450);
		}

		if (bonusPhase === 'reveal' && bonusRevealReady && !replayBonusContinueQueued) {
			replayBonusContinueQueued = true;
			addTimer(() => handleBonusRevealContinue(), 650);
		}

		if (bonusPhase === 'result' && !replayBonusContinueQueued) {
			replayBonusContinueQueued = true;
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
			<button class="loading-hit" type="button" aria-label="Start" onclick={handleLoadingClick}></button>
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
					Flappy
					<span
						class="sub"
						style={`font-size:${tier === 'xs' ? 6 : tier === 'sm-port' ? 9 : 13}px;`}
					>
						Multiplier
					</span>
				</div>
				<div class="loading-caption">
					TAP TO PLAY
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
						<div class="mult-label">Multiplier</div>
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
									{mode.toUpperCase()}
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
							aria-label={`Buy star bonus. ${costSummary('star')}`}
							title={costSummary('star')}
						>
							<span class="bonus-card">
								<span class="bonus-card-sparkle"></span>
								<span class="bonus-card-shine"></span>
							</span>
							<span
								class="bonus-icon"
								style={`background-image:url(${asset('fruit_star.png')});`}
							></span>
							<span class="bonus-cost">{buyCost('star')}</span>
						</button>
						<button
							class={`bonus-btn has-armor ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							type="button"
							data-testid="bonus-buy-shield"
							disabled={buyBonusDisabled}
							onclick={() => openBuyBonus('shield')}
							aria-label={`Buy shield bonus. ${costSummary('shield')}`}
							title={costSummary('shield')}
						>
							<span class="bonus-card">
								<span class="bonus-card-sparkle"></span>
								<span class="bonus-card-shine"></span>
							</span>
							<span
								class="bonus-icon"
								style={`background-image:url(${asset('bird_armor.png')});`}
							></span>
							<span class="bonus-cost">{buyCost('shield')}</span>
						</button>
				</div>

				<div class="tap-hint-wrap">
					<div
						class="tap-hint"
						style={`font-size:${tier === 'xs' ? 10 : tier === 'sm-port' ? 14 : 22}px;`}
					>
						Tap to flap!
					</div>
				</div>
			{/if}

			<div
				class="hud-bottom"
				style={`padding:${tier === 'xs' ? 4 : tier === 'md' ? 10 : 8}px;`}
			>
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
									{mode.toUpperCase()}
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
							AUTO
						</button>
						{#if showAutoCounter}
							<div class={`auto-counter ${isCompact ? 'sm' : ''}`}>
								<span><strong>{autoSpinsPlayedText}</strong> done</span>
								<span><strong>{autoSpinsRemainingText}</strong> left</span>
							</div>
						{/if}
					</div>
					<div class="center-cluster">
						<div class={`bet-stepper ${isCompact ? 'sm' : ''}`}>
							<button class="step" type="button" disabled={decDisabled} onclick={decreaseBet}>
								-
							</button>
							<button class="bet-amount" type="button" disabled={!isIdle} onclick={openBetMenu}>
								<span class="lbl">BET</span>
								<span class="val">{betCompactStr}</span>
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
						TURBO
					</button>
				</div>
			</div>
		{/if}

		{#if bonusVisible}
			<div class="scrim"></div>
			{#if bonusPhase === 'result'}
				<div class="overlay-card bonus-result-card">
					<div class={`result-banner ${isCompact ? 'sm' : ''}`}>
						<div class="rb-title">LUCKY PICK!</div>
						<div class="rb-amount">{bonusMult(stateGame.bonus.value)}</div>
						<div class="rb-sub">BONUS MULTIPLIER</div>
						<div class="rb-actions">
							<button
								class={`primary-btn green ${isCompact ? 'sm' : ''}`}
								type="button"
								onclick={handleBonusContinue}
							>
								CONTINUE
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
						{bonusPhase === 'picking' ? 'Pick a card!' : 'Lucky pick!'}
					</div>
					<div
						class="pick-card-row"
						style={`gap:${tier === 'xs' ? 8 : 16}px;`}
					>
						{#each bonusPrizes as prize, index}
							{@const value = bonusValues[index] ?? prize}
							{@const multiplier = bonusCardMultiplier(value)}
							<button
								type="button"
								class="pick-card"
								class:revealed={revealedCards[index]}
								class:picked-ready={bonusPhase === 'reveal' && bonusRevealReady && stateGame.bonus.playerPick === index}
								class:dimmed={bonusPhase !== 'picking' && stateGame.bonus.playerPick !== index}
								style={`width:${cw}px;height:${ch}px;--pcw:${cw}px;`}
								disabled={bonusPhase !== 'picking' && !(bonusPhase === 'reveal' && bonusRevealReady)}
								onclick={() => (bonusPhase === 'picking' ? handleCardClick(index) : handleBonusRevealContinue())}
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
							Tap to continue
						</button>
					{/if}
				</div>
			{/if}
		{/if}

		{#if resultShouldShow}
			<div
				class={`scrim ${resultIsCrash ? 'dark' : ''} ${resultIsBig ? 'bigwin' : ''}`}
			></div>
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
							HOME
						</button>
						<button
							class={`primary-btn ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							type="button"
							data-testid="result-play-again"
							onclick={handlePlayAgain}
						>
							{#if isReplay}
								REPLAY EVENT
							{:else}
								{resultIsCrash ? 'RETRY' : 'PLAY AGAIN'}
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
							DONE
						</button>
						<button
							class={`primary-btn green ${tier === 'xs' ? 'xs' : isCompact ? 'sm' : ''}`}
							type="button"
							data-testid="autoplay-summary-auto-again"
							disabled={autoSpinDisabled}
							onclick={openAutoAgain}
						>
							AUTO AGAIN
						</button>
					</div>
				</div>
			</div>
		{/if}

		{#if stateModal.modal?.name === 'settings'}
			<button class="scrim" type="button" aria-label="Close settings" onclick={closeModal}></button>
			<div class="modal" style={`width:${modalWidth()}px;padding:${tier === 'xs' ? 10 : 18}px;`}>
				<button class="icon-btn sm modal-close" type="button" onclick={closeModal}>×</button>
				<div class="modal-title" style={`font-size:${tier === 'xs' ? 13 : 18}px;`}>Settings</div>
				{#each [
					['Master', 'master', stateSound.volumeValueMaster],
					['Music', 'music', stateSound.volumeValueMusic],
					['Effects', 'effects', stateSound.volumeValueSoundEffect],
				] as [label, key, value]}
					<div class="modal-row" style={`padding:${tier === 'xs' ? '6px 4px' : '10px 6px'};`}>
						<span class="row-label" style={`font-size:${tier === 'xs' ? 11 : 14}px;`}>{label}</span>
						<button
							type="button"
							class="toggle"
							class:on={value > 0}
							aria-label={`Toggle ${label}`}
							onclick={() => toggleVolume(key as 'master' | 'music' | 'effects')}
						></button>
					</div>
				{/each}
				<div class="modal-actions">
					<button class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`} type="button" onclick={() => (stateModal.modal = { name: 'gameRules' })}>
						Rules
					</button>
					<button class={`sec-btn ${tier === 'xs' ? 'sm' : ''}`} type="button" onclick={() => (stateModal.modal = { name: 'payTable' })}>
						Paytable
					</button>
				</div>
				<button
					class={`primary-btn green modal-resume ${tier === 'xs' ? 'sm' : ''}`}
					type="button"
					onclick={closeModal}
				>
					Resume
				</button>
			</div>
		{/if}

		{#if stateModal.modal?.name === 'payTable'}
			<button class="scrim" type="button" aria-label="Close paytable" onclick={closeModal}></button>
			<div class="modal" style={`width:${modalWidth()}px;padding:${tier === 'xs' ? 10 : 18}px;`}>
				<button class="icon-btn sm modal-close" type="button" onclick={closeModal}>×</button>
				<div class="modal-title" style={`font-size:${tier === 'xs' ? 13 : 18}px;`}>Paytable</div>
				<div class="paytable-caption">BASE RTP 97.0% | FEATURES 96.5%</div>
				<div
					class="paytable-grid"
					style={`grid-template-columns:repeat(4, minmax(0, 1fr));gap:${isNarrowMobile ? 4 : 8}px;`}
				>
					{#each paytableItems as item}
						<div class="paytable-cell" style={`padding:${tier === 'xs' || isNarrowMobile ? '4px 2px 2px' : '8px 6px 6px'};`}>
							<div
								class="pt-icon"
								style={`width:${tier === 'xs' || isNarrowMobile ? 24 : 40}px;height:${tier === 'xs' || isNarrowMobile ? 24 : 40}px;background-image:url(${item.icon});`}
							></div>
							<div class="pt-name" style={`font-size:${tier === 'xs' || isNarrowMobile ? 7 : 10}px;`}>{item.name}</div>
							<div class="pt-mult" style={`font-size:${tier === 'xs' || isNarrowMobile ? 9 : 13}px;`}>{item.mult}</div>
						</div>
					{/each}
				</div>
				{#if tier !== 'xs' && !isNarrowMobile}
					<div class="paytable-note">
						Pass pipes -> grow multiplier | Cash out anytime | Poison can crash the round
					</div>
				{/if}
			</div>
		{/if}

		{#if stateModal.modal?.name === 'gameRules'}
			<button class="scrim" type="button" aria-label="Close rules" onclick={closeModal}></button>
			<div class="modal" style={`width:${modalWidth()}px;padding:${tier === 'xs' ? 10 : 18}px;`}>
				<button class="icon-btn sm modal-close" type="button" onclick={closeModal}>×</button>
				<div class="modal-title" style={`font-size:${tier === 'xs' ? 13 : 18}px;`}>Rules</div>
				<div class="rules-list">
					{#each ruleRows as [title, text]}
						<div class="rule-cell">
							<div class="pt-name">{title}</div>
							<div class="rule-text">{text}</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</div>
