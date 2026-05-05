import type { BetType } from 'rgs-requests';

export type GameMode = 'easy' | 'medium' | 'hard' | 'expert';
export type SpeedProfile = 'normal' | 'fast';
export type FruitType =
	| 'apple'
	| 'banana'
	| 'cherry'
	| 'strawberry'
	| 'blueberry'
	| 'golden_apple'
	| 'shield'
	| 'star'
	| 'rotten'
	| 'poison';

export type BookEventRoundStart = {
	index: number;
	type: 'roundStart';
	mode: GameMode;
	pipeCount: number;
	speedProfile: SpeedProfile;
	pipeMultipliers?: number[];
	shieldUsePipe?: number;
	shieldCrashPipe?: number;
	starPipe?: number;
};

export type BookEventPipe = {
	index: number;
	type: 'pipe';
	baseMult: number;
	pipeIndex?: number;
	cumulative?: number;
};

export type BookEventFruitCollected = {
	index: number;
	type: 'fruitCollected';
	fruit: FruitType;
	value: number;
	bonusId?: number;
};

export type BookEventFruitMissed = {
	index: number;
	type: 'fruitMissed';
	fruit: FruitType;
	value: number;
};

export type BookEventFruitDecor = {
	index: number;
	type: 'fruitDecor';
	fruit: FruitType;
};

export type BookEventBonusStart = {
	index: number;
	type: 'bonusStart';
	bonusId: number;
	prizes: number[];
	pickedIndex: number;
};

export type BookEventBonusEnd = {
	index: number;
	type: 'bonusEnd';
	bonusId: number;
	value: number;
};

export type BookEventShieldActivated = {
	index: number;
	type: 'shieldActivated';
};

export type BookEventShieldUsed = {
	index: number;
	type: 'shieldUsed';
	pipeIndex: number;
	baseMult?: number;
};

export type BookEventShieldCrash = {
	index: number;
	type: 'shieldCrash';
	baseMult?: number;
};

export type BookEventEndRound = {
	index: number;
	type: 'endRound';
	payoutMultiplier: number;
};

export type BookEventSetWin = {
	index: number;
	type: 'setWin';
	amount: number;
	winLevel: number;
};

export type BookEventFinalWin = {
	index: number;
	type: 'finalWin';
	amount: number;
};

export type BookEvent =
	| BookEventRoundStart
	| BookEventPipe
	| BookEventFruitCollected
	| BookEventFruitMissed
	| BookEventFruitDecor
	| BookEventBonusStart
	| BookEventBonusEnd
	| BookEventShieldActivated
	| BookEventShieldUsed
	| BookEventShieldCrash
	| BookEventEndRound
	| BookEventSetWin
	| BookEventFinalWin;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
