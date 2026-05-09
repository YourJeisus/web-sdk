/**
 * Flappy Multiplier Assets
 *
 * Asset definitions for sprites, fonts, and sounds.
 * Individual sprites loaded as PIXI.Texture via pixi-svelte asset pipeline.
 */

import type { LoadedAudio } from 'pixi-svelte';

import { assetUrl, staticUrl } from './assetUrl';

type SoundEffectName = 'sfx_wing' | 'sfx_point' | 'sfx_hit' | 'sfx_die' | 'sfx_swooshing';
type MusicName = 'bg_music_loop';

export const soundManifest: LoadedAudio<SoundEffectName> = {
	src: [staticUrl('assets/audio/sounds.ogg'), staticUrl('assets/audio/sounds.mp3')],
	sprite: {
		sfx_wing: [0, 341],
		sfx_point: [2000, 1000],
		sfx_hit: [4000, 550],
		sfx_die: [6000, 759],
		sfx_swooshing: [8000, 2000],
	},
	config: {
		sfx_wing: { volume: 1 },
		sfx_point: { volume: 1 },
		sfx_hit: { volume: 1 },
		sfx_die: { volume: 1 },
		sfx_swooshing: { volume: 1 },
	},
};

export const musicManifest: LoadedAudio<MusicName> = {
	src: [staticUrl('assets/audio/bg_music_loop.mp3')],
	sprite: {
		bg_music_loop: [0, 167237, true],
	},
	config: {
		bg_music_loop: { volume: 0.55 },
	},
};

export default {
	bg: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bg.png'),
		preload: true,
	},
	birdAnim0: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_anim_0.png'),
		preload: true,
	},
	birdAnim1: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_anim_1.png'),
		preload: true,
	},
	birdAnim2: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_anim_2.png'),
		preload: true,
	},
	birdAnim3: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_anim_3.png'),
		preload: true,
	},
	birdArmor: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_armor.png'),
		preload: true,
	},
	birdDie: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bird_die.png'),
		preload: true,
	},
	pipe: {
		type: 'sprite' as const,
		src: assetUrl('sprites/pipe.png'),
		preload: true,
	},
	pipePart: {
		type: 'sprite' as const,
		src: assetUrl('sprites/pipe_part.png'),
		preload: true,
	},
	ground: {
		type: 'sprite' as const,
		src: assetUrl('sprites/ground.png'),
		preload: true,
	},
	cardBack: {
		type: 'sprite' as const,
		src: assetUrl('sprites/card_back.png'),
		preload: true,
	},
	cardFront: {
		type: 'sprite' as const,
		src: assetUrl('sprites/card_front.png'),
		preload: true,
	},
	fruitApple: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_apple.png'),
		preload: true,
	},
	fruitBanana: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_banana.png'),
		preload: true,
	},
	fruitCherry: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_cherry.png'),
		preload: true,
	},
	fruitStrawberry: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_strawberry.png'),
		preload: true,
	},
	fruitBlueberry: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_blueberry.png'),
		preload: true,
	},
	fruitStar: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_star.png'),
		preload: true,
	},
	fruitGoldenApple: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_golden_apple.png'),
		preload: true,
	},
	fruitShield: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_shield.png'),
		preload: true,
	},
	fruitRotten: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_rotten.png'),
		preload: true,
	},
	fruitPoison: {
		type: 'sprite' as const,
		src: assetUrl('sprites/fruit_poison.png'),
		preload: true,
	},
	tableWin: {
		type: 'sprite' as const,
		src: assetUrl('sprites/table_win.png'),
		preload: true,
	},
	bonusTitle: {
		type: 'sprite' as const,
		src: assetUrl('sprites/bonus.png'),
		preload: true,
	},
	font0: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_0.png'),
		preload: true,
	},
	font1: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_1.png'),
		preload: true,
	},
	font2: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_2.png'),
		preload: true,
	},
	font3: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_3.png'),
		preload: true,
	},
	font4: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_4.png'),
		preload: true,
	},
	font5: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_5.png'),
		preload: true,
	},
	font6: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_6.png'),
		preload: true,
	},
	font7: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_7.png'),
		preload: true,
	},
	font8: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_8.png'),
		preload: true,
	},
	font9: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_9.png'),
		preload: true,
	},
	fontDot: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_dot.png'),
		preload: true,
	},
	fontX: {
		type: 'sprite' as const,
		src: assetUrl('sprites/font_x.png'),
		preload: true,
	},
} as const;
