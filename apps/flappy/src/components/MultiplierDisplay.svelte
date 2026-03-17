<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import { HUD_MARGIN, UI_GOLD, UI_TEXT_WHITE } from '../game/constants';
	import { i18nDerived } from '../i18n/i18nDerived';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());

	const modeNames: Record<string, () => string> = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};
	const modeLabel = $derived((modeNames[stateGame.mode] ?? (() => stateGame.mode.toUpperCase()))());
	const multiplierText = $derived(`${(stateGame.currentMultiplier / 100).toFixed(2)}x`);
</script>

{#if stateGame.isRoundActive}
	<Container x={layout.width * 0.5} y={HUD_MARGIN + 8}>
		<!-- Mode badge -->
		<Text
			x={0}
			y={0}
			anchor={{ x: 0.5, y: 0 }}
			text={modeLabel}
			style={{
				fontFamily: 'Bungee',
				fontSize: 14,
				fontWeight: '400',
				fill: UI_TEXT_WHITE,
				stroke: { color: 0x000000, width: 2 },
			}}
		/>
		<!-- Multiplier (bitmap sprite font) -->
		<Container x={0} y={22}>
			<BitmapNumber text={multiplierText} height={40} anchor={0.5} />
		</Container>
	</Container>
{/if}
