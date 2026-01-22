/**
 * RIPPLE Game State
 *
 * Svelte 5 reactive state for game-specific data.
 */

import { stateBet } from 'state-shared';
import type { IslandData, GameMode, Position } from './typesBookEvent';
import { stateLayoutDerived } from './stateLayout';
import { GRID, WIN_LEVEL_THRESHOLDS } from './constants';

// Island state for rendering
export type IslandState = IslandData & {
	status: 'idle' | 'moving' | 'collected' | 'lost';
	currentPosition: Position;
};

/**
 * Main game state
 */
export const stateGame = $state({
	// Current game mode
	mode: 'storm' as GameMode,

	// Islands in the current round
	islands: [] as IslandState[],

	// Collected islands in current round
	collectedIslands: [] as IslandData[],

	// Drop parameters
	dropPoint: null as Position | null,
	force: 0,

	// Golden wave active
	isGoldenWave: false,

	// Current multiplier/win amount
	currentMultiplier: 0,

	// Combo info
	comboMultiplier: 1,
	comboType: null as string | null,

	// Star bonus active
	hasStarBonus: false,

	// Round state
	isRoundActive: false,

	// Demo mode interactive state
	demo: {
		// User-selected drop point (null = not selected yet)
		selectedDropPoint: null as Position | null,
		// User-selected force (1-10)
		selectedForce: 7,
		// Demo phase: 'idle' = no islands, 'ready' = islands shown, waiting for throw, 'playing' = animation
		phase: 'idle' as 'idle' | 'ready' | 'playing',
	},
});

/**
 * Derived state helpers
 */
export const stateGameDerived = {
	/**
	 * Get layout for the game board (scaled to fit screen)
	 */
	boardLayout: () => {
		const mainLayout = stateLayoutDerived.mainLayout();
		const scale = Math.min(mainLayout.width / GRID.WIDTH, mainLayout.height / GRID.HEIGHT) * 0.85;

		return {
			x: mainLayout.width * 0.5,
			y: mainLayout.height * 0.5,
			scale,
			width: GRID.WIDTH * scale,
			height: GRID.HEIGHT * scale,
		};
	},

	/**
	 * Convert physics position to screen position
	 */
	physicsToScreen: (pos: Position): Position => {
		const board = stateGameDerived.boardLayout();
		return {
			x: board.x + (pos.x - GRID.WIDTH / 2) * board.scale,
			y: board.y + (pos.y - GRID.HEIGHT / 2) * board.scale,
		};
	},

	/**
	 * Convert screen position to physics position
	 */
	screenToPhysics: (pos: Position): Position => {
		const board = stateGameDerived.boardLayout();
		return {
			x: (pos.x - board.x) / board.scale + GRID.WIDTH / 2,
			y: (pos.y - board.y) / board.scale + GRID.HEIGHT / 2,
		};
	},

	/**
	 * Get island by ID
	 */
	getIslandById: (id: string): IslandState | undefined => {
		return stateGame.islands.find((island) => island.id === id);
	},

	/**
	 * Calculate win level from multiplier
	 */
	getWinLevel: (multiplier: number): 0 | 1 | 2 | 3 | 4 => {
		if (multiplier >= WIN_LEVEL_THRESHOLDS.MEGA) return 4;
		if (multiplier >= WIN_LEVEL_THRESHOLDS.BIG) return 3;
		if (multiplier >= WIN_LEVEL_THRESHOLDS.MEDIUM) return 2;
		if (multiplier >= WIN_LEVEL_THRESHOLDS.SMALL) return 1;
		return 0;
	},

	/**
	 * Get total collected value (before multipliers)
	 */
	totalCollectedValue: (): number => {
		return stateGame.collectedIslands
			.filter((island) => island.type !== 'STAR')
			.reduce((sum, island) => sum + island.value, 0);
	},

	/**
	 * Check if any collected island is a STAR
	 */
	hasCollectedStar: (): boolean => {
		return stateGame.collectedIslands.some((island) => island.type === 'STAR');
	},

	/**
	 * Get player shore Y position in screen coordinates
	 */
	playerShoreY: (): number => {
		const board = stateGameDerived.boardLayout();
		return board.y + (GRID.PLAYER_SHORE_Y - GRID.HEIGHT / 2) * board.scale;
	},
};
