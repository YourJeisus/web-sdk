import { createPlayBookUtils } from 'utils-book';
import type { Bet } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import { buildFieldFruits } from './fruitLayout';
import { buildFieldPipes } from './pipeLayout';

export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

export const playBet = async (bet: Bet) => {
	stateGame.pipes = bet?.state ? buildFieldPipes(bet.state) : [];
	stateGame.fruits = bet?.state ? buildFieldFruits(bet.state) : [];
	await playBookEvents(bet.state);
	if (stateGame.isRoundActive) {
		stateGame.isRoundActive = false;
		eventEmitter.broadcast({ type: 'roundEnd' });
	}
};
