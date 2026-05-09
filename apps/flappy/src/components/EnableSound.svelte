<script lang="ts">
	import { onMount } from 'svelte';
	import { stateSound } from 'state-shared';

	import { music, sound } from '../game/sound';
	import { musicManifest, soundManifest } from '../game/assets';
	import { markAudioGestureReceived, syncHiddenMasterVolume } from '../game/soundControls';

	let musicLoaded = $state(false);
	let hasAudioGesture = $state(false);

	function startBackgroundMusic() {
		if (!musicLoaded || !hasAudioGesture || stateSound.volumeValueMusic <= 0) return;
		music.players?.music.play({ name: 'bg_music_loop' });
	}

	async function resumeAudioContext() {
		await Promise.all([sound.resumeAudioContext(), music.resumeAudioContext()]);
	}

	onMount(() => {
		syncHiddenMasterVolume();

		const markAudioGesture = () => {
			markAudioGestureReceived();
			hasAudioGesture = true;
			void resumeAudioContext().finally(startBackgroundMusic);
		};

		const soundHandle = sound.load(soundManifest);
		const musicHandle = music.load(musicManifest);
		musicLoaded = true;

		window.addEventListener('pointerdown', markAudioGesture, { capture: true, passive: true });
		window.addEventListener('keydown', markAudioGesture, true);

		return () => {
			window.removeEventListener('pointerdown', markAudioGesture, true);
			window.removeEventListener('keydown', markAudioGesture, true);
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
