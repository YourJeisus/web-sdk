/**
 * RIPPLE Book Event Handler Map
 *
 * Maps book events from RGS to frontend emitter events.
 * Each handler processes a book event and broadcasts corresponding UI events.
 */

import type { BookEventHandlerMap } from 'utils-book';
import type { BookEvent, BookEventReveal, BookEventWaveAnimation, BookEventIslandMovement, BookEventCollectIslands, BookEventSetWin, BookEventFinalWin } from './typesBookEvent';
import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import { delay } from './helpers';
import { ANIMATION } from './constants';

// Define context type for book events
type BookEventContext = { bookEvents: BookEvent[] };

export const bookEventHandlerMap: BookEventHandlerMap<BookEvent, BookEventContext> = {
	/**
	 * Reveal - Initialize the game board with islands and drop parameters
	 */
	reveal: async (event) => {
		if (event.type !== 'reveal') return;

		// Update game state
		stateGame.mode = event.mode;
		stateGame.dropPoint = event.dropPoint;
		stateGame.force = event.force;
		stateGame.isGoldenWave = event.isGoldenWave;

		// Show water with correct mode
		eventEmitter.broadcast({ type: 'waterShow' });
		eventEmitter.broadcast({ type: 'waterSetMode', mode: event.mode });

		// Initialize islands on the board
		eventEmitter.broadcast({ type: 'islandsInit', islands: event.islands });

		// Show drop indicator
		eventEmitter.broadcast({
			type: 'dropIndicatorShow',
			position: event.dropPoint,
			force: event.force,
		});

		// Show force slider
		eventEmitter.broadcast({ type: 'forceSliderShow', force: event.force });

		// Show mode indicator
		eventEmitter.broadcast({ type: 'modeShow', mode: event.mode });

		// Golden wave indicator
		if (event.isGoldenWave) {
			eventEmitter.broadcast({ type: 'goldenWaveIndicator' });
			eventEmitter.broadcast({ type: 'soundOnce', name: 'golden_wave_start' });
		}

		// Play reveal sound
		eventEmitter.broadcast({ type: 'soundOnce', name: 'reveal' });
	},

	/**
	 * Wave Animation - Show the wave spreading from drop point
	 */
	waveAnimation: async (event) => {
		if (event.type !== 'waveAnimation') return;

		// Hide drop indicator before wave starts
		eventEmitter.broadcast({ type: 'dropIndicatorHide' });
		eventEmitter.broadcast({ type: 'forceSliderHide' });

		// Play drop sound
		eventEmitter.broadcast({ type: 'soundOnce', name: 'drop' });

		// Highlight player shore
		eventEmitter.broadcast({ type: 'shoreHighlight' });

		// Start wave animation (async - wait for completion)
		await eventEmitter.broadcastAsync({
			type: 'waveStart',
			origin: event.origin,
			maxRadius: event.maxRadius,
			duration: event.duration,
			isGolden: event.isGoldenWave,
		});

		// Play wave sound
		eventEmitter.broadcast({ type: 'soundOnce', name: 'wave' });
	},

	/**
	 * Island Movement - Animate islands moving after wave impact
	 */
	islandMovement: async (event) => {
		if (event.type !== 'islandMovement') return;

		// Move all islands (async - wait for completion)
		await eventEmitter.broadcastAsync({
			type: 'islandsMove',
			movements: event.movements,
		});

		// Reset shore highlight
		eventEmitter.broadcast({ type: 'shoreNormal' });
	},

	/**
	 * Collect Islands - Show collection effects and update state
	 */
	collectIslands: async (event) => {
		if (event.type !== 'collectIslands') return;

		// Update game state
		stateGame.hasStarBonus = event.starBonus;
		stateGame.comboMultiplier = event.comboMultiplier;
		stateGame.comboType = event.comboType || null;

		// Show collection effects for each island with slight delay
		for (let i = 0; i < event.collected.length; i++) {
			const island = event.collected[i];

			// Add to collected state
			stateGame.collectedIslands.push(island);

			// Show effect
			eventEmitter.broadcast({ type: 'collectEffectShow', island });

			// Trigger island collect animation
			eventEmitter.broadcast({ type: 'islandCollect', id: island.id });

			// Play collect sound based on island type
			const soundName = `collect_${island.type.toLowerCase()}`;
			eventEmitter.broadcast({ type: 'soundOnce', name: soundName });

			// Small delay between collections for visual effect
			if (i < event.collected.length - 1) {
				await delay(150);
			}
		}

		// Show multiplier indicators after all collections
		if (event.starBonus) {
			await delay(200);
			eventEmitter.broadcast({ type: 'starBonusShow' });
			eventEmitter.broadcast({ type: 'soundOnce', name: 'star_bonus' });
		}

		if (event.goldenWave) {
			await delay(200);
			eventEmitter.broadcast({ type: 'goldenWaveShow' });
			eventEmitter.broadcast({ type: 'soundOnce', name: 'golden_wave' });
		}

		if (event.comboMultiplier > 1) {
			await delay(200);
			eventEmitter.broadcast({
				type: 'comboShow',
				multiplier: event.comboMultiplier,
				comboType: event.comboType,
			});
			eventEmitter.broadcast({ type: 'soundOnce', name: 'combo' });
		}
	},

	/**
	 * Set Win - Update win display during animation
	 */
	setWin: async (event) => {
		if (event.type !== 'setWin') return;

		// Convert from hundredths to actual multiplier
		const multiplier = event.amount / 100;
		stateGame.currentMultiplier = multiplier;

		// Show result panel with current win
		eventEmitter.broadcast({ type: 'resultPanelShow' });
		eventEmitter.broadcast({
			type: 'resultPanelUpdate',
			amount: multiplier,
			winLevel: event.winLevel,
		});

		// Play win sound based on level
		if (event.winLevel >= 3) {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'big_win' });
		} else if (event.winLevel >= 1) {
			eventEmitter.broadcast({ type: 'soundOnce', name: 'win' });
		}
	},

	/**
	 * Final Win - Show final win amount and cleanup
	 */
	finalWin: async (event) => {
		if (event.type !== 'finalWin') return;

		// Convert from hundredths to actual multiplier
		const multiplier = event.amount / 100;
		stateGame.currentMultiplier = multiplier;

		// Show final result
		eventEmitter.broadcast({
			type: 'resultPanelFinal',
			amount: multiplier,
		});

		// Wait for result display
		await delay(ANIMATION.RESULT_HIDE_DELAY);

		// Clear game field
		eventEmitter.broadcast({ type: 'islandsClear' });
		eventEmitter.broadcast({ type: 'collectEffectsClear' });
		eventEmitter.broadcast({ type: 'resultPanelHide' });
		eventEmitter.broadcast({ type: 'modeHide' });
	},
};
