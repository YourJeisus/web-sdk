import { stateBet, stateConfig } from 'state-shared';
import type { BookEvent, BookEventContext, BookEventOfType } from './typesBookEvent';
import type { BookEventHandlerMap } from 'utils-book';
import { eventEmitter } from './eventEmitter';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { delay } from './helpers';
import { WIN_LEVEL_THRESHOLDS } from './constants';

const ensureMinimumRoundDuration = async () => {
	const minMs = Math.max(0, stateConfig.jurisdiction.minimumRoundDuration || 0);
	const elapsed = Date.now() - stateGame.roundStartTime;
	if (minMs > elapsed) {
		await delay(minMs - elapsed);
	}
};

const getWinLevel = (multiplier: number) => {
	if (multiplier >= WIN_LEVEL_THRESHOLDS.MEGA) return 4;
	if (multiplier >= WIN_LEVEL_THRESHOLDS.BIG) return 3;
	if (multiplier >= WIN_LEVEL_THRESHOLDS.MEDIUM) return 2;
	if (multiplier >= WIN_LEVEL_THRESHOLDS.SMALL) return 1;
	return 0;
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	roundStart: async (bookEvent: BookEventOfType<'roundStart'>) => {
		stateGame.mode = bookEvent.mode;
		stateGame.speedProfile = bookEvent.speedProfile;
		stateGame.gateMultipliers = bookEvent.gateMultipliers;
		stateGame.gates = bookEvent.gateMultipliers.map((multiplier, index) => ({
			index,
			multiplier,
			gapY: stateGameDerived.gateGapForIndex(index),
		}));
		stateGame.collisionIndex = bookEvent.collisionIndex;
		stateGame.totalGates = bookEvent.gateMultipliers.length;
		stateGame.currentGateIndex = -1;
		stateGame.currentMultiplier = 0;
		stateGame.isRoundActive = true;
		stateGame.crashed = false;
		stateGame.roundStartTime = Date.now();
		stateGame.minRoundDurationMs = stateConfig.jurisdiction.minimumRoundDuration || 0;
		stateBet.winBookEventAmount = 0;

		eventEmitter.broadcast({ type: 'birdReset' });

		eventEmitter.broadcast({
			type: 'roundStart',
			mode: bookEvent.mode,
			gateMultipliers: bookEvent.gateMultipliers,
			collisionIndex: bookEvent.collisionIndex,
			speedProfile: bookEvent.speedProfile,
		});

		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: bookEvent.mode,
			gateIndex: 0,
			totalGates: bookEvent.gateMultipliers.length,
			cumulative: 0,
		});
	},
	gatePassed: async (bookEvent: BookEventOfType<'gatePassed'>) => {
		stateGame.currentGateIndex = bookEvent.gateIndex;
		stateGame.currentMultiplier = bookEvent.cumulative / 100;

		await eventEmitter.broadcastAsync({
			type: 'gatePassed',
			gateIndex: bookEvent.gateIndex,
			multiplier: bookEvent.multiplier,
			cumulative: bookEvent.cumulative,
		});

		stateGame.currentGateIndex = bookEvent.gateIndex + 1;

		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: stateGame.mode,
			gateIndex: bookEvent.gateIndex + 1,
			totalGates: stateGame.totalGates,
			cumulative: bookEvent.cumulative,
		});

		await delay(stateGame.speedProfile === 'fast' ? 120 : 200);
	},
	collision: async (bookEvent: BookEventOfType<'collision'>) => {
		stateGame.currentGateIndex = bookEvent.gateIndex;
		stateGame.crashed = true;
		eventEmitter.broadcast({ type: 'birdCrash' });
		await eventEmitter.broadcastAsync({ type: 'gateCollision', gateIndex: bookEvent.gateIndex });
		eventEmitter.broadcast({ type: 'collisionFx' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
		const multiplier = bookEvent.amount / 100;
		const winLevel = bookEvent.winLevel ?? getWinLevel(multiplier);
		if (winLevel >= 3) {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'big_win' });
		}
	},
	finalWin: async (bookEvent: BookEventOfType<'finalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
		await ensureMinimumRoundDuration();
		stateGame.isRoundActive = false;
		eventEmitter.broadcast({ type: 'roundEnd' });
	},
};
