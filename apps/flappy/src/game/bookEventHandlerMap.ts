import { stateBet, stateBetDerived, stateConfig } from 'state-shared';
import type { BookEvent, BookEventContext, BookEventOfType } from './typesBookEvent';
import type { BookEventHandlerMap } from 'utils-book';
import { eventEmitter } from './eventEmitter';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { delay } from './helpers';
import {
	BIRD_BASE_Y,
	BIRD_RADIUS,
	CRASH_GAP_MIN_DELTA,
	CRASH_GAP_SHRINK,
	GAME_HEIGHT,
	GROUND_SURFACE_Y,
	PIPE_GAP_GROUND_MARGIN,
	PIPE_GAP_CEILING_MARGIN,
	gapForPipe,
	PIPE_INTERVAL_MS,
	PIPE_INTERVAL_MS_FAST,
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

/** Reposition crash pipe gap to unreachable extreme — bird physically can't reach in time */
const positionCrashPipeGap = (crashPipeIndex: number) => {
	const crashPipe = stateGame.pipes[crashPipeIndex];
	if (!crashPipe) return;
	const prevPipe = crashPipeIndex > 0 ? stateGame.pipes[crashPipeIndex - 1] : null;
	const prevGapY = prevPipe ? prevPipe.gapY : 0;
	const halfGap = crashPipe.gap / 2;
	const fieldTop = -GAME_HEIGHT / 2 + PIPE_GAP_CEILING_MARGIN + halfGap;
	const fieldBottom = GROUND_SURFACE_Y - PIPE_GAP_GROUND_MARGIN - halfGap;
	// Place gap at opposite extreme from previous pipe
	let newGapY = prevGapY >= 0
		? fieldTop + Math.random() * 50
		: fieldBottom - Math.random() * 50;
	// Ensure minimum distance
	if (Math.abs(newGapY - prevGapY) < CRASH_GAP_MIN_DELTA) {
		const sign = newGapY > prevGapY ? 1 : -1;
		newGapY = prevGapY + CRASH_GAP_MIN_DELTA * sign;
	}
	newGapY = Math.max(fieldTop, Math.min(fieldBottom, newGapY));
	crashPipe.gapY = newGapY;
	crashPipe.gap = Math.round(crashPipe.gap * CRASH_GAP_SHRINK);
};

/** Set crash target to nearest point on pipe body based on bird position */
const initCrashTarget = (crashPipe: { gapY: number; gap: number }, birdY: number) => {
	const gapHalf = crashPipe.gap / 2;
	const margin = 10 + Math.random() * 20;

	// Position-first: bird above gap → top pipe, below → bottom pipe
	if (birdY < crashPipe.gapY - gapHalf) {
		// Bird is already above the gap → target near bird on top pipe body
		stateGame.crashDirection = -1;
		stateGame.crashTargetY = Math.min(crashPipe.gapY - gapHalf - margin, birdY - margin);
	} else if (birdY > crashPipe.gapY + gapHalf) {
		// Bird is already below the gap → target near bird on bottom pipe body
		stateGame.crashDirection = 1;
		stateGame.crashTargetY = Math.max(crashPipe.gapY + gapHalf + margin, birdY + margin);
	} else {
		// Bird is in the gap → use position relative to center
		const direction = birdY <= crashPipe.gapY ? -1 : 1;
		stateGame.crashDirection = direction as -1 | 1;
		stateGame.crashTargetY = crashPipe.gapY + (gapHalf + margin) * direction;
	}
	stateGame.crashStartTime = Date.now();
};

const waitForCrashOrTimeout = async (timeoutMs: number) => {
	const started = Date.now();
	while (!stateGame.crashed && Date.now() - started < timeoutMs) {
		await delay(16);
	}
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	roundStart: async (bookEvent: BookEventOfType<'roundStart'>, { bookEvents }) => {
		const startingBirdY = stateGame.crashed ? BIRD_BASE_Y : stateGame.birdY;
		const activeMode = stateBetDerived.activeBetMode();
		if (activeMode?.type === 'buy') {
			stateBet.activeBetModeKey = activeMode.parent || bookEvent.mode;
		}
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
		stateGame.crashMode = null;
		if (stateGame.roundSeed <= 0) {
			stateGame.roundSeed = Math.floor(Math.random() * 100000) || 1;
		}
		stateGame.speedMultiplier = 1;
		const interval =
			bookEvent.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		stateGame.activePipeX = stateGameDerived.firstPipeStartX();
		stateGame.pipes = bookEvents
			? buildFieldPipes(bookEvents, bookEvent.pipeCount, bookEvent.pipeMultipliers)
			: [];
		stateGame.bonus = {
			active: false,
			bonusId: 0,
			prizes: [],
			pickedIndex: -1,
			value: 0,
			phase: 'hidden',
			playerPick: -1,
			displayValues: [],
			pickResolve: null,
			continueResolve: null,
		};
		stateGame.isRoundActive = true;
		stateGame.crashed = false;
		stateGame.roundStartTime = Date.now();
		stateGame.minRoundDurationMs = stateConfig.jurisdiction.minimumRoundDuration || 0;
		stateBet.winBookEventAmount = 0;
		stateGame.birdBaseY = startingBirdY;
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
		// Position crash pipe gaps at unreachable extremes
		// Shield crash pipe first (if shield gives extra life this round)
		if (bookEvent.shieldCrashPipe !== undefined && bookEvent.shieldCrashPipe < stateGame.pipes.length) {
			positionCrashPipeGap(bookEvent.shieldCrashPipe);
		}
		// Final crash pipe (endRound)
		if (pipeEventCount >= 0 && pipeEventCount < stateGame.pipes.length) {
			positionCrashPipeGap(pipeEventCount);
		}
		if (pipeEventCount === 0) {
			const crashPipe = stateGame.pipes[0];
			if (crashPipe) {
				initCrashTarget(crashPipe, stateGame.birdBaseY);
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

		// After last pipe event before a crash boundary (shieldCrash or endRound),
		// redirect bird toward crash pipe body BEFORE the wait
		if (bookEvents) {
			const upcoming = bookEvents.slice(bookEvent.index + 1);
			const nextCrashIdx = upcoming.findIndex(
				(e) => e.type === 'shieldCrash' || e.type === 'endRound',
			);
			const eventsBeforeCrash =
				nextCrashIdx >= 0 ? upcoming.slice(0, nextCrashIdx) : upcoming;
			const remainingPipesBeforeCrash = eventsBeforeCrash.filter(
				(e) => e.type === 'pipe',
			);
			if (remainingPipesBeforeCrash.length === 0) {
				let crashPipe = stateGame.pipes[stateGame.pipesPassed];
				// Fallback: if all pipes passed (server allows full wins), add virtual crash pipe
				if (!crashPipe) {
					const virtualIndex = stateGame.pipesPassed;
					const gapY = stateGameDerived.pipeGapForIndex(virtualIndex);
					stateGame.pipes.push({ index: virtualIndex, baseMult: 100, gapY, gap: gapForPipe(virtualIndex, stateGame.pipeCount) });
					crashPipe = stateGame.pipes[virtualIndex];
					positionCrashPipeGap(virtualIndex);
				}
				if (crashPipe) {
					initCrashTarget(crashPipe, stateGame.birdY);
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
		// Star triggers bonus next — wait for fall animation (650ms) before overlay appears
		if (bookEvent.fruit === 'star') {
			await waitScaled(700);
		} else {
			await waitScaled(stateGame.speedProfile === 'fast' ? 40 : 60);
		}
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
			phase: 'picking',
			playerPick: -1,
			displayValues: [],
			pickResolve: null,
		};
		eventEmitter.broadcast({
			type: 'bonusStart',
			bonusId: bookEvent.bonusId,
			prizes: bookEvent.prizes,
			pickedIndex: bookEvent.pickedIndex,
		});
		// Pause event processing until player picks a card and reveal animation finishes
		await new Promise<void>((resolve) => {
			stateGame.bonus.pickResolve = resolve;
		});
	},
	bonusEnd: async (bookEvent: BookEventOfType<'bonusEnd'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.bonus.value = bookEvent.value;
		stateGame.bonus.phase = 'result';
		eventEmitter.broadcast({
			type: 'bonusEnd',
			bonusId: bookEvent.bonusId,
			value: bookEvent.value,
		});
		// Wait for player to tap "continue" on the result screen
		await new Promise<void>((resolve) => {
			stateGame.bonus.continueResolve = resolve;
		});
		stateGame.bonus.active = false;
		stateGame.bonus.phase = 'hidden';
	},
	shieldCrash: async (_bookEvent: BookEventOfType<'shieldCrash'>) => {
		// Crash target should already be set by the preceding pipe handler.
		// Fallback: set it now if not yet configured.
		if (stateGame.crashTargetY === null) {
			let crashPipe = stateGame.pipes[stateGame.pipesPassed];
			if (!crashPipe) {
				const virtualIndex = stateGame.pipesPassed;
				const gapY = stateGameDerived.pipeGapForIndex(virtualIndex);
				stateGame.pipes.push({
					index: virtualIndex,
					baseMult: 100,
					gapY,
					gap: gapForPipe(virtualIndex, stateGame.pipeCount),
				});
				crashPipe = stateGame.pipes[virtualIndex];
				positionCrashPipeGap(virtualIndex);
			}
			if (crashPipe) {
				initCrashTarget(crashPipe, stateGame.birdY);
			}
		}

		// Wait for bird to crash (shield absorbs via shieldCrashAndRecover in Bird.svelte)
		await waitForCrashOrTimeout(1800);

		// Safety fallback: force crash if bird didn't hit pipe naturally
		if (!stateGame.crashed) {
			const cp = stateGame.pipes[stateGame.pipesPassed];
			if (cp && stateGame.crashDirection !== 0) {
				const edgeY = cp.gapY + (cp.gap / 2 + 28) * stateGame.crashDirection;
				stateGame.birdBaseY = edgeY;
				stateGame.birdY = edgeY;
			}
			eventEmitter.broadcast({ type: 'birdCrash' });
			eventEmitter.broadcast({ type: 'collisionFx' });
			await delay(50);
		}

		// Wait for shield recovery to complete (crashed goes back to false)
		const recoveryStart = Date.now();
		while (stateGame.crashed && Date.now() - recoveryStart < 3000) {
			await delay(16);
		}

		// If recovery didn't happen (bird died without armor), skip restoration
		if (stateGame.crashed) return;

		// Restore crash pipe gap to normal (reachable) — bird will fly through it
		// on the next pipe event
		{
			const cp = stateGame.pipes[stateGame.pipesPassed];
			if (cp) {
				cp.gapY = stateGameDerived.pipeGapForIndex(stateGame.pipesPassed);
				cp.gap = gapForPipe(stateGame.pipesPassed, stateGame.pipeCount);
			}
		}

		// Reset crash targeting for the next phase
		stateGame.crashTargetY = null;
		stateGame.crashStartTime = 0;
		stateGame.crashDirection = 0;
		stateGame.crashMode = null;

		// Wait one pipe interval for bird to stabilize and fly through restored gap
		const pipeInterval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		await waitScaled(pipeInterval);
	},
	endRound: async (bookEvent: BookEventOfType<'endRound'>) => {
		stateGame.currentMultiplier = bookEvent.payoutMultiplier;
		// Bird ALWAYS crashes on the predetermined terminal segment.
		// We only tune trajectory visuals and wait for a natural impact.
		if (stateGame.crashTargetY === null) {
			let crashPipe = stateGame.pipes[stateGame.pipesPassed];
			// Fallback: if all pipes passed, add virtual crash pipe
			if (!crashPipe) {
				const virtualIndex = stateGame.pipesPassed;
				const gapY = stateGameDerived.pipeGapForIndex(virtualIndex);
				stateGame.pipes.push({ index: virtualIndex, baseMult: 100, gapY, gap: gapForPipe(virtualIndex, stateGame.pipeCount) });
				crashPipe = stateGame.pipes[virtualIndex];
				positionCrashPipeGap(virtualIndex);
			}
			if (crashPipe) {
				initCrashTarget(crashPipe, stateGame.birdY);
			}
		}
		await waitForCrashOrTimeout(1800);

		// Safety fallback to preserve deterministic round completion.
		if (!stateGame.crashed) {
			const crashPipe = stateGame.pipes[stateGame.pipesPassed];
			if (crashPipe && stateGame.crashDirection !== 0) {
				const edgeY =
					crashPipe.gapY + (crashPipe.gap / 2 + 28) * stateGame.crashDirection;
				stateGame.birdBaseY = edgeY;
				stateGame.birdY = edgeY;
			}
			stateGame.crashed = true;
			eventEmitter.broadcast({ type: 'birdCrash' });
			eventEmitter.broadcast({ type: 'collisionFx' });
		}
		// Wait for post-crash fall animation (bird falls to ground, bounces)
		await waitScaled(800);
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
		} else {
			eventEmitter.broadcast({ type: 'resultPanelShow' });
			eventEmitter.broadcast({
				type: 'resultPanelUpdate',
				amount: 0,
				winLevel: 0,
			});
			eventEmitter.broadcast({
				type: 'resultPanelFinal',
				amount: 0,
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
