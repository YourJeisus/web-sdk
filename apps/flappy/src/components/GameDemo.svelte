<script lang="ts">
	/**
	 * Flappy Multiplier demo wrapper.
	 * Uses generated books to play rounds with realistic graduated crash/win behavior.
	 */
	import { onMount } from 'svelte';
	import Game from './Game.svelte';
	import { playBookEvents } from '../game/utils';
	import {
		mockBigRound,
		mockPartialWin,
		mockImmediateCrash,
		getRandomDemoBook,
	} from '../game/mockData';
	import { stateGame } from '../game/stateGame.svelte';
	import { stateApp } from '../game/stateApp';
	import { stateLayout } from '../game/stateLayout';

	let playing = $state(false);
	let rounds = $state(0);
	let wins = $state(0);

	onMount(() => {
		stateApp.loaded = true;
		stateApp.progress = 100;
		setTimeout(() => {
			stateLayout.showLoadingScreen = false;
		}, 0);
	});

	const playRound = async () => {
		if (playing) return;
		playing = true;
		const book = getRandomDemoBook();
		await playBookEvents(book);
		rounds += 1;
		const endRound = book.find((e) => e.type === 'endRound');
		if (endRound?.type === 'endRound' && endRound.payoutMultiplier > 0) {
			wins += 1;
		}
		playing = false;
	};

	const playBigRound = async () => {
		if (playing) return;
		playing = true;
		await playBookEvents(mockBigRound);
		rounds += 1;
		wins += 1;
		playing = false;
	};

	const playPartialWin = async () => {
		if (playing) return;
		playing = true;
		await playBookEvents(mockPartialWin);
		rounds += 1;
		wins += 1;
		playing = false;
	};

	const playCrash = async () => {
		if (playing) return;
		playing = true;
		await playBookEvents(mockImmediateCrash);
		rounds += 1;
		playing = false;
	};
</script>

<Game />

<div class="demo-controls">
	<button type="button" onclick={playRound} disabled={playing}>PLAY</button>
	<button type="button" onclick={playBigRound} disabled={playing}>BIG WIN</button>
	<button type="button" onclick={playPartialWin} disabled={playing}>PARTIAL</button>
	<button type="button" onclick={playCrash} disabled={playing}>CRASH</button>
	{#if rounds > 0}
		<span class="counter">{wins}/{rounds}</span>
	{/if}
</div>

<style>
	.demo-controls {
		position: fixed;
		top: 24px;
		left: 20px;
		display: flex;
		gap: 12px;
		align-items: center;
		z-index: 1000;
		pointer-events: auto;
	}

	@media (max-width: 900px), (max-height: 500px) {
		.demo-controls {
			top: 56px;
			left: 12px;
			transform: scale(0.85);
			transform-origin: top left;
		}
	}

	@media (max-height: 500px) {
		.demo-controls {
			top: 64px;
			left: 72px;
			transform: scale(0.7);
		}
	}

	@media (max-width: 600px) {
		.demo-controls {
			top: 72px;
			left: 8px;
			transform: scale(0.7);
		}
	}

	@media (max-width: 600px) and (max-height: 700px) {
		.demo-controls {
			top: 92px;
			left: 8px;
			transform: scale(0.6);
		}
	}

	button {
		font-family: 'proxima-nova', sans-serif;
		font-size: 14px;
		font-weight: 700;
		letter-spacing: 0.04em;
		padding: 10px 16px;
		border-radius: 10px;
		border: none;
		cursor: pointer;
		color: #0b1633;
		background: #ffd166;
		box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
	}

	button:nth-of-type(2) {
		background: #ff9f1c;
	}

	button:nth-of-type(3) {
		background: #06d6a0;
	}

	button:nth-of-type(4) {
		background: #ef476f;
		color: #fff;
	}

	button:disabled {
		opacity: 0.6;
		cursor: default;
	}

	.counter {
		font-family: 'proxima-nova', sans-serif;
		font-size: 13px;
		font-weight: 600;
		color: #fff;
		background: rgba(0, 0, 0, 0.5);
		padding: 6px 10px;
		border-radius: 8px;
	}
</style>
