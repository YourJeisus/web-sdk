import { stateBet } from 'state-shared';
import { createPrimaryMachines, createIntermediateMachines, createGameActor } from 'utils-xstate';

import type { Bet } from './typesBookEvent';
import { playBet } from './utils';
import { stateGame } from './stateGame.svelte';

const primaryMachines = createPrimaryMachines<Bet>({
	onResumeGameActive: (betToResume) => betToResume,
	onResumeGameInactive: () => {
		stateGame.isRoundActive = false;
		stateGame.crashed = false;
		stateGame.pipeCount = 0;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.pipes = [];
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.bonus.active = false;
		stateGame.birdTargetY = 0;
	},
	onNewGameStart: async () => {
		stateGame.isRoundActive = true;
		stateGame.crashed = false;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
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
