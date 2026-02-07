import { createPlayBookUtils } from 'utils-book';
import type { Bet } from './typesBookEvent';
import { bookEventHandlerMap } from './bookEventHandlerMap';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import { buildFieldPipes } from './pipeLayout';

export const { playBookEvent, playBookEvents } = createPlayBookUtils({ bookEventHandlerMap });

export const playBet = async (bet: Bet) => {
	const roundStart = bet?.state?.find((e) => e.type === 'roundStart');
	const pipeCount = roundStart?.type === 'roundStart' ? roundStart.pipeCount : undefined;
	const pipeMultipliers =
		roundStart?.type === 'roundStart' ? roundStart.pipeMultipliers : undefined;
	stateGame.pipes = bet?.state ? buildFieldPipes(bet.state, pipeCount, pipeMultipliers) : [];
	await playBookEvents(bet.state);
	if (stateGame.isRoundActive) {
		stateGame.isRoundActive = false;
		eventEmitter.broadcast({ type: 'roundEnd' });
	}
};
