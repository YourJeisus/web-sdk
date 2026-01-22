<script lang="ts">
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { MainContainer } from 'components-layout';
	import { App, Text, REM } from 'pixi-svelte';
	import { stateModal } from 'state-shared';

	import { UI, UiGameName } from 'components-ui-pixi';
	import { GameVersion, Modals } from 'components-ui-html';

	import { getContext } from '../game/context';
	import EnableGameActor from './EnableGameActor.svelte';
	import LoadingScreen from './LoadingScreen.svelte';
	import Water from './Water.svelte';
	import PlayerShore from './PlayerShore.svelte';
	import Islands from './Islands.svelte';
	import Wave from './Wave.svelte';
	import DropIndicator from './DropIndicator.svelte';
	import ForceSlider from './ForceSlider.svelte';
	import ResultPanel from './ResultPanel.svelte';
	import ModeIndicator from './ModeIndicator.svelte';

	const context = getContext();

	onMount(() => (context.stateLayout.showLoadingScreen = true));
</script>

<App>
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />

	{#if context.stateLayout.showLoadingScreen}
		<LoadingScreen onloaded={() => (context.stateLayout.showLoadingScreen = false)} />
	{:else}
		<!-- Game Background -->
		<MainContainer>
			<Water />
			<PlayerShore />
		</MainContainer>

		<!-- Game Elements -->
		<MainContainer>
			<Islands />
			<Wave />
			<DropIndicator />
		</MainContainer>

		<!-- UI Layer -->
		<UI>
			{#snippet gameName()}
				<UiGameName name="RIPPLE" />
			{/snippet}
			{#snippet logo()}
				<Text
					anchor={{ x: 1, y: 0 }}
					text="RIPPLE"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: REM * 2,
						fontWeight: '700',
						lineHeight: REM * 2.5,
						fill: 0x00bfff,
					}}
				/>
			{/snippet}
		</UI>

		<!-- Overlays -->
		<ForceSlider />
		<ModeIndicator />
		<ResultPanel />
	{/if}
</App>

<Modals>
	{#snippet version()}
		<GameVersion version="0.0.1" />
	{/snippet}
</Modals>
