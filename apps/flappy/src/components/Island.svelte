<script lang="ts">
	import { Graphics, Container, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { ISLAND_CONFIG, ISLAND_SIZE } from '../game/constants';
	import type { IslandType, Position } from '../game/typesEmitterEvent';

	type Props = {
		id: string;
		type: IslandType;
		position: Position;
		value: number;
		status: 'idle' | 'moving' | 'collected' | 'lost';
	};

	const props: Props = $props();
	const context = getContext();

	let bobTime = $state(0);
	let collectScale = $state(1);
	let collectAlpha = $state(1);

	// Bob animation for idle state
	$effect(() => {
		if (props.status !== 'idle') return;

		const interval = setInterval(() => {
			bobTime = Date.now() / 1000;
		}, 50);

		return () => clearInterval(interval);
	});

	// Collection/lost animation
	$effect(() => {
		if (props.status === 'collected') {
			// Scale up and fade
			const duration = 800;
			const start = Date.now();
			const animate = () => {
				const elapsed = Date.now() - start;
				const progress = Math.min(elapsed / duration, 1);

				collectScale = 1 + progress * 0.5;
				collectAlpha = 1 - progress;

				if (progress < 1) {
					requestAnimationFrame(animate);
				}
			};
			animate();
		} else if (props.status === 'lost') {
			// Fade out quickly
			const duration = 500;
			const start = Date.now();
			const animate = () => {
				const elapsed = Date.now() - start;
				const progress = Math.min(elapsed / duration, 1);

				collectAlpha = 1 - progress;

				if (progress < 1) {
					requestAnimationFrame(animate);
				}
			};
			animate();
		}
	});

	const config = $derived(ISLAND_CONFIG[props.type]);
	const bobOffset = $derived(props.status === 'idle' ? Math.sin(bobTime * 2 + props.position.x * 0.01) * 3 : 0);
	const isAnchor = $derived(props.type === 'ANCHOR');

	// Format value for display
	const displayValue = $derived(() => {
		if (props.type === 'STAR') return 'x2';
		if (props.type === 'ANCHOR') return '';
		return `${props.value.toFixed(2)}x`;
	});
</script>

<Container
	x={props.position.x}
	y={props.position.y + bobOffset}
	scale={collectScale}
	alpha={collectAlpha}
>
	<!-- Island base (circle) -->
	<Graphics
		draw={(g) => {
			g.clear();

			// Shadow
			g.ellipse(3, 5, ISLAND_SIZE / 2, ISLAND_SIZE / 4);
			g.fill({ color: 0x000000, alpha: 0.3 });

			// Main circle
			g.circle(0, 0, ISLAND_SIZE / 2);
			g.fill({ color: config.color });

			// Highlight
			g.circle(-8, -8, ISLAND_SIZE / 6);
			g.fill({ color: 0xffffff, alpha: 0.3 });

			// Border
			g.circle(0, 0, ISLAND_SIZE / 2);
			g.stroke({ color: 0x000000, width: 2, alpha: 0.5 });

			// Anchor special: add weight lines
			if (isAnchor) {
				g.moveTo(-15, -5);
				g.lineTo(15, -5);
				g.moveTo(-10, 5);
				g.lineTo(10, 5);
				g.moveTo(0, -15);
				g.lineTo(0, 15);
				g.stroke({ color: 0x333333, width: 3 });
			}
		}}
	/>

	<!-- Type symbol/icon -->
	<Text
		y={-2}
		anchor={{ x: 0.5, y: 0.5 }}
		text={props.type === 'STAR' ? '★' : props.type === 'ANCHOR' ? '⚓' : props.type.charAt(0)}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: props.type === 'STAR' || props.type === 'ANCHOR' ? 28 : 20,
			fontWeight: '900',
			fill: props.type === 'ANCHOR' ? 0x333333 : 0xffffff,
		}}
	/>

	<!-- Value label -->
	{#if displayValue()}
		<Text
			y={ISLAND_SIZE / 2 + 12}
			anchor={{ x: 0.5, y: 0.5 }}
			text={displayValue()}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: 12,
				fontWeight: '700',
				fill: config.color,
				stroke: { color: 0x000000, width: 3 },
			}}
		/>
	{/if}
</Container>
