<script lang="ts" module>
	import type { IslandData, MovementData, Position } from '../game/typesEmitterEvent';

	export type EmitterEventIslands =
		| { type: 'islandsInit'; islands: IslandData[] }
		| { type: 'islandsMove'; movements: MovementData[] }
		| { type: 'islandCollect'; id: string }
		| { type: 'islandLost'; id: string }
		| { type: 'islandsClear' };
</script>

<script lang="ts">
	import { Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GRID } from '../game/constants';
	import { stateGame, type IslandState } from '../game/stateGame.svelte';
	import Island from './Island.svelte';

	const context = getContext();

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		islandsInit: (event) => {
			// Initialize islands with their starting positions
			stateGame.islands = event.islands.map((island) => ({
				...island,
				status: 'idle' as const,
				currentPosition: { ...island.position },
			}));
		},

		islandsMove: async (event) => {
			// Start moving all islands
			const movePromises = event.movements.map((movement) => {
				return new Promise<void>((resolve) => {
					const island = stateGame.islands.find((i) => i.id === movement.id);
					if (!island) {
						resolve();
						return;
					}

					// Mark as moving
					island.status = 'moving';

					// Animate position change
					const startPos = { ...island.currentPosition };
					const endPos = movement.endPosition;
					const duration = 1500; // ms
					const startTime = Date.now();

					const animate = () => {
						const elapsed = Date.now() - startTime;
						const progress = Math.min(elapsed / duration, 1);

						// Ease out cubic
						const eased = 1 - Math.pow(1 - progress, 3);

						island.currentPosition = {
							x: startPos.x + (endPos.x - startPos.x) * eased,
							y: startPos.y + (endPos.y - startPos.y) * eased,
						};

						if (progress < 1) {
							requestAnimationFrame(animate);
						} else {
							// Movement complete - set final status
							if (movement.collected) {
								island.status = 'collected';
							} else if (movement.lost) {
								island.status = 'lost';
							} else {
								island.status = 'idle';
							}
							resolve();
						}
					};

					animate();
				});
			});

			// Wait for all movements to complete
			await Promise.all(movePromises);
		},

		islandCollect: (event) => {
			const island = stateGame.islands.find((i) => i.id === event.id);
			if (island) {
				island.status = 'collected';
			}
		},

		islandLost: (event) => {
			const island = stateGame.islands.find((i) => i.id === event.id);
			if (island) {
				island.status = 'lost';
			}
		},

		islandsClear: () => {
			stateGame.islands = [];
		},
	});

	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	// Filter out fully faded islands
	const visibleIslands = $derived(stateGame.islands.filter((island) => island.status !== 'collected' && island.status !== 'lost'));
</script>

<Container
	x={boardLayout.x}
	y={boardLayout.y}
	scale={boardLayout.scale}
	pivot={{ x: GRID.WIDTH / 2, y: GRID.HEIGHT / 2 }}
>
	{#each stateGame.islands as island (island.id)}
		<Island
			id={island.id}
			type={island.type}
			position={island.currentPosition}
			value={island.value}
			status={island.status}
		/>
	{/each}
</Container>
