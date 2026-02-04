<script lang="ts" module>
	import type { Position } from '../game/typesEmitterEvent';

	export type EmitterEventWave =
		| { type: 'waveStart'; origin: Position; maxRadius: number; duration: number; isGolden: boolean }
		| { type: 'waveComplete' };
</script>

<script lang="ts">
	import { Graphics, Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GRID, WAVE_RING_COUNT, WAVE_RING_DELAY } from '../game/constants';

	const context = getContext();

	type WaveRing = {
		id: number;
		radius: number;
		alpha: number;
		startTime: number;
	};

	let active = $state(false);
	let origin = $state<Position>({ x: 0, y: 0 });
	let maxRadius = $state(600);
	let duration = $state(2000);
	let isGolden = $state(false);
	let rings = $state<WaveRing[]>([]);
	let resolveComplete: (() => void) | null = null;

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		waveStart: async (event) => {
			origin = event.origin;
			maxRadius = event.maxRadius;
			duration = event.duration;
			isGolden = event.isGolden;
			active = true;
			rings = [];

			// Create promise to wait for completion
			const completePromise = new Promise<void>((resolve) => {
				resolveComplete = resolve;
			});

			// Start rings with stagger
			for (let i = 0; i < WAVE_RING_COUNT; i++) {
				setTimeout(() => {
					rings = [
						...rings,
						{
							id: i,
							radius: 0,
							alpha: 0.8,
							startTime: Date.now(),
						},
					];
				}, i * WAVE_RING_DELAY);
			}

			// Animate rings
			const animateRings = () => {
				if (!active) return;

				const now = Date.now();
				let allComplete = true;

				rings = rings.map((ring) => {
					const elapsed = now - ring.startTime;
					const progress = Math.min(elapsed / duration, 1);

					if (progress < 1) allComplete = false;

					return {
						...ring,
						radius: maxRadius * progress,
						alpha: 0.8 * (1 - progress),
					};
				});

				if (allComplete && rings.length === WAVE_RING_COUNT) {
					// All rings complete
					active = false;
					rings = [];
					context.eventEmitter.broadcast({ type: 'waveComplete' });
					if (resolveComplete) {
						resolveComplete();
						resolveComplete = null;
					}
				} else {
					requestAnimationFrame(animateRings);
				}
			};

			requestAnimationFrame(animateRings);

			return completePromise;
		},
	});

	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const waveColor = $derived(isGolden ? 0xffd700 : 0x00bfff);
</script>

{#if active}
	<Container
		x={boardLayout.x}
		y={boardLayout.y}
		scale={boardLayout.scale}
		pivot={{ x: GRID.WIDTH / 2, y: GRID.HEIGHT / 2 }}
	>
		{#each rings as ring (ring.id)}
			<Graphics
				x={origin.x}
				y={origin.y}
				alpha={ring.alpha}
				draw={(g) => {
					g.clear();
					if (ring.radius > 0) {
						g.circle(0, 0, ring.radius);
						g.stroke({
							color: waveColor,
							width: isGolden ? 6 : 4,
							alpha: 1,
						});

						// Inner glow for golden wave
						if (isGolden) {
							g.circle(0, 0, ring.radius * 0.95);
							g.stroke({
								color: 0xffff00,
								width: 2,
								alpha: 0.5,
							});
						}
					}
				}}
			/>
		{/each}

		<!-- Splash effect at origin -->
		{#if rings.length > 0 && rings[0].radius < 50}
			<Graphics
				x={origin.x}
				y={origin.y}
				alpha={1 - rings[0].radius / 50}
				draw={(g) => {
					g.clear();
					// Center splash
					g.circle(0, 0, 20);
					g.fill({ color: 0xffffff, alpha: 0.8 });

					// Spray droplets
					for (let i = 0; i < 8; i++) {
						const angle = (i / 8) * Math.PI * 2;
						const dist = 30 + rings[0].radius * 0.5;
						const x = Math.cos(angle) * dist;
						const y = Math.sin(angle) * dist;
						g.circle(x, y, 5);
						g.fill({ color: 0xffffff, alpha: 0.6 });
					}
				}}
			/>
		{/if}
	</Container>
{/if}
