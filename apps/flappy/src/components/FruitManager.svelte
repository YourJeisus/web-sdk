<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import { BIRD_X, FRUIT_FLOAT_MS, PIPE_SPACING, GAME_WIDTH } from '../game/constants';
	import type { FruitType } from '../game/typesBookEvent';

	type FruitSprite = {
		id: number;
		fruit: FruitType;
		value: number;
		kind: 'collected' | 'missed' | 'decor';
		baseX: number;
		baseY: number;
		x: number;
		y: number;
		alpha: number;
		scale: number;
		start: number;
		duration: number;
	};

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	let fruits = $state<FruitSprite[]>([]);
	let nextId = 0;
	let animating = false;

	const pipeXForIndex = (pipeIndex: number) => stateGame.activePipeX + pipeIndex * PIPE_SPACING;

	const fruitLabel = (value: number) => {
		const sign = value < 0 ? '-' : '';
		return `${sign}${Math.abs(value / 100).toFixed(2)}x`;
	};

	const DECOR_LABELS: Record<FruitType, string> = {
		apple: '1.05x',
		banana: '1.10x',
		cherry: '1.25x',
		strawberry: '1.50x',
		blueberry: '2.00x',
		golden_apple: '5.00x',
		shield: '1.00x',
		star: '1.5-3.0x',
		rotten: '0.90x',
		poison: '0.50x',
	};

	const fieldFruitLabel = (fruit: FruitType, kind: 'collected' | 'missed' | 'decor', value: number) => {
		if (fruit === 'shield') return '1.00x';
		if (fruit === 'star') return '1.5-3.0x';
		if (kind === 'decor') return DECOR_LABELS[fruit] ?? '0.00x';
		return fruitLabel(value);
	};

	const fruitColor = (fruit: FruitType, kind: 'collected' | 'missed' | 'decor') => {
		if (kind === 'missed') return 0xff6b6b;
		if (kind === 'decor') return 0xb6c3d6;
		switch (fruit) {
			case 'banana':
				return 0xffd166;
			case 'cherry':
				return 0xff7aa2;
			case 'strawberry':
				return 0xff6b6b;
			case 'blueberry':
				return 0x6fa8ff;
			case 'golden_apple':
				return 0xffc300;
			case 'shield':
				return 0x6ee7ff;
			case 'star':
				return 0x9b5de5;
			default:
				return 0x9bde7e;
		}
	};

	const spawnFruit = (fruit: FruitType, value: number, kind: 'collected' | 'missed') => {
		const id = nextId++;
		const offsetY = context.stateGameDerived.fruitOffsetForIndex(id);
		const baseX = BIRD_X + 120;
		const baseY = stateGame.birdY + offsetY;
		const start = Date.now();
		fruits = [
			...fruits,
			{
				id,
				fruit,
				value,
				kind,
				baseX,
				baseY,
				x: baseX,
				y: baseY,
				alpha: 1,
				scale: 1,
				start,
				duration: FRUIT_FLOAT_MS,
			},
		];
		if (!animating) {
			animating = true;
			requestAnimationFrame(tick);
		}
	};

	const tick = () => {
		const now = Date.now();
		fruits = fruits
			.map((fruit) => {
				const progress = Math.min((now - fruit.start) / fruit.duration, 1);
				const driftX = 60 * progress;
				const driftY =
					fruit.kind === 'missed' ? 40 * progress : fruit.kind === 'decor' ? -10 * progress : -40 * progress;
				return {
					...fruit,
					x: fruit.baseX + driftX,
					y: fruit.baseY + driftY,
					alpha: 1 - progress,
					scale: 1 + 0.1 * progress,
				};
			})
			.filter((fruit) => now - fruit.start < fruit.duration);

		if (fruits.length > 0) {
			requestAnimationFrame(tick);
		} else {
			animating = false;
		}
	};

	context.eventEmitter.subscribeOnMount({
		fruitCollected: (event) => spawnFruit(event.fruit, event.value, 'collected'),
		fruitMissed: (event) => spawnFruit(event.fruit, event.value, 'missed'),
	});
</script>

<Container x={boardLayout.x} y={boardLayout.y} scale={boardLayout.scale}>
	{#each stateGame.fruits as fruit (fruit.id)}
		{@const worldX = pipeXForIndex(fruit.pipeIndex) + fruit.x}
		{#if worldX > -GAME_WIDTH / 2 - 60 && worldX < GAME_WIDTH / 2 + 60}
		<Container
			x={worldX}
			y={fruit.y}
			alpha={fruit.kind === 'decor' ? 0.7 : 0.9}
			scale={fruit.kind === 'decor' ? 0.9 : 1}
		>
			<Graphics
				draw={(g) => {
					g.clear();
					g.circle(0, 0, fruit.kind === 'decor' ? 12 : 14);
					g.fill({ color: fruitColor(fruit.fruit, fruit.kind) });
				}}
			/>
			<Text
				anchor={{ x: 0.5, y: 0.5 }}
				text={fieldFruitLabel(fruit.fruit, fruit.kind, fruit.value)}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: 12,
					fontWeight: '700',
					fill: fruit.kind === 'missed' ? 0xffd6d6 : 0xffffff,
					stroke: { color: 0x0b1633, width: 3 },
				}}
			/>
		</Container>
		{/if}
	{/each}

	{#each fruits as fruit (fruit.id)}
		<Container x={fruit.x} y={fruit.y} alpha={fruit.alpha} scale={fruit.scale}>
			<Graphics
				draw={(g) => {
					g.clear();
					g.circle(0, 0, 16);
					g.fill({ color: fruitColor(fruit.fruit, fruit.kind) });
				}}
			/>
			{#if fruit.kind !== 'decor'}
				<Text
					anchor={{ x: 0.5, y: 0.5 }}
					text={fruitLabel(fruit.value)}
					style={{
						fontFamily: 'proxima-nova',
						fontSize: 14,
						fontWeight: '800',
						fill: fruit.kind === 'missed' ? 0xffd6d6 : 0xffffff,
						stroke: { color: 0x0b1633, width: 3 },
					}}
				/>
			{/if}
		</Container>
	{/each}
</Container>
