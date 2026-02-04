import type { BetType } from 'rgs-requests';

export type GameMode = 'easy' | 'medium' | 'hard' | 'expert';
export type SpeedProfile = 'normal' | 'fast';

export type BookEventRoundStart = {
	index: number;
	type: 'roundStart';
	mode: GameMode;
	gateMultipliers: number[];
	collisionIndex: number;
	speedProfile: SpeedProfile;
};

export type BookEventGatePassed = {
	index: number;
	type: 'gatePassed';
	gateIndex: number;
	multiplier: number;
	cumulative: number;
};

export type BookEventCollision = {
	index: number;
	type: 'collision';
	gateIndex: number;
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
	| BookEventGatePassed
	| BookEventCollision
	| BookEventSetWin
	| BookEventFinalWin;

export type Bet = BetType<BookEvent>;
export type BookEventOfType<T> = Extract<BookEvent, { type: T }>;
export type BookEventContext = { bookEvents: BookEvent[] };
