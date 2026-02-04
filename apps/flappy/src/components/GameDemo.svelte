<script lang="ts">
	/**
	 * Flappy Multiplier demo wrapper.
	 * Uses mock books to play a round without RGS.
	 */
	import { onMount } from 'svelte';
	import Game from './Game.svelte';
	import { playBookEvents } from '../game/utils';
	import { mockRound, mockBigRound } from '../game/mockData';
	import { stateGame } from '../game/stateGame.svelte';
	import { stateApp } from '../game/stateApp';
	import { stateLayout } from '../game/stateLayout';

	onMount(() => {
		stateApp.loaded = true;
		stateApp.progress = 100;
		setTimeout(() => {
			stateLayout.showLoadingScreen = false;
		}, 0);
	});

	const playRound = async () => {
		await playBookEvents(mockRound);
	};

	const playBigRound = async () => {
		await playBookEvents(mockBigRound);
	};
</script>

<Game />

<div class="demo-controls">
	<button type="button" on:click={playRound}>PLAY ROUND</button>
	<button type="button" on:click={playBigRound}>PLAY BIG</button>
</div>

<style>
	.demo-controls {
		position: fixed;
		top: 24px;
		left: 20px;
		display: flex;
		gap: 12px;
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

	button:last-child {
		background: #ff9f1c;
	}

	button:disabled {
		opacity: 0.6;
		cursor: default;
	}
</style>
