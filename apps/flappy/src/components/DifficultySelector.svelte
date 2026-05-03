<script lang="ts">
	import { Container, Graphics, Sprite, Text } from 'pixi-svelte';
	import { stateBet, stateBetDerived, stateConfig, stateMeta, stateModal } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import { GROUND_SURFACE_Y } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isIdle = $derived(context.stateXstateDerived.isIdle() && !stateGame.isRoundActive);
	const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

	const modes = ['easy', 'medium', 'hard', 'expert'] as const;
	const modeLabels: Record<string, () => string> = {
		easy: i18nDerived.easy,
		medium: i18nDerived.medium,
		hard: i18nDerived.hard,
		expert: i18nDerived.expert,
	};

	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});

	const isPortraitMobile = $derived(canvasSizes.width < 500 && canvasSizes.height > canvasSizes.width);
	const isUltraShort = $derived(canvasSizes.height < 285 && canvasSizes.width > canvasSizes.height);
	const isCompact = $derived(canvasSizes.width < 780 || canvasSizes.height < 470);

	const groupPad = $derived(isUltraShort ? 2 : 3);
	const pillW = $derived(isUltraShort ? 54 : isPortraitMobile ? 72 : isCompact ? 74 : 92);
	const pillH = $derived(isUltraShort ? 20 : isPortraitMobile ? 28 : isCompact ? 28 : 34);
	const groupW = $derived(pillW * 4 + groupPad * 2 + 2 * 3);
	const groupH = $derived(pillH + groupPad * 2);
	const groupX = $derived(isPortraitMobile ? canvasSizes.width / 2 : 12 + groupW / 2);
	const groupY = $derived.by(() => {
		if (isUltraShort) return canvasSizes.height - 50;
		if (isPortraitMobile) return Math.min(canvasSizes.height - 92, groundScreenY + 18 + groupH / 2);
		return Math.min(canvasSizes.height - 72, groundScreenY + 14 + groupH / 2);
	});
	const fontSize = $derived(isUltraShort ? 8 : isCompact ? 9 : 11);
	const activeModeKey = $derived(stateBet.activeBetModeKey.toLowerCase());
	const selectedDifficulty = $derived.by(() => {
		const active = stateBetDerived.activeBetMode();
		const mode = active?.type === 'buy'
			? active.parent
			: active?.mode || stateBet.activeBetModeKey;
		const normalized = mode.toLowerCase();
		return modes.includes(normalized as (typeof modes)[number]) ? normalized : 'easy';
	});

	const selectMode = (mode: string) => {
		if (!isIdle) return;
		stateBet.activeBetModeKey = mode;
	};

	const buyBonusDisabled = $derived(!isIdle || stateConfig.jurisdiction.disabledBuyFeature);
	const buyCardW = $derived(isUltraShort ? 0 : isPortraitMobile ? 46 : isCompact ? 50 : 64);
	const buyCardH = $derived(buyCardW * 1.44);
	const buyGap = $derived(isCompact ? 8 : 10);
	const buyX = $derived(16 + buyCardW / 2);
	const buyY = $derived.by(() => {
		const target = isPortraitMobile ? canvasSizes.height * 0.47 : groundScreenY * 0.54;
		const maxY = groupY - groupH / 2 - buyCardH - buyGap - 8;
		return clamp(target, 82, Math.max(84, maxY));
	});
	const costFontSize = $derived(isCompact ? 8 : 10);

	const buyCost = (kind: 'star' | 'shield') => {
		const key = `${selectedDifficulty}_${kind}`.toUpperCase();
		const mode = stateMeta.betModeMeta?.[key];
		const cost = stateBet.betAmount * (mode?.costMultiplier ?? 1);
		return `$${cost.toFixed(2)}`;
	};

	const openBuyBonus = (buyKind: 'star' | 'shield') => {
		if (buyBonusDisabled) return;
		stateModal.modal = {
			name: 'buyBonus',
			buyKind,
			parentMode: selectedDifficulty,
		};
	};

	const drawGroupBg = (g: any) => {
		g.clear();
		g.roundRect(-groupW / 2, -groupH / 2, groupW, groupH, groupH / 2);
		g.fill({ color: 0x000000, alpha: 0.28 });
		g.stroke({ color: 0x000000, width: 2, alpha: 0.28 });
	};

	const drawPill = (g: any, active: boolean, disabled: boolean) => {
		g.clear();
		g.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, pillH / 2);
		g.fill({ color: active ? 0xffd166 : 0x1f2e58, alpha: disabled && !active ? 0.5 : 1 });
		if (active) {
			g.roundRect(-pillW / 2 + 3, -pillH / 2 + 2, pillW - 6, pillH * 0.34, pillH / 2);
			g.fill({ color: 0xffffff, alpha: 0.28 });
		}
	};

	const drawCard = (g: any, disabled: boolean) => {
		g.clear();
		const r = buyCardW * 0.18;
		g.roundRect(-buyCardW / 2, -buyCardH / 2 + 4, buyCardW, buyCardH, r);
		g.fill({ color: 0x000000, alpha: 0.32 });
		g.roundRect(-buyCardW / 2, -buyCardH / 2, buyCardW, buyCardH, r);
		g.fill({ color: disabled ? 0x45405b : 0x2a0a6b, alpha: disabled ? 0.72 : 1 });
		g.stroke({ color: 0x6b3d05, width: isCompact ? 2 : 3, alpha: disabled ? 0.45 : 1 });
		g.roundRect(-buyCardW / 2 + 4, -buyCardH / 2 + 4, buyCardW - 8, buyCardH - 8, Math.max(2, r - 4));
		g.stroke({ color: 0xffe27a, width: 1.5, alpha: disabled ? 0.35 : 0.8 });
		g.roundRect(-buyCardW / 2 + 4, -buyCardH / 2 + 4, buyCardW - 8, buyCardH * 0.34, Math.max(2, r - 4));
		g.fill({ color: 0xffffff, alpha: disabled ? 0.06 : 0.14 });
	};

	$effect(() => {
		if (typeof window === 'undefined') return;
		const current = (window as any).__flappyUi ?? {};
		(window as any).__flappyUi = {
			...current,
			difficulty: {
				x: groupX,
				y: groupY,
				width: groupW,
				height: groupH,
				selectedDifficulty,
				visible: isIdle,
			},
			shop: {
				baseX: buyX,
				baseY: buyY,
				star: { x: buyX, y: buyY - buyCardH / 2 - buyGap / 2, width: buyCardW, height: buyCardH },
				shield: { x: buyX, y: buyY + buyCardH / 2 + buyGap / 2, width: buyCardW, height: buyCardH },
				selectedDifficulty,
				visible: isIdle && !isUltraShort,
			},
		};
	});
</script>

{#if isIdle}
	<Container x={groupX} y={groupY}>
		<Graphics draw={drawGroupBg} />
		{#each modes as mode, index}
			{@const active = activeModeKey === mode || selectedDifficulty === mode}
			<Container x={-groupW / 2 + groupPad + pillW / 2 + index * (pillW + 2)}>
				<Graphics
					eventMode={isIdle ? 'static' : 'none'}
					cursor={isIdle ? 'pointer' : 'default'}
					onclick={() => selectMode(mode)}
					draw={(g) => drawPill(g, active, !isIdle)}
				/>
				<Text
					text={modeLabels[mode]()}
					anchor={{ x: 0.5, y: 0.5 }}
					style={{
						fontFamily: 'Bungee',
						fontSize,
						fontWeight: '400',
						fill: active ? 0x2a1a05 : 0xffffff,
						stroke: { color: active ? 0xfff3cf : 0x000000, width: active ? 1.2 : 1.8 },
					}}
				/>
			</Container>
		{/each}
	</Container>

	{#if !isUltraShort}
		<Container x={buyX} y={buyY - buyCardH / 2 - buyGap / 2}>
			<Graphics
				eventMode={buyBonusDisabled ? 'none' : 'static'}
				cursor={buyBonusDisabled ? 'default' : 'pointer'}
				onclick={() => openBuyBonus('star')}
				draw={(g) => drawCard(g, buyBonusDisabled)}
			/>
			<Sprite key="fruitStar" y={-buyCardH * 0.12} width={buyCardW * 0.68} height={buyCardW * 0.68} anchor={0.5} />
			<Text
				text={buyCost('star')}
				y={buyCardH * 0.32}
				anchor={{ x: 0.5, y: 0.5 }}
				style={{
					fontFamily: 'Bungee',
					fontSize: costFontSize,
					fontWeight: '400',
					fill: 0xffe27a,
					stroke: { color: 0x6b3d05, width: 2 },
				}}
			/>
		</Container>

		<Container x={buyX} y={buyY + buyCardH / 2 + buyGap / 2}>
			<Graphics
				eventMode={buyBonusDisabled ? 'none' : 'static'}
				cursor={buyBonusDisabled ? 'default' : 'pointer'}
				onclick={() => openBuyBonus('shield')}
				draw={(g) => drawCard(g, buyBonusDisabled)}
			/>
			<Sprite key="birdArmor" y={-buyCardH * 0.12} width={buyCardW * 0.82} height={buyCardW * 0.58} anchor={0.5} />
			<Text
				text={buyCost('shield')}
				y={buyCardH * 0.32}
				anchor={{ x: 0.5, y: 0.5 }}
				style={{
					fontFamily: 'Bungee',
					fontSize: costFontSize,
					fontWeight: '400',
					fill: 0xffe27a,
					stroke: { color: 0x6b3d05, width: 2 },
				}}
			/>
		</Container>
	{/if}
{/if}
