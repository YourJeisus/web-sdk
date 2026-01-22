/**
 * RIPPLE Helper Functions
 */

/**
 * Delay utility for animations
 */
export const delay = (ms: number): Promise<void> => {
	return new Promise((resolve) => setTimeout(resolve, ms));
};
