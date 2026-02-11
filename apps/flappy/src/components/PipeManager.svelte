<script lang="ts">
	import { Sprite, Container, Text } from 'pixi-svelte';
	import { onDestroy } from 'svelte';
	import { stateBetDerived } from 'state-shared';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import {
		GAME_WIDTH,
		PIPE_PADDING_X,
		PIPE_SPACING,
		PIPE_INTERVAL_MS,
		PIPE_INTERVAL_MS_FAST,
		PIPE_WIDTH,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());

	// Pipe sprite: 311x1472 px. Scale to match PIPE_WIDTH in game units.
	const PIPE_IMG_W = 311;
	const PIPE_IMG_H = 1472;
	const PIPE_PART_IMG_H = 1186;
	const PIPE_SCALE = PIPE_WIDTH / PIPE_IMG_W;

	// Rendered heights in game units
	const PIPE_RENDERED_H = PIPE_IMG_H * PIPE_SCALE;
	const PIPE_PART_RENDERED_H = PIPE_PART_IMG_H * PIPE_SCALE;

	const getRightMargin = () =>
		layoutType === 'landscape' ? 220 : layoutType === 'portrait' ? 160 : 0;

	const getStartX = () => GAME_WIDTH / 2 + PIPE_PADDING_X - getRightMargin();
	const getEndX = () => -GAME_WIDTH / 2 - PIPE_PADDING_X;

	const getScrollSpeed = () => {
		const interval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		return (PIPE_SPACING * stateGame.speedMultiplier) / Math.max(1, interval) / stateBetDerived.timeScale();
	};

	let rafId = 0;
	let lastTs = 0;

	onDestroy(() => {
		if (rafId) cancelAnimationFrame(rafId);
	});

	const tick = (ts: number) => {
		// Freeze during bonus — reset lastTs so no jump on resume
		if (stateGame.bonus.phase !== 'hidden') {
			lastTs = 0;
			rafId = requestAnimationFrame(tick);
			return;
		}
		if (!lastTs) lastTs = ts;
		const delta = ts - lastTs;
		lastTs = ts;

		if (stateGame.isRoundActive && !stateGame.crashed) {
			const speed = getScrollSpeed();
			stateGame.activePipeX -= speed * delta;
		}

		rafId = requestAnimationFrame(tick);
	};

	context.eventEmitter.subscribeOnMount({
		roundStart: () => {
			lastTs = 0;
		},
		pipePassed: (event) => {
			stateGame.currentPipeIndex = event.pipeIndex;
		},
		roundEnd: () => {
			lastTs = 0;
		},
	});

	if (typeof window !== 'undefined') {
		rafId = requestAnimationFrame(tick);
	}

	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * PIPE_SPACING;

	const visiblePipes = $derived(
		stateGame.pipes
			.map((pipe) => ({ ...pipe, x: pipeXForIndex(pipe.index) }))
			.filter((pipe) => pipe.x > getEndX() - PIPE_WIDTH && pipe.x < getStartX() + PIPE_WIDTH),
	);
</script>

<Container x={boardLayout.x} y={boardLayout.y} scale={boardLayout.scale}>
	{#each visiblePipes as pipe (pipe.index)}
		{@const gapTop = pipe.gapY - pipe.gap / 2}
		{@const gapBottom = pipe.gapY + pipe.gap / 2}

		<!-- Bottom pipe: cap at top (facing gap), body extends downward -->
		<Sprite
			key="pipe"
			x={pipe.x}
			y={gapBottom}
			anchor={{ x: 0.5, y: 0 }}
			scale={{ x: PIPE_SCALE, y: PIPE_SCALE }}
		/>
		<!-- Bottom pipe body extensions (3 segments for full coverage on mobile) -->
		{#each [1, 2, 3] as seg}
			<Sprite
				key="pipePart"
				x={pipe.x}
				y={gapBottom + PIPE_RENDERED_H + (seg - 1) * PIPE_PART_RENDERED_H - 1}
				anchor={{ x: 0.5, y: 0 }}
				scale={{ x: PIPE_SCALE, y: PIPE_SCALE }}
			/>
		{/each}

		<!-- Top pipe: flipped vertically, cap at bottom (facing gap), body extends upward -->
		<Sprite
			key="pipe"
			x={pipe.x}
			y={gapTop}
			anchor={{ x: 0.5, y: 0 }}
			scale={{ x: PIPE_SCALE, y: -PIPE_SCALE }}
		/>
		<!-- Top pipe body extensions (3 segments for full coverage on mobile) -->
		{#each [1, 2, 3] as seg}
			<Sprite
				key="pipePart"
				x={pipe.x}
				y={gapTop - PIPE_RENDERED_H - (seg - 1) * PIPE_PART_RENDERED_H + 1}
				anchor={{ x: 0.5, y: 0 }}
				scale={{ x: PIPE_SCALE, y: -PIPE_SCALE }}
			/>
		{/each}

		<!-- Multiplier label in gap center -->
		<Text
			x={pipe.x}
			y={pipe.gapY}
			anchor={{ x: 0.5, y: 0.5 }}
			text={`${(pipe.baseMult / 100).toFixed(2)}x`}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: 26,
				fontWeight: '700',
				fill: 0xffffff,
				stroke: { color: 0x0b1633, width: 3 },
			}}
		/>
	{/each}
</Container>
