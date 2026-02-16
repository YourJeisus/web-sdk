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
	birdAnim0: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_anim_0.png', import.meta.url).href,
		preload: true,
	},
	birdAnim1: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_anim_1.png', import.meta.url).href,
		preload: true,
	},
	birdAnim2: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_anim_2.png', import.meta.url).href,
		preload: true,
	},
	birdAnim3: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_anim_3.png', import.meta.url).href,
		preload: true,
	},
	birdArmor: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_armor.png', import.meta.url).href,
		preload: true,
	},
	birdDie: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bird_die.png', import.meta.url).href,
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
	tableWin: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/table_win.png', import.meta.url).href,
		preload: true,
	},
	bonusTitle: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/bonus.png', import.meta.url).href,
		preload: true,
	},
	font0: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_0.png', import.meta.url).href,
		preload: true,
	},
	font1: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_1.png', import.meta.url).href,
		preload: true,
	},
	font2: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_2.png', import.meta.url).href,
		preload: true,
	},
	font3: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_3.png', import.meta.url).href,
		preload: true,
	},
	font4: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_4.png', import.meta.url).href,
		preload: true,
	},
	font5: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_5.png', import.meta.url).href,
		preload: true,
	},
	font6: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_6.png', import.meta.url).href,
		preload: true,
	},
	font7: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_7.png', import.meta.url).href,
		preload: true,
	},
	font8: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_8.png', import.meta.url).href,
		preload: true,
	},
	font9: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_9.png', import.meta.url).href,
		preload: true,
	},
	fontDot: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_dot.png', import.meta.url).href,
		preload: true,
	},
	fontX: {
		type: 'sprite' as const,
		src: new URL('../../static/assets/sprites/font_x.png', import.meta.url).href,
		preload: true,
	},
	sound: {
		type: 'audio' as const,
		src: new URL('../../static/assets/audio/sounds.json', import.meta.url).href,
		preload: true,
	},
} as const;
