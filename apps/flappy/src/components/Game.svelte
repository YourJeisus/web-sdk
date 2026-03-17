<script lang="ts">
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { MainContainer } from 'components-layout';
	import { App } from 'pixi-svelte';
	import { GameVersion, Modals } from 'components-ui-html';

	import { getContext } from '../game/context';
	import { stateConfig } from 'state-shared';
	import EnableGameActor from './EnableGameActor.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import GameField from './GameField.svelte';
	import PipeManager from './PipeManager.svelte';
	import Bird from './Bird.svelte';
	import FruitManager from './FruitManager.svelte';
	import CollisionFx from './CollisionFx.svelte';
	import DifficultySelector from './DifficultySelector.svelte';
	import BonusOverlay from './BonusOverlay.svelte';
	import ResultPanel from './ResultPanel.svelte';
	import EnableSound from './EnableSound.svelte';
	import Sound from './Sound.svelte';
	import GameControls from './GameControls.svelte';
	import BottomBar from './BottomBar.svelte';
	import MultiplierDisplay from './MultiplierDisplay.svelte';

	const context = getContext();

	onMount(() => (context.stateLayout.showLoadingScreen = true));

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

	{#if context.stateLayout.showLoadingScreen}
		<LoadingScreen onloaded={() => (context.stateLayout.showLoadingScreen = false)} />
	{:else}
		<GameField />
		<MainContainer>
			<PipeManager />
			<Bird />
			<FruitManager />
		</MainContainer>

		<MainContainer>
			<MultiplierDisplay />
			<DifficultySelector />
		</MainContainer>

		<CollisionFx />
		<BonusOverlay />
		<ResultPanel />

		<!-- Custom game-themed UI (replaces shared <UI> bottom panel) -->
		<GameControls />
		<BottomBar />
	{/if}
</App>

<Modals>
	{#snippet version()}
		<GameVersion version="0.0.1" />
	{/snippet}
</Modals>
