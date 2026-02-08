<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	const visible = $derived(stateGame.bonus.active);
	const phase = $derived(stateGame.bonus.phase);
	const prizes = $derived(stateGame.bonus.prizes);
	const playerPick = $derived(stateGame.bonus.playerPick);
	const displayValues = $derived(stateGame.bonus.displayValues);
	const bonusValue = $derived(stateGame.bonus.value);

	const cardWidth = 120;
	const cardHeight = 160;
	const cardGap = 18;

	// Track which non-picked cards have been revealed (delayed flip)
	let othersRevealed = $state(false);

	// Reset othersRevealed when phase changes
	$effect(() => {
		if (phase === 'picking') {
			othersRevealed = false;
		}
	});

	/**
	 * Swap display values so the player's chosen card shows the predetermined result.
	 * All other cards show the remaining prizes in their original positions.
	 */
	function createDisplayValues(
		allPrizes: number[],
		serverPick: number,
		playerChoice: number,
	): number[] {
		const display = [...allPrizes];
		if (playerChoice !== serverPick) {
			[display[playerChoice], display[serverPick]] = [display[serverPick], display[playerChoice]];
		}
		return display;
	}

	function handleCardClick(index: number) {
		if (phase !== 'picking') return;

		const display = createDisplayValues(prizes, stateGame.bonus.pickedIndex, index);
		stateGame.bonus.playerPick = index;
		stateGame.bonus.displayValues = display;
		stateGame.bonus.phase = 'reveal';

		// After 800ms, reveal the other cards
		setTimeout(() => {
			othersRevealed = true;
		}, 800);

		// After 1600ms total, resolve the pick promise (unblocks bonusEnd handler)
		setTimeout(() => {
			const resolve = stateGame.bonus.pickResolve;
			if (resolve) {
				stateGame.bonus.pickResolve = null;
				resolve();
			}
		}, 1600);
	}

	// Helper: is this card the player's pick?
	function isPicked(index: number): boolean {
		return index === playerPick;
	}

	// Helper: should this card show its value?
	function isRevealed(index: number): boolean {
		if (phase === 'result') return true;
		if (phase === 'reveal') {
			if (isPicked(index)) return true;
			return othersRevealed;
		}
		return false;
	}

	// Card colors
	const CARD_GOLD = 0xffd166;
	const CARD_GOLD_INNER = 0xffefb5;
	const CARD_BLUE = 0x1f3b6b;
	const CARD_BLUE_INNER = 0x14264d;
	const CARD_DIM = 0x152a52;
	const CARD_DIM_INNER = 0x0f1e3d;
</script>

{#if visible}
	<Container>
		<!-- Dark overlay -->
		<Graphics
			alpha={0.7}
			draw={(g) => {
				g.clear();
				g.rect(0, 0, canvas.width, canvas.height);
				g.fill({ color: 0x0b1633 });
			}}
		/>

		{#if phase === 'result'}
			<!-- Result splash: large BONUS text + multiplier value -->
			<Container x={boardLayout.x} y={boardLayout.y}>
				<Text
					y={-50}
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
					y={20}
					anchor={{ x: 0.5, y: 0.5 }}
					text={`x${(bonusValue / 100).toFixed(2)}`}
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 56,
						fontWeight: '900',
						fill: 0xffffff,
					}}
				/>
			</Container>
		{:else}
			<!-- Picking / Reveal phases: show cards -->
			<Container x={boardLayout.x} y={boardLayout.y}>
				<!-- Header text -->
				<Text
					y={-cardHeight / 2 - 50}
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
					{@const revealed = isRevealed(index)}
					{@const picked = isPicked(index)}
					{@const displayValue = displayValues[index]}
					{@const cardX = (index - (prizes.length - 1) / 2) * (cardWidth + cardGap)}

					<Container
						x={cardX}
						y={0}
						eventMode={phase === 'picking' ? 'static' : 'none'}
						cursor={phase === 'picking' ? 'pointer' : 'default'}
						onpointerdown={() => handleCardClick(index)}
					>
						<!-- Card background -->
						<Graphics
							draw={(g) => {
								g.clear();
								// Outer rect
								g.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 16);
								if (revealed && picked) {
									g.fill({ color: CARD_GOLD });
								} else if (revealed && !picked) {
									g.fill({ color: CARD_DIM });
								} else {
									g.fill({ color: CARD_BLUE });
								}
								// Inner rect
								g.roundRect(
									-cardWidth / 2 + 8,
									-cardHeight / 2 + 8,
									cardWidth - 16,
									cardHeight - 16,
									12,
								);
								if (revealed && picked) {
									g.fill({ color: CARD_GOLD_INNER });
								} else if (revealed && !picked) {
									g.fill({ color: CARD_DIM_INNER });
								} else {
									g.fill({ color: CARD_BLUE_INNER });
								}
							}}
						/>

						{#if revealed && displayValue != null}
							<!-- Revealed: show multiplier value -->
							<Text
								y={-8}
								anchor={{ x: 0.5, y: 0.5 }}
								text={`${(displayValue / 100).toFixed(2)}x`}
								style={{
									fontFamily: 'proxima-nova',
									fontSize: 24,
									fontWeight: '800',
									fill: picked ? 0x1a1a1a : 0x6b8cc7,
								}}
							/>
							<Text
								y={32}
								anchor={{ x: 0.5, y: 0.5 }}
								text={picked ? 'YOUR PICK' : 'BONUS'}
								style={{
									fontFamily: 'proxima-nova',
									fontSize: 14,
									fontWeight: '700',
									fill: picked ? 0x1a1a1a : 0x4a6a9a,
								}}
							/>
						{:else}
							<!-- Face-down: show "?" -->
							<Text
								y={-4}
								anchor={{ x: 0.5, y: 0.5 }}
								text="?"
								style={{
									fontFamily: 'proxima-nova',
									fontSize: 48,
									fontWeight: '900',
									fill: 0x3a6aaf,
								}}
							/>
						{/if}
					</Container>
				{/each}
			</Container>
		{/if}
	</Container>
{/if}
