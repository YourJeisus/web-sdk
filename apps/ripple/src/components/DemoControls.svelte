<script lang="ts">
	/**
	 * DemoControls.svelte
	 *
	 * Interactive controls for demo mode using the zone-based architecture.
	 *
	 * NEW FLOW (Zone-Based):
	 * 1. NEW ROUND: Generate mock server response (zones + collected IDs)
	 *    - Outcome is predetermined at this point (like real RGS)
	 *    - Islands are NOT shown yet (no positions)
	 *
	 * 2. Player selects drop point and force
	 *
	 * 3. THROW: Use Island Placement Engine to:
	 *    - Place collected islands on wave path (they'll look "reachable")
	 *    - Place uncollected islands away from path (they'll look "missed")
	 *    - Generate convincing trajectories
	 *
	 * This creates the illusion that player input matters while
	 * outcomes are predetermined - standard casino game architecture.
	 */
	import { Container, Graphics, Text, REM } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import {
		generateMockServerResponse,
		generateLuckyServerResponse,
		processServerResponseWithPlayerInput,
	} from '../game/mockData';
	import { playBookEvents } from '../game/utils';
	import type { GameMode, BookEventServerReveal } from '../game/typesBookEvent';

	const context = getContext();

	let selectedMode = $state<GameMode | 'random'>('random');

	// Store the server response (predetermined outcome)
	// This is what the real RGS would send
	let serverResponse = $state<BookEventServerReveal | null>(null);

	// Derived state from game state
	const phase = $derived(context.stateGame.demo.phase);
	const selectedDropPoint = $derived(context.stateGame.demo.selectedDropPoint);
	const selectedForce = $derived(context.stateGame.demo.selectedForce);

	/**
	 * Setup new round - generate predetermined outcome
	 * Islands are NOT placed yet - that happens when player throws
	 */
	function setupNewRound() {
		// Reset state
		context.stateGame.demo.selectedDropPoint = null;
		context.stateGame.currentMultiplier = 0;
		context.stateGame.collectedIslands = [];
		context.stateGame.islands = [];

		// Generate mock server response (outcome predetermined)
		const mode = selectedMode === 'random' ? undefined : selectedMode;
		serverResponse = generateMockServerResponse({ mode });

		// Update game mode but DON'T show islands yet
		context.stateGame.mode = serverResponse.mode;

		// Set phase to ready - waiting for player input
		context.stateGame.demo.phase = 'ready';

		console.log('[Demo] New round prepared:', {
			mode: serverResponse.mode,
			islandCount: serverResponse.islands.length,
			collectedCount: serverResponse.collected.length,
			isGoldenWave: serverResponse.isGoldenWave,
			expectedPayout: serverResponse.payoutMultiplier / 100,
		});
	}

	/**
	 * Throw the stone - use player input to visualize predetermined outcome
	 */
	async function throwStone() {
		if (!selectedDropPoint || phase !== 'ready' || !serverResponse) return;

		context.stateGame.demo.phase = 'playing';

		try {
			// Use Island Placement Engine to convert server response to visual events
			// This places islands based on player's drop point and force
			const events = processServerResponseWithPlayerInput(serverResponse, {
				dropPoint: selectedDropPoint,
				force: selectedForce,
			});

			// Set drop point in game state for visual
			context.stateGame.dropPoint = selectedDropPoint;
			context.stateGame.force = selectedForce;

			console.log('[Demo] Throwing with player input:', {
				dropPoint: selectedDropPoint,
				force: selectedForce,
				expectedOutcome: {
					collected: serverResponse.collected.length,
					payout: serverResponse.payoutMultiplier / 100,
				},
			});

			// Play all events (reveal → wave → movement → collect → win)
			await playBookEvents(events);
		} catch (error) {
			console.error('Demo error:', error);
		} finally {
			context.stateGame.demo.phase = 'idle';
			serverResponse = null;
		}
	}

	/**
	 * Lucky throw - guaranteed big win with auto-selected position
	 */
	async function luckyThrow() {
		if (phase === 'playing') return;

		// Reset state
		context.stateGame.demo.selectedDropPoint = null;
		context.stateGame.currentMultiplier = 0;
		context.stateGame.collectedIslands = [];
		context.stateGame.islands = [];

		// Generate lucky server response
		serverResponse = generateLuckyServerResponse();
		context.stateGame.mode = serverResponse.mode;

		// Auto-select center drop point with max force
		const dropPoint = { x: 400, y: 250 };
		context.stateGame.demo.selectedDropPoint = dropPoint;
		context.stateGame.demo.selectedForce = 10;
		context.stateGame.dropPoint = dropPoint;
		context.stateGame.force = 10;

		context.stateGame.demo.phase = 'playing';

		console.log('[Demo] Lucky spin!', {
			islandCount: serverResponse.islands.length,
			collectedCount: serverResponse.collected.length,
			expectedPayout: serverResponse.payoutMultiplier / 100,
		});

		try {
			const events = processServerResponseWithPlayerInput(serverResponse, {
				dropPoint,
				force: 10,
			});

			await playBookEvents(events);
		} catch (error) {
			console.error('Demo error:', error);
		} finally {
			context.stateGame.demo.phase = 'idle';
			serverResponse = null;
		}
	}

	function cycleMode() {
		if (phase === 'playing') return;
		const modes: (GameMode | 'random')[] = ['random', 'calm', 'storm', 'tsunami'];
		const currentIndex = modes.indexOf(selectedMode);
		selectedMode = modes[(currentIndex + 1) % modes.length];
	}

	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());

	// Button colors
	const colors = {
		newRound: { bg: 0x3366cc },
		throw: { bg: 0x00aa55 },
		lucky: { bg: 0xffd700 },
		mode: { bg: 0x555577 },
		disabled: { bg: 0x444444 },
	};

	const modeLabels: Record<GameMode | 'random', string> = {
		random: 'RANDOM',
		calm: 'CALM',
		storm: 'STORM',
		tsunami: 'TSUNAMI',
	};

	// Can throw: in ready phase and drop point selected
	const canThrow = $derived(phase === 'ready' && selectedDropPoint !== null && serverResponse !== null);

	// Status text
	const statusText = $derived(() => {
		if (phase === 'idle') return 'Press NEW ROUND to start';
		if (phase === 'ready' && !selectedDropPoint) return 'Click on water to set drop point';
		if (phase === 'ready' && selectedDropPoint) return 'Press THROW!';
		if (phase === 'playing') return 'Wave in progress...';
		return '';
	});
</script>

<!-- Demo Controls Panel -->
<Container x={canvasSizes.width / 2} y={canvasSizes.height - 90}>
	<!-- Background panel -->
	<Graphics
		alpha={0.95}
		draw={(g) => {
			g.clear();
			g.roundRect(-280, -50, 560, 100, 15);
			g.fill({ color: 0x1a1a2e });
			g.stroke({ color: 0x333366, width: 2 });
		}}
	/>

	<!-- Status text -->
	<Text
		x={0}
		y={-30}
		anchor={{ x: 0.5, y: 0.5 }}
		text={statusText()}
		style={{
			fontFamily: 'proxima-nova',
			fontSize: REM * 0.85,
			fontWeight: '600',
			fill: phase === 'ready' && selectedDropPoint ? 0x00ff88 : 0xaaaaaa,
		}}
	/>

	<!-- Mode button -->
	<Container x={-200} y={15}>
		<Graphics
			eventMode={phase === 'playing' ? 'none' : 'static'}
			cursor={phase === 'playing' ? 'default' : 'pointer'}
			onclick={cycleMode}
			draw={(g) => {
				g.clear();
				g.roundRect(-55, -22, 110, 44, 8);
				g.fill({ color: phase === 'playing' ? colors.disabled.bg : colors.mode.bg });
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			text={modeLabels[selectedMode]}
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.85,
				fontWeight: '700',
				fill: 0xffffff,
			}}
		/>
	</Container>

	<!-- New Round button -->
	<Container x={-70} y={15}>
		<Graphics
			eventMode={phase === 'playing' ? 'none' : 'static'}
			cursor={phase === 'playing' ? 'default' : 'pointer'}
			onclick={setupNewRound}
			draw={(g) => {
				g.clear();
				g.roundRect(-60, -22, 120, 44, 8);
				g.fill({ color: phase === 'playing' ? colors.disabled.bg : colors.newRound.bg });
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			text="NEW ROUND"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.9,
				fontWeight: '700',
				fill: 0xffffff,
			}}
		/>
	</Container>

	<!-- Throw button -->
	<Container x={70} y={15}>
		<Graphics
			eventMode={canThrow ? 'static' : 'none'}
			cursor={canThrow ? 'pointer' : 'default'}
			onclick={throwStone}
			draw={(g) => {
				g.clear();
				g.roundRect(-60, -22, 120, 44, 8);
				g.fill({ color: canThrow ? colors.throw.bg : colors.disabled.bg });
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			text="🪨 THROW!"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 1,
				fontWeight: '900',
				fill: canThrow ? 0xffffff : 0x666666,
			}}
		/>
	</Container>

	<!-- Lucky button -->
	<Container x={200} y={15}>
		<Graphics
			eventMode={phase === 'playing' ? 'none' : 'static'}
			cursor={phase === 'playing' ? 'default' : 'pointer'}
			onclick={luckyThrow}
			draw={(g) => {
				g.clear();
				g.roundRect(-55, -22, 110, 44, 8);
				g.fill({ color: phase === 'playing' ? colors.disabled.bg : colors.lucky.bg });
			}}
		/>
		<Text
			anchor={{ x: 0.5, y: 0.5 }}
			text="★ LUCKY"
			style={{
				fontFamily: 'proxima-nova',
				fontSize: REM * 0.95,
				fontWeight: '700',
				fill: phase === 'playing' ? 0x666666 : 0x000000,
			}}
		/>
	</Container>
</Container>
