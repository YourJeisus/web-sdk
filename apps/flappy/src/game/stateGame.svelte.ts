import type { GameMode, SpeedProfile } from './typesBookEvent';
import { BIRD_BASE_Y, GAME_HEIGHT, GAME_WIDTH } from './constants';
import { stateLayoutDerived } from './stateLayout';
import { seededFloat } from './helpers';

export type GateState = {
	index: number;
	multiplier: number;
	gapY: number;
};

export const stateGame = $state({
	mode: 'easy' as GameMode,
	speedProfile: 'normal' as SpeedProfile,
	gateMultipliers: [] as number[],
	collisionIndex: 0,
	totalGates: 0,
	currentGateIndex: -1,
	currentMultiplier: 0,
	activeGateX: 0,
	gates: [] as GateState[],
	isRoundActive: false,
	crashed: false,
	roundStartTime: 0,
	minRoundDurationMs: 0,
	birdY: BIRD_BASE_Y,
});

export const stateGameDerived = {
	gateGapForIndex: (index: number) => {
		const seed = seededFloat(index * 97 + 13);
		const minY = -GAME_HEIGHT * 0.25;
		const maxY = GAME_HEIGHT * 0.25;
		return minY + (maxY - minY) * seed;
	},
	boardLayout: () => {
		const mainLayout = stateLayoutDerived.mainLayout();
		const layoutType = stateLayoutDerived.layoutType();
		const reservedBottom = Math.min(
			mainLayout.height * 0.4,
			Math.max(240, mainLayout.height * 0.28),
		);
		const reservedTop =
			layoutType === 'portrait'
				? Math.min(160, Math.max(80, mainLayout.height * 0.12))
				: Math.min(100, Math.max(40, mainLayout.height * 0.06));
		const availableHeight = Math.max(1, mainLayout.height - reservedBottom - reservedTop);
		const scale = Math.min(mainLayout.width / GAME_WIDTH, availableHeight / GAME_HEIGHT);
		return {
			x: mainLayout.width * 0.5,
			y: reservedTop + availableHeight * 0.5,
			scale,
			width: GAME_WIDTH * scale,
			height: GAME_HEIGHT * scale,
		};
	},
};
