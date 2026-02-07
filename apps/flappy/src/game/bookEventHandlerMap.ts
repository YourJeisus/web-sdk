import { stateBet, stateBetDerived, stateConfig } from 'state-shared';
import type { BookEvent, BookEventContext, BookEventOfType } from './typesBookEvent';
import type { BookEventHandlerMap } from 'utils-book';
import { eventEmitter } from './eventEmitter';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { delay } from './helpers';
import {
	BIRD_BASE_Y,
	BIRD_X,
	PIPE_GAP,
	PIPE_INTERVAL_MS,
	PIPE_INTERVAL_MS_FAST,
	PIPE_SPACING,
	PIPE_SPEED_INCREMENT,
	WIN_LEVEL_THRESHOLDS,
} from './constants';
import { buildFieldPipes } from './pipeLayout';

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

const applyFactor = (current: number, factor: number) => {
	const next = Math.round((current * factor) / 100);
	return Math.max(0, next);
};

const waitScaled = (ms: number) => {
	const scale = stateBetDerived.timeScale();
	return delay(scale > 0 ? ms / scale : ms);
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	roundStart: async (bookEvent: BookEventOfType<'roundStart'>, { bookEvents }) => {
		stateGame.mode = bookEvent.mode;
		stateGame.speedProfile = bookEvent.speedProfile;
		stateGame.pipeCount = bookEvent.pipeCount;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.crashTargetY = null;
		stateGame.crashStartTime = 0;
		stateGame.crashDirection = 0;
		stateGame.roundSeed = Math.floor(Math.random() * 100000);
		stateGame.speedMultiplier = 1;
		const interval =
			bookEvent.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		stateGame.activePipeX = BIRD_X + PIPE_SPACING;
		stateGame.pipes = bookEvents
			? buildFieldPipes(bookEvents, bookEvent.pipeCount, bookEvent.pipeMultipliers)
			: [];
		stateGame.bonus = {
			active: false,
			bonusId: 0,
			prizes: [],
			pickedIndex: -1,
			value: 0,
		};
		stateGame.isRoundActive = true;
		stateGame.crashed = false;
		stateGame.roundStartTime = Date.now();
		stateGame.minRoundDurationMs = stateConfig.jurisdiction.minimumRoundDuration || 0;
		stateBet.winBookEventAmount = 0;
		stateGame.birdBaseY = BIRD_BASE_Y;
		stateGame.birdTargetY = BIRD_BASE_Y;
		stateGame.birdOffsetY = 0;
		stateGame.birdY = stateGame.birdBaseY;

		eventEmitter.broadcast({ type: 'resultPanelHide' });
		eventEmitter.broadcast({ type: 'birdReset' });

		eventEmitter.broadcast({
			type: 'roundStart',
			mode: bookEvent.mode,
			pipeCount: bookEvent.pipeCount,
			speedProfile: bookEvent.speedProfile,
		});

		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: bookEvent.mode,
			pipesPassed: 0,
			totalPipes: bookEvent.pipeCount,
			fruitCollected: 0,
			fruitMissed: 0,
			cumulative: 0,
		});

		// Immediate crash (0 pipe events) — set crash target NOW so bird flies
		// toward pipe body during the full approach interval, not into the gap
		const pipeEventCount = bookEvents
			? bookEvents.filter((e) => e.type === 'pipe').length
			: -1;
		console.log('[CRASH-DEBUG] roundStart:', {
			bookEventsAvailable: !!bookEvents,
			bookEventsLength: bookEvents?.length,
			pipeEventCount,
			pipeCount: bookEvent.pipeCount,
			pipesBuilt: stateGame.pipes.length,
			pipeMultipliers: bookEvent.pipeMultipliers,
			pipe0GapY: stateGame.pipes[0]?.gapY,
			birdY: stateGame.birdBaseY,
		});
		if (pipeEventCount === 0) {
			const crashPipe = stateGame.pipes[0];
			if (crashPipe) {
				const birdY = stateGame.birdBaseY;
				const direction = birdY <= crashPipe.gapY ? -1 : 1;
				const offset = (PIPE_GAP / 2 + 10 + Math.random() * 20) * direction;
				stateGame.crashTargetY = crashPipe.gapY + offset;
				stateGame.crashStartTime = Date.now();
				stateGame.crashDirection = direction as -1 | 1;
						console.log('[CRASH-DEBUG] roundStart: SET crashTargetY =', stateGame.crashTargetY, 'gapY =', crashPipe.gapY, 'direction =', direction);
			}
		}

		await waitScaled(interval);
	},
	pipe: async (bookEvent: BookEventOfType<'pipe'>, { bookEvents }) => {
		const pipeIndex = stateGame.pipesPassed;
		const gapY = stateGame.pipes[pipeIndex]?.gapY ?? stateGameDerived.pipeGapForIndex(pipeIndex);
		stateGame.birdTargetY = gapY;
		stateGame.currentPipeIndex = pipeIndex;
		stateGame.pipesPassed = pipeIndex + 1;
		stateGame.speedMultiplier = 1 + stateGame.pipesPassed * PIPE_SPEED_INCREMENT;
		console.log('[CRASH-DEBUG] pipe event:', { pipeIndex, pipesPassed: stateGame.pipesPassed, gapY, baseMult: bookEvent.baseMult });
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.baseMult);

		await eventEmitter.broadcastAsync({
			type: 'pipePassed',
			pipeIndex,
			baseMult: bookEvent.baseMult,
			cumulative: stateGame.currentMultiplier,
		});

		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: stateGame.mode,
			pipesPassed: stateGame.pipesPassed,
			totalPipes: stateGame.pipeCount,
			fruitCollected: stateGame.fruitCollected,
			fruitMissed: stateGame.fruitMissed,
			cumulative: stateGame.currentMultiplier,
		});

		// After last pipe event — redirect bird toward crash pipe body
		// BEFORE the wait, so the bird flies toward it during approach
		if (bookEvents) {
			const remainingPipeEvents = bookEvents
				.slice(bookEvent.index + 1)
				.filter((e) => e.type === 'pipe');
			console.log('[CRASH-DEBUG] pipe handler: remaining pipe events =', remainingPipeEvents.length, 'bookEvent.index =', bookEvent.index, 'total bookEvents =', bookEvents.length);
			if (remainingPipeEvents.length === 0) {
				let crashPipe = stateGame.pipes[stateGame.pipesPassed];
				// Fallback: if all pipes passed (server allows full wins), add virtual crash pipe
				if (!crashPipe) {
					const virtualIndex = stateGame.pipesPassed;
					const gapY = stateGameDerived.pipeGapForIndex(virtualIndex);
					stateGame.pipes.push({ index: virtualIndex, baseMult: 100, gapY });
					crashPipe = stateGame.pipes[virtualIndex];
				}
				if (crashPipe) {
					const birdY = stateGame.birdY;
					const direction = birdY <= crashPipe.gapY ? -1 : 1;
					const offset = (PIPE_GAP / 2 + 10 + Math.random() * 20) * direction;
					stateGame.crashTargetY = crashPipe.gapY + offset;
					stateGame.crashStartTime = Date.now();
					stateGame.crashDirection = direction as -1 | 1;
							}
			}
		}

		const pipeInterval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		await waitScaled(pipeInterval / stateGame.speedMultiplier);
	},
	fruitCollected: async (bookEvent: BookEventOfType<'fruitCollected'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.fruitCollected += 1;
		await eventEmitter.broadcastAsync({
			type: 'fruitCollected',
			fruit: bookEvent.fruit,
			value: bookEvent.value,
		});
		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: stateGame.mode,
			pipesPassed: stateGame.pipesPassed,
			totalPipes: stateGame.pipeCount,
			fruitCollected: stateGame.fruitCollected,
			fruitMissed: stateGame.fruitMissed,
			cumulative: stateGame.currentMultiplier,
		});
		await waitScaled(stateGame.speedProfile === 'fast' ? 40 : 60);
	},
	fruitMissed: async (bookEvent: BookEventOfType<'fruitMissed'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.fruitMissed += 1;
		await eventEmitter.broadcastAsync({
			type: 'fruitMissed',
			fruit: bookEvent.fruit,
			value: bookEvent.value,
		});
		eventEmitter.broadcast({
			type: 'hudUpdate',
			mode: stateGame.mode,
			pipesPassed: stateGame.pipesPassed,
			totalPipes: stateGame.pipeCount,
			fruitCollected: stateGame.fruitCollected,
			fruitMissed: stateGame.fruitMissed,
			cumulative: stateGame.currentMultiplier,
		});
		await waitScaled(stateGame.speedProfile === 'fast' ? 40 : 60);
	},
	fruitDecor: async (bookEvent: BookEventOfType<'fruitDecor'>) => {
		stateGame.fruitDecor += 1;
		eventEmitter.broadcast({
			type: 'fruitDecor',
			fruit: bookEvent.fruit,
		});
		await waitScaled(stateGame.speedProfile === 'fast' ? 30 : 40);
	},
	bonusStart: async (bookEvent: BookEventOfType<'bonusStart'>) => {
		stateGame.bonus = {
			active: true,
			bonusId: bookEvent.bonusId,
			prizes: bookEvent.prizes,
			pickedIndex: bookEvent.pickedIndex,
			value: 0,
		};
		await eventEmitter.broadcastAsync({
			type: 'bonusStart',
			bonusId: bookEvent.bonusId,
			prizes: bookEvent.prizes,
			pickedIndex: bookEvent.pickedIndex,
		});
	},
	bonusEnd: async (bookEvent: BookEventOfType<'bonusEnd'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.bonus = {
			active: true,
			bonusId: bookEvent.bonusId,
			prizes: stateGame.bonus.prizes,
			pickedIndex: stateGame.bonus.pickedIndex,
			value: bookEvent.value,
		};
		await eventEmitter.broadcastAsync({
			type: 'bonusEnd',
			bonusId: bookEvent.bonusId,
			value: bookEvent.value,
		});
		await delay(600);
		stateGame.bonus = {
			...stateGame.bonus,
			active: false,
		};
	},
	endRound: async (bookEvent: BookEventOfType<'endRound'>) => {
		stateGame.currentMultiplier = bookEvent.payoutMultiplier;
		console.log('[CRASH-DEBUG] endRound:', {
			payoutMultiplier: bookEvent.payoutMultiplier,
			pipesPassed: stateGame.pipesPassed,
			pipeCount: stateGame.pipeCount,
			crashTargetY: stateGame.crashTargetY,
			crashed: stateGame.crashed,
			birdY: stateGame.birdY,
			birdBaseY: stateGame.birdBaseY,
			pipesLength: stateGame.pipes.length,
			crashPipeGapY: stateGame.pipes[stateGame.pipesPassed]?.gapY,
		});
		// Bird ALWAYS crashes — set crash target if not already set
		if (stateGame.crashTargetY === null) {
			let crashPipe = stateGame.pipes[stateGame.pipesPassed];
			// Fallback: if all pipes passed, add virtual crash pipe
			if (!crashPipe) {
				const virtualIndex = stateGame.pipesPassed;
				const gapY = stateGameDerived.pipeGapForIndex(virtualIndex);
				stateGame.pipes.push({ index: virtualIndex, baseMult: 100, gapY });
				crashPipe = stateGame.pipes[virtualIndex];
			}
			if (crashPipe) {
				const birdY = stateGame.birdY;
				const direction = birdY <= crashPipe.gapY ? -1 : 1;
				const offset = (PIPE_GAP / 2 + 10 + Math.random() * 20) * direction;
				stateGame.crashTargetY = crashPipe.gapY + offset;
				stateGame.crashStartTime = Date.now();
				stateGame.crashDirection = direction as -1 | 1;
						console.log('[CRASH-DEBUG] endRound: SET crashTargetY =', stateGame.crashTargetY);
			}
			// Wait for bird to fly toward crash target
			await waitScaled(400);
		}
		// Bird.svelte collision detection may have already triggered crash
		if (!stateGame.crashed) {
			// If bird is still inside the gap, nudge it to nearest pipe edge
			const crashPipe = stateGame.pipes[stateGame.pipesPassed];
			if (crashPipe) {
				const gapHalf = PIPE_GAP / 2;
				const birdY = stateGame.birdBaseY;
				if (birdY > crashPipe.gapY - gapHalf && birdY < crashPipe.gapY + gapHalf) {
					const distToTop = Math.abs(birdY - (crashPipe.gapY - gapHalf));
					const distToBottom = Math.abs(birdY - (crashPipe.gapY + gapHalf));
					if (distToTop < distToBottom) {
						stateGame.birdBaseY = crashPipe.gapY - gapHalf - 5;
					} else {
						stateGame.birdBaseY = crashPipe.gapY + gapHalf + 5;
					}
					stateGame.birdY = stateGame.birdBaseY;
				}
			}
			stateGame.crashed = true;
			eventEmitter.broadcast({ type: 'birdCrash' });
			eventEmitter.broadcast({ type: 'collisionFx' });
		}
		await ensureMinimumRoundDuration();
		stateGame.isRoundActive = false;
		eventEmitter.broadcast({ type: 'roundEnd' });
	},
	setWin: async (bookEvent: BookEventOfType<'setWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
		const multiplier = bookEvent.amount / 100;
		const winLevel = bookEvent.winLevel ?? getWinLevel(multiplier);
		if (winLevel >= 3) {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'big_win' });
		}
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({ type: 'resultPanelShow' });
			eventEmitter.broadcast({
				type: 'resultPanelUpdate',
				amount: multiplier,
				winLevel: winLevel as 0 | 1 | 2 | 3 | 4,
			});
		}
	},
	finalWin: async (bookEvent: BookEventOfType<'finalWin'>) => {
		stateBet.winBookEventAmount = bookEvent.amount;
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({
				type: 'resultPanelFinal',
				amount: bookEvent.amount / 100,
			});
		}
	},
};
