<script lang="ts" module>
	export type EmitterEventShore = { type: 'shoreHighlight' } | { type: 'shoreNormal' };
</script>

<script lang="ts">
	import { Graphics, Container, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GRID } from '../game/constants';

	const context = getContext();

	let highlighted = $state(false);
	let pulseTime = $state(0);

	// Animate pulse when highlighted
	$effect(() => {
		if (!highlighted) return;

		const interval = setInterval(() => {
			pulseTime = Date.now() / 1000;
		}, 50);

		return () => clearInterval(interval);
	});

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		shoreHighlight: () => {
			highlighted = true;
		},
		shoreNormal: () => {
			highlighted = false;
		},
	});

	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const shoreY = $derived(GRID.PLAYER_SHORE_Y);

	// Pulse alpha when highlighted
	const pulseAlpha = $derived(highlighted ? 0.6 + Math.sin(pulseTime * 4) * 0.3 : 0.4);
</script>

<Container
	x={boardLayout.x}
	y={boardLayout.y}
	scale={boardLayout.scale}
	pivot={{ x: GRID.WIDTH / 2, y: GRID.HEIGHT / 2 }}
>
	<!-- Shore zone indicator -->
	<Graphics
		alpha={pulseAlpha}
		draw={(g) => {
			g.clear();

			// Draw shore zone (bottom area)
			g.rect(0, shoreY, GRID.WIDTH, GRID.HEIGHT - shoreY);
			g.fill({ color: highlighted ? 0x00ff88 : 0xf5deb3, alpha: 0.3 });

			// Draw shore line
			g.moveTo(0, shoreY);
			g.lineTo(GRID.WIDTH, shoreY);
			g.stroke({
				color: highlighted ? 0x00ff88 : 0xffd700,
				width: highlighted ? 4 : 2,
				alpha: 1,
			});
		}}
	/>

	<!-- Shore label -->
	<Text
		x={GRID.WIDTH / 2}
		y={shoreY + 25}
		anchor={{ x: 0.5, y: 0.5 }}
		text="YOUR SHORE"
		style={{
			fontFamily: 'proxima-nova',
			fontSize: 14 / boardLayout.scale,
			fontWeight: '700',
			fill: highlighted ? 0x00ff88 : 0xffd700,
			letterSpacing: 2,
		}}
		alpha={0.8}
	/>
</Container>
