import { stateBet, stateBetDerived, stateConfig } from 'state-shared';
import type { BookEvent, BookEventContext, BookEventOfType } from './typesBookEvent';
import type { BookEventHandlerMap } from 'utils-book';
import { eventEmitter } from './eventEmitter';
import { createEmptyRoundBreakdown, stateGame, stateGameDerived } from './stateGame.svelte';
import { stateLayoutDerived } from './stateLayout';
import { stateXstateDerived } from './stateXstate';
import { delay } from './helpers';
import {
	BIRD_BASE_Y,
	gapForPipe,
	GROUND_Y,
	PIPE_INTERVAL_MS,
	PIPE_INTERVAL_MS_FAST,
	PIPE_SPEED_INCREMENT,
	WIN_LEVEL_THRESHOLDS,
} from './constants';
import { buildFieldPipes } from './pipeLayout';

const PORTRAIT_FIRST_PIPE_SPEED_MULT = 0.58;
const STAR_FALL_DURATION_MS = 650;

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

const clamp = (value: number, min: number, max: number) =>
	Math.max(min, Math.min(max, value));

const waitScaled = (ms: number) => {
	const scale = stateBetDerived.timeScale();
	return delay(scale > 0 ? ms / scale : ms);
};

const suppressResultPanelForAutoBet = () =>
	stateXstateDerived.isAutoBetting() || stateBet.autoSpinsCounter > 0;

const getRoundStartBirdY = () => {
	// New rounds launched from idle/result state must not inherit the previous
	// death position. Active resumes keep their current bird position.
	if (!stateGame.isRoundActive || stateGame.crashed) return BIRD_BASE_Y;
	return stateGame.birdY;
};

const hasStarBeforeCrash = (events: BookEvent[]) =>
	events.some((event) => event.type === 'fruitCollected' && event.fruit === 'star');

const eventsBeforeNextPipeOrBoundary = (events: BookEvent[]) => {
	const boundaryIndex = events.findIndex(
		(event) =>
			event.type === 'pipe'
			|| event.type === 'shieldUsed'
			|| event.type === 'shieldCrash'
			|| event.type === 'endRound',
	);
	return boundaryIndex >= 0 ? events.slice(0, boundaryIndex) : events;
};

const eventsAfter = (events: BookEvent[], currentEvent: BookEvent) => {
	const currentPosition = events.indexOf(currentEvent);
	if (currentPosition >= 0) return events.slice(currentPosition + 1);

	if (typeof currentEvent.index !== 'number') return [];
	const matchingPosition = events.findIndex(
		(event) => event.index === currentEvent.index && event.type === currentEvent.type,
	);
	return matchingPosition >= 0 ? events.slice(matchingPosition + 1) : [];
};

const getStarDropDelay = (pipeInterval: number) =>
	clamp(pipeInterval * 0.42, 220, 720);

const findStarAfterNextPipe = (events: BookEvent[]) => {
	const nextPipeIndex = events.findIndex((event) => event.type === 'pipe');
	if (nextPipeIndex < 0) return null;
	const afterNextPipe = events.slice(nextPipeIndex + 1);
	const nextPipeWindow = eventsBeforeNextPipeOrBoundary(afterNextPipe);
	return nextPipeWindow.find(
		(event): event is BookEventOfType<'fruitCollected'> =>
			event.type === 'fruitCollected' && event.fruit === 'star',
	) ?? null;
};

const scheduleIncomingStarBeforeNextPipe = (
	events: BookEvent[],
	delayToNextPipeMs: number,
	nextPipeSpeedMultiplier: number,
) => {
	const star = findStarAfterNextPipe(events);
	if (!star) return;

	const interval =
		stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
	const postNextPipeDelay = getStarDropDelay(interval / nextPipeSpeedMultiplier);
	const releaseDelay = Math.max(
		0,
		delayToNextPipeMs + postNextPipeDelay - STAR_FALL_DURATION_MS,
	);
	const timeScale = stateBetDerived.timeScale();
	const scheduledRoundStartTime = stateGame.roundStartTime;
	setTimeout(() => {
		if (
			!stateGame.isRoundActive
			|| stateGame.crashed
			|| stateGame.roundStartTime !== scheduledRoundStartTime
		) return;
		eventEmitter.broadcast({
			type: 'fruitIncoming',
			fruit: 'star',
			value: star.value,
		});
	}, timeScale > 0 ? releaseDelay / timeScale : releaseDelay);
};

/** Set crash target to nearest point on pipe body based on bird position */
const initCrashTarget = (
	crashPipe: { gapY: number; gap: number },
	birdY: number,
	targetPipeIndex = stateGame.pipesPassed,
) => {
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
	stateGame.crashPlan = null;
	stateGame.crashContact = null;
	stateGame.crashValidContact = false;
	stateGame.crashPipeIndex = targetPipeIndex;
	stateGame.terminalWorldPaused = false;
};

const requestPipeCrashPlanFromTarget = () => {
	const plan = stateGame.crashDirection === -1 ? 'topEdge' : 'bottomEdge';
	stateGame.crashPlan = plan;
	stateGame.crashMode = plan;
};

const ensurePipeAtIndex = (pipeIndex: number) => {
	const targetIndex = Math.max(0, pipeIndex);
	const lookaheadIndex = targetIndex + 2;
	while (stateGame.pipes.length <= lookaheadIndex) {
		const index = stateGame.pipes.length;
		const reportedTotal = Number.isFinite(stateGame.pipeCount) ? stateGame.pipeCount : 0;
		const visualTotal = Math.max(reportedTotal, lookaheadIndex + 1, index + 1);
		stateGame.pipes.push({
			index,
			baseMult: 100,
			gapY: stateGameDerived.pipeGapForIndex(index),
			gap: gapForPipe(index, visualTotal),
		});
	}
	return stateGame.pipes[targetIndex] ?? null;
};

const waitForValidCrashOrTimeout = async (timeoutMs: number) => {
	const started = Date.now();
	while (!stateGame.crashValidContact && Date.now() - started < timeoutMs) {
		await delay(16);
	}
};

const waitForShieldRecoveryOrTimeout = async (timeoutMs: number) => {
	const started = Date.now();
	while (
		(stateGame.crashed || stateGame.shieldRecoveryActive || stateGame.worldPaused)
		&& Date.now() - started < timeoutMs
	) {
		await delay(16);
	}
};

const handleShieldUse = async () => {
	// Crash target should already be set by the preceding pipe handler.
	// Fallback: set it now if not yet configured.
	if (stateGame.crashTargetY === null) {
		const targetPipeIndex = stateGame.pipesPassed;
		const crashPipe = ensurePipeAtIndex(targetPipeIndex);
		if (crashPipe) {
			initCrashTarget(crashPipe, stateGame.birdY, targetPipeIndex);
			requestPipeCrashPlanFromTarget();
		}
	}

	// Wait for bird to crash (shield absorbs via shieldCrashAndRecover in Bird.svelte)
	await waitForValidCrashOrTimeout(2200);

	// Safety fallback requests a ground route; it no longer kills the bird in the gap.
	if (!stateGame.crashValidContact) {
		stateGame.crashPlan = 'ground';
		eventEmitter.broadcast({ type: 'birdCrash' });
		await waitForValidCrashOrTimeout(2600);
	}
	if (!stateGame.crashValidContact) {
		stateGame.birdBaseY = GROUND_Y;
		stateGame.birdY = GROUND_Y;
		eventEmitter.broadcast({ type: 'birdCrash' });
		await waitForValidCrashOrTimeout(300);
	}

	// Wait for the whole shield absorb/recovery animation. During recovery the
	// bird is un-crashed early so the route can render, but the next pipe event
	// must not advance until flight has actually resumed.
	await waitForShieldRecoveryOrTimeout(4200);

	// If recovery didn't happen (bird died without armor), skip restoration
	if (stateGame.crashed) return;

	// Reset crash targeting for the next phase
	stateGame.crashTargetY = null;
	stateGame.crashStartTime = 0;
	stateGame.crashDirection = 0;
	stateGame.crashMode = null;
	stateGame.crashPlan = null;
	stateGame.crashContact = null;
	stateGame.crashValidContact = false;
	stateGame.crashPipeIndex = -1;
	stateGame.terminalWorldPaused = false;
};

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	roundStart: async (bookEvent: BookEventOfType<'roundStart'>, { bookEvents }) => {
		const startingBirdY = getRoundStartBirdY();
		const roundPipeCount = Math.max(
			0,
			bookEvent.pipeCount ?? 0,
			bookEvent.pipeMultipliers?.length ?? 0,
			bookEvents?.filter((e) => e.type === 'pipe').length ?? 0,
		);
		const activeMode = stateBetDerived.activeBetMode();
		if (activeMode?.type === 'buy') {
			stateBet.activeBetModeKey = activeMode.parent || bookEvent.mode;
		}
		stateGame.mode = bookEvent.mode;
		stateGame.speedProfile = bookEvent.speedProfile;
		stateGame.pipeCount = roundPipeCount;
		stateGame.currentPipeIndex = -1;
		stateGame.pipesPassed = 0;
		stateGame.currentMultiplier = 100;
		stateGame.fruitCollected = 0;
		stateGame.fruitMissed = 0;
		stateGame.fruitDecor = 0;
		stateGame.roundBreakdown = createEmptyRoundBreakdown();
		stateGame.crashTargetY = null;
		stateGame.crashStartTime = 0;
		stateGame.crashDirection = 0;
		stateGame.crashMode = null;
		stateGame.crashPlan = null;
		stateGame.crashContact = null;
		stateGame.crashValidContact = false;
		stateGame.crashPipeIndex = -1;
		stateGame.terminalWorldPaused = false;
		stateGame.shieldUsePipeIndex = bookEvent.shieldUsePipe ?? null;
		stateGame.shieldUsedPipeIndex = null;
		stateGame.shieldPrePipes = 0;
		stateGame.shieldPostPipes = 0;
		if (stateGame.roundSeed <= 0) {
			stateGame.roundSeed = Math.floor(Math.random() * 100000) || 1;
		}
		stateGame.speedMultiplier =
			stateLayoutDerived.layoutType() === 'portrait' ? PORTRAIT_FIRST_PIPE_SPEED_MULT : 1;
		const interval =
			bookEvent.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		stateGame.activePipeX = stateGameDerived.firstPipeStartX();
		stateGame.pipes = bookEvents
			? buildFieldPipes(bookEvents, roundPipeCount, bookEvent.pipeMultipliers)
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
			continueRequested: false,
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
				pipeCount: roundPipeCount,
				speedProfile: bookEvent.speedProfile,
			});

		eventEmitter.broadcast({
				type: 'hudUpdate',
				mode: bookEvent.mode,
				pipesPassed: 0,
				totalPipes: roundPipeCount,
				fruitCollected: 0,
			fruitMissed: 0,
			cumulative: 0,
		});

		// Immediate crash (0 pipe events) — set crash target NOW so bird flies
		// toward pipe body during the full approach interval, not into the gap
		const pipeEventCount = bookEvents
			? bookEvents.filter((e) => e.type === 'pipe').length
			: -1;
		if (pipeEventCount === 0) {
			const targetPipeIndex = 0;
			const crashPipe = ensurePipeAtIndex(targetPipeIndex);
			if (crashPipe) {
				initCrashTarget(crashPipe, stateGame.birdBaseY, targetPipeIndex);
			}
		}

		if (bookEvents) {
			scheduleIncomingStarBeforeNextPipe(
				eventsAfter(bookEvents, bookEvent),
				interval,
				1 + (stateGame.pipesPassed + 1) * PIPE_SPEED_INCREMENT,
			);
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
		stateGame.roundBreakdown.pipes = [
			...stateGame.roundBreakdown.pipes,
			{ index: pipeIndex, value: bookEvent.baseMult, cumulative: stateGame.currentMultiplier },
		];
		if (stateGame.shieldUsedPipeIndex !== null) {
			stateGame.shieldPostPipes = Math.max(
				0,
				stateGame.pipesPassed - stateGame.shieldPrePipes,
			);
		}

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

		const pipeInterval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		const baseDelay = pipeInterval / stateGame.speedMultiplier;

		// After last pipe event before a crash boundary (shieldUsed/shieldCrash or endRound),
		// redirect bird toward crash pipe body BEFORE the wait. Star bonus is
		// the exception: the visible star/bonus must resolve before death starts.
		let deferCrashUntilAfterStar = false;
		let starBeforeNextPipe = false;
		if (bookEvents) {
			const upcoming = eventsAfter(bookEvents, bookEvent);
			scheduleIncomingStarBeforeNextPipe(
				upcoming,
				baseDelay,
				1 + (stateGame.pipesPassed + 1) * PIPE_SPEED_INCREMENT,
			);
			starBeforeNextPipe = hasStarBeforeCrash(eventsBeforeNextPipeOrBoundary(upcoming));
			const nextCrashIdx = upcoming.findIndex(
				(e) => e.type === 'shieldUsed' || e.type === 'shieldCrash' || e.type === 'endRound',
			);
			const nextCrashEvent = nextCrashIdx >= 0 ? upcoming[nextCrashIdx] : null;
			const eventsBeforeCrash =
				nextCrashIdx >= 0 ? upcoming.slice(0, nextCrashIdx) : upcoming;
			const remainingPipesBeforeCrash = eventsBeforeCrash.filter(
				(e) => e.type === 'pipe',
			);
			deferCrashUntilAfterStar =
				remainingPipesBeforeCrash.length === 0 && hasStarBeforeCrash(eventsBeforeCrash);
			if (remainingPipesBeforeCrash.length === 0) {
				if (!deferCrashUntilAfterStar) {
					const targetPipeIndex = stateGame.pipesPassed;
					const crashPipe = ensurePipeAtIndex(targetPipeIndex);
					if (crashPipe) {
						initCrashTarget(crashPipe, stateGame.birdY, targetPipeIndex);
						if (
							nextCrashEvent?.type === 'shieldUsed'
							|| nextCrashEvent?.type === 'shieldCrash'
							|| (
								nextCrashEvent?.type === 'endRound'
								&& stateGame.shieldUsedPipeIndex !== null
							)
						) {
							requestPipeCrashPlanFromTarget();
						}
					}
				}
			}
		}

		const eventDelay = starBeforeNextPipe
			? getStarDropDelay(baseDelay)
			: deferCrashUntilAfterStar
				? stateGame.speedProfile === 'fast' ? 90 : 120
				: baseDelay;
		await waitScaled(eventDelay);
	},
	fruitCollected: async (bookEvent: BookEventOfType<'fruitCollected'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.fruitCollected += 1;
		stateGame.roundBreakdown.fruits = [
			...stateGame.roundBreakdown.fruits,
			{
				fruit: bookEvent.fruit,
				value: bookEvent.value,
				kind: 'collected',
				cumulative: stateGame.currentMultiplier,
			},
		];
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
		if (bookEvent.fruit === 'star') {
			await waitScaled(80);
		} else {
			await waitScaled(stateGame.speedProfile === 'fast' ? 40 : 60);
		}
	},
	fruitMissed: async (bookEvent: BookEventOfType<'fruitMissed'>) => {
		stateGame.currentMultiplier = applyFactor(stateGame.currentMultiplier, bookEvent.value);
		stateGame.fruitMissed += 1;
		stateGame.roundBreakdown.fruits = [
			...stateGame.roundBreakdown.fruits,
			{
				fruit: bookEvent.fruit,
				value: bookEvent.value,
				kind: 'missed',
				cumulative: stateGame.currentMultiplier,
			},
		];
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
	shieldActivated: async (_bookEvent: BookEventOfType<'shieldActivated'>) => {
		await eventEmitter.broadcastAsync({
			type: 'fruitCollected',
			fruit: 'shield',
			value: 100,
		});
		await waitScaled(80);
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
			continueResolve: null,
			continueRequested: false,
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
		stateGame.roundBreakdown.bonuses = [
			...stateGame.roundBreakdown.bonuses,
			{ value: bookEvent.value, cumulative: stateGame.currentMultiplier },
		];
		eventEmitter.broadcast({
			type: 'bonusEnd',
			bonusId: bookEvent.bonusId,
			value: bookEvent.value,
		});
		if (stateGame.bonus.continueRequested) {
			stateGame.bonus.active = false;
			stateGame.bonus.phase = 'hidden';
			stateGame.bonus.continueRequested = false;
			return;
		}
		stateGame.bonus.phase = 'result';
		// Wait for player to tap "continue" on the result screen
		await new Promise<void>((resolve) => {
			stateGame.bonus.continueResolve = resolve;
		});
		stateGame.bonus.active = false;
		stateGame.bonus.phase = 'hidden';
	},
	shieldUsed: async (bookEvent: BookEventOfType<'shieldUsed'>) => {
		stateGame.shieldUsedPipeIndex = bookEvent.pipeIndex;
		stateGame.shieldPrePipes = stateGame.pipesPassed;
		stateGame.shieldPostPipes = 0;
		await handleShieldUse();
	},
	shieldCrash: async (_bookEvent: BookEventOfType<'shieldCrash'>) => handleShieldUse(),
	endRound: async (bookEvent: BookEventOfType<'endRound'>) => {
		stateGame.currentMultiplier = bookEvent.payoutMultiplier;
		// Bird ALWAYS crashes on the predetermined terminal segment.
		// We only tune trajectory visuals and wait for a natural impact.
		if (stateGame.crashTargetY === null) {
			const targetPipeIndex = stateGame.pipesPassed;
			const crashPipe = ensurePipeAtIndex(targetPipeIndex);
			if (crashPipe) {
				initCrashTarget(crashPipe, stateGame.birdY, targetPipeIndex);
			}
		}
		if (
			stateGame.shieldUsedPipeIndex !== null
			&& stateGame.crashTargetY !== null
			&& stateGame.crashPlan !== 'topEdge'
			&& stateGame.crashPlan !== 'bottomEdge'
		) {
			requestPipeCrashPlanFromTarget();
		}
		await waitForValidCrashOrTimeout(2400);

		// Safety fallback to preserve deterministic round completion.
		if (!stateGame.crashValidContact) {
			stateGame.crashPlan = 'ground';
			eventEmitter.broadcast({ type: 'birdCrash' });
			await waitForValidCrashOrTimeout(2600);
		}
		if (!stateGame.crashValidContact) {
			stateGame.birdBaseY = GROUND_Y;
			stateGame.birdY = GROUND_Y;
			eventEmitter.broadcast({ type: 'birdCrash' });
			await waitForValidCrashOrTimeout(300);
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
		if (suppressResultPanelForAutoBet()) return;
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
		if (suppressResultPanelForAutoBet()) return;
		if (bookEvent.amount > 0) {
			eventEmitter.broadcast({
				type: 'resultPanelFinal',
				amount: bookEvent.amount / 100,
			});
		}
	},
};
