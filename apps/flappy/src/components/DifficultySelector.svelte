<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { stateBet } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const modes = ['easy', 'medium', 'hard', 'expert'] as const;
	const modeLabels: Record<string, () => string> = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};
	const layout = $derived(context.stateLayoutDerived.mainLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isCompactShort = $derived(layout.height < 380);

	const safeTop = $derived(boardLayout.y - boardLayout.height / 2);
	const safeBottom = $derived(boardLayout.y + boardLayout.height / 2);
	const buttonW = $derived(isCompactShort ? 88 : 120);
	const buttonH = $derived(isCompactShort ? 28 : 36);
	const buttonGap = $derived(isCompactShort ? 8 : 8);
	const stackHeight = $derived(buttonH + (modes.length - 1) * (buttonH + buttonGap));
	const baseX = $derived.by(() => {
		if (layoutType === 'portrait') return boardLayout.x + boardLayout.width / 2 - (isCompactShort ? 58 : 90);
		if (layoutType === 'landscape') return boardLayout.x + boardLayout.width / 2 - (isCompactShort ? 58 : 90);
		return layout.width - 120;
	});
	const baseY = $derived.by(() => {
		if (isCompactShort) return safeBottom - stackHeight - 12;
		const desiredTop = safeTop + (layoutType === 'portrait' ? 64 : 24);
		const minTop = safeTop + 20;
		const maxTop = safeBottom - stackHeight - 20;
		return Math.min(Math.max(desiredTop, minTop), maxTop);
	});

	const selectMode = (mode: string) => {
		if (!context.stateXstateDerived.isIdle()) return;
		stateBet.activeBetModeKey = mode;
	};
</script>

<Container x={baseX} y={baseY}>
	{#each modes as mode, index}
		<Container x={0} y={index * (buttonH + buttonGap)}>
			<Graphics
				eventMode="static"
				cursor={context.stateXstateDerived.isIdle() ? 'pointer' : 'default'}
				onclick={() => selectMode(mode)}
				draw={(g) => {
					g.clear();
					g.roundRect(-buttonW / 2, -buttonH / 2, buttonW, buttonH, isCompactShort ? 10 : 12);
					const active = stateBet.activeBetModeKey.toLowerCase() === mode;
					g.fill({ color: active ? 0xffd166 : 0x2a3558 });
				}}
			/>
			<Text
				text={modeLabels[mode]()}
				anchor={{ x: 0.5, y: 0.5 }}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: isCompactShort ? 11 : 14,
					fontWeight: '700',
					fill: stateBet.activeBetModeKey.toLowerCase() === mode ? 0x1a1a1a : 0xffffff,
				}}
			/>
		</Container>
	{/each}
</Container>
