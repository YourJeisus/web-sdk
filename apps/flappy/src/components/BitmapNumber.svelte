<script lang="ts">
	import { Sprite, Container } from 'pixi-svelte';

	/**
	 * BitmapNumber — renders a multiplier string (e.g. "23.24x") using
	 * pre-rendered sprite digits instead of PIXI Text.
	 *
	 * Props:
	 *   text    — the string to render, e.g. "1.10x", "x2.5"
	 *   height  — target height in game units for digit characters
	 *   anchor  — horizontal anchor: 0 = left, 0.5 = center (default 0.5)
	 *   tint    — optional tint color applied to all sprites
	 */

	interface Props {
		text: string;
		height: number;
		anchor?: number;
		tint?: number;
	}

	let { text, height, anchor = 0.5, tint }: Props = $props();

	// Source pixel dimensions of each font sprite
	const CHAR_MAP: Record<string, { w: number; h: number; key: string }> = {
		'0': { w: 108, h: 130, key: 'font0' },
		'1': { w: 76, h: 128, key: 'font1' },
		'2': { w: 99, h: 126, key: 'font2' },
		'3': { w: 103, h: 129, key: 'font3' },
		'4': { w: 104, h: 126, key: 'font4' },
		'5': { w: 96, h: 128, key: 'font5' },
		'6': { w: 107, h: 129, key: 'font6' },
		'7': { w: 96, h: 128, key: 'font7' },
		'8': { w: 109, h: 129, key: 'font8' },
		'9': { w: 106, h: 129, key: 'font9' },
		'.': { w: 61, h: 56, key: 'fontDot' },
		'x': { w: 349, h: 327, key: 'fontX' },
	};

	const SPACING = 2; // gap between characters in game units
	const X_SCALE = 0.75; // "x" renders at 75% of digit height (it's visually larger)

	type CharLayout = {
		key: string;
		x: number;
		w: number;
		h: number;
		y: number; // vertical offset from top
	};

	const layout = $derived.by(() => {
		const chars: CharLayout[] = [];
		let cursor = 0;

		for (const ch of text.toLowerCase()) {
			const info = CHAR_MAP[ch];
			if (!info) continue;

			const isDot = ch === '.';
			const isX = ch === 'x';

			// Target height: "x" is scaled down, dot is natural proportion
			const targetH = isX ? height * X_SCALE : isDot ? height * (info.h / 130) : height;
			const targetW = (info.w / info.h) * targetH;

			// Vertical offset: align all to bottom (baseline)
			const y = height - targetH;

			chars.push({ key: info.key, x: cursor, w: targetW, h: targetH, y });
			cursor += targetW + SPACING;
		}

		const totalWidth = cursor > 0 ? cursor - SPACING : 0;
		return { chars, totalWidth };
	});
</script>

<Container x={-layout.totalWidth * anchor}>
	{#each layout.chars as ch (ch.key + ch.x)}
		<Sprite
			key={ch.key}
			x={ch.x}
			y={ch.y}
			width={ch.w}
			height={ch.h}
			tint={tint ?? 0xffffff}
		/>
	{/each}
</Container>
