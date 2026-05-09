<script lang="ts">
	import { sound, type SoundName } from '../game/sound';
	import { getContext } from '../game/context';
	import { canPlayAudio } from '../game/soundControls';

	const context = getContext();
	const playOnce = (name: SoundName, forcePlay = false) => {
		if (!canPlayAudio()) return;
		sound.players?.once.play({ name, forcePlay });
	};

	context.eventEmitter.subscribeOnMount({
		roundStart: () => playOnce('sfx_swooshing'),
		pipePassed: () => playOnce('sfx_point'),
		birdFlap: () => playOnce('sfx_wing'),
		birdCrash: () => {
			playOnce('sfx_hit');
			setTimeout(() => playOnce('sfx_die'), 300);
		},
		soundPressGeneral: () => playOnce('sfx_wing', true),
		soundPressBet: () => playOnce('sfx_swooshing', true),
		soundOnce: ({ name, forcePlay }) => playOnce(name as SoundName, forcePlay),
	});
</script>
