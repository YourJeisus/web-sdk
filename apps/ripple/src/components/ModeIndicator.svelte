<script lang="ts" module>
	import type { GameMode } from '../game/typesEmitterEvent';

	export type EmitterEventMode = { type: 'modeShow'; mode: GameMode } | { type: 'modeHide' };
</script>

<script lang="ts">
	import { Graphics, Container, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';

	const context = getContext();

	let visible = $state(false);
	let mode = $state<GameMode>('storm');

	// Subscribe to events
	context.eventEmitter.subscribeOnMount({
		modeShow: (event) => {
			mode = event.mode;
			visible = true;
		},
		modeHide: () => {
			visible = false;
		},
	});

	const modeConfig = {
		calm: {
			label: 'CALM',
			color: 0x87ceeb,
			icon: '🌊',
		},
		storm: {
			label: 'STORM',
			color: 0x4682b4,
			icon: '⛈️',
		},
		tsunami: {
			label: 'TSUNAMI',
			color: 0x191970,
			icon: '🌀',
		},
	};

	const config = $derived(modeConfig[mode]);
</script>

{#if visible}
	<Container x={30} y={30}>
		<!-- Background -->
		<Graphics
			draw={(g) => {
				g.clear();
				g.roundRect(0, 0, 120, 50, 10);
				g.fill({ color: 0x1a1a2e, alpha: 0.8 });
				g.stroke({ color: config.color, width: 2 });
			}}
		/>

		<!-- Mode label -->
		<Text
			x={60}
			y={25}
			anchor={{ x: 0.5, y: 0.5 }}
			text={config.label}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 1.2,
				fontWeight: '700',
				fill: config.color,
				letterSpacing: 2,
			}}
		/>
	</Container>
{/if}
