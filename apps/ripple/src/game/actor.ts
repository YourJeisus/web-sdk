/**
 * RIPPLE Game Actor
 *
 * State machine for managing game flow.
 */

import { stateBet } from 'state-shared';
import { createPrimaryMachines, createIntermediateMachines, createGameActor } from 'utils-xstate';

import type { BookEvent } from './typesBookEvent';
import { stateGame } from './stateGame.svelte';
import { playBet } from './utils';

// Define the bet type for RIPPLE
export type Bet = {
	state: BookEvent[];
	amount: number;
};

const primaryMachines = createPrimaryMachines<Bet>({
	onResumeGameActive: (betToResume) => betToResume,
	onResumeGameInactive: (betToResume) => {
		// Reset game state if resuming inactive game
		stateGame.islands = [];
		stateGame.isRoundActive = false;
	},
	onNewGameStart: async () => {
		// Clear previous round state
		stateGame.islands = [];
		stateGame.collectedIslands = [];
		stateGame.currentMultiplier = 0;
		stateGame.isGoldenWave = false;
		stateGame.hasStarBonus = false;
		stateGame.comboMultiplier = 1;
		stateGame.comboType = null;
		stateGame.isRoundActive = true;
		stateBet.winBookEventAmount = 0;
	},
	onNewGameError: () => {
		stateGame.isRoundActive = false;
	},
	onPlayGame: async (bet) => await playBet(bet),
	checkIsBonusGame: () => false, // RIPPLE has no bonus game
});

const intermediateMachines = createIntermediateMachines(primaryMachines);

export const gameActor = createGameActor(intermediateMachines);
