import { stateBet } from 'state-shared';
import { createPrimaryMachines, createIntermediateMachines, createGameActor } from 'utils-xstate';

import type { Bet } from './typesBookEvent';
import { playBet } from './utils';
import { createEmptyRoundBreakdown, stateGame } from './stateGame.svelte';
import { eventEmitter } from './eventEmitter';
import { BIRD_BASE_Y } from './constants';

const resetCrashState = () => {
	stateGame.crashTargetY = null;
	stateGame.crashStartTime = 0;
	stateGame.crashDirection = 0;
	stateGame.crashMode = null;
	stateGame.crashPlan = null;
	stateGame.crashContact = null;
	stateGame.crashValidContact = false;
	stateGame.crashPipeIndex = -1;
	stateGame.terminalWorldPaused = false;
};

const resetShieldState = () => {
	stateGame.shieldUsePipeIndex = null;
	stateGame.shieldUsedPipeIndex = null;
	stateGame.shieldPrePipes = 0;
	stateGame.shieldPostPipes = 0;
};

const resetBirdLaunchState = () => {
	stateGame.birdBaseY = BIRD_BASE_Y;
	stateGame.birdTargetY = BIRD_BASE_Y;
	stateGame.birdOffsetY = 0;
	stateGame.birdY = BIRD_BASE_Y;
	eventEmitter.broadcast({ type: 'birdReset' });
};

const primaryMachines = createPrimaryMachines<Bet>({
	onResumeGameActive: (betToResume) => betToResume,
	onResumeGameInactive: () => {
		stateGame.isRoundActive = false;
		stateGame.crashed = false;
		resetCrashState();
		resetShieldState();
		stateGame.pipeCount = 0;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.pipes = [];
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.roundBreakdown = createEmptyRoundBreakdown();
		stateGame.bonus.active = false;
		stateGame.birdTargetY = 0;
	},
	onNewGameStart: async () => {
		stateGame.isRoundActive = false;
		stateGame.crashed = false;
		resetCrashState();
		resetShieldState();
		resetBirdLaunchState();
		stateGame.pipeCount = 0;
		stateGame.pipes = [];
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.roundBreakdown = createEmptyRoundBreakdown();
		stateBet.winBookEventAmount = 0;
	},
	onNewGameError: () => {
		stateGame.isRoundActive = false;
	},
	onPlayGame: async (bet) => await playBet(bet),
	checkIsBonusGame: () => false,
});

const intermediateMachines = createIntermediateMachines(primaryMachines);

export const gameActor = createGameActor(intermediateMachines);
