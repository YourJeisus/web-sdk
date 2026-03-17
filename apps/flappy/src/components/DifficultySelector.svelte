<script lang="ts">
	import { Container } from 'pixi-svelte';
	import { stateBet } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const modes = ['easy', 'medium', 'hard', 'expert'] as const;
	const modeLabels: Record<string, () => string> = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};
	const modeColors: Record<string, number> = {
		easy: 0x4ec04e,
		medium: 0x4ab8e8,
		hard: 0xffd166,
		expert: 0xef476f,
	};
	const modeTextColors: Record<string, number> = {
		easy: 0xffffff,
		medium: 0xffffff,
		hard: 0x1a1a1a,
		expert: 0xffffff,
	};

	const layout = $derived(context.stateLayoutDerived.mainLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isCompactShort = $derived(layout.height < 380);
	const isIdle = $derived(context.stateXstateDerived.isIdle());

	const safeTop = $derived(boardLayout.y - boardLayout.height / 2);
	const safeBottom = $derived(boardLayout.y + boardLayout.height / 2);
	const buttonW = $derived(isCompactShort ? 92 : 124);
	const buttonH = $derived(isCompactShort ? 30 : 40);
	const buttonGap = $derived(isCompactShort ? 6 : 8);
	const stackHeight = $derived(buttonH + (modes.length - 1) * (buttonH + buttonGap));
	const btnFontSize = $derived(isCompactShort ? 11 : 14);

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
		if (!isIdle) return;
		stateBet.activeBetModeKey = mode;
	};
</script>

<Container x={baseX} y={baseY}>
	{#each modes as mode, index}
		<GameButton
			x={0}
			y={index * (buttonH + buttonGap)}
			width={buttonW}
			height={buttonH}
			label={modeLabels[mode]()}
			color={modeColors[mode]}
			textColor={modeTextColors[mode]}
			fontSize={btnFontSize}
			active={stateBet.activeBetModeKey.toLowerCase() === mode}
			disabled={!isIdle}
			onclick={() => selectMode(mode)}
		/>
	{/each}
</Container>
