/**
 * RIPPLE Game Constants
 *
 * Core game configuration matching the math engine specifications.
 */

// Grid dimensions (physics space)
export const GRID = {
	WIDTH: 800,
	HEIGHT: 600,
	PLAYER_SHORE_Y: 550,
	OPPONENT_SHORE_Y: 50,
} as const;

// Visual sizes
export const ISLAND_SIZE = 60;
export const WAVE_RING_COUNT = 5;
export const WAVE_RING_DELAY = 100; // ms between rings

// Island type configurations
export const ISLAND_CONFIG = {
	COIN: {
		color: 0xffd700, // Gold
		label: 'Coin',
	},
	GOLD: {
		color: 0xdaa520, // Goldenrod
		label: 'Gold',
	},
	DIAMOND: {
		color: 0x00ffff, // Cyan
		label: 'Diamond',
	},
	STAR: {
		color: 0xffff00, // Yellow
		label: 'Star',
	},
	CHEST: {
		color: 0x8b4513, // Saddle Brown
		label: 'Chest',
	},
	ANCHOR: {
		color: 0x696969, // Dim Gray
		label: 'Anchor',
	},
} as const;

// Water colors by mode
export const WATER_COLORS = {
	calm: {
		top: 0x87ceeb, // Sky blue
		bottom: 0x4682b4, // Steel blue
	},
	storm: {
		top: 0x4682b4, // Steel blue
		bottom: 0x2f4f4f, // Dark slate gray
	},
	tsunami: {
		top: 0x2f4f4f, // Dark slate gray
		bottom: 0x191970, // Midnight blue
	},
} as const;

// Animation durations (ms)
export const ANIMATION = {
	WAVE_DURATION: 2000,
	ISLAND_MOVE_DURATION: 1500,
	COLLECT_EFFECT_DURATION: 800,
	RESULT_SHOW_DELAY: 500,
	RESULT_HIDE_DELAY: 2000,
	BOB_DURATION: 2000, // Island bobbing animation
} as const;

// Win levels for celebration effects
export const WIN_LEVELS = {
	NONE: 0,
	SMALL: 1,
	MEDIUM: 2,
	BIG: 3,
	MEGA: 4,
} as const;

// Win level thresholds (multiplier values)
export const WIN_LEVEL_THRESHOLDS = {
	SMALL: 2, // 2x+
	MEDIUM: 10, // 10x+
	BIG: 50, // 50x+
	MEGA: 200, // 200x+
} as const;

// Force range by mode
export const FORCE_RANGE = {
	calm: { min: 5, max: 7 },
	storm: { min: 6, max: 8 },
	tsunami: { min: 7, max: 10 },
} as const;

// Island count range by mode
export const ISLAND_COUNT_RANGE = {
	calm: { min: 8, max: 10 },
	storm: { min: 10, max: 13 },
	tsunami: { min: 12, max: 15 },
} as const;
