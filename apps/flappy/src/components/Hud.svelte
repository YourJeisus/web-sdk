<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { HUD_MARGIN } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());

	const modeNames: Record<string, () => string> = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};
	const modeLabel = $derived((modeNames[stateGame.mode] ?? (() => stateGame.mode.toUpperCase()))());
	const multiplierLabel = $derived(`${(stateGame.currentMultiplier / 100).toFixed(2)}x`);
	const pipeLabel = $derived(`${stateGame.pipesPassed}`);
	const fruitLabel = $derived(`${stateGame.fruitCollected}`);
</script>

<Container x={layout.width * 0.5} y={HUD_MARGIN}>
	<Text
		x={0}
		y={0}
		anchor={{ x: 0.5, y: 0 }}
		text={`${i18nDerived.mode()}: ${modeLabel}`}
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
		text={`${i18nDerived.multi()}: ${multiplierLabel}`}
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
		text={`${i18nDerived.pipes()}: ${pipeLabel}`}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 18,
			fontWeight: '600',
			fill: 0xb8c7ff,
		}}
	/>
	<Text
		x={0}
		y={88}
		anchor={{ x: 0.5, y: 0 }}
		text={`${i18nDerived.fruits()}: ${fruitLabel}`}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 16,
			fontWeight: '600',
			fill: 0x9bb0ff,
		}}
	/>
</Container>
