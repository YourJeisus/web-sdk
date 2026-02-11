import type { BookEvent } from './typesBookEvent';
import type { PipeState } from './stateGame.svelte';
import { stateGameDerived } from './stateGame.svelte';
import { gapForPipe } from './constants';

export const buildFieldPipes = (
	bookEvents: BookEvent[],
	pipeCount?: number,
	pipeMultipliers?: number[],
): PipeState[] => {
	if (pipeMultipliers && pipeMultipliers.length > 0) {
		const total = pipeCount ?? pipeMultipliers.length;
		return Array.from({ length: total }, (_, i) => ({
			index: i,
			baseMult: pipeMultipliers[i] ?? 100,
			gapY: stateGameDerived.pipeGapForIndex(i),
			gap: gapForPipe(i, total),
		}));
	}
	// Fallback: scan pipe events (old books without pipeMultipliers)
	const pipes: PipeState[] = [];
	let index = 0;
	for (const event of bookEvents) {
		if (event.type !== 'pipe') continue;
		const gapY = stateGameDerived.pipeGapForIndex(index);
		pipes.push({ index, baseMult: event.baseMult, gapY, gap: 0 });
		index += 1;
	}
	const totalPipes = pipeCount ?? pipes.length;
	while (pipes.length < totalPipes) {
		const idx = pipes.length;
		pipes.push({ index: idx, baseMult: 100, gapY: stateGameDerived.pipeGapForIndex(idx), gap: 0 });
	}
	// Assign progressive gap sizes now that we know totalPipes
	for (const pipe of pipes) {
		pipe.gap = gapForPipe(pipe.index, pipes.length);
	}
	return pipes;
};
