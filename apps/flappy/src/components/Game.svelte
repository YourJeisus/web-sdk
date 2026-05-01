<script lang="ts">
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { MainContainer } from 'components-layout';
	import { App } from 'pixi-svelte';
	import { GameVersion, Modals } from 'components-ui-html';

	import { getContext } from '../game/context';
	import { stateConfig, stateModal } from 'state-shared';
	import EnableGameActor from './EnableGameActor.svelte';
	import GameField from './GameField.svelte';
	import PipeManager from './PipeManager.svelte';
	import Bird from './Bird.svelte';
	import FruitManager from './FruitManager.svelte';
	import CollisionFx from './CollisionFx.svelte';
	import EnableSound from './EnableSound.svelte';
	import Sound from './Sound.svelte';
	import FlappyPrototypeOverlay from './FlappyPrototypeOverlay.svelte';

	const context = getContext();

	onMount(() => (context.stateLayout.showLoadingScreen = true));

	context.eventEmitter.subscribeOnMount({
		buyBonusConfirm: () => {
			stateModal.modal = { name: 'buyBonusConfirm' };
		},
	});

	$effect(() => {
		if (!stateConfig.jurisdiction.disabledSpacebar) {
			stateConfig.jurisdiction.disabledSpacebar = true;
		}
	});
</script>

<App>
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />
	<EnableSound />
	<Sound />

	{#if !context.stateLayout.showLoadingScreen}
		<GameField />
		<MainContainer>
			<PipeManager />
			<Bird />
			<FruitManager />
		</MainContainer>

		<CollisionFx />
	{/if}
</App>

<FlappyPrototypeOverlay onloaded={() => (context.stateLayout.showLoadingScreen = false)} />

<Modals useCustomGameInfoModals>
	{#snippet version()}
		<GameVersion version="0.0.1" />
	{/snippet}
</Modals>

<style lang="scss">
	:global(.pop-up-wrap) {
		font-family: 'Fredoka', 'Bungee', 'Montserrat', sans-serif;
	}

	:global(.blur-layer) {
		background: rgba(10, 8, 24, 0.56) !important;
		backdrop-filter: blur(2px) !important;
		-webkit-backdrop-filter: blur(2px) !important;
	}

	:global(.ui-popup-standard-content-wrap) {
		max-width: min(92vw, 520px) !important;
		max-height: min(86vh, 680px);
		overflow: hidden;
		padding: 22px;
		color: #2a1a05;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe9b8 100%);
		border: 5px solid #6b3d05;
		border-radius: 22px;
		box-shadow:
			inset 0 3px 0 rgba(255, 255, 255, 0.6),
			0 12px 40px rgba(0, 0, 0, 0.5);
	}

	:global(.ui-modal-title-wrap) {
		font-family: 'Bungee', sans-serif;
		font-size: 1.25rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #6b1208;
		text-shadow: 0 2px 0 #ffe27a;
	}

	:global(.close-button) {
		width: 2.7rem !important;
		height: 2.7rem !important;
		margin: 0.5rem;
		border: 3px solid #6b3d05 !important;
		border-radius: 999px;
		color: #6b3d05 !important;
		background: linear-gradient(180deg, #fff8e8 0%, #ffd270 62%, #d99220 100%) !important;
		box-shadow:
			inset 0 2px 0 rgba(255, 255, 255, 0.6),
			0 4px 0 rgba(0, 0, 0, 0.24);
		line-height: 1 !important;
	}

	:global(.flappy-rules-list) {
		display: flex;
		max-height: min(62vh, 520px);
		flex-direction: column;
		gap: 10px;
		overflow-y: auto;
		padding-right: 4px;
	}

	:global(.flappy-rule-card) {
		padding: 12px;
		border: 2px solid #c87d12;
		border-radius: 12px;
		background: linear-gradient(180deg, #fff 0%, #f8eecc 100%);
		box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.7);
	}

	:global(.flappy-rule-card h3) {
		margin: 0 0 6px;
		font-family: 'Bungee', sans-serif;
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		color: #6b1208;
	}

	:global(.flappy-rule-card p) {
		margin: 0;
		font-family: 'Montserrat', sans-serif;
		font-size: 0.86rem;
		font-weight: 700;
		line-height: 1.45;
		color: #6b3d05;
	}
</style>
