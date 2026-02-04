import type { BookEvent } from './typesBookEvent';

export const mockRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		gateMultipliers: [110, 120, 150, 200],
		collisionIndex: 3,
		speedProfile: 'normal',
	},
	{ index: 1, type: 'gatePassed', gateIndex: 0, multiplier: 110, cumulative: 110 },
	{ index: 2, type: 'gatePassed', gateIndex: 1, multiplier: 120, cumulative: 230 },
	{ index: 3, type: 'gatePassed', gateIndex: 2, multiplier: 150, cumulative: 380 },
	{ index: 4, type: 'collision', gateIndex: 3 },
	{ index: 5, type: 'setWin', amount: 380, winLevel: 2 },
	{ index: 6, type: 'finalWin', amount: 380 },
];

export const mockBigRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'expert',
		gateMultipliers: [150, 200, 300, 500, 800],
		collisionIndex: 5,
		speedProfile: 'fast',
	},
	{ index: 1, type: 'gatePassed', gateIndex: 0, multiplier: 150, cumulative: 150 },
	{ index: 2, type: 'gatePassed', gateIndex: 1, multiplier: 200, cumulative: 350 },
	{ index: 3, type: 'gatePassed', gateIndex: 2, multiplier: 300, cumulative: 650 },
	{ index: 4, type: 'gatePassed', gateIndex: 3, multiplier: 500, cumulative: 1150 },
	{ index: 5, type: 'gatePassed', gateIndex: 4, multiplier: 800, cumulative: 1950 },
	{ index: 6, type: 'setWin', amount: 1950, winLevel: 3 },
	{ index: 7, type: 'finalWin', amount: 1950 },
];
