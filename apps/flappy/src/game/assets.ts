/**
 * Flappy Multiplier Assets
 *
 * Asset definitions for sprites, fonts, and sounds.
 * Individual sprites loaded as PIXI.Texture via pixi-svelte asset pipeline.
 */

export default {
	bg: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bg.png', import.meta.url).href,
		preload: true,
	},
	bird: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird.png', import.meta.url).href,
		preload: true,
	},
	pipe: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/pipe.png', import.meta.url).href,
		preload: true,
	},
	pipePart: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/pipe_part.png', import.meta.url).href,
		preload: true,
	},
	ground: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/ground.png', import.meta.url).href,
		preload: true,
	},
	cardBack: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/card_back.png', import.meta.url).href,
		preload: true,
	},
	cardFront: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/card_front.png', import.meta.url).href,
		preload: true,
	},
	fruitApple: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_apple.png', import.meta.url).href,
		preload: true,
	},
	fruitBanana: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_banana.png', import.meta.url).href,
		preload: true,
	},
	fruitStrawberry: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_strawberry.png', import.meta.url).href,
		preload: true,
	},
	fruitStar: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_star.png', import.meta.url).href,
		preload: true,
	},
	fruitGoldenApple: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_golden_apple.png', import.meta.url).href,
		preload: true,
	},
	fruitShield: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_shield.png', import.meta.url).href,
		preload: true,
	},
	fruitRotten: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_rotten.png', import.meta.url).href,
		preload: true,
	},
	fruitPoison: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/fruit_poison.png', import.meta.url).href,
		preload: true,
	},
	sound: {
		type: 'audio' as const,
		src: new URL('../../static/assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
