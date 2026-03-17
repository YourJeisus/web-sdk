<script lang="ts">
	import { Sprite, Rectangle } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { GROUND_SURFACE_Y, GROUND_TILE_HEIGHT } from '../game/constants';

	const context = getContext();
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	// bg.png natural size: 1536×1024 (3:2 landscape)
	const BG_W = 1536;
	const BG_H = 1024;
	const BG_VERTICAL_OFFSET = 30;
	const GROUND_IMG_H = 183;
	const GROUND_TOP_TRANSPARENT_PX = 15;
	const GROUND_TOP_CLEAR_GU = (GROUND_TILE_HEIGHT * GROUND_TOP_TRANSPARENT_PX) / GROUND_IMG_H;

	// "Cover" fit with extra vertical overscan so the background can sit lower
	const bgCover = $derived.by(() => {
		const s = Math.max(
			canvasSizes.width / BG_W,
			(canvasSizes.height + BG_VERTICAL_OFFSET * 2) / BG_H,
		);
		const w = BG_W * s;
		const h = BG_H * s;
		return {
			w,
			h,
			x: (canvasSizes.width - w) / 2,
			y: (canvasSizes.height - h) / 2 + BG_VERTICAL_OFFSET,
		};
	});

	// Ground fill: convert from design space to screen space
	// boardLayout coords are in mainLayout design space (e.g. 0-1600 portrait)
	// Stage root uses screen coords (e.g. 0-640), so we must transform through mainLayout
	const groundScreenY = $derived.by(() => {
		const designY = boardLayout.y + GROUND_SURFACE_Y * boardLayout.scale;
		const pivotY = mainLayout.height * mainLayout.anchor;
		return mainLayout.y + (designY - pivotY) * mainLayout.scale;
	});
	const groundFillY = $derived(
		groundScreenY + GROUND_TOP_CLEAR_GU * boardLayout.scale * mainLayout.scale,
	);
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
	y={groundFillY}
	width={canvasSizes.width}
	height={canvasSizes.height - groundFillY + 200}
	backgroundColor={0x7B8B3A}
	zIndex={0}
/>
