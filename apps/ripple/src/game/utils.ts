/**
 * RIPPLE Game Utilities
 */

import { createPlayBookUtils } from 'utils-book';
import type { Bet } from './actor';
import { bookEventHandlerMap } from './bookEventHandlerMap';
import { stateGame } from './stateGame.svelte';
import { eventEmitter } from './eventEmitter';

// Re-export helpers
export { delay } from './helpers';

// Create play utils from the book event handler map
export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

/**
 * Play a bet by processing all book events
 */
export const playBet = async (bet: Bet) => {
	await playBookEvents(bet.state);

	// Mark round as complete
	stateGame.isRoundActive = false;

	// Broadcast game end event
	eventEmitter.broadcast({ type: 'gameEnd' });
};
