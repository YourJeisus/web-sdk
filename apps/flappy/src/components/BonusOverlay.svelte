<script lang="ts">
	import { Container, Sprite, Graphics, Text } from 'pixi-svelte';
	import { onDestroy } from 'svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	const visible = $derived(stateGame.bonus.active);
	const phase = $derived(stateGame.bonus.phase);
	const prizes = $derived(stateGame.bonus.prizes);
	const playerPick = $derived(stateGame.bonus.playerPick);
	const displayValues = $derived(stateGame.bonus.displayValues);
	const bonusValue = $derived(stateGame.bonus.value);

	// Card sprite dimensions (images are 469x681)
	const CARD_W = 120;
	const CARD_H = Math.round(CARD_W * (681 / 469)); // ≈ 174
	const CARD_GAP = 18;
	const FLIP_MS = 450;

	// Multiplier text centered on card; sublabel below
	const LABEL_Y = 0;
	const SUBLABEL_Y = 28;

	// ── Flip animation state ──────────────────────────
	let flipProgress: number[] = $state([]);
	let flipStartMs: number[] = $state([]);
	let rafId = 0;

	// Reset flip state when entering picking phase
	$effect(() => {
		if (phase === 'picking') {
			flipProgress = prizes.map(() => 0);
			flipStartMs = prizes.map(() => -1);
		}
	});

	onDestroy(() => cancelAnimationFrame(rafId));

	function tick() {
		const now = performance.now();
		let active = false;
		for (let i = 0; i < flipProgress.length; i++) {
			if (flipStartMs[i] < 0 || flipProgress[i] >= 1) continue;
			active = true;
			flipProgress[i] = Math.min(1, (now - flipStartMs[i]) / FLIP_MS);
		}
		if (active) rafId = requestAnimationFrame(tick);
	}

	function startFlip(index: number) {
		flipStartMs[index] = performance.now();
		cancelAnimationFrame(rafId);
		rafId = requestAnimationFrame(tick);
	}

	/** scaleX via cosine — natural card-rotation curve (1→0→1) */
	function cardScaleX(i: number): number {
		const t = flipProgress[i] ?? 0;
		return Math.max(0.01, Math.abs(Math.cos(t * Math.PI)));
	}

	/** Subtle vertical stretch at midpoint — fake perspective depth */
	function cardScaleY(i: number): number {
		const t = flipProgress[i] ?? 0;
		return 1 + 0.05 * Math.sin(t * Math.PI);
	}

	/** Small upward bounce during flip */
	function cardBounceY(i: number): number {
		const t = flipProgress[i] ?? 0;
		return -10 * Math.sin(t * Math.PI);
	}

	/** True once card has passed the edge-on midpoint */
	function showFront(i: number): boolean {
		return (flipProgress[i] ?? 0) >= 0.5;
	}

	// ── Swap logic (illusion of choice) ──────────────
	function createDisplayValues(all: number[], serverPick: number, playerChoice: number): number[] {
		const d = [...all];
		if (playerChoice !== serverPick) {
			[d[playerChoice], d[serverPick]] = [d[serverPick], d[playerChoice]];
		}
		return d;
	}

	function handleCardClick(index: number) {
		if (phase !== 'picking') return;

		const display = createDisplayValues(prizes, stateGame.bonus.pickedIndex, index);
		stateGame.bonus.playerPick = index;
		stateGame.bonus.displayValues = display;
		stateGame.bonus.phase = 'reveal';

		// 1. Flip picked card immediately
		startFlip(index);

		// 2. Flip other cards after picked card is done + small gap
		setTimeout(() => {
			for (let i = 0; i < prizes.length; i++) {
				if (i !== index) startFlip(i);
			}
		}, 800);

		// 3. Resolve promise after all animations complete
		setTimeout(() => {
			const resolve = stateGame.bonus.pickResolve;
			if (resolve) {
				stateGame.bonus.pickResolve = null;
				resolve();
			}
		}, 800 + FLIP_MS + 200);
	}

	function handleContinue() {
		if (phase !== 'result') return;
		const resolve = stateGame.bonus.continueResolve;
		if (resolve) {
			stateGame.bonus.continueResolve = null;
			resolve();
		}
	}
</script>

{#if visible}
	<Container>
		<!-- Dark overlay (tappable in result phase) -->
		<Graphics
			alpha={0.7}
			eventMode={phase === 'result' ? 'static' : 'none'}
			cursor={phase === 'result' ? 'pointer' : 'default'}
			onpointerdown={phase === 'result' ? handleContinue : undefined}
			draw={(g) => {
				g.clear();
				g.rect(0, 0, canvas.width, canvas.height);
				g.fill({ color: 0x0b1633 });
			}}
		/>

		{#if phase === 'result'}
			<!-- Result board: BONUS! + multiplier + tap to continue -->
			<Container
				x={canvas.width / 2}
				y={canvas.height / 2}
				eventMode="static"
				cursor="pointer"
				onpointerdown={handleContinue}
			>
				<!-- Board background -->
				<Graphics
					draw={(g) => {
						g.clear();
						g.roundRect(-160, -110, 320, 220, 20);
						g.fill({ color: 0x162044 });
						g.roundRect(-160, -110, 320, 220, 20);
						g.stroke({ color: 0xffd166, width: 3 });
					}}
				/>
				<Text
					y={-60}
					anchor={{ x: 0.5, y: 0.5 }}
					text="BONUS!"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 42,
						fontWeight: '900',
						fill: 0xffd166,
					}}
				/>
				<Text
					y={10}
					anchor={{ x: 0.5, y: 0.5 }}
					text={`x${(bonusValue / 100).toFixed(2)}`}
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 56,
						fontWeight: '900',
						fill: 0xffffff,
					}}
				/>
				<Text
					y={75}
					anchor={{ x: 0.5, y: 0.5 }}
					text="TAP TO CONTINUE"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 16,
						fontWeight: '700',
						fill: 0x8899bb,
					}}
				/>
			</Container>
		{:else}
			<!-- Picking / Reveal phases -->
			<Container x={canvas.width / 2} y={canvas.height / 2}>
				<!-- Header -->
				<Text
					y={-CARD_H / 2 - 50}
					anchor={{ x: 0.5, y: 0.5 }}
					text={phase === 'picking' ? 'PICK A CARD' : 'YOUR PICK'}
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 28,
						fontWeight: '900',
						fill: 0xffd166,
					}}
				/>

				{#each prizes as _, index}
					{@const cardX = (index - (prizes.length - 1) / 2) * (CARD_W + CARD_GAP)}
					{@const front = showFront(index)}
					{@const picked = index === playerPick}
					{@const sx = cardScaleX(index)}
					{@const sy = cardScaleY(index)}
					{@const by = cardBounceY(index)}
					{@const val = displayValues[index]}

					<Container
						x={cardX}
						y={by}
						scale={{ x: sx, y: sy }}
						eventMode={phase === 'picking' ? 'static' : 'none'}
						cursor={phase === 'picking' ? 'pointer' : 'default'}
						onpointerdown={() => handleCardClick(index)}
					>
						{#if front && val != null}
							<!-- Revealed face: card_back sprite (nameplate) + multiplier -->
							<Sprite
								key="cardBack"
								width={CARD_W}
								height={CARD_H}
								anchor={0.5}
								alpha={picked ? 1 : 0.55}
							/>
							<Text
								y={LABEL_Y}
								anchor={{ x: 0.5, y: 0.5 }}
								text={`${(val / 100).toFixed(2)}x`}
								style={{
									fontFamily: 'proxima-nova',
									fontSize: 24,
									fontWeight: '800',
									fill: picked ? 0x1a1a1a : 0x6b8cc7,
								}}
							/>
							<Text
								y={SUBLABEL_Y}
								anchor={{ x: 0.5, y: 0.5 }}
								text={picked ? 'YOUR PICK' : 'BONUS'}
								style={{
									fontFamily: 'proxima-nova',
									fontSize: 14,
									fontWeight: '700',
									fill: picked ? 0x1a1a1a : 0x4a6a9a,
								}}
							/>
						{:else if !front}
							<!-- Unrevealed face: card_front sprite (SUPER GAME) -->
							<Sprite
								key="cardFront"
								width={CARD_W}
								height={CARD_H}
								anchor={0.5}
							/>
						{/if}
					</Container>
				{/each}
			</Container>
		{/if}
	</Container>
{/if}
