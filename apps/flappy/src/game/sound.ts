import { createSound } from 'utils-sound';

export type SoundEffectName =
	| 'sfx_wing'
	| 'sfx_point'
	| 'sfx_hit'
	| 'sfx_die'
	| 'sfx_swooshing';

export type SoundName = SoundEffectName;

const sound = createSound<SoundName>();

export { sound };
