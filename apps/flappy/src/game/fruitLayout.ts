import type { BookEvent } from './typesBookEvent';
import type { FruitState } from './stateGame.svelte';
import { stateGameDerived } from './stateGame.svelte';
import { GAME_HEIGHT, PIPE_GAP, PIPE_SPACING } from './constants';
import { seededFloat } from './helpers';

export const inferPipeCount = (bookEvents: BookEvent[]) => {
	const roundStart = bookEvents.find((event) => event.type === 'roundStart');
	if (roundStart && roundStart.type === 'roundStart') return roundStart.pipeCount;
	return bookEvents.filter((event) => event.type === 'pipe').length;
};

export const buildFieldFruits = (bookEvents: BookEvent[], pipeCountOverride?: number): FruitState[] => {
	const pipeCount = pipeCountOverride ?? inferPipeCount(bookEvents);
	const fruits: FruitState[] = [];
	let pipeIndex = -1;
	let id = 0;
	const slotCounts = Array.from({ length: Math.max(0, pipeCount) }, () => 0);
	for (const event of bookEvents) {
		if (event.type === 'pipe') {
			pipeIndex += 1;
			continue;
		}

		if (
			event.type !== 'fruitCollected' &&
			event.type !== 'fruitMissed' &&
			event.type !== 'fruitDecor'
		) {
			continue;
		}

		if (pipeIndex < 0) continue;

		const slotIndex = slotCounts[pipeIndex] ?? 0;
		slotCounts[pipeIndex] = slotIndex + 1;

		const jitterX = (seededFloat(event.index * 29 + 5) - 0.5) * 90;
		const gapY = stateGameDerived.pipeGapForIndex(pipeIndex);
		const jitterY = (seededFloat(event.index * 17 + 11) - 0.5) * (PIPE_GAP * 0.55);
		const slotOffset = (slotIndex - 0.5) * 16;
		const decorXJitter = (seededFloat(event.index * 31 + 19) - 0.5) * PIPE_SPACING * 0.5;
		const decorY = (seededFloat(event.index * 23 + 7) - 0.5) * GAME_HEIGHT * 0.7;

		fruits.push({
			id,
			eventIndex: event.index,
			pipeIndex,
			slotIndex,
			fruit: event.fruit,
			value: event.type === 'fruitDecor' ? 0 : event.value,
			kind: event.type === 'fruitMissed' ? 'missed' : event.type === 'fruitDecor' ? 'decor' : 'collected',
			x:
				event.type === 'fruitDecor'
					? PIPE_SPACING * 0.5 + decorXJitter
					: jitterX + slotOffset,
			y: event.type === 'fruitDecor' ? decorY : gapY + jitterY,
		});

		id += 1;
	}

	return fruits;
};
