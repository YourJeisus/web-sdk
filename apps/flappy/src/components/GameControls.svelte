<script lang="ts">
	import { onMount } from 'svelte';
	import { Container } from 'pixi-svelte';
	import { stateConfig, stateModal, stateSound } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';
	import {
		GROUND_SURFACE_Y,
		UI_GOLD,
		UI_SKY_BLUE,
		UI_DARK_BG,
		UI_BTN_W,
		UI_BTN_H,
		UI_PADDING,
	} from '../game/constants';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isIdle = $derived(context.stateXstateDerived.isIdle());
	const isNarrow = $derived(canvasSizes.width < 500);
	const isUltraShort = $derived(canvasSizes.height < 320);
	const isPortraitMobile = $derived(isNarrow && canvasSizes.height > canvasSizes.width);

	// Ground screen Y (same calculation as GameField/BottomBar)
	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});

	// ── Sound toggle ──
	const isMuted = $derived(stateSound.volumeValueMaster === 0);
	const toggleSound = () => {
		stateSound.volumeValueMaster = isMuted ? 50 : 0;
	};

	// ── Settings ──
	const settingsOpen = $derived(stateModal.modal?.name === 'settings');
	const toggleSettings = () => {
		stateModal.modal = settingsOpen ? null : { name: 'settings' };
	};

	// ── Buy Shield / Buy Star → Buy Bonus modal ──
	const buyBonusDisabled = $derived(!isIdle || stateConfig.jurisdiction.disabledBuyFeature);
	const openBuyBonus = () => {
		if (buyBonusDisabled) return;
		stateModal.modal = { name: 'buyBonus' };
	};

	// ── Space key for decorative flap ──
	const shouldIgnoreKey = (event: KeyboardEvent) => {
		if (event.defaultPrevented) return true;
		if (event.metaKey || event.ctrlKey || event.altKey) return true;
		const target = event.target as HTMLElement | null;
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
	};

	onMount(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.code !== 'Space' && event.key !== ' ') return;
			if (shouldIgnoreKey(event)) return;
			event.preventDefault();
			context.eventEmitter.broadcast({ type: 'birdFlap' });
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	});

		// ── Positioning ──
		const pad = $derived(isUltraShort ? 6 : UI_PADDING);
		const btnW = $derived(isUltraShort ? 72 : isPortraitMobile ? 104 : UI_BTN_W);
		const btnH = $derived(isUltraShort ? 26 : isPortraitMobile ? 44 : UI_BTN_H);
		const smallBtnW = $derived(isUltraShort ? 32 : isPortraitMobile ? 48 : 56);
		const smallBtnH = $derived(isUltraShort ? 26 : isPortraitMobile ? 44 : UI_BTN_H);
		const buyFontSize = $derived(isUltraShort ? 11 : isPortraitMobile ? 12 : 13);
		const menuFontSize = $derived(isUltraShort ? 16 : isPortraitMobile ? 20 : 22);
		const soundFontSize = $derived(isUltraShort ? 13 : isPortraitMobile ? 16 : 18);
		// Lower utility stacks: buy buttons on the left, menu/sound on the right
		const buyButtonsY = $derived.by(() => {
			if (isUltraShort) return groundScreenY - btnH / 2 - 6;
			if (isPortraitMobile) return groundScreenY - btnH / 2 - 16;
			return groundScreenY - btnH / 2 - pad - 8 - (isNarrow ? 54 : 0);
		});
		const utilityBaseY = $derived.by(() => {
			if (isUltraShort) return groundScreenY - smallBtnH / 2 - 6;
			if (isPortraitMobile) return groundScreenY - smallBtnH / 2 - 16;
			return groundScreenY - btnH / 2 - pad - 8 - (isNarrow ? 8 : 0);
		});
		const rightX = $derived(canvasSizes.width - pad - smallBtnW / 2);
		const utilityUpperY = $derived(utilityBaseY - smallBtnH - (isUltraShort ? 4 : 8));
	const utilityLowerY = $derived(utilityBaseY);
</script>

<!-- ═══ MID-LEFT: Buy Shield + Buy Star ═══ -->
<Container x={pad + btnW / 2} y={buyButtonsY}>
	<GameButton
		width={btnW}
		height={btnH}
		label={i18nDerived.shield()}
		fontSize={buyFontSize}
			color={UI_SKY_BLUE}
			disabled={buyBonusDisabled}
			onclick={openBuyBonus}
	/>
</Container>

<!-- ═══ LOWER-RIGHT: Menu + Sound ═══ -->
<Container x={rightX} y={utilityUpperY}>
	<GameButton
		width={smallBtnW}
		height={smallBtnH}
		label="≡"
		fontSize={menuFontSize}
			color={UI_DARK_BG}
			active={settingsOpen}
			onclick={toggleSettings}
	/>
</Container>

<Container x={rightX} y={utilityLowerY}>
	<GameButton
		width={smallBtnW}
		height={smallBtnH}
		label={isMuted ? '🔇' : '🔊'}
		fontSize={soundFontSize}
			color={UI_DARK_BG}
			active={!isMuted}
			onclick={toggleSound}
	/>
</Container>

<Container x={pad + btnW / 2} y={buyButtonsY - btnH - 8}>
	<GameButton
		width={btnW}
		height={btnH}
		label={i18nDerived.star()}
		fontSize={buyFontSize}
			color={UI_GOLD}
			textColor={0x1a1a1a}
			disabled={buyBonusDisabled}
			onclick={openBuyBonus}
	/>
</Container>
