import { createPlayBookUtils } from 'utils-book';
import type { Bet } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';

export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

export const playBet = async (bet: Bet) => {
	await playBookEvents(bet.state);
	if (stateGame.isRoundActive) {
		stateGame.isRoundActive = false;
		eventEmitter.broadcast({ type: 'roundEnd' });
	}
};
