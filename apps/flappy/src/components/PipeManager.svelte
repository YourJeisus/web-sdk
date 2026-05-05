<script lang="ts">
	import { Sprite, Container } from 'pixi-svelte';
	import { onDestroy } from 'svelte';
	import { stateBetDerived } from 'state-shared';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import {
		BIRD_X,
		PIPE_GAP_START,
		PIPE_INTERVAL_MS,
		PIPE_INTERVAL_MS_FAST,
		PIPE_WIDTH,
		GROUND_TILE_HEIGHT,
		GROUND_SURFACE_Y,
	} from '../game/constants';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const pipeSpacing = $derived(context.stateGameDerived.pipeSpacing());

	// Actual visible half-width in design space (wider than GAME_WIDTH on desktop due to height-constrained scaling)
	const visibleHalfW = $derived(mainLayout.width / (2 * boardLayout.scale));

	// Monolithic pipe sprite: 311x1472 px. Scale to match PIPE_WIDTH in game units.
	const PIPE_IMG_W = 311;
	const PIPE_IMG_H = 1472;
	const PIPE_SCALE = PIPE_WIDTH / PIPE_IMG_W;
	// Pipe height in game units (for extension calculation)
	const PIPE_GU_H = PIPE_IMG_H * PIPE_SCALE;

	// Ground tile: 1029x183 px — uniform scale for 2.5x thickness
	const GROUND_IMG_W = 1029;
	const GROUND_IMG_H = 183;
	const GROUND_SCALE = GROUND_TILE_HEIGHT / GROUND_IMG_H;
	const GROUND_TILE_GU_W = GROUND_IMG_W * GROUND_SCALE;

	// Ground tile count is computed reactively based on actual visible width

	// Pipe visibility bounds: use actual visible width so pipes scroll in from off-screen
	const getStartX = () => visibleHalfW + PIPE_WIDTH;
	const getEndX = () => -(visibleHalfW + PIPE_WIDTH);

	const getScrollSpeed = () => {
		const interval = stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		return (
			(pipeSpacing * stateGame.speedMultiplier * stateBetDerived.timeScale()) /
			Math.max(1, interval)
		);
	};

	// Label fade distance: how many px of scrolling to fully fade the label after passing
	const LABEL_FADE_PX = 300;
	const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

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

		if (
			stateGame.isRoundActive
			&& !stateGame.crashed
			&& !stateGame.worldPaused
			&& !stateGame.terminalWorldPaused
		) {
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

	const firstPipeStartX = $derived(context.stateGameDerived.firstPipeStartX());
	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * pipeSpacing;
	const pipeDisplayMultipliers = $derived.by(() => {
		let current = 100;
		return stateGame.pipes.map((pipe) => {
			current = Math.max(0, Math.round((current * pipe.baseMult) / 100));
			return current;
		});
	});

	$effect(() => {
		if (
			!stateGame.isRoundActive &&
			!stateGame.crashed &&
			stateGame.pipes.length === 0 &&
			stateGame.bonus.phase === 'hidden'
		) {
			stateGame.activePipeX = firstPipeStartX;
		}
	});

	const idlePipes = $derived.by(() => {
		return [
			{
				index: 0,
				baseMult: 0,
				gapY: context.stateGameDerived.pipeGapForIndex(0),
				gap: PIPE_GAP_START,
				x: firstPipeStartX,
				showLabel: false,
			},
		];
	});

	const visiblePipes = $derived.by(() => {
		const source =
			stateGame.isRoundActive && stateGame.pipes.length
				? stateGame.pipes.map((pipe) => ({
						...pipe,
						x: pipeXForIndex(pipe.index),
						showLabel: pipe.index < stateGame.pipeCount,
					}))
				: stateGame.crashed
					? []
					: idlePipes;
		return source.filter(
			(pipe) => pipe.x > getEndX() - PIPE_WIDTH && pipe.x < getStartX() + PIPE_WIDTH,
		);
	});

	// Ground tile X positions — derived from scroll offset and actual visible width
	const groundTileXs = $derived.by(() => {
		const halfVisible = visibleHalfW;
		const scrollOffset =
			((stateGame.activePipeX % GROUND_TILE_GU_W) + GROUND_TILE_GU_W) % GROUND_TILE_GU_W;
		const tileCount = Math.ceil((halfVisible * 2) / GROUND_TILE_GU_W) + 3;
		const xs: number[] = [];
		for (let i = -1; i < tileCount; i++) {
			xs.push(-halfVisible + scrollOffset + i * GROUND_TILE_GU_W);
		}
		return xs;
	});
</script>

<Container x={boardLayout.x} y={boardLayout.y} scale={boardLayout.scale}>
	{#each visiblePipes as pipe (pipe.index)}
		{@const gapTop = pipe.gapY - pipe.gap / 2}
		{@const gapBottom = pipe.gapY + pipe.gap / 2}

		<!-- BOTTOM PIPE: cap at top (facing gap), body extends down behind ground -->
		<Sprite
			key="pipe"
			x={pipe.x}
			y={gapBottom}
			anchor={{ x: 0.5, y: 0 }}
			scale={{ x: PIPE_SCALE, y: PIPE_SCALE }}
			zIndex={5}
		/>

		<!-- TOP PIPE: flipped vertically, cap at bottom (facing gap), body extends up -->
		<Sprite
			key="pipe"
			x={pipe.x}
			y={gapTop}
			anchor={{ x: 0.5, y: 0 }}
			scale={{ x: PIPE_SCALE, y: -PIPE_SCALE }}
			zIndex={5}
		/>
		<!-- TOP PIPE EXTENSION: body segment to reach past screen top -->
		<Sprite
			key="pipePart"
			x={pipe.x}
			y={gapTop - PIPE_GU_H + 2}
			anchor={{ x: 0.5, y: 0 }}
			scale={{ x: PIPE_SCALE, y: -PIPE_SCALE }}
			zIndex={5}
		/>

		<!-- Multiplier label — fades out as pipe scrolls past bird -->
		{@const passed = pipe.index < stateGame.pipesPassed}
		{@const labelMultiplier = pipeDisplayMultipliers[pipe.index] ?? pipe.baseMult}
		{@const fadeRaw = passed ? Math.min(1, (BIRD_X - pipe.x) / LABEL_FADE_PX) : 0}
		{@const fadeT = easeOut(fadeRaw)}
		{#if pipe.showLabel && stateGame.isRoundActive && !stateGame.crashed && fadeT < 1}
			<Container
				x={pipe.x}
				y={pipe.gapY - fadeT * 100 - 35}
				alpha={1 - fadeT}
				scale={1 + fadeT * 0.3}
				zIndex={6}
			>
				<BitmapNumber text={`${(labelMultiplier / 100).toFixed(2)}x`} height={70} anchor={0.5} />
			</Container>
		{/if}
	{/each}

	<!-- GROUND TILES: scrolling textured surface, rendered on top of pipes -->
	{#each groundTileXs as gtx, i (i)}
		<Sprite
			key="ground"
			x={gtx}
			y={GROUND_SURFACE_Y}
			anchor={{ x: 0, y: 0 }}
			scale={{ x: GROUND_SCALE, y: GROUND_SCALE }}
			zIndex={10}
		/>
	{/each}
</Container>
