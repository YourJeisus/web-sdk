<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { UI_BTN_RADIUS, UI_BTN_SHADOW } from '../game/constants';

	interface Props {
		x?: number;
		y?: number;
		width?: number;
		height?: number;
		label: string;
		color?: number;
		textColor?: number;
		fontSize?: number;
		disabled?: boolean;
		active?: boolean;
		onclick?: () => void;
	}

	let {
		x = 0,
		y = 0,
		width = 120,
		height = 48,
		label,
		color = 0x4ec04e,
		textColor = 0xffffff,
		fontSize = 16,
		disabled = false,
		active = false,
		onclick,
	}: Props = $props();

	// Darken a color by shifting each channel down ~25%
	const darken = (c: number): number => {
		const r = Math.max(0, ((c >> 16) & 0xff) - 40);
		const g = Math.max(0, ((c >> 8) & 0xff) - 40);
		const b = Math.max(0, (c & 0xff) - 40);
		return (r << 16) | (g << 8) | b;
	};

	const lighten = (c: number): number => {
		const r = Math.min(255, ((c >> 16) & 0xff) + 50);
		const g = Math.min(255, ((c >> 8) & 0xff) + 50);
		const b = Math.min(255, (c & 0xff) + 50);
		return (r << 16) | (g << 8) | b;
	};
	const luminance = (c: number): number => {
		const r = (c >> 16) & 0xff;
		const g = (c >> 8) & 0xff;
		const b = c & 0xff;
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};

	const fillColor = $derived(disabled ? 0x555555 : active ? lighten(color) : color);
	const shadowColor = $derived(disabled ? 0x333333 : darken(fillColor));
	const rimColor = $derived(disabled ? 0x2d2d2d : active ? 0xfff0a8 : lighten(fillColor));
	const innerShadeColor = $derived(disabled ? 0x444444 : darken(color));
	const textStrokeColor = $derived(
		disabled ? 0x2a2a2a : luminance(textColor) < 120 ? 0xfff3cf : 0x2b1606,
	);
	const r = UI_BTN_RADIUS;
	const sh = UI_BTN_SHADOW;
</script>

<Container {x} {y}>
	<Graphics
		eventMode={disabled ? 'none' : 'static'}
		cursor={disabled ? 'default' : 'pointer'}
		onclick={() => !disabled && onclick?.()}
		draw={(g) => {
			g.clear();
			// Shadow (offset down)
			g.roundRect(-width / 2, -height / 2 + sh + 2, width, height, r);
			g.fill({ color: shadowColor, alpha: 0.55 });
			// Main body
			g.roundRect(-width / 2, -height / 2, width, height, r);
			g.fill({ color: fillColor });
			g.stroke({ color: rimColor, width: 2.5, alpha: disabled ? 0.45 : 0.95 });
			// Bottom shade
			g.roundRect(-width / 2 + 2, -height / 2 + height * 0.45, width - 4, height * 0.43, r - 2);
			g.fill({ color: innerShadeColor, alpha: disabled ? 0.14 : 0.22 });
			// Inner highlight (top bevel)
			g.roundRect(-width / 2 + 3, -height / 2 + 3, width - 6, height * 0.32, r - 2);
			g.fill({ color: 0xffffff, alpha: disabled ? 0.08 : 0.22 });
			// Fine inner rim for extra separation on bright backgrounds
			g.roundRect(-width / 2 + 3, -height / 2 + 3, width - 6, height - 9, r - 3);
			g.stroke({ color: 0x000000, width: 1.2, alpha: 0.2 });
		}}
	/>
	<Text
		text={label}
		anchor={{ x: 0.5, y: 0.5 }}
		style={{
			fontFamily: 'Bungee',
			fontSize,
			fontWeight: '400',
			letterSpacing: 0.8,
			fill: disabled ? 0x888888 : textColor,
			stroke: { color: textStrokeColor, width: fontSize >= 18 ? 3 : 2 },
			dropShadow: {
				color: 0x000000,
				alpha: 0.38,
				blur: 0,
				distance: 2,
			},
		}}
	/>
</Container>
