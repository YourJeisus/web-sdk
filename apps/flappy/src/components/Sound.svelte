<script lang="ts">
	import { sound } from '../game/sound';
	import { getContext } from '../game/context';

	const context = getContext();

	context.eventEmitter.subscribeOnMount({
		roundStart: () => sound.players.once.play({ name: 'sfx_swooshing' }),
		pipePassed: () => sound.players.once.play({ name: 'sfx_point' }),
		birdFlap: () => sound.players.once.play({ name: 'sfx_wing' }),
		birdCrash: () => {
			sound.players.once.play({ name: 'sfx_hit' });
			setTimeout(() => sound.players.once.play({ name: 'sfx_die' }), 300);
		},
		soundPressGeneral: () => sound.players.once.play({ name: 'sfx_wing', forcePlay: true }),
		soundPressBet: () => sound.players.once.play({ name: 'sfx_swooshing', forcePlay: true }),
		soundOnce: ({ name, forcePlay }) =>
			sound.players.once.play({ name: name as any, forcePlay }),
	});
</script>
