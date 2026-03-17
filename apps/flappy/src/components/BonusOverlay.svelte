<script lang="ts">
	import { Container, Sprite, Graphics, Text } from 'pixi-svelte';
	import { onDestroy } from 'svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import BitmapNumber from './BitmapNumber.svelte';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	const visible = $derived(stateGame.bonus.active);
	const phase = $derived(stateGame.bonus.phase);
	const prizes = $derived(stateGame.bonus.prizes);
	const playerPick = $derived(stateGame.bonus.playerPick);
	const displayValues = $derived(stateGame.bonus.displayValues);
	const bonusValue = $derived(stateGame.bonus.value);
	const isPortraitMobile = $derived(canvas.width < 500 && canvas.height > canvas.width);
	const isShortLandscape = $derived(canvas.height < 380 && canvas.width > canvas.height);

	// Card sprite dimensions (images are 469x681)
	const CARD_W = 120;
	const CARD_H = Math.round(CARD_W * (681 / 469)); // ≈ 174
	const CARD_GAP = 18;
	const FLIP_MS = 450;
	const RESULT_BOARD_W = 500;
	const RESULT_BOARD_H = 315;
	const RESULT_TITLE_W = 350;
	const RESULT_TITLE_H = 87;

	// Multiplier bitmap height on card
	const CARD_MULT_H = 18;

	const cardAreaWidth = $derived(
		Math.max(1, prizes.length * CARD_W + Math.max(0, prizes.length - 1) * CARD_GAP),
	);
	const cardsScale = $derived.by(() => {
		const maxByWidth = (canvas.width * (isPortraitMobile ? 0.84 : isShortLandscape ? 0.72 : 0.9)) / cardAreaWidth;
		const maxByHeight =
			(canvas.height * (isPortraitMobile ? 0.26 : isShortLandscape ? 0.32 : 0.42)) / CARD_H;
		return Math.min(1, maxByWidth, maxByHeight);
	});
	const cardsY = $derived.by(() => {
		if (isPortraitMobile) return canvas.height * 0.34;
		if (isShortLandscape) return canvas.height * 0.42;
		return canvas.height / 2;
	});
	const headerFontSize = $derived(isPortraitMobile ? 22 : isShortLandscape ? 24 : 28);
	const resultScale = $derived.by(() => {
		const maxByWidth =
			(canvas.width * (isPortraitMobile ? 0.84 : isShortLandscape ? 0.72 : 0.9)) / RESULT_BOARD_W;
		const maxByHeight =
			(canvas.height * (isPortraitMobile ? 0.52 : isShortLandscape ? 0.58 : 0.74)) /
			(RESULT_BOARD_H + 180);
		return Math.min(1, maxByWidth, maxByHeight);
	});
	const resultY = $derived.by(() => {
		if (isPortraitMobile) return canvas.height * 0.42;
		if (isShortLandscape) return canvas.height * 0.47;
		return canvas.height / 2 + 50;
	});
	const resultNumberHeight = $derived(isPortraitMobile ? 54 : isShortLandscape ? 56 : 64);
	const tapFontSize = $derived(isPortraitMobile ? 12 : 14);

	// ── Flip animation state ──────────────────────────
	let flipProgress: number[] = $state([]);
	let flipStartMs: number[] = $state([]);
	let rafId = 0;

	// ── Count-up animation state ─────────────────────
	const COUNT_UP_MS = 900;
	let cardCountStart: number[] = $state([]);
	let cardCountProgress: number[] = $state([]);
	let resultCountStart = $state(-1);
	let resultCountProgress = $state(0);

	function easeOut(t: number): number {
		return 1 - Math.pow(1 - t, 3);
	}

	/** Animated card value (counts up from 0) */
	function cardAnimValue(i: number, val: number): number {
		return val * easeOut(cardCountProgress[i] ?? 0);
	}

	/** Animated result board value (counts up from 0) */
	const resultAnimValue = $derived(bonusValue * easeOut(resultCountProgress));

	// Reset flip & count-up state when entering picking phase
	$effect(() => {
		if (phase === 'picking') {
			flipProgress = prizes.map(() => 0);
			flipStartMs = prizes.map(() => -1);
			cardCountStart = prizes.map(() => -1);
			cardCountProgress = prizes.map(() => 0);
		}
	});

	// Start result board count-up when entering result phase
	$effect(() => {
		if (phase === 'result') {
			resultCountStart = performance.now();
			resultCountProgress = 0;
			cancelAnimationFrame(rafId);
			rafId = requestAnimationFrame(tick);
		}
	});

	onDestroy(() => cancelAnimationFrame(rafId));

	function tick() {
		const now = performance.now();
		let active = false;

		// Flip animations
		for (let i = 0; i < flipProgress.length; i++) {
			if (flipStartMs[i] >= 0 && flipProgress[i] < 1) {
				active = true;
				flipProgress[i] = Math.min(1, (now - flipStartMs[i]) / FLIP_MS);
			}
			// Start card count-up when flip passes midpoint
			if (flipProgress[i] >= 0.5 && cardCountStart[i] < 0) {
				cardCountStart[i] = now;
			}
			// Drive card count-up
			if (cardCountStart[i] >= 0 && cardCountProgress[i] < 1) {
				active = true;
				cardCountProgress[i] = Math.min(1, (now - cardCountStart[i]) / COUNT_UP_MS);
			}
		}

		// Result board count-up
		if (resultCountStart >= 0 && resultCountProgress < 1) {
			active = true;
			resultCountProgress = Math.min(1, (now - resultCountStart) / COUNT_UP_MS);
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

		// 3. Resolve promise after all cards revealed + 3s hold
		setTimeout(() => {
			const resolve = stateGame.bonus.pickResolve;
			if (resolve) {
				stateGame.bonus.pickResolve = null;
				resolve();
			}
		}, 800 + FLIP_MS + 3000);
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
				y={resultY}
				scale={resultScale}
				eventMode="static"
				cursor="pointer"
				onpointerdown={handleContinue}
			>
				<!-- Gold table background (same as win panel) -->
				<Sprite key="tableWin" width={RESULT_BOARD_W} height={RESULT_BOARD_H} anchor={0.5} />
				<!-- Bonus title sprite -->
				<Sprite key="bonusTitle" width={RESULT_TITLE_W} height={RESULT_TITLE_H} anchor={0.5} y={-210} />
				<Container y={20 - 32}>
					<BitmapNumber
						text={`x${(resultAnimValue / 100).toFixed(2)}`}
						height={resultNumberHeight}
					/>
				</Container>
				<Text
					y={85}
					anchor={{ x: 0.5, y: 0.5 }}
					text={i18nDerived.tapToContinue()}
					style={{
						fontFamily: 'Bungee',
						fontSize: tapFontSize,
						fontWeight: '400',
						fill: 0x996633,
					}}
				/>
			</Container>
		{:else}
			<!-- Picking / Reveal phases -->
			<Container x={canvas.width / 2} y={cardsY} scale={cardsScale}>
				<!-- Header -->
				<Text
					y={-CARD_H / 2 - 50}
					anchor={{ x: 0.5, y: 0.5 }}
					text={phase === 'picking' ? i18nDerived.pickACard() : i18nDerived.yourPick()}
					style={{
						fontFamily: 'Bungee',
						fontSize: headerFontSize,
						fontWeight: '400',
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
							<Container y={-CARD_MULT_H / 2} alpha={picked ? 1 : 0.55}>
								<BitmapNumber
									text={`${(val / 100).toFixed(2)}x`}
									height={CARD_MULT_H}
								/>
							</Container>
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
