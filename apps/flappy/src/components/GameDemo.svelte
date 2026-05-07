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
		mockShieldRound,
		getRandomDemoBook,
		injectFruits,
	} from '../game/mockData';
	import type { FruitType } from '../game/typesBookEvent';
	import { stateModal } from 'state-shared';
	import { stateApp } from '../game/stateApp';
	import { stateLayout } from '../game/stateLayout';
	import { getContext } from '../game/context';

	const context = getContext();

	const ALL_FRUITS: { type: FruitType; label: string }[] = [
		{ type: 'apple', label: '🍎apple' },
		{ type: 'banana', label: '🍌banana' },
		{ type: 'strawberry', label: '🍓straw' },
		{ type: 'golden_apple', label: '🍏gold' },
		{ type: 'shield', label: '🛡shield' },
		{ type: 'star', label: '⭐star' },
		{ type: 'rotten', label: '🤢rotten' },
		{ type: 'poison', label: '☠poison' },
	];

	let selectedFruits = $state<Set<FruitType>>(new Set());

	function toggleFruit(fruit: FruitType) {
		const next = new Set(selectedFruits);
		if (next.has(fruit)) next.delete(fruit);
		else next.add(fruit);
		selectedFruits = next;
	}

	function applyFruits(book: import('../game/typesBookEvent').BookEvent[]) {
		return injectFruits(book, [...selectedFruits]);
	}

	let playing = $state(false);
	let overlayActive = $state(false);
	let rounds = $state(0);
	let wins = $state(0);

	onMount(() => {
		stateApp.loaded = true;
		stateApp.loadingProgress = 100;
		setTimeout(() => {
			stateLayout.showLoadingScreen = false;
		}, 0);

		const win = window as typeof window & {
			__flappyDemoPlayBook?: typeof playBookEvents;
		};
		win.__flappyDemoPlayBook = playBookEvents;

		return () => {
			delete win.__flappyDemoPlayBook;
		};
	});

	context.eventEmitter.subscribeOnMount({
		roundStart: () => (overlayActive = false),
		resultPanelShow: () => (overlayActive = true),
		resultPanelHide: () => (overlayActive = false),
	});

	const playRound = async () => {
		if (playing) return;
		playing = true;
		const book = applyFruits(getRandomDemoBook());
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
		await playBookEvents(applyFruits(mockBigRound));
		rounds += 1;
		wins += 1;
		playing = false;
	};

	const playPartialWin = async () => {
		if (playing) return;
		playing = true;
		await playBookEvents(applyFruits(mockPartialWin));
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

	const playShield = async () => {
		if (playing) return;
		playing = true;
		await playBookEvents(mockShieldRound);
		rounds += 1;
		wins += 1;
		playing = false;
	};
</script>

<Game />

<div class="demo-controls" class:hidden={playing || overlayActive || stateModal.modal !== null}>
	<div class="demo-buttons">
		<button data-testid="demo-play" type="button" onclick={playRound} disabled={playing}>PLAY</button>
		<button data-testid="demo-big-win" type="button" onclick={playBigRound} disabled={playing}>BIG WIN</button>
		<button data-testid="demo-partial" type="button" onclick={playPartialWin} disabled={playing}>PARTIAL</button>
		<button data-testid="demo-crash" type="button" onclick={playCrash} disabled={playing}>CRASH</button>
		<button data-testid="demo-shield" type="button" onclick={playShield} disabled={playing}>SHIELD</button>
		{#if rounds > 0}
			<span class="counter" data-testid="demo-counter">{wins}/{rounds}</span>
		{/if}
	</div>
	{#if !playing}
		<div class="fruit-checks">
			{#each ALL_FRUITS as { type, label }}
				<label class="fruit-check" class:active={selectedFruits.has(type)}>
					<input type="checkbox" checked={selectedFruits.has(type)} onchange={() => toggleFruit(type)} />
					{label}
				</label>
			{/each}
		</div>
	{/if}
</div>

<style>
	.demo-controls {
		position: fixed;
		top: 64px;
		left: 96px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		z-index: 1000;
		opacity: 0;
		pointer-events: auto;
		transition: opacity 0.16s ease;
	}

	.demo-controls:hover,
	.demo-controls:focus-within {
		opacity: 1;
	}

	.demo-controls.hidden {
		opacity: 0;
		pointer-events: none;
	}

	.demo-buttons {
		display: flex;
		gap: 12px;
		align-items: center;
	}

	@media (max-width: 900px), (max-height: 500px) {
		.demo-controls {
			top: 64px;
			left: 96px;
			transform: scale(0.85);
			transform-origin: top left;
		}
	}

	@media (max-height: 500px) {
		.demo-controls {
			top: 64px;
			left: 144px;
			transform: scale(0.7);
		}
	}

	@media (max-width: 600px) {
		.demo-controls {
			top: 72px;
			left: 118px;
			transform: scale(0.7);
		}
	}

	@media (max-width: 600px) and (max-height: 700px) {
		.demo-controls {
			top: 12px;
			left: 50%;
			transform: translateX(-50%) scale(0.58);
			transform-origin: top center;
			align-items: center;
		}

		.demo-buttons {
			flex-wrap: wrap;
			justify-content: center;
			gap: 8px;
		}

		.fruit-checks {
			display: none !important;
		}
	}

	@media (max-height: 320px) {
		.demo-controls {
			top: 4px;
			left: 50%;
			transform: translateX(-50%) scale(0.42);
			transform-origin: top center;
			align-items: center;
			gap: 2px;
		}

		.demo-buttons {
			flex-wrap: wrap;
			justify-content: center;
			gap: 4px;
		}

		.fruit-checks {
			display: none !important;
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

	button:nth-of-type(5) {
		background: #4ab8e8;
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

	.fruit-checks {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 6px;
		max-width: 520px;
	}

	.fruit-check {
		font-family: 'proxima-nova', sans-serif;
		font-size: 12px;
		font-weight: 600;
		color: #fff;
		background: rgba(0, 0, 0, 0.45);
		padding: 4px 8px;
		border-radius: 6px;
		cursor: pointer;
		user-select: none;
		display: flex;
		align-items: center;
		gap: 3px;
		white-space: nowrap;
	}

	.fruit-check.active {
		background: rgba(255, 209, 102, 0.85);
		color: #0b1633;
	}

	.fruit-check input {
		display: none;
	}
</style>
