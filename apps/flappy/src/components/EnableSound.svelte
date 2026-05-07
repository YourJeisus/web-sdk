<script lang="ts">
	import { onMount } from 'svelte';
	import { stateSound } from 'state-shared';

	import type { LoadedAudio } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { music, sound, type MusicName, type SoundName } from '../game/sound';
	import { syncHiddenMasterVolume } from '../game/soundControls';

	const context = getContext();

	let musicLoaded = $state(false);
	let hasAudioGesture = $state(false);

	function startBackgroundMusic() {
		if (!musicLoaded || !hasAudioGesture || stateSound.volumeValueMusic <= 0) return;
		music.players?.music.play({ name: 'bg_music_loop' });
	}

	onMount(() => {
		syncHiddenMasterVolume();

		const loadedAudio = $state.snapshot(
			context.stateApp.loadedAssets['sound'],
		) as LoadedAudio<SoundName>;
		const loadedMusic = $state.snapshot(
			context.stateApp.loadedAssets['music'],
		) as LoadedAudio<MusicName>;
		const soundHandle = sound.load(loadedAudio);
		const musicHandle = music.load(loadedMusic);
		musicLoaded = true;

		const markAudioGesture = () => {
			hasAudioGesture = true;
			startBackgroundMusic();
		};

		window.addEventListener('pointerdown', markAudioGesture, { passive: true });
		window.addEventListener('keydown', markAudioGesture);
		startBackgroundMusic();

		return () => {
			window.removeEventListener('pointerdown', markAudioGesture);
			window.removeEventListener('keydown', markAudioGesture);
			soundHandle.destroy();
			musicHandle.destroy();
		};
	});

	sound.enableEffect();
	sound.volumeEffect();
	music.enableEffect();
	music.volumeEffect();

	$effect(() => {
		syncHiddenMasterVolume();
		startBackgroundMusic();
	});
</script>
