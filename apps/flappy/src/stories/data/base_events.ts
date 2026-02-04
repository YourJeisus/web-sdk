export default {
	roundStart: {
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		gateMultipliers: [110, 120, 150, 200],
		collisionIndex: 3,
		speedProfile: 'normal',
	},
	gatePassed: {
		index: 1,
		type: 'gatePassed',
		gateIndex: 0,
		multiplier: 110,
		cumulative: 110,
	},
	collision: {
		index: 2,
		type: 'collision',
		gateIndex: 1,
	},
	setWin: {
		index: 3,
		type: 'setWin',
		amount: 110,
		winLevel: 1,
	},
	finalWin: {
		index: 4,
		type: 'finalWin',
		amount: 110,
	},
};
