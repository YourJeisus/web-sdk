<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { HUD_MARGIN } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());

	const modeLabel = $derived(stateGame.mode.toUpperCase());
	const multiplierLabel = $derived(`${stateGame.currentMultiplier.toFixed(2)}x`);
	const gateLabel = $derived(
		stateGame.totalGates > 0
			? `${Math.max(stateGame.currentGateIndex + 1, 0)}/${stateGame.totalGates}`
			: '--',
	);
</script>

<Container x={layout.width * 0.5} y={HUD_MARGIN}>
	<Text
		x={0}
		y={0}
		anchor={{ x: 0.5, y: 0 }}
		text={`MODE: ${modeLabel}`}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 20,
			fontWeight: '700',
			fill: 0xffffff,
		}}
	/>
	<Text
		x={0}
		y={32}
		anchor={{ x: 0.5, y: 0 }}
		text={`MULTI: ${multiplierLabel}`}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 26,
			fontWeight: '900',
			fill: 0xffd166,
			stroke: { color: 0x0b1633, width: 3 },
		}}
	/>
	<Text
		x={0}
		y={64}
		anchor={{ x: 0.5, y: 0 }}
		text={`GATES: ${gateLabel}`}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 18,
			fontWeight: '600',
			fill: 0xb8c7ff,
		}}
	/>
</Container>
