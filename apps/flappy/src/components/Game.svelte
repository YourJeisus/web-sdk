<script lang="ts">
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { MainContainer } from 'components-layout';
	import { App, Text, REM } from 'pixi-svelte';
	import { UI, UiGameName } from 'components-ui-pixi';
	import { GameVersion, Modals } from 'components-ui-html';

	import { getContext } from '../game/context';
	import { stateConfig } from 'state-shared';
	import EnableGameActor from './EnableGameActor.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import GameField from './GameField.svelte';
	import PipeManager from './PipeManager.svelte';
	import Bird from './Bird.svelte';
	import FruitManager from './FruitManager.svelte';
	import Hud from './Hud.svelte';
	import Buttons from './Buttons.svelte';
	import CollisionFx from './CollisionFx.svelte';
	import DifficultySelector from './DifficultySelector.svelte';
	import BonusOverlay from './BonusOverlay.svelte';
	import ResultPanel from './ResultPanel.svelte';
	import EnableSound from './EnableSound.svelte';
	import Sound from './Sound.svelte';

	let { hideUI = false } = $props();

	const context = getContext();
	const layoutType = $derived(context.stateLayoutDerived.layoutType());
	const gameNameText = $derived(
		layoutType === 'portrait'
			? 'FLAPPY'
			: layoutType === 'landscape'
				? 'FLAPPY'
				: 'FLAPPY MULTIPLIER',
	);
	const showLogo = $derived(layoutType !== 'portrait');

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
			<FruitManager />
			<Bird />
		</MainContainer>

		<MainContainer>
			<Hud />
			<Buttons />
			<DifficultySelector />
		</MainContainer>

		<CollisionFx />
		<BonusOverlay />
		<ResultPanel />

		{#if !hideUI}
			<UI>
				{#snippet gameName()}
					<UiGameName name={gameNameText} />
				{/snippet}
				{#snippet logo()}
					{#if showLogo}
						<Text
							anchor={{ x: 1, y: 0 }}
							text="FLAPPY"
							style={{
								fontFamily: 'proxima-nova',
								fontSize: REM * 2,
								fontWeight: '700',
								lineHeight: REM * 2.5,
								fill: 0xffd166,
							}}
						/>
					{/if}
				{/snippet}
			</UI>
		{/if}
	{/if}
</App>

<Modals>
	{#snippet version()}
		<GameVersion version="0.0.1" />
	{/snippet}
</Modals>
