import { setContextEventEmitter, getContextEventEmitter } from 'utils-event-emitter';
import { setContextXstate, getContextXstate } from 'utils-xstate';
import { setContextLayout, getContextLayout } from 'utils-layout';
import { setContextApp, getContextApp } from 'pixi-svelte';

import { eventEmitter, type EmitterEvent } from './eventEmitter';
import { stateXstate, stateXstateDerived } from './stateXstate';
import { stateLayout, stateLayoutDerived } from './stateLayout';
import { stateApp } from './stateApp';

import { stateBet } from 'state-shared';
import { BIRD_X } from './constants';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { i18nDerived } from '../i18n/i18nDerived';

/**
 * Set all required contexts at the root level
 * Called once in +layout.svelte before rendering the game
 */
export const setContext = () => {
	setContextEventEmitter<EmitterEvent>({ eventEmitter });
	setContextXstate({ stateXstate, stateXstateDerived });
	setContextLayout({ stateLayout, stateLayoutDerived });
	setContextApp({ stateApp });

	if (typeof window !== 'undefined') {
		if (!(window as any).advanceTime) {
			(window as any).advanceTime = (ms: number) =>
				new Promise<void>((resolve) => setTimeout(resolve, ms));
		}

		(window as any).render_game_to_text = () => {
			const board = stateGameDerived.boardLayout();
			return JSON.stringify({
				coords: { origin: 'center', x: 'right', y: 'down' },
				board: {
					width: board.width,
					height: board.height,
					scale: board.scale,
					center: { x: board.x, y: board.y },
				},
				mode: stateGame.mode,
				speedProfile: stateGame.speedProfile,
				turbo: stateBet.isTurbo,
				round: {
					isActive: stateGame.isRoundActive,
					crashed: stateGame.crashed,
					pipeIndex: stateGame.currentPipeIndex,
					totalPipes: stateGame.pipeCount,
					multiplier: stateGame.currentMultiplier / 100,
					fruit: {
						collected: stateGame.fruitCollected,
						missed: stateGame.fruitMissed,
					},
					bonus: {
						active: stateGame.bonus.active,
						prizes: stateGame.bonus.prizes,
						pickedIndex: stateGame.bonus.pickedIndex,
						value: stateGame.bonus.value,
					},
				},
				bird: {
					x: BIRD_X,
					y: stateGame.birdY,
				},
				pipe: {
					activeX: stateGame.activePipeX,
					count: stateGame.pipeCount,
				},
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
