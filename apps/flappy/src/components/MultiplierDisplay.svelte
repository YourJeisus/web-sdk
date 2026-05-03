<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());

	const isCompact = $derived(canvasSizes.width < 780 || canvasSizes.height < 470);
	const isUltraShort = $derived(canvasSizes.height < 285 && canvasSizes.width > canvasSizes.height);
	const isPortraitMobile = $derived(canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width);
	const panelW = $derived(isUltraShort ? 104 : isPortraitMobile ? 112 : isCompact ? 136 : 192);
	const panelH = $derived(isUltraShort ? 42 : isPortraitMobile ? 48 : isCompact ? 58 : 76);
	const panelY = $derived(isUltraShort ? 7 : isPortraitMobile ? 66 : isCompact ? 14 : 18);
	const valueHeight = $derived(isUltraShort ? 22 : isPortraitMobile ? 30 : isCompact ? 34 : 48);
	const labelFont = $derived(isUltraShort ? 0 : isCompact ? 8 : 10);
	const multiplierText = $derived(`${(stateGame.currentMultiplier / 100).toFixed(2)}x`);

	const drawPanel = (g: any) => {
		g.clear();
		const r = isUltraShort ? 10 : 18;
		g.roundRect(-panelW / 2, 6, panelW, panelH, r);
		g.fill({ color: 0x000000, alpha: 0.28 });
		g.roundRect(-panelW / 2, 0, panelW, panelH, r);
		g.fill({ color: 0x1d1464, alpha: 0.98 });
		g.stroke({ color: 0x6b3d05, width: isCompact ? 3 : 4 });
		g.roundRect(-panelW / 2 + 4, 4, panelW - 8, panelH - 8, Math.max(4, r - 4));
		g.stroke({ color: 0xffd166, width: 2, alpha: 0.85 });
		g.roundRect(-panelW / 2 + 6, 6, panelW - 12, panelH * 0.35, Math.max(3, r - 6));
		g.fill({ color: 0xffffff, alpha: 0.12 });
	};
</script>

{#if stateGame.isRoundActive}
	<Container x={layout.width * 0.5} y={panelY}>
		<Graphics draw={drawPanel} />
		{#if !isUltraShort}
			<Text
				y={panelH * 0.23}
				anchor={{ x: 0.5, y: 0.5 }}
				text="MULTIPLIER"
				style={{
					fontFamily: 'Bungee',
					fontSize: labelFont,
					fontWeight: '400',
					letterSpacing: 2,
					fill: 0xffd166,
					stroke: { color: 0x241105, width: 1.4 },
				}}
			/>
		{/if}
		<Container y={isUltraShort ? panelH * 0.48 : panelH * 0.62}>
			<BitmapNumber text={multiplierText} height={valueHeight} anchor={0.5} />
		</Container>
	</Container>
{/if}
