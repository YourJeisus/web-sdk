<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	const visible = $derived(stateGame.bonus.active);
	const prizes = $derived(stateGame.bonus.prizes);
	const pickedIndex = $derived(stateGame.bonus.pickedIndex);

	const cardWidth = 120;
	const cardHeight = 160;
	const cardGap = 18;
</script>

{#if visible}
	<Container>
		<Graphics
			alpha={0.55}
			draw={(g) => {
				g.clear();
				g.rect(0, 0, canvas.width, canvas.height);
				g.fill({ color: 0x0b1633 });
			}}
		/>
		<Container x={boardLayout.x} y={boardLayout.y}>
			{#each prizes as prize, index}
				<Container x={(index - (prizes.length - 1) / 2) * (cardWidth + cardGap)} y={0}>
					<Graphics
						draw={(g) => {
							g.clear();
							g.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 16);
							g.fill({ color: index === pickedIndex ? 0xffd166 : 0x1f3b6b });
							g.roundRect(
								-cardWidth / 2 + 8,
								-cardHeight / 2 + 8,
								cardWidth - 16,
								cardHeight - 16,
								12,
							);
							g.fill({ color: index === pickedIndex ? 0xffefb5 : 0x14264d });
						}}
					/>
					<Text
						y={-8}
						anchor={{ x: 0.5, y: 0.5 }}
						text={`${(prize / 100).toFixed(2)}x`}
						style={{
							fontFamily: 'proxima-nova',
							fontSize: 24,
							fontWeight: '800',
							fill: index === pickedIndex ? 0x1a1a1a : 0xffffff,
						}}
					/>
					<Text
						y={32}
						anchor={{ x: 0.5, y: 0.5 }}
						text={index === pickedIndex ? 'PICKED' : 'BONUS'}
						style={{
							fontFamily: 'proxima-nova',
							fontSize: 14,
							fontWeight: '700',
							fill: index === pickedIndex ? 0x1a1a1a : 0xb8c7ff,
						}}
					/>
				</Container>
			{/each}
		</Container>
	</Container>
{/if}
