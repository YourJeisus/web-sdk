<script lang="ts">
	import { Sprite, Rectangle } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GROUND_SURFACE_Y } from '../game/constants';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	// bg.png natural size: 1536×1024 (3:2 landscape)
	const BG_W = 1536;
	const BG_H = 1024;

	// "Cover" fit: uniform scale to fill canvas, crop overflow
	const bgCover = $derived.by(() => {
		const s = Math.max(canvasSizes.width / BG_W, canvasSizes.height / BG_H);
		const w = BG_W * s;
		const h = BG_H * s;
		return { w, h, x: (canvasSizes.width - w) / 2, y: (canvasSizes.height - h) / 2 };
	});

	// Ground fill: convert from design space to screen space
	// boardLayout coords are in mainLayout design space (e.g. 0-1600 portrait)
	// Stage root uses screen coords (e.g. 0-640), so we must transform through mainLayout
	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});
</script>

<!-- Solid color base (always behind, like cluster) -->
<Rectangle width={canvasSizes.width} height={canvasSizes.height} backgroundColor={0x4ab8e8} zIndex={-2} />

<!-- Background image: cover-fit (uniform scale, crop edges) -->
<Sprite
	key="bg"
	width={bgCover.w}
	height={bgCover.h}
	x={bgCover.x}
	y={bgCover.y}
	zIndex={-1}
/>

<!-- Ground fill: covers from ground surface to absolute screen bottom -->
<Rectangle
	x={0}
	y={groundScreenY}
	width={canvasSizes.width}
	height={canvasSizes.height - groundScreenY + 200}
	backgroundColor={0x7B8B3A}
	zIndex={0}
/>
