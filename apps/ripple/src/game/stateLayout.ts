import { createLayout } from 'utils-layout';

/**
 * Layout configuration for RIPPLE game
 *
 * The game uses a grid of 800x600 units for physics,
 * but the visual layout adapts to different screen sizes.
 */
export const { stateLayout, stateLayoutDerived } = createLayout({
	backgroundRatio: {
		normal: 800 / 600, // 4:3 ratio matching physics grid
		portrait: 600 / 800, // Inverted for portrait mode
	},
	mainSizesMap: {
		desktop: { width: 1200, height: 900 },
		tablet: { width: 900, height: 900 },
		landscape: { width: 1200, height: 675 },
		portrait: { width: 675, height: 1200 },
	},
});
