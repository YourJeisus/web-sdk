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

// 5 pipes passed, 2 fruits, 1 decor on empty pipe
// Cumulative: 110*115*120*125*130/100^4 = 284, then fruits: *115*130/100 = 424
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
	{ index: 2, type: 'fruitCollected', fruit: 'apple', value: 115 },
	{ index: 3, type: 'pipe', baseMult: 115 },
	{ index: 4, type: 'pipe', baseMult: 120 },
	{ index: 5, type: 'fruitDecor', fruit: 'banana' },
	{ index: 6, type: 'pipe', baseMult: 125 },
	{ index: 7, type: 'pipe', baseMult: 130 },
	{ index: 8, type: 'fruitCollected', fruit: 'banana', value: 130 },
	{ index: 9, type: 'endRound', payoutMultiplier: 424 },
	{ index: 10, type: 'setWin', amount: 424, winLevel: 1 },
	{ index: 11, type: 'finalWin', amount: 424 },
];

// Expert mode: 8 pipes passed, 3 fruits (max), bonus round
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
	{ index: 2, type: 'pipe', baseMult: 155 },
	{ index: 3, type: 'fruitCollected', fruit: 'golden_apple', value: 500 },
	{ index: 4, type: 'pipe', baseMult: 160 },
	{ index: 5, type: 'fruitCollected', fruit: 'star', value: 100, bonusId: 1 },
	{ index: 6, type: 'bonusStart', bonusId: 1, prizes: [150, 200, 250], pickedIndex: 1 },
	{ index: 7, type: 'bonusEnd', bonusId: 1, value: 200 },
	{ index: 8, type: 'pipe', baseMult: 170 },
	{ index: 9, type: 'pipe', baseMult: 200 },
	{ index: 10, type: 'fruitDecor', fruit: 'apple' },
	{ index: 11, type: 'pipe', baseMult: 250 },
	{ index: 12, type: 'pipe', baseMult: 300 },
	{ index: 13, type: 'fruitMissed', fruit: 'rotten', value: 80 },
	{ index: 14, type: 'pipe', baseMult: 350 },
	{ index: 15, type: 'endRound', payoutMultiplier: 25000 },
	{ index: 16, type: 'setWin', amount: 25000, winLevel: 3 },
	{ index: 17, type: 'finalWin', amount: 25000 },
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
		pipeMultipliers: [110, 115, 120, 125, 130, 135],
	},
	{ index: 1, type: 'pipe', baseMult: 110 },
	{ index: 2, type: 'fruitCollected', fruit: 'apple', value: 115 },
	{ index: 3, type: 'pipe', baseMult: 115 },
	{ index: 4, type: 'pipe', baseMult: 120 },
	{ index: 5, type: 'fruitDecor', fruit: 'banana' },
	{ index: 6, type: 'endRound', payoutMultiplier: 175 },
	{ index: 7, type: 'setWin', amount: 175, winLevel: 0 },
	{ index: 8, type: 'finalWin', amount: 175 },
];

// Shield crash: 3 pipes, shield fruit on pipe 2, shieldCrash at pipe 4, then 2 more pipes
export const mockShieldRound: BookEvent[] = [
	{
		index: 0,
		type: 'roundStart',
		mode: 'hard',
		pipeCount: 8,
		speedProfile: 'normal',
		pipeMultipliers: [120, 130, 140, 150, 160, 170, 180, 190],
		shieldCrashPipe: 3,
	},
	{ index: 1, type: 'pipe', baseMult: 120 },
	{ index: 2, type: 'fruitCollected', fruit: 'shield', value: 100 },
	{ index: 3, type: 'pipe', baseMult: 130 },
	{ index: 4, type: 'pipe', baseMult: 140 },
	{ index: 5, type: 'shieldCrash' },
	{ index: 6, type: 'pipe', baseMult: 150 },
	{ index: 7, type: 'pipe', baseMult: 160 },
	{ index: 8, type: 'endRound', payoutMultiplier: 520 },
	{ index: 9, type: 'setWin', amount: 520, winLevel: 1 },
	{ index: 10, type: 'finalWin', amount: 520 },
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

const FRUIT_VALUES: Record<string, number> = {
	apple: 115,
	banana: 130,
	cherry: 160,
	strawberry: 200,
	blueberry: 300,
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
				prizes: [150, 200, 250],
				pickedIndex: 1,
			});
			events.push({ index: 0, type: 'bonusEnd', bonusId, value: 200 });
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
