<script lang="ts" module>
	import type { Position } from '../game/typesEmitterEvent';

	export type EmitterEventDropIndicator =
		| { type: 'dropIndicatorShow'; position: Position; force: number }
		| { type: 'dropIndicatorHide' };
</script>

<script lang="ts">
	import { Graphics, Container, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GRID } from '../game/constants';

	const context = getContext();

	let eventVisible = $state(false);
	let eventPosition = $state<Position>({ x: 0, y: 0 });
	let eventForce = $state(5);
	let pulseTime = $state(0);

	// Use demo state or event state
	const selectedDropPoint = $derived(context.stateGame.demo.selectedDropPoint);
	const selectedForce = $derived(context.stateGame.demo.selectedForce);
	const demoPhase = $derived(context.stateGame.demo.phase);

	// Show if event visible OR user selected a drop point in demo mode
	const visible = $derived(eventVisible || (demoPhase === 'ready' && selectedDropPoint !== null));
	const position = $derived(selectedDropPoint || eventPosition);
	const force = $derived(selectedDropPoint ? selectedForce : eventForce);

	// Pulse animation
	$effect(() => {
		if (!visible) return;

		const interval = setInterval(() => {
			pulseTime = Date.now() / 1000;
		}, 50);

		return () => clearInterval(interval);
	});

	// Subscribe to events (for production mode)
	context.eventEmitter.subscribeOnMount({
		dropIndicatorShow: (event) => {
			eventPosition = event.position;
			eventForce = event.force;
			eventVisible = true;
		},
		dropIndicatorHide: () => {
			eventVisible = false;
		},
	});

	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const pulseScale = $derived(1 + Math.sin(pulseTime * 4) * 0.1);
	const pulseAlpha = $derived(0.6 + Math.sin(pulseTime * 4) * 0.3);

	// Color based on mode
	const indicatorColor = $derived(demoPhase === 'ready' ? 0x00ff88 : 0xff4444);
</script>

{#if visible && position}
	<Container
		x={boardLayout.x}
		y={boardLayout.y}
		scale={boardLayout.scale}
		pivot={{ x: GRID.WIDTH / 2, y: GRID.HEIGHT / 2 }}
	>
		<Container x={position.x} y={position.y} scale={pulseScale}>
			<!-- Target crosshair -->
			<Graphics
				alpha={pulseAlpha}
				draw={(g) => {
					g.clear();
					const color = indicatorColor;

					// Outer circle
					g.circle(0, 0, 30);
					g.stroke({ color, width: 3 });

					// Inner circle
					g.circle(0, 0, 15);
					g.stroke({ color, width: 2 });

					// Crosshair lines
					g.moveTo(-40, 0);
					g.lineTo(-20, 0);
					g.moveTo(20, 0);
					g.lineTo(40, 0);
					g.moveTo(0, -40);
					g.lineTo(0, -20);
					g.moveTo(0, 20);
					g.lineTo(0, 40);
					g.stroke({ color, width: 2 });

					// Center dot
					g.circle(0, 0, 4);
					g.fill({ color });
				}}
			/>

			<!-- Force indicator -->
			<Text
				y={-55}
				anchor={{ x: 0.5, y: 0.5 }}
				text={`Force: ${force}`}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: 14 / boardLayout.scale,
					fontWeight: '700',
					fill: indicatorColor,
					stroke: { color: 0x000000, width: 3 },
				}}
			/>
		</Container>
	</Container>
{/if}
