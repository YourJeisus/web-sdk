import { createSound } from 'utils-sound';

export type SoundEffectName =
	| 'sfx_wing'
	| 'sfx_point'
	| 'sfx_hit'
	| 'sfx_die'
	| 'sfx_swooshing';

export type MusicName = 'bg_music_loop';
export type SoundName = SoundEffectName;

const sound = createSound<SoundName>();
const music = createSound<MusicName>();

export { music, sound };
