import type { FruitType, GameMode, SpeedProfile } from './typesBookEvent';
import {
	BIRD_BASE_Y,
	BIRD_X,
	GAME_HEIGHT,
	GAME_WIDTH,
	GROUND_SURFACE_Y,
	GROUND_TILE_HEIGHT,
	PIPE_GAP_START,
	PIPE_GAP_GROUND_MARGIN,
	PIPE_GAP_CEILING_MARGIN,
	PIPE_SPACING,
	PIPE_WIDTH,
} from './constants';
import { stateLayoutDerived } from './stateLayout';
import { seededFloat } from './helpers';

export type PipeState = {
	index: number;
	baseMult: number;
	gapY: number;
	gap: number;
};

export type RoundBreakdownPipe = {
	index: number;
	value: number;
	cumulative: number;
};

export type RoundBreakdownFruit = {
	fruit: FruitType;
	value: number;
	kind: 'collected' | 'missed';
	cumulative: number;
};

export type RoundBreakdownBonus = {
	value: number;
	cumulative: number;
};

export type RoundBreakdown = {
	pipes: RoundBreakdownPipe[];
	fruits: RoundBreakdownFruit[];
	bonuses: RoundBreakdownBonus[];
};

export const createEmptyRoundBreakdown = (): RoundBreakdown => ({
	pipes: [],
	fruits: [],
	bonuses: [],
});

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
	continueResolve: (() => void) | null;
	continueRequested: boolean;
};

export type CrashPlan = 'pipe' | 'ground' | 'topEdge' | 'bottomEdge';

export type CrashContact =
	| {
			type: 'pipe';
			side: 'top' | 'bottom';
			pipeIndex: number;
			birdY: number;
			gapTop: number;
			gapBottom: number;
			pipeLeft: number;
			pipeRight: number;
			overlapX: boolean;
			valid: true;
	  }
	| {
			type: 'ground';
			birdY: number;
			groundY: number;
			valid: true;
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
	roundBreakdown: createEmptyRoundBreakdown(),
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
		continueResolve: null,
		continueRequested: false,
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
	crashMode: null as CrashPlan | null,
	crashPlan: null as CrashPlan | null,
	crashContact: null as CrashContact | null,
	crashValidContact: false,
	crashPipeIndex: -1,
	worldPaused: false,
	terminalWorldPaused: false,
	shieldAvailable: false,
	shieldArmored: false,
	shieldRecoveryActive: false,
	shieldGlowAlpha: 0,
	shieldUsePipeIndex: null as number | null,
	shieldUsedPipeIndex: null as number | null,
	shieldPrePipes: 0,
	shieldPostPipes: 0,
	spaceHoldTurboActive: false,
	roundSeed: 1,
	speedMultiplier: 1,
});

// Desktop pipe spacing: 1.5x wider than mobile/portrait
const DESKTOP_PIPE_SPACING_MULT = 1.5;

export const stateGameDerived = {
	/** Effective pipe spacing — 1.5x on desktop/landscape/tablet, base on portrait */
	pipeSpacing: (): number => {
		const lt = stateLayoutDerived.layoutType();
		return lt === 'portrait' ? PIPE_SPACING : PIPE_SPACING * DESKTOP_PIPE_SPACING_MULT;
	},
	firstPipeStartX: (): number => {
		const spacing = stateGameDerived.pipeSpacing();
		const defaultX = BIRD_X + spacing;
		if (stateLayoutDerived.layoutType() !== 'portrait') return defaultX;
		const mainLayout = stateLayoutDerived.mainLayout();
		const boardLayout = stateGameDerived.boardLayout();
		const visibleHalfW = mainLayout.width / (2 * boardLayout.scale);
		return Math.min(defaultX, visibleHalfW - PIPE_WIDTH * 0.15);
	},
	pipeGapForIndex: (index: number) => {
		const seed = seededFloat(index * 97 + 13 + stateGame.roundSeed);
		const halfGap = PIPE_GAP_START / 2;
		// Gap top must stay below ceiling + margin; gap bottom must stay above ground - margin
		const minY = -GAME_HEIGHT / 2 + PIPE_GAP_CEILING_MARGIN + halfGap;
		const maxY = GROUND_SURFACE_Y - PIPE_GAP_GROUND_MARGIN - halfGap;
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
		// Visible game height: from ceiling to ground surface (ground extends below)
		const visibleGameHeight = GAME_HEIGHT / 2 + GROUND_SURFACE_Y;
		const scale = Math.min(mainLayout.width / GAME_WIDTH, availableHeight / visibleGameHeight);

		// Anchor ground strip bottom to canvas bottom:
		// Convert canvas bottom to design-space Y, then position so
		// (GROUND_SURFACE_Y + GROUND_TILE_HEIGHT) maps there.
		const pivotY = mainLayout.height * mainLayout.anchor;
		const canvasBottomDesignY = pivotY + mainLayout.y / mainLayout.scale;
		const y = canvasBottomDesignY - (GROUND_SURFACE_Y + GROUND_TILE_HEIGHT) * scale;

		return {
			x: mainLayout.width * 0.5,
			y,
			scale,
			width: GAME_WIDTH * scale,
			height: visibleGameHeight * scale,
		};
	},
};
