import type { BookEvent } from './typesBookEvent';
import { demoBooks } from './demoBooks';

let demoBookIndex = 0;
let shuffledBooks = [...demoBooks];

const shuffleArray = <T>(arr: T[]): T[] => {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
};

shuffleArray(shuffledBooks);

export const getRandomDemoBook = (): BookEvent[] => {
	if (demoBookIndex >= shuffledBooks.length) {
		demoBookIndex = 0;
		shuffleArray(shuffledBooks);
	}
	return shuffledBooks[demoBookIndex++];
};

export const mockRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: [110, 115, 120, 125, 130, 135],
	},
	{ index: 1, type: 'pipe', baseMult: 110 },
	{ index: 2, type: 'fruitDecor', fruit: 'banana' },
	{ index: 3, type: 'fruitCollected', fruit: 'apple', value: 105 },
	{ index: 4, type: 'pipe', baseMult: 115 },
	{ index: 5, type: 'fruitCollected', fruit: 'banana', value: 110 },
	{ index: 6, type: 'pipe', baseMult: 120 },
	{ index: 7, type: 'fruitDecor', fruit: 'strawberry' },
	{ index: 8, type: 'fruitCollected', fruit: 'cherry', value: 125 },
	{ index: 9, type: 'pipe', baseMult: 125 },
	{ index: 10, type: 'fruitCollected', fruit: 'strawberry', value: 150 },
	{ index: 11, type: 'pipe', baseMult: 130 },
	{ index: 12, type: 'fruitDecor', fruit: 'apple' },
	{ index: 13, type: 'fruitCollected', fruit: 'golden_apple', value: 500 },
	{ index: 14, type: 'pipe', baseMult: 135 },
	{ index: 15, type: 'endRound', payoutMultiplier: 3606 },
	{ index: 16, type: 'setWin', amount: 3606, winLevel: 2 },
	{ index: 17, type: 'finalWin', amount: 3606 },
];

export const mockBigRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'expert',
		pipeCount: 10,
		speedProfile: 'fast',
		pipeMultipliers: [150, 155, 160, 170, 200, 250, 300, 350, 150, 155],
	},
	{ index: 1, type: 'pipe', baseMult: 150 },
	{ index: 2, type: 'fruitDecor', fruit: 'apple' },
	{ index: 3, type: 'fruitCollected', fruit: 'apple', value: 105 },
	{ index: 4, type: 'pipe', baseMult: 155 },
	{ index: 5, type: 'fruitCollected', fruit: 'banana', value: 110 },
	{ index: 6, type: 'pipe', baseMult: 160 },
	{ index: 7, type: 'fruitCollected', fruit: 'blueberry', value: 200 },
	{ index: 8, type: 'pipe', baseMult: 170 },
	{ index: 9, type: 'fruitCollected', fruit: 'golden_apple', value: 500 },
	{ index: 10, type: 'pipe', baseMult: 200 },
	{ index: 11, type: 'fruitCollected', fruit: 'star', value: 100, bonusId: 1 },
	{ index: 12, type: 'bonusStart', bonusId: 1, prizes: [150, 200, 250], pickedIndex: 1 },
	{ index: 13, type: 'bonusEnd', bonusId: 1, value: 200 },
	{ index: 14, type: 'pipe', baseMult: 250 },
	{ index: 15, type: 'fruitMissed', fruit: 'rotten', value: 90 },
	{ index: 16, type: 'pipe', baseMult: 300 },
	{ index: 17, type: 'fruitMissed', fruit: 'poison', value: 50 },
	{ index: 18, type: 'pipe', baseMult: 350 },
	{ index: 19, type: 'endRound', payoutMultiplier: 25000 },
	{ index: 20, type: 'setWin', amount: 25000, winLevel: 3 },
	{ index: 21, type: 'finalWin', amount: 25000 },
];

// Partial win: bird passes 3 pipes, crashes at pipe 4
// Cumulative: 110 * 115 * 120 / 100^2 = 151 (with fruits: ~159)
export const mockPartialWin: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: [110, 115, 120, 125, 130, 135],
	},
	{ index: 1, type: 'pipe', baseMult: 110 },
	{ index: 2, type: 'fruitCollected', fruit: 'apple', value: 105 },
	{ index: 3, type: 'pipe', baseMult: 115 },
	{ index: 4, type: 'fruitDecor', fruit: 'banana' },
	{ index: 5, type: 'pipe', baseMult: 120 },
	{ index: 6, type: 'fruitCollected', fruit: 'banana', value: 110 },
	{ index: 7, type: 'endRound', payoutMultiplier: 175 },
	{ index: 8, type: 'setWin', amount: 175, winLevel: 0 },
	{ index: 9, type: 'finalWin', amount: 175 },
];

// Immediate crash: 0 pipes passed, crash at pipe 1, payout 0
export const mockImmediateCrash: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: [110, 115, 120, 125, 130, 135],
	},
	{ index: 1, type: 'endRound', payoutMultiplier: 0 },
	{ index: 2, type: 'setWin', amount: 0, winLevel: 0 },
	{ index: 3, type: 'finalWin', amount: 0 },
];
