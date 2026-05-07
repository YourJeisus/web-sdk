import type { BookEvent, FruitType } from './typesBookEvent';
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

const EASY_PIPES = [105, 108, 112, 118, 127, 135];
const HARD_PIPES = [110, 114, 120, 128, 138, 150, 166, 185, 210, 240];
const EXPERT_PIPES = [115, 118, 122, 127, 133, 140, 150, 162, 176, 192, 210, 230, 252, 275, 300];

// 5 pipes passed, 2 fruits, 1 decor on empty pipe
export const mockRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: EASY_PIPES,
	},
	{ index: 1, type: 'pipe', baseMult: 105 },
	{ index: 2, type: 'fruitCollected', fruit: 'apple', value: 104 },
	{ index: 3, type: 'pipe', baseMult: 108 },
	{ index: 4, type: 'pipe', baseMult: 112 },
	{ index: 5, type: 'fruitDecor', fruit: 'banana' },
	{ index: 6, type: 'pipe', baseMult: 118 },
	{ index: 7, type: 'pipe', baseMult: 127 },
	{ index: 8, type: 'fruitCollected', fruit: 'banana', value: 108 },
	{ index: 9, type: 'endRound', payoutMultiplier: 250 },
	{ index: 10, type: 'setWin', amount: 250, winLevel: 1 },
	{ index: 11, type: 'finalWin', amount: 250 },
];

// Expert mode: 8 pipes passed, 3 fruits (max), bonus round
export const mockBigRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'expert',
		pipeCount: 15,
		speedProfile: 'fast',
		pipeMultipliers: EXPERT_PIPES,
		starPipe: 4,
	},
	{ index: 1, type: 'pipe', baseMult: 115 },
	{ index: 2, type: 'pipe', baseMult: 118 },
	{ index: 3, type: 'fruitCollected', fruit: 'golden_apple', value: 1500 },
	{ index: 4, type: 'pipe', baseMult: 122 },
	{ index: 5, type: 'fruitCollected', fruit: 'star', value: 100, bonusId: 1 },
	{ index: 6, type: 'bonusStart', bonusId: 1, prizes: [500, 1500, 5000], pickedIndex: 2 },
	{ index: 7, type: 'bonusEnd', bonusId: 1, value: 5000 },
	{ index: 8, type: 'pipe', baseMult: 127 },
	{ index: 9, type: 'pipe', baseMult: 133 },
	{ index: 10, type: 'fruitDecor', fruit: 'apple' },
	{ index: 11, type: 'pipe', baseMult: 140 },
	{ index: 12, type: 'pipe', baseMult: 150 },
	{ index: 13, type: 'fruitMissed', fruit: 'rotten', value: 80 },
	{ index: 14, type: 'pipe', baseMult: 162 },
	{ index: 15, type: 'endRound', payoutMultiplier: 250000 },
	{ index: 16, type: 'setWin', amount: 250000, winLevel: 4 },
	{ index: 17, type: 'finalWin', amount: 250000 },
];

// Partial win: bird passes 3 pipes, crashes at pipe 4
// 1 fruit on pipe 1, 1 decor on pipe 3 (empty)
export const mockPartialWin: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: EASY_PIPES,
	},
	{ index: 1, type: 'pipe', baseMult: 105 },
	{ index: 2, type: 'fruitCollected', fruit: 'apple', value: 104 },
	{ index: 3, type: 'pipe', baseMult: 108 },
	{ index: 4, type: 'pipe', baseMult: 112 },
	{ index: 5, type: 'fruitDecor', fruit: 'banana' },
	{ index: 6, type: 'endRound', payoutMultiplier: 160 },
	{ index: 7, type: 'setWin', amount: 160, winLevel: 0 },
	{ index: 8, type: 'finalWin', amount: 160 },
];

// Shield feature: shield activates, absorbs a pipe crash, then flight continues.
export const mockShieldRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'hard',
		pipeCount: 10,
		speedProfile: 'fast',
		pipeMultipliers: HARD_PIPES,
		shieldUsePipe: 4,
		shieldCrashPipe: 4,
	},
	{ index: 1, type: 'shieldActivated' },
	{ index: 2, type: 'pipe', baseMult: 110 },
	{ index: 3, type: 'pipe', baseMult: 114 },
	{ index: 4, type: 'pipe', baseMult: 120 },
	{ index: 5, type: 'pipe', baseMult: 128 },
	{ index: 6, type: 'shieldUsed', pipeIndex: 4, baseMult: 138 },
	{ index: 7, type: 'pipe', baseMult: 138 },
	{ index: 8, type: 'pipe', baseMult: 150 },
	{ index: 9, type: 'pipe', baseMult: 166 },
	{ index: 10, type: 'endRound', payoutMultiplier: 661 },
	{ index: 11, type: 'setWin', amount: 661, winLevel: 1 },
	{ index: 12, type: 'finalWin', amount: 661 },
];

// Immediate crash: 0 pipes passed, crash at pipe 1, payout 0
export const mockImmediateCrash: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'easy',
		pipeCount: 6,
		speedProfile: 'normal',
		pipeMultipliers: EASY_PIPES,
	},
	{ index: 1, type: 'endRound', payoutMultiplier: 0 },
	{ index: 2, type: 'setWin', amount: 0, winLevel: 0 },
	{ index: 3, type: 'finalWin', amount: 0 },
];

const FRUIT_VALUES: Record<string, number> = {
	apple: 105,
	banana: 110,
	cherry: 125,
	strawberry: 150,
	blueberry: 220,
	golden_apple: 500,
	shield: 100,
};

export function injectFruits(book: BookEvent[], fruits: FruitType[]): BookEvent[] {
	if (fruits.length === 0) return book;

	// Clone without existing fruit/bonus events
	const stripped = book
		.filter(
			(e) =>
				!['fruitCollected', 'fruitMissed', 'fruitDecor', 'bonusStart', 'bonusEnd'].includes(
					e.type,
				),
		)
		.map((e) => ({ ...e }));

	// Find pipe event positions
	const pipeIndices: number[] = [];
	stripped.forEach((e, i) => {
		if (e.type === 'pipe') pipeIndices.push(i);
	});

	// No pipes = crash round, can't place fruits
	if (pipeIndices.length === 0) return book;

	const result = [...stripped];
	let bonusId = 0;
	let insertOffset = 0;

	fruits.forEach((fruit, fi) => {
		const pipeIdx = pipeIndices[fi % pipeIndices.length];
		const insertAt = pipeIdx + 1 + insertOffset;
		const events: BookEvent[] = [];

		if (fruit === 'star') {
			bonusId++;
			events.push({ index: 0, type: 'fruitCollected', fruit: 'star', value: 100, bonusId });
			events.push({
				index: 0,
				type: 'bonusStart',
				bonusId,
				prizes: [200, 500, 1200],
				pickedIndex: 1,
			});
			events.push({ index: 0, type: 'bonusEnd', bonusId, value: 500 });
		} else if (fruit === 'rotten' || fruit === 'poison') {
			events.push({ index: 0, type: 'fruitMissed', fruit, value: fruit === 'rotten' ? 80 : 50 });
		} else {
			events.push({
				index: 0,
				type: 'fruitCollected',
				fruit,
				value: FRUIT_VALUES[fruit] ?? 100,
			});
		}

		result.splice(insertAt, 0, ...events);
		insertOffset += events.length;
	});

	// Re-index all events
	result.forEach((e, i) => {
		e.index = i;
	});

	return result;
}
