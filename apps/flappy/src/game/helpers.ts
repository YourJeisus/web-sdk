/**
 * Flappy helper functions
 */

/**
 * Delay utility for animations
 */
export const delay = (ms: number): Promise<void> => {
	return new Promise((resolve) => setTimeout(resolve, ms));
};

export const seededFloat = (seed: number) => {
	const x = Math.sin(seed * 12.9898) * 43758.5453;
	return x - Math.floor(x);
};
