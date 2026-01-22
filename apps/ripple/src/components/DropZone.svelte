<script lang="ts">
	/**
	 * DropZone.svelte
	 *
	 * Interactive area for selecting where to drop the stone.
	 * Click on the water to set the drop point.
	 */
	import { Container, Graphics } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GRID } from '../game/constants';

	const context = getContext();

	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	// Handle click on the drop zone
	function handleClick(event: any) {
		// Don't allow clicks during animation
		if (context.stateGame.demo.phase === 'playing' || context.stateGame.isRoundActive) {
			return;
		}

		// Get click position relative to the container
		const point = event.data?.global || event.global;
		if (!point) return;

		// Convert screen coordinates to physics coordinates
		const physicsPos = context.stateGameDerived.screenToPhysics({ x: point.x, y: point.y });

		// Clamp to valid drop zone (not too close to shores)
		const clampedPos = {
			x: Math.max(50, Math.min(GRID.WIDTH - 50, physicsPos.x)),
			y: Math.max(GRID.OPPONENT_SHORE_Y + 50, Math.min(GRID.PLAYER_SHORE_Y - 100, physicsPos.y)),
		};

		// Update state
		context.stateGame.demo.selectedDropPoint = clampedPos;
	}

	// Calculate drop zone boundaries in screen coordinates
	const dropZoneScreen = $derived(() => {
		const topLeft = context.stateGameDerived.physicsToScreen({ x: 0, y: GRID.OPPONENT_SHORE_Y });
		const bottomRight = context.stateGameDerived.physicsToScreen({ x: GRID.WIDTH, y: GRID.PLAYER_SHORE_Y });
		return {
			x: topLeft.x,
			y: topLeft.y,
			width: bottomRight.x - topLeft.x,
			height: bottomRight.y - topLeft.y,
		};
	});

	// Show hint when no drop point selected
	const showHint = $derived(
		context.stateGame.demo.phase === 'ready' && !context.stateGame.demo.selectedDropPoint
	);
</script>

<!-- Invisible clickable area covering the water -->
<Container>
	<Graphics
		eventMode="static"
		cursor="crosshair"
		onclick={handleClick}
		draw={(g) => {
			g.clear();
			const zone = dropZoneScreen();
			// Invisible rectangle for hit detection
			g.rect(zone.x, zone.y, zone.width, zone.height);
			g.fill({ color: 0x000000, alpha: 0.001 }); // Nearly invisible but clickable
		}}
	/>

	<!-- Visual hint when waiting for drop point selection -->
	{#if showHint}
		<Graphics
			alpha={0.3}
			draw={(g) => {
				g.clear();
				const zone = dropZoneScreen();
				// Pulsing border to indicate clickable area
				g.rect(zone.x + 10, zone.y + 10, zone.width - 20, zone.height - 20);
				g.stroke({ color: 0x00ffff, width: 2, alpha: 0.5 });
			}}
		/>
	{/if}
</Container>
