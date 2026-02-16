<script lang="ts">
	import { onMount } from 'svelte';
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { stateBetDerived, stateBet, stateConfig } from 'state-shared';
	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';

	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const safeTop = $derived(boardLayout.y - boardLayout.height / 2);
	const safeBottom = $derived(boardLayout.y + boardLayout.height / 2);
	const safeHeight = $derived(safeBottom - safeTop);
	const buttonX = $derived.by(() => {
		if (layoutType === 'landscape') return boardLayout.x - boardLayout.width / 2 + 170;
		if (layoutType === 'portrait') return boardLayout.x + boardLayout.width / 2 - 90;
		return layout.width - 140;
	});
	const FLAP_HEIGHT = 70;
	const SPEED_HEIGHT = 56;
	const BUTTON_GAP = 14;
	const stackHeight = FLAP_HEIGHT + BUTTON_GAP + SPEED_HEIGHT;
	const stackTop = $derived.by(() => {
		const desiredTop = safeTop + safeHeight * 0.55 - stackHeight / 2;
		const minTop = safeTop + 40;
		const maxTop = safeBottom - stackHeight - 20;
		return Math.min(Math.max(desiredTop, minTop), maxTop);
	});
	const flapY = $derived(stackTop + FLAP_HEIGHT / 2);
	const speedY = $derived(flapY + FLAP_HEIGHT / 2 + BUTTON_GAP + SPEED_HEIGHT / 2);

	const flap = () => {
		context.eventEmitter.broadcast({ type: 'birdFlap' });
	};

	const toggleSpeed = () => {
		if (stateConfig.jurisdiction.disabledTurbo) return;
		stateBetDerived.updateIsTurbo(!stateBet.isTurbo, { persistent: true });
	};

	const speedLabel = $derived(stateBet.isTurbo ? i18nDerived.fast() : i18nDerived.speed());
	const speedDisabled = $derived(stateConfig.jurisdiction.disabledTurbo);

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
			flap();
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	});
</script>

<Container x={buttonX} y={flapY}>
	<Graphics
		eventMode="static"
		cursor={context.stateGame.isRoundActive ? 'pointer' : 'default'}
		onclick={flap}
		draw={(g) => {
			g.clear();
			g.roundRect(-70, -35, 140, 70, 16);
			g.fill({ color: context.stateGame.isRoundActive ? 0xffd166 : 0x666666 });
		}}
	/>
	<Text
		text={i18nDerived.flap()}
		anchor={{ x: 0.5, y: 0.5 }}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 22,
			fontWeight: '700',
			fill: 0x0b1633,
		}}
	/>
</Container>

<Container x={buttonX} y={speedY}>
	<Graphics
		eventMode="static"
		cursor={speedDisabled ? 'default' : 'pointer'}
		onclick={toggleSpeed}
		draw={(g) => {
			g.clear();
			g.roundRect(-70, -28, 140, 56, 14);
			g.fill({ color: speedDisabled ? 0x4a4a4a : 0x3a86ff });
		}}
	/>
	<Text
		text={speedLabel}
		anchor={{ x: 0.5, y: 0.5 }}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 16,
			fontWeight: '700',
			fill: 0xffffff,
		}}
	/>
</Container>
