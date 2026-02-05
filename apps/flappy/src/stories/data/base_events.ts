export default {
	roundStart: {
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 3,
		speedProfile: 'normal',
	},
	pipe: {
		index: 1,
		type: 'pipe',
		baseMult: 110,
	},
	fruitCollected: {
		index: 2,
		type: 'fruitCollected',
		fruit: 'apple',
		value: 10,
	},
	fruitDecor: {
		index: 3,
		type: 'fruitDecor',
		fruit: 'banana',
	},
	fruitMissed: {
		index: 4,
		type: 'fruitMissed',
		fruit: 'rotten',
		value: -10,
	},
	bonusStart: {
		index: 5,
		type: 'bonusStart',
		bonusId: 1,
		prizes: [50, 100, 200],
		pickedIndex: 1,
	},
	bonusEnd: {
		index: 6,
		type: 'bonusEnd',
		bonusId: 1,
		value: 100,
	},
	endRound: {
		index: 7,
		type: 'endRound',
		payoutMultiplier: 210,
	},
	setWin: {
		index: 8,
		type: 'setWin',
		amount: 210,
		winLevel: 1,
	},
	finalWin: {
		index: 9,
		type: 'finalWin',
		amount: 210,
	},
};
