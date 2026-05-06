import type { BaseBet } from 'utils-bet';
import { stateMeta } from './stateMeta.svelte';
import { stateConfig } from './stateConfig.svelte';

export type Currency = string;
export type BetToResume = BaseBet | null;
export type BetModeKey = string;

export const stateBet = $state({
	currency: 'USD' as Currency,
	balanceAmount: 0,
	betAmount: 1,
	wageredBetAmount: 1,
	betToResume: null as BetToResume,
	activeBetModeKey: 'BASE' as BetModeKey,
	winBookEventAmount: 0,
	autoSpinsLoss: 0,
	autoSpinsCounter: 0,
	autoSpinsInitialCounter: 0,
	autoSpinsLossLimitAmount: Infinity,
	autoSpinsSingleWinLimitAmount: Infinity,
	isSpaceHold: false,
	isTurbo: false,
});

const correctBetAmount = (value: number) => {
	if (value <= 0) return stateConfig.minBet || 0;
	const costMultiplier = betCostMultiplier();
	if (costMultiplier === 0) return stateConfig.minBet || 0;

	let corrected = value;
	if (stateConfig.minBet > 0 && corrected < stateConfig.minBet) {
		corrected = stateConfig.minBet;
	}
	if (stateConfig.maxBet < Infinity && corrected > stateConfig.maxBet) {
		corrected = stateConfig.maxBet;
	}
	if (stateConfig.stepBet > 0) {
		corrected = Math.round(corrected / stateConfig.stepBet) * stateConfig.stepBet;
		if (corrected < stateConfig.minBet) corrected = stateConfig.minBet;
		if (corrected > stateConfig.maxBet) corrected = stateConfig.maxBet;
	}

	const maxAffordable = stateBet.balanceAmount / costMultiplier;
	if (corrected > maxAffordable) {
		corrected = maxAffordable;
		if (stateConfig.stepBet > 0) {
			corrected = Math.floor(corrected / stateConfig.stepBet) * stateConfig.stepBet;
		}
	}

	return corrected;
};

const setBetAmount = (value: number) => {
	stateBet.betAmount = correctBetAmount(value);
};

const updateBetAmount = (update: (value: number) => number) => {
	stateBet.betAmount = correctBetAmount(update(stateBet.betAmount));
};

let isTurboLocked = false;

const updateIsTurbo = (value: boolean, options: { persistent: boolean }) => {
	const { persistent } = options;

	if (!persistent && isTurboLocked) return;
	if (persistent) isTurboLocked = value;

	stateBet.isTurbo = value;
};

const activeBetMode = () => stateMeta.betModeMeta?.[stateBet.activeBetModeKey.toUpperCase()]
	?? stateMeta.betModeMeta?.[stateBet.activeBetModeKey.toLowerCase()]
	?? null;
const isContinuousBet = () => stateBet.autoSpinsCounter > 1 || stateBet.isSpaceHold;
const timeScale = () => (stateBet.isTurbo ? 2 : 1);
const betCostMultiplier = () => {
	const activeMode = stateBetDerived.activeBetMode();
	return activeMode?.type === 'activate' ? activeMode.costMultiplier : 1;
};
const betCost = () => stateBet.betAmount * betCostMultiplier();
const isBetCostAvailable = () => betCost() > 0 && betCost() <= stateBet.balanceAmount;
const hasAutoBetCounter = () => stateBet.autoSpinsCounter !== 0;

const isBetAmountValid = (amount: number) => {
	if (stateConfig.minBet > 0 && amount < stateConfig.minBet) return false;
	if (stateConfig.maxBet < Infinity && amount > stateConfig.maxBet) return false;

	if (stateConfig.stepBet > 0) {
		const remainder = amount % stateConfig.stepBet;
		if (remainder > 0.0001 && remainder < stateConfig.stepBet - 0.0001) return false;
	}

	return true;
};

const getNextValidBetAmount = (direction: 'up' | 'down') => {
	const currentBet = stateBet.betAmount;
	const betLevels = stateConfig.betAmountOptions;

	if (betLevels.length > 0) {
		const currentIndex = betLevels.findIndex((level) => level >= currentBet);

		if (direction === 'up') {
			const nextIndex = currentIndex === -1
				? betLevels.length - 1
				: Math.min(currentIndex + 1, betLevels.length - 1);
			if (betLevels[currentIndex] === currentBet) {
				return betLevels[Math.min(currentIndex + 1, betLevels.length - 1)];
			}
			return betLevels[nextIndex];
		}

		if (currentIndex <= 0) return betLevels[0];
		if (betLevels[currentIndex] === currentBet) {
			return betLevels[currentIndex - 1];
		}
		return betLevels[Math.max(currentIndex - 1, 0)];
	}

	const step = stateConfig.stepBet > 0 ? stateConfig.stepBet : 1;
	return direction === 'up'
		? Math.min(currentBet + step, stateConfig.maxBet)
		: Math.max(currentBet - step, stateConfig.minBet);
};

export const stateBetDerived = {
	setBetAmount,
	updateBetAmount,
	updateIsTurbo,
	activeBetMode,
	isContinuousBet,
	timeScale,
	betCost,
	isBetCostAvailable,
	hasAutoBetCounter,
	isBetAmountValid,
	getNextValidBetAmount,
};
