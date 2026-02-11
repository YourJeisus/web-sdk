import type { GameMode, SpeedProfile } from './typesBookEvent';
import { BIRD_BASE_Y, GAME_HEIGHT, GAME_WIDTH } from './constants';
import { stateLayoutDerived } from './stateLayout';
import { seededFloat } from './helpers';

export type PipeState = {
	index: number;
	baseMult: number;
	gapY: number;
	gap: number;
};

export type BonusPhase = 'hidden' | 'picking' | 'reveal' | 'result';

export type BonusState = {
	active: boolean;
	bonusId: number;
	prizes: number[];
	pickedIndex: number;
	value: number;
	phase: BonusPhase;
	playerPick: number;
	displayValues: number[];
	pickResolve: (() => void) | null;
};

export const stateGame = $state({
	mode: 'easy' as GameMode,
	speedProfile: 'normal' as SpeedProfile,
	pipeCount: 0,
	currentPipeIndex: -1,
	pipesPassed: 0,
	currentMultiplier: 100,
	fruitCollected: 0,
	fruitMissed: 0,
	fruitDecor: 0,
	activePipeX: 0,
	pipes: [] as PipeState[],
	bonus: {
		active: false,
		bonusId: 0,
		prizes: [],
		pickedIndex: -1,
		value: 0,
		phase: 'hidden',
		playerPick: -1,
		displayValues: [],
		pickResolve: null,
	} as BonusState,
	isRoundActive: false,
	crashed: false,
	roundStartTime: 0,
	minRoundDurationMs: 0,
	birdBaseY: BIRD_BASE_Y,
	birdTargetY: BIRD_BASE_Y,
	birdOffsetY: 0,
	birdY: BIRD_BASE_Y,
	crashTargetY: null as number | null,
	crashStartTime: 0,
	crashDirection: 0 as -1 | 0 | 1,
	crashMode: null as 'body' | 'edge' | 'ground' | null,
	roundSeed: 0,
	speedMultiplier: 1,
});

export const stateGameDerived = {
	pipeGapForIndex: (index: number) => {
		const seed = seededFloat(index * 97 + 13 + stateGame.roundSeed);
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
