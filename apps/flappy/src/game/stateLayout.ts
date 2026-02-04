import { createLayout } from 'utils-layout';
import { GAME_WIDTH, GAME_HEIGHT } from './constants';

export const { stateLayout, stateLayoutDerived } = createLayout({
	backgroundRatio: {
		normal: 16 / 9,
		portrait: 9 / 16,
	},
	mainSizesMap: {
		desktop: { width: 1920, height: 1080 },
		tablet: { width: 1600, height: 1080 },
		landscape: { width: 1600, height: 900 },
		portrait: { width: 900, height: 1600 },
	},
});
