<script lang="ts">
	import { onMount } from 'svelte';
	import { Container } from 'pixi-svelte';
	import { stateModal, stateSound } from 'state-shared';
	import { getContext } from '../game/context';
	import {
		GROUND_SURFACE_Y,
		UI_DARK_BG,
		UI_PADDING,
	} from '../game/constants';
	import GameButton from './GameButton.svelte';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const isUltraShort = $derived(canvasSizes.height < 320);
	const isNarrow = $derived(canvasSizes.width < 500);
	const isPortraitMobile = $derived(isNarrow && canvasSizes.height > canvasSizes.width);

	// Ground screen Y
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

	// ── Right-side utility buttons (Menu + Sound) ──
	const pad = $derived(isUltraShort ? 4 : UI_PADDING);
	const smallW = $derived(isUltraShort ? 28 : isPortraitMobile ? 42 : isNarrow ? 36 : 48);
	const smallH = $derived(isUltraShort ? 24 : isPortraitMobile ? 38 : isNarrow ? 30 : 42);
	const menuFontSize = $derived(isUltraShort ? 12 : isPortraitMobile ? 18 : isNarrow ? 15 : 20);
	const soundFontSize = $derived(isUltraShort ? 10 : isPortraitMobile ? 14 : isNarrow ? 12 : 16);
	const btnGap = $derived(isUltraShort ? 4 : 8);

	// Mobile portrait: top-left; landscape/desktop: bottom-right
	const mobilePad = $derived(Math.round(Math.max(canvasSizes.width * 0.04, 14)));
	const posX = $derived(isPortraitMobile
		? mobilePad + smallW / 2
		: canvasSizes.width - pad - smallW / 2,
	);
	const upperY = $derived.by(() => {
		if (isPortraitMobile) return pad + smallH / 2;
		if (isUltraShort) return groundScreenY - smallH * 2 - btnGap - 4;
		return groundScreenY - smallH * 2 - btnGap - pad - 8;
	});
	const lowerY = $derived(upperY + smallH + btnGap);
</script>

<!-- ═══ Menu + Sound (mobile portrait: top-left, landscape: bottom-right) ═══ -->
<Container x={posX} y={upperY}>
	<GameButton
		width={smallW}
		height={smallH}
		label="≡"
		fontSize={menuFontSize}
		color={UI_DARK_BG}
		active={settingsOpen}
		onclick={toggleSettings}
	/>
</Container>

<Container x={posX} y={lowerY}>
	<GameButton
		width={smallW}
		height={smallH}
		label={isMuted ? '🔇' : '🔊'}
		fontSize={soundFontSize}
		color={UI_DARK_BG}
		active={!isMuted}
		onclick={toggleSound}
	/>
</Container>
