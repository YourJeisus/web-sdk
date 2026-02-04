<script lang="ts" module>
	export type EmitterEventForceSlider = { type: 'forceSliderShow'; force: number } | { type: 'forceSliderHide' };
</script>

<script lang="ts">
	import { Graphics, Container, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';

	type Props = {
		/** Whether the slider is interactive (user can change force) */
		interactive?: boolean;
		/** Always show the slider (for demo mode) */
		alwaysVisible?: boolean;
	};

	const { interactive = false, alwaysVisible = false }: Props = $props();

	const context = getContext();

	let eventVisible = $state(false);

	// Subscribe to events for non-interactive mode
	context.eventEmitter.subscribeOnMount({
		forceSliderShow: (event) => {
			if (!interactive) {
				context.stateGame.demo.selectedForce = event.force;
			}
			eventVisible = true;
		},
		forceSliderHide: () => {
			eventVisible = false;
		},
	});

	// Use state for interactive mode, event-driven for non-interactive
	const force = $derived(context.stateGame.demo.selectedForce);
	const visible = $derived(alwaysVisible || eventVisible);

	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());

	// Can interact if in ready phase and not during animation
	const canInteract = $derived(
		interactive && context.stateGame.demo.phase !== 'playing' && !context.stateGame.isRoundActive
	);

	// Force to color (green -> yellow -> red)
	const forceColor = $derived(() => {
		const normalized = (force - 1) / 9; // 0 to 1
		if (normalized < 0.5) {
			// Green to yellow
			const t = normalized * 2;
			const r = Math.round(255 * t);
			const g = 255;
			return (r << 16) | (g << 8) | 0;
		} else {
			// Yellow to red
			const t = (normalized - 0.5) * 2;
			const r = 255;
			const g = Math.round(255 * (1 - t));
			return (r << 16) | (g << 8) | 0;
		}
	});

	const barWidth = 200;
	const barHeight = 30;

	// Handle click/drag on the bar to set force
	function handleBarClick(event: any) {
		if (!canInteract) return;

		const point = event.data?.global || event.global;
		if (!point) return;

		// Calculate position relative to bar start
		const barStartX = canvasSizes.width - 30 - barWidth;
		const relativeX = point.x - barStartX;

		// Calculate force (1-10)
		const normalized = Math.max(0, Math.min(1, relativeX / barWidth));
		const newForce = Math.round(1 + normalized * 9);

		context.stateGame.demo.selectedForce = newForce;
	}

	// Handle minus button
	function decreaseForce() {
		if (!canInteract) return;
		context.stateGame.demo.selectedForce = Math.max(1, force - 1);
	}

	// Handle plus button
	function increaseForce() {
		if (!canInteract) return;
		context.stateGame.demo.selectedForce = Math.min(10, force + 1);
	}
</script>

{#if visible}
	<Container x={canvasSizes.width - 30} y={30}>
		<!-- Label -->
		<Text
			x={-barWidth - 50}
			y={barHeight / 2}
			anchor={{ x: 1, y: 0.5 }}
			text="FORCE"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.9,
				fontWeight: '700',
				fill: 0xffffff,
				letterSpacing: 1,
			}}
		/>

		<!-- Minus button (interactive only) -->
		{#if interactive}
			<Container x={-barWidth - 40} y={0}>
				<Graphics
					eventMode={canInteract ? 'static' : 'none'}
					cursor={canInteract ? 'pointer' : 'default'}
					onclick={decreaseForce}
					draw={(g) => {
						g.clear();
						g.circle(0, barHeight / 2, 15);
						g.fill({ color: canInteract ? 0x444466 : 0x333344 });
						g.stroke({ color: 0x666688, width: 2 });
					}}
				/>
				<Text
					y={barHeight / 2}
					anchor={{ x: 0.5, y: 0.5 }}
					text="-"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: REM * 1.5,
						fontWeight: '900',
						fill: canInteract ? 0xffffff : 0x888888,
					}}
				/>
			</Container>
		{/if}

		<!-- Bar background (clickable when interactive) -->
		<Graphics
			x={-barWidth}
			y={0}
			eventMode={canInteract ? 'static' : 'none'}
			cursor={canInteract ? 'pointer' : 'default'}
			onclick={handleBarClick}
			draw={(g) => {
				g.clear();
				g.roundRect(0, 0, barWidth, barHeight, 8);
				g.fill({ color: 0x222233 });
				g.stroke({ color: canInteract ? 0x666688 : 0x444455, width: 2 });
			}}
		/>

		<!-- Bar fill -->
		<Graphics
			x={-barWidth}
			y={0}
			draw={(g) => {
				g.clear();
				const fillWidth = ((force - 1) / 9) * (barWidth - 6);
				g.roundRect(3, 3, Math.max(0, fillWidth), barHeight - 6, 5);
				g.fill({ color: forceColor() });
			}}
		/>

		<!-- Force number -->
		<Text
			x={-barWidth / 2}
			y={barHeight / 2}
			anchor={{ x: 0.5, y: 0.5 }}
			text={force.toString()}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 1.2,
				fontWeight: '900',
				fill: 0xffffff,
				stroke: { color: 0x000000, width: 3 },
			}}
		/>

		<!-- Plus button (interactive only) -->
		{#if interactive}
			<Container x={20} y={0}>
				<Graphics
					eventMode={canInteract ? 'static' : 'none'}
					cursor={canInteract ? 'pointer' : 'default'}
					onclick={increaseForce}
					draw={(g) => {
						g.clear();
						g.circle(0, barHeight / 2, 15);
						g.fill({ color: canInteract ? 0x444466 : 0x333344 });
						g.stroke({ color: 0x666688, width: 2 });
					}}
				/>
				<Text
					y={barHeight / 2}
					anchor={{ x: 0.5, y: 0.5 }}
					text="+"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: REM * 1.5,
						fontWeight: '900',
						fill: canInteract ? 0xffffff : 0x888888,
					}}
				/>
			</Container>
		{/if}

		<!-- Min/Max labels -->
		<Text
			x={-barWidth}
			y={barHeight + 5}
			anchor={{ x: 0, y: 0 }}
			text="WEAK"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.6,
				fill: 0x666666,
			}}
		/>
		<Text
			x={0}
			y={barHeight + 5}
			anchor={{ x: 1, y: 0 }}
			text="STRONG"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.6,
				fill: 0x666666,
			}}
		/>
	</Container>
{/if}
