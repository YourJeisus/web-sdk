<script lang="ts">
	import { Container, Text } from 'pixi-svelte';
	import { stateBet, stateConfig, stateModal } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { GROUND_SURFACE_Y, UI_GOLD, UI_SKY_BLUE } from '../game/constants';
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

	// Screen-space positioning (outside MainContainer)
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isIdle = $derived(context.stateXstateDerived.isIdle());
	const isPortrait = $derived(canvasSizes.height > canvasSizes.width);

	// Uniform button sizing — proportional to screen
	const btnW = $derived(Math.round(Math.min(canvasSizes.width * 0.17, 110)));
	const btnH = $derived(Math.round(Math.min(canvasSizes.height * 0.1, 34)));
	const gap = $derived(Math.round(Math.max(btnH * 0.15, 3)));
	const fontSize = $derived(Math.round(Math.min(btnH * 0.42, 13)));
	// Section label sizing
	const labelFontSize = $derived(Math.round(Math.max(fontSize * 0.75, 8)));
	const labelGap = $derived(Math.round(labelFontSize + 4));
	const sectionGap = $derived(Math.round(Math.max(labelGap + labelFontSize + 8, 20)));
	// Portrait: more left padding for thumb comfort
	const pad = $derived(isPortrait
		? Math.round(Math.max(canvasSizes.width * 0.04, 14))
		: Math.round(Math.max(canvasSizes.width * 0.015, 4)),
	);

	// Ground screen Y
	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});

	// Left column: X with padding from left edge
	const baseX = $derived(pad + btnW / 2);

	// Total stack: label + 4 difficulty + sectionGap(label+gap) + 2 buy buttons
	const totalHeight = $derived(
		labelGap + modes.length * btnH + (modes.length - 1) * gap
		+ sectionGap + 2 * btnH + gap,
	);

	// Y: landscape — centered, portrait — biased toward bottom
	const baseY = $derived.by(() => {
		const available = groundScreenY - 4;
		const minTop = btnH / 2 + 2;
		if (isPortrait) {
			const bottomBiased = available - totalHeight - 12;
			return Math.max(minTop, bottomBiased);
		}
		const centered = (available - totalHeight) * 0.55;
		return Math.max(minTop, centered);
	});

	const selectMode = (mode: string) => {
		if (!isIdle) return;
		stateBet.activeBetModeKey = mode;
	};

	// Buy bonus
	const buyBonusDisabled = $derived(!isIdle || stateConfig.jurisdiction.disabledBuyFeature);
	const openBuyBonus = () => {
		if (buyBonusDisabled) return;
		stateModal.modal = { name: 'buyBonus' };
	};

	// Y offsets within the container (0-based)
	// "DIFFICULTY" label at y=0, then buttons below
	const diffBtnsStartY = $derived(labelGap);
	const diffStackBottom = $derived(diffBtnsStartY + modes.length * (btnH + gap) - gap);
	// "SHOP" label
	const shopLabelY = $derived(diffStackBottom + sectionGap - labelGap);
	const shopBtnsStartY = $derived(diffStackBottom + sectionGap);
	const starBtnY = $derived(shopBtnsStartY);
	const shieldBtnY = $derived(shopBtnsStartY + btnH + gap);
</script>

<Container x={baseX} y={baseY}>
	<!-- ── DIFFICULTY section label ── -->
	<Text
		x={0}
		y={-2}
		anchor={{ x: 0.5, y: 0 }}
		text="DIFFICULTY"
		style={{
			fontFamily: 'Bungee',
			fontSize: labelFontSize,
			fontWeight: '400',
			letterSpacing: 1.5,
			fill: 0xffffff,
			alpha: 0.55,
			stroke: { color: 0x000000, width: 1 },
			dropShadow: { color: 0x000000, alpha: 0.4, blur: 0, distance: 1 },
		}}
	/>

	<!-- Difficulty buttons -->
	{#each modes as mode, index}
		<GameButton
			x={0}
			y={diffBtnsStartY + index * (btnH + gap)}
			width={btnW}
			height={btnH}
			label={modeLabels[mode]()}
			color={modeColors[mode]}
			textColor={modeTextColors[mode]}
			fontSize={fontSize}
			active={stateBet.activeBetModeKey.toLowerCase() === mode}
			disabled={!isIdle}
			onclick={() => selectMode(mode)}
		/>
	{/each}

	<!-- ── SHOP section label ── -->
	<Text
		x={0}
		y={shopLabelY}
		anchor={{ x: 0.5, y: 0 }}
		text="SHOP"
		style={{
			fontFamily: 'Bungee',
			fontSize: labelFontSize,
			fontWeight: '400',
			letterSpacing: 1.5,
			fill: 0xffd166,
			alpha: 0.7,
			stroke: { color: 0x000000, width: 1 },
			dropShadow: { color: 0x000000, alpha: 0.4, blur: 0, distance: 1 },
		}}
	/>

	<!-- Buy Star (purchase variant) -->
	<GameButton
		x={0}
		y={starBtnY}
		width={btnW}
		height={btnH}
		label={i18nDerived.buyStar()}
		color={UI_GOLD}
		textColor={0x1a1a1a}
		fontSize={fontSize}
		disabled={buyBonusDisabled}
		variant="purchase"
		onclick={openBuyBonus}
	/>

	<!-- Buy Shield (purchase variant) -->
	<GameButton
		x={0}
		y={shieldBtnY}
		width={btnW}
		height={btnH}
		label={i18nDerived.buyShield()}
		color={UI_SKY_BLUE}
		fontSize={fontSize}
		disabled={buyBonusDisabled}
		variant="purchase"
		onclick={openBuyBonus}
	/>
</Container>
