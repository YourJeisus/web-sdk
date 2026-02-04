<script lang="ts" module>
	export type EmitterEventWater =
		| { type: 'waterShow' }
		| { type: 'waterHide' }
		| { type: 'waterSetMode'; mode: 'calm' | 'storm' | 'tsunami' };
</script>

<script lang="ts">
	import { Graphics, Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { WATER_COLORS, GRID } from '../game/constants';
	import type { GameMode } from '../game/typesEmitterEvent';

	const context = getContext();

	let visible = $state(false);
	let mode = $state<GameMode>('storm');
	let rippleTime = $state(0);

	// Animate ripples
	$effect(() => {
		if (!visible) return;

		const interval = setInterval(() => {
			rippleTime = Date.now() / 1000;
		}, 50);

		return () => clearInterval(interval);
	});

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		waterShow: () => {
			visible = true;
		},
		waterHide: () => {
			visible = false;
		},
		waterSetMode: (event) => {
			mode = event.mode;
		},
	});

	// Get colors based on mode
	const colors = $derived(WATER_COLORS[mode]);

	// Calculate board layout
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
</script>

{#if visible}
	<Container
		x={boardLayout.x}
		y={boardLayout.y}
		scale={boardLayout.scale}
		pivot={{ x: GRID.WIDTH / 2, y: GRID.HEIGHT / 2 }}
	>
		<!-- Water gradient background -->
		<Graphics
			draw={(g) => {
				g.clear();

				// Create gradient effect with multiple horizontal strips
				const stripCount = 20;
				const stripHeight = GRID.HEIGHT / stripCount;

				for (let i = 0; i < stripCount; i++) {
					const t = i / (stripCount - 1);
					// Interpolate between top and bottom colors
					const r1 = (colors.top >> 16) & 0xff;
					const g1 = (colors.top >> 8) & 0xff;
					const b1 = colors.top & 0xff;
					const r2 = (colors.bottom >> 16) & 0xff;
					const g2 = (colors.bottom >> 8) & 0xff;
					const b2 = colors.bottom & 0xff;

					const r = Math.round(r1 + (r2 - r1) * t);
					const g3 = Math.round(g1 + (g2 - g1) * t);
					const b = Math.round(b1 + (b2 - b1) * t);
					const color = (r << 16) | (g3 << 8) | b;

					g.rect(0, i * stripHeight, GRID.WIDTH, stripHeight + 1);
					g.fill({ color });
				}
			}}
		/>

		<!-- Subtle ripple effect (animated lines) -->
		<Graphics
			alpha={0.3}
			draw={(g) => {
				g.clear();

				// Draw animated wave lines
				const waveCount = 8;
				for (let i = 0; i < waveCount; i++) {
					const baseY = (GRID.HEIGHT / waveCount) * i + 30;
					const amplitude = 5 + Math.sin(i * 0.5) * 3;
					const frequency = 0.02 + i * 0.003;
					const phase = rippleTime * 2 + i * 0.5;

					g.moveTo(0, baseY + Math.sin(phase) * amplitude);

					for (let x = 0; x <= GRID.WIDTH; x += 10) {
						const y = baseY + Math.sin(x * frequency + phase) * amplitude;
						g.lineTo(x, y);
					}

					g.stroke({ color: 0xffffff, width: 1, alpha: 0.2 });
				}
			}}
		/>
	</Container>
{/if}
