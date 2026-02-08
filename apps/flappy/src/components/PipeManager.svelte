<script lang="ts">
	import { Graphics, Container, Text } from 'pixi-svelte';
	import { onDestroy } from 'svelte';
	import { stateBetDerived } from 'state-shared';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import {
		BIRD_RADIUS,
		BIRD_X,
		GAME_WIDTH,
		GAME_HEIGHT,
		PIPE_GAP,
		PIPE_PADDING_X,
		PIPE_SPACING,
		PIPE_INTERVAL_MS,
		PIPE_INTERVAL_MS_FAST,
		PIPE_WIDTH,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());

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

			// Hard wall: crash pipe must NEVER scroll past bird
			if (stateGame.crashTargetY !== null) {
				const crashPipeIndex = stateGame.pipesPassed;
				const crashPipeX = stateGame.activePipeX + crashPipeIndex * PIPE_SPACING;
				const minCrashPipeX = BIRD_X + BIRD_RADIUS + PIPE_WIDTH / 2;
				if (crashPipeX < minCrashPipeX) {
					stateGame.activePipeX = minCrashPipeX - crashPipeIndex * PIPE_SPACING;
				}
			}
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
		<Graphics
			x={pipe.x}
			draw={(g) => {
				g.clear();
				const gapTop = pipe.gapY - PIPE_GAP / 2;
				const gapBottom = pipe.gapY + PIPE_GAP / 2;
				g.rect(-PIPE_WIDTH / 2, -GAME_HEIGHT / 2, PIPE_WIDTH, gapTop + GAME_HEIGHT / 2);
				g.rect(-PIPE_WIDTH / 2, gapBottom, PIPE_WIDTH, GAME_HEIGHT / 2 - gapBottom);
				g.fill({ color: 0x2ec4b6 });
				g.rect(-PIPE_WIDTH / 2, gapTop - 12, PIPE_WIDTH, 12);
				g.rect(-PIPE_WIDTH / 2, gapBottom, PIPE_WIDTH, 12);
				g.fill({ color: 0x0f8279 });
			}}
		/>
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
