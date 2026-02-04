<script lang="ts">
	import { Graphics } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { COLLISION_FLASH_MS } from '../game/constants';

	const context = getContext();

	let show = $state(false);
	let alpha = $state(0);

	const animateFlash = () => {
		const start = Date.now();
		const tick = () => {
			const elapsed = Date.now() - start;
			const progress = Math.min(elapsed / COLLISION_FLASH_MS, 1);
			alpha = 0.7 * (1 - progress);
			if (progress < 1) {
				requestAnimationFrame(tick);
			} else {
				show = false;
				alpha = 0;
			}
		};
		requestAnimationFrame(tick);
	};

	context.eventEmitter.subscribeOnMount({
		collisionFx: () => {
			show = true;
			alpha = 0.7;
			animateFlash();
		},
		collisionFxClear: () => {
			show = false;
			alpha = 0;
		},
	});
</script>

{#if show}
	<Graphics
		alpha={alpha}
		draw={(g) => {
			g.clear();
			g.rect(0, 0, context.stateLayoutDerived.canvasSizes().width, context.stateLayoutDerived.canvasSizes().height);
			g.fill({ color: 0xff4d4d });
		}}
	/>
{/if}
