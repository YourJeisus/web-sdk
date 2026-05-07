import { setContextEventEmitter, getContextEventEmitter } from 'utils-event-emitter';
import { setContextXstate, getContextXstate } from 'utils-xstate';
import { setContextLayout, getContextLayout } from 'utils-layout';
import { setContextApp, getContextApp } from 'pixi-svelte';

import { eventEmitter, type EmitterEvent } from './eventEmitter';
import { stateXstate, stateXstateDerived } from './stateXstate';
import { stateLayout, stateLayoutDerived } from './stateLayout';
import { stateApp } from './stateApp';

import { stateBet, stateSound } from 'state-shared';
import { bookEventAmountToNormalisedAmount } from 'utils-shared/amount';
import { stateModal, stateUrlDerived } from 'state-shared';
import { BIRD_RADIUS, BIRD_X, GROUND_Y, PIPE_WIDTH } from './constants';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { i18nDerived } from '../i18n/i18nDerived';
import { isAllSoundOff, syncHiddenMasterVolume } from './soundControls';

/**
 * Set all required contexts at the root level
 * Called once in +layout.svelte before rendering the game
 */
export const setContext = () => {
	setContextEventEmitter<EmitterEvent>({ eventEmitter });
	setContextXstate({ stateXstate, stateXstateDerived });
	setContextLayout({ stateLayout, stateLayoutDerived });
	setContextApp({ stateApp });
	syncHiddenMasterVolume();

	if (typeof window !== 'undefined') {
		if (!(window as any).advanceTime) {
			(window as any).advanceTime = (ms: number) =>
				new Promise<void>((resolve) => setTimeout(resolve, ms));
		}

		(window as any).__flappyDebug = {
			hideResultPanel: () => {
				eventEmitter.broadcast({ type: 'resultPanelHide' });
			},
			showResultPanel: (amount: number, winLevel: 0 | 1 | 2 | 3 | 4 = 0) => {
				eventEmitter.broadcast({ type: 'resultPanelShow' });
				eventEmitter.broadcast({
					type: 'resultPanelUpdate',
					amount,
					winLevel,
				});
				eventEmitter.broadcast({ type: 'resultPanelFinal', amount });
			},
			openSettings: () => {
				stateModal.modal = { name: 'settings' };
			},
			closeSettings: () => {
				if (stateModal.modal?.name === 'settings') stateModal.modal = null;
			},
			openPayTable: () => {
				stateModal.modal = { name: 'payTable' };
			},
			openRules: () => {
				stateModal.modal = { name: 'gameRules' };
			},
		};

		(window as any).render_game_to_text = () => {
			const board = stateGameDerived.boardLayout();
			const pipeSpacing = stateGameDerived.pipeSpacing();
			const crashPipeIndex =
				stateGame.crashPipeIndex >= 0 ? stateGame.crashPipeIndex : stateGame.pipesPassed;
			const crashPipe = stateGame.pipes[crashPipeIndex] ?? null;
			const crashPipeX =
				crashPipe ? stateGame.activePipeX + crashPipe.index * pipeSpacing : null;
			const crashPipeGeometry =
				crashPipe && crashPipeX !== null
					? {
							index: crashPipe.index,
							x: crashPipeX,
							left: crashPipeX - PIPE_WIDTH / 2,
							right: crashPipeX + PIPE_WIDTH / 2,
							gapY: crashPipe.gapY,
							gapTop: crashPipe.gapY - crashPipe.gap / 2,
							gapBottom: crashPipe.gapY + crashPipe.gap / 2,
							gap: crashPipe.gap,
						}
					: null;
			const ui = (window as any).__flappyUi ?? null;
			return JSON.stringify({
				coords: { origin: 'center', x: 'right', y: 'down' },
				board: {
					width: board.width,
					height: board.height,
					scale: board.scale,
					center: { x: board.x, y: board.y },
				},
				mode: stateGame.mode,
				activeBetModeKey: stateBet.activeBetModeKey,
				locale: stateUrlDerived.lang(),
				social: stateUrlDerived.social(),
				speedProfile: stateGame.speedProfile,
				turbo: stateBet.isTurbo,
				spaceHoldTurbo: stateGame.spaceHoldTurboActive,
				winAmount: bookEventAmountToNormalisedAmount(stateBet.winBookEventAmount),
				winMultiplier: stateBet.winBookEventAmount / 100,
				sound: {
					music: stateSound.volumeValueMusic,
					effects: stateSound.volumeValueSoundEffect,
					muted: isAllSoundOff(),
				},
				round: {
					isActive: stateGame.isRoundActive,
					crashed: stateGame.crashed,
					crashPlan: stateGame.crashPlan,
					crashContact: stateGame.crashContact,
					validContact: stateGame.crashValidContact,
					crashPipeIndex: stateGame.crashPipeIndex,
					terminalWorldPaused: stateGame.terminalWorldPaused,
					pipeIndex: stateGame.currentPipeIndex,
					totalPipes: stateGame.pipeCount,
					multiplier: stateGame.currentMultiplier / 100,
					fruit: {
						collected: stateGame.fruitCollected,
						missed: stateGame.fruitMissed,
					},
					breakdown: stateGame.roundBreakdown,
					bonus: {
						active: stateGame.bonus.active,
						phase: stateGame.bonus.phase,
						prizes: stateGame.bonus.prizes,
						pickedIndex: stateGame.bonus.pickedIndex,
						value: stateGame.bonus.value,
						playerPick: stateGame.bonus.playerPick,
						continueRequested: stateGame.bonus.continueRequested,
					},
				},
				bird: {
					x: BIRD_X,
					y: stateGame.birdY,
					radius: BIRD_RADIUS,
				},
				shield: {
					available: stateGame.shieldAvailable,
					armored: stateGame.shieldArmored,
					recoveryActive: stateGame.shieldRecoveryActive,
					glowAlpha: stateGame.shieldGlowAlpha,
					usePipeIndex: stateGame.shieldUsePipeIndex,
					usedPipeIndex: stateGame.shieldUsedPipeIndex,
					prePipes: stateGame.shieldPrePipes,
					postPipes: stateGame.shieldPostPipes,
				},
				pipe: {
					activeX: stateGame.activePipeX,
					count: stateGame.pipeCount,
					spacing: pipeSpacing,
					crash: crashPipeGeometry,
				},
				ground: {
					y: GROUND_Y,
				},
				ui,
				modal: stateModal.modal,
			});
		};
	}
};

/**
 * Get all contexts for use in components
 * Call this in component script to access game state and utilities
 */
export const getContext = () => ({
	...getContextEventEmitter<EmitterEvent>(),
	...getContextLayout(),
	...getContextXstate(),
	...getContextApp(),
	stateGame,
	stateGameDerived,
	i18nDerived,
});
