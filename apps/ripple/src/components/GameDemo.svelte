<script lang="ts">
	/**
	 * GameDemo.svelte
	 *
	 * Standalone demo version of the game that doesn't require RGS authentication.
	 * Use this for visual testing and development.
	 */
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { MainContainer } from 'components-layout';
	import { App, Text, REM, Graphics } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import Water from './Water.svelte';
	import PlayerShore from './PlayerShore.svelte';
	import Islands from './Islands.svelte';
	import Wave from './Wave.svelte';
	import DropIndicator from './DropIndicator.svelte';
	import DropZone from './DropZone.svelte';
	import ForceSlider from './ForceSlider.svelte';
	import ResultPanel from './ResultPanel.svelte';
	import ModeIndicator from './ModeIndicator.svelte';
	import DemoControls from './DemoControls.svelte';

	const context = getContext();

	// Mark as loaded immediately for demo mode
	onMount(() => {
		context.stateApp.loaded = true;
		context.stateApp.progress = 100;
	});
</script>

<App>
	<EnablePixiExtension />

	<!-- Dark background -->
	<Graphics
		draw={(g) => {
			g.clear();
			g.rect(0, 0, context.stateLayoutDerived.canvasSizes().width, context.stateLayoutDerived.canvasSizes().height);
			g.fill({ color: 0x0a1929 });
		}}
	/>

	<!-- Game Background -->
	<MainContainer>
		<Water />
		<PlayerShore />
	</MainContainer>

	<!-- Interactive drop zone (for selecting where to throw) -->
	<DropZone />

	<!-- Game Elements -->
	<MainContainer>
		<Islands />
		<Wave />
		<DropIndicator />
	</MainContainer>

	<!-- Game Title -->
	<Text
		x={context.stateLayoutDerived.canvasSizes().width / 2}
		y={30}
		anchor={{ x: 0.5, y: 0 }}
		text="RIPPLE"
		style={{
			fontFamily: 'proxima-nova',
			fontSize: REM * 2.5,
			fontWeight: '900',
			fill: 0x00bfff,
			dropShadow: {
				color: 0x003366,
				blur: 8,
				distance: 3,
			},
		}}
	/>

	<!-- Subtitle -->
	<Text
		x={context.stateLayoutDerived.canvasSizes().width / 2}
		y={65}
		anchor={{ x: 0.5, y: 0 }}
		text="Wave Physics Casino Game - Demo Mode"
		style={{
			fontFamily: 'proxima-nova',
			fontSize: REM * 0.9,
			fontWeight: '400',
			fill: 0x87ceeb,
		}}
	/>

	<!-- Overlays -->
	<ForceSlider interactive alwaysVisible />
	<ModeIndicator />
	<ResultPanel />

	<!-- Demo Controls -->
	<DemoControls />
</App>
