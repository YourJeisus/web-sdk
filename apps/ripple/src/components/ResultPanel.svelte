<script lang="ts" module>
	import type { WinLevel } from '../game/typesEmitterEvent';

	export type EmitterEventResult =
		| { type: 'resultPanelShow' }
		| { type: 'resultPanelUpdate'; amount: number; winLevel: WinLevel }
		| { type: 'resultPanelFinal'; amount: number }
		| { type: 'resultPanelHide' };
</script>

<script lang="ts">
	import { Graphics, Container, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { WIN_LEVELS } from '../game/constants';

	const context = getContext();

	let visible = $state(false);
	let amount = $state(0);
	let displayAmount = $state(0);
	let winLevel = $state<WinLevel>(0);
	let isFinal = $state(false);
	let pulseTime = $state(0);

	// Animate amount counting up
	$effect(() => {
		if (amount === 0) {
			displayAmount = 0;
			return;
		}

		const startAmount = displayAmount;
		const targetAmount = amount;
		const duration = 500;
		const startTime = Date.now();

		const animate = () => {
			const elapsed = Date.now() - startTime;
			const progress = Math.min(elapsed / duration, 1);

			// Ease out
			const eased = 1 - Math.pow(1 - progress, 3);
			displayAmount = startAmount + (targetAmount - startAmount) * eased;

			if (progress < 1) {
				requestAnimationFrame(animate);
			}
		};

		animate();
	});

	// Pulse animation for big wins
	$effect(() => {
		if (!visible || winLevel < WIN_LEVELS.BIG) return;

		const interval = setInterval(() => {
			pulseTime = Date.now() / 1000;
		}, 50);

		return () => clearInterval(interval);
	});

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		resultPanelShow: () => {
			visible = true;
			isFinal = false;
		},
		resultPanelUpdate: (event) => {
			amount = event.amount;
			winLevel = event.winLevel;
			visible = true;
		},
		resultPanelFinal: (event) => {
			amount = event.amount;
			isFinal = true;
		},
		resultPanelHide: () => {
			visible = false;
			amount = 0;
			displayAmount = 0;
			winLevel = 0;
			isFinal = false;
		},
	});

	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());

	// Win level colors
	const winColors = {
		0: 0xffffff,
		1: 0x00ff00, // Small - green
		2: 0x00bfff, // Medium - cyan
		3: 0xffd700, // Big - gold
		4: 0xff00ff, // Mega - magenta
	};

	const winLabels = {
		0: '',
		1: 'NICE WIN',
		2: 'GREAT WIN',
		3: 'BIG WIN',
		4: 'MEGA WIN',
	};

	const panelScale = $derived(winLevel >= WIN_LEVELS.BIG ? 1 + Math.sin(pulseTime * 3) * 0.05 : 1);
	const panelColor = $derived(winColors[winLevel] || 0xffffff);
</script>

{#if visible && amount > 0}
	<Container x={canvasSizes.width / 2} y={canvasSizes.height / 2} scale={panelScale}>
		<!-- Panel background -->
		<Graphics
			alpha={0.9}
			draw={(g) => {
				g.clear();
				g.roundRect(-200, -80, 400, 160, 20);
				g.fill({ color: 0x1a1a2e });
				g.stroke({ color: panelColor, width: 4 });
			}}
		/>

		<!-- Win level label -->
		{#if winLevel > 0}
			<Text
				y={-45}
				anchor={{ x: 0.5, y: 0.5 }}
				text={winLabels[winLevel]}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: REM * 1.5,
					fontWeight: '900',
					fill: panelColor,
					letterSpacing: 3,
				}}
			/>
		{/if}

		<!-- Amount display -->
		<Text
			y={winLevel > 0 ? 10 : 0}
			anchor={{ x: 0.5, y: 0.5 }}
			text={`${displayAmount.toFixed(2)}x`}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * (winLevel >= WIN_LEVELS.BIG ? 4 : 3),
				fontWeight: '900',
				fill: panelColor,
				dropShadow: {
					color: 0x000000,
					blur: 10,
					distance: 3,
				},
			}}
		/>

		<!-- Final indicator -->
		{#if isFinal}
			<Text
				y={55}
				anchor={{ x: 0.5, y: 0.5 }}
				text="TOTAL WIN"
				style={{
					fontFamily: 'proxima-nova',
					fontSize: REM * 1,
					fontWeight: '600',
					fill: 0xaaaaaa,
					letterSpacing: 2,
				}}
			/>
		{/if}
	</Container>
{/if}
