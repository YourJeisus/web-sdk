<script lang="ts">
	import { Graphics, Container, Text } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import {
		GAME_WIDTH,
		GAME_HEIGHT,
		GATE_GAP,
		GATE_PADDING_X,
		GATE_TRAVEL_MS,
		GATE_TRAVEL_MS_FAST,
		GATE_WIDTH,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const layoutType = $derived(context.stateLayoutDerived.layoutType());

	const animateGate = async (gateIndex: number) => {
		return new Promise<void>((resolve) => {
		const rightMargin =
			layoutType === 'landscape' ? 220 : layoutType === 'portrait' ? 160 : 0;
			const startX = GAME_WIDTH / 2 + GATE_PADDING_X - rightMargin;
			const endX = -GAME_WIDTH / 2 - GATE_PADDING_X;
		const durationBase =
			stateGame.speedProfile === 'fast' ? GATE_TRAVEL_MS_FAST : GATE_TRAVEL_MS;
		const duration = durationBase / stateBetDerived.timeScale();
		const start = Date.now();
		const sideOffset = (gateIndex % 2 === 0 ? -1 : 1) * GAME_WIDTH * 0.12;

			const tick = () => {
				const elapsed = Date.now() - start;
				const progress = Math.min(elapsed / duration, 1);
				const eased = 1 - Math.pow(1 - progress, 3);
			stateGame.activeGateX = startX + (endX - startX) * eased + sideOffset;
				if (progress < 1) {
					requestAnimationFrame(tick);
				} else {
					resolve();
				}
			};

			requestAnimationFrame(tick);
		});
	};

	context.eventEmitter.subscribeOnMount({
		gatePassed: async (event) => {
			stateGame.currentGateIndex = event.gateIndex;
			await animateGate(event.gateIndex);
		},
		gateCollision: async (event) => {
			stateGame.currentGateIndex = event.gateIndex;
			await animateGate(event.gateIndex);
		},
	});

	const activeGate = $derived(
		stateGame.gates.find((gate) => gate.index === stateGame.currentGateIndex) ?? null,
	);
</script>

{#if activeGate}
	<Container
		x={boardLayout.x}
		y={boardLayout.y}
		scale={boardLayout.scale}
	>
		<Graphics
			x={stateGame.activeGateX}
			draw={(g) => {
				g.clear();
				const gapTop = activeGate.gapY - GATE_GAP / 2;
				const gapBottom = activeGate.gapY + GATE_GAP / 2;
				g.rect(-GATE_WIDTH / 2, -GAME_HEIGHT / 2, GATE_WIDTH, gapTop + GAME_HEIGHT / 2);
				g.rect(-GATE_WIDTH / 2, gapBottom, GATE_WIDTH, GAME_HEIGHT / 2 - gapBottom);
				g.fill({ color: 0x2ec4b6 });
				g.rect(-GATE_WIDTH / 2, gapTop - 12, GATE_WIDTH, 12);
				g.rect(-GATE_WIDTH / 2, gapBottom, GATE_WIDTH, 12);
				g.fill({ color: 0x0f8279 });
			}}
		/>
		<Text
			x={stateGame.activeGateX}
			y={activeGate.gapY}
			anchor={{ x: 0.5, y: 0.5 }}
			text={`${(activeGate.multiplier / 100).toFixed(2)}x`}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: 26,
				fontWeight: '700',
				fill: 0xffffff,
				stroke: { color: 0x0b1633, width: 3 },
			}}
		/>
	</Container>
{/if}
