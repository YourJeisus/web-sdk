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
		stateGame.gateMultipliers = [];
		stateGame.currentMultiplier = 0;
	},
	onNewGameStart: async () => {
		stateGame.isRoundActive = true;
		stateGame.crashed = false;
		stateGame.currentMultiplier = 0;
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
