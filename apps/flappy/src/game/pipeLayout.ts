import type { BookEvent } from './typesBookEvent';
import type { PipeState } from './stateGame.svelte';
import { stateGameDerived } from './stateGame.svelte';

export const buildFieldPipes = (bookEvents: BookEvent[]): PipeState[] => {
	const pipes: PipeState[] = [];
	let index = 0;
	for (const event of bookEvents) {
		if (event.type !== 'pipe') continue;
		const gapY = stateGameDerived.pipeGapForIndex(index);
		pipes.push({ index, baseMult: event.baseMult, gapY });
		index += 1;
	}
	return pipes;
};
