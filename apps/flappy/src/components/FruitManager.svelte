<script lang="ts">
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import { BIRD_X, GAME_HEIGHT, GAME_WIDTH } from '../game/constants';
	import type { FruitType } from '../game/typesBookEvent';
	import { seededFloat } from '../game/helpers';

	/** A fruit falling vertically on screen */
	type FallingFruit = {
		id: number;
		fruit: FruitType;
		value: number;
		kind: 'collected' | 'missed' | 'decor';
		x: number;
		startY: number;
		endY: number;
		y: number;
		alpha: number;
		scale: number;
		radius: number;
		start: number;
		duration: number;
	};

	/** A floating label after collection/miss */
	type FloatLabel = {
		id: number;
		value: number;
		kind: 'collected' | 'missed';
		baseX: number;
		baseY: number;
		x: number;
		y: number;
		alpha: number;
		scale: number;
		start: number;
		duration: number;
	};

	const FALL_DURATION_COLLECTED = 650;
	const FALL_DURATION_MISSED = 850;
	const FALL_DURATION_DECOR = 1200;
	const FLOAT_DURATION = 600;

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	let fallingFruits = $state<FallingFruit[]>([]);
	let floatLabels = $state<FloatLabel[]>([]);
	let nextId = 0;
	let animating = false;

	const fruitLabel = (value: number) => {
		const sign = value < 0 ? '-' : '';
		return `${sign}${Math.abs(value / 100).toFixed(2)}x`;
	};

	const fruitColor = (fruit: FruitType, kind: 'collected' | 'missed' | 'decor') => {
		if (kind === 'missed') return 0xff6b6b;
		if (kind === 'decor') return 0x7a8ba8;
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

	const ensureAnimating = () => {
		if (!animating) {
			animating = true;
			requestAnimationFrame(tick);
		}
	};

	/** Collected fruit: falls straight down from above, directly onto the bird */
	const spawnCollected = (fruit: FruitType, value: number) => {
		const id = nextId++;
		const seed = seededFloat(id * 37 + 13);

		// Small X jitter so fruits don't stack in a perfect line
		const x = BIRD_X + (seed - 0.5) * 40;
		const startY = -GAME_HEIGHT / 2 - 50;
		const endY = stateGame.birdY;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value, kind: 'collected',
				x, startY, endY, y: startY,
				alpha: 1, scale: 0.5, radius: 20,
				start: Date.now(), duration: FALL_DURATION_COLLECTED,
			},
		];
		ensureAnimating();
	};

	/** Missed fruit: falls straight down, offset to the side of the bird */
	const spawnMissed = (fruit: FruitType, value: number) => {
		const id = nextId++;
		const seed = seededFloat(id * 53 + 7);

		// Offset 120-280px to the left or right of the bird
		const side = seed > 0.5 ? 1 : -1;
		const offset = 120 + seededFloat(id * 19 + 3) * 160;
		const x = BIRD_X + side * offset;
		const startY = -GAME_HEIGHT / 2 - 50;
		const endY = GAME_HEIGHT / 2 + 80;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value, kind: 'missed',
				x, startY, endY, y: startY,
				alpha: 1, scale: 0.5, radius: 20,
				start: Date.now(), duration: FALL_DURATION_MISSED,
			},
		];
		ensureAnimating();
	};

	/** Decor/ambient fruit: falls across the field, dim and small */
	const spawnDecor = (fruit: FruitType) => {
		const id = nextId++;
		const seed = seededFloat(id * 61 + 17);

		// Random X across the visible field width
		const x = (seed - 0.5) * GAME_WIDTH * 0.5;
		const startY = -GAME_HEIGHT / 2 - 40;
		const endY = GAME_HEIGHT / 2 + 60;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value: 0, kind: 'decor',
				x, startY, endY, y: startY,
				alpha: 0.45, scale: 0.7, radius: 14,
				start: Date.now(), duration: FALL_DURATION_DECOR,
			},
		];
		ensureAnimating();
	};

	const spawnFloatLabel = (value: number, kind: 'collected' | 'missed', atX: number, atY: number) => {
		const id = nextId++;
		floatLabels = [
			...floatLabels,
			{
				id, value, kind,
				baseX: atX, baseY: atY,
				x: atX, y: atY,
				alpha: 1, scale: 1,
				start: Date.now(), duration: FLOAT_DURATION,
			},
		];
	};

	const tick = () => {
		const now = Date.now();

		// Track which collected fruits just finished (for float labels)
		const completedCollected: FallingFruit[] = [];

		fallingFruits = fallingFruits
			.map((f) => {
				const raw = (now - f.start) / f.duration;
				const progress = Math.min(raw, 1);

				// Ease-in for collected (accelerating fall), linear for others
				const t = f.kind === 'collected' ? progress * progress : progress;

				// Straight vertical interpolation
				const y = f.startY + (f.endY - f.startY) * t;

				const scale = f.scale;

				// Alpha: decor stays dim; missed fades near bottom
				let alpha = f.alpha;
				if (f.kind === 'missed' && progress > 0.7) {
					alpha = (1 - (progress - 0.7) / 0.3);
				} else if (f.kind === 'decor' && progress > 0.8) {
					alpha = f.alpha * (1 - (progress - 0.8) / 0.2);
				}

				if (progress >= 1 && f.kind === 'collected') {
					completedCollected.push(f);
				}

				return { ...f, y, scale, alpha };
			})
			.filter((f) => {
				const raw = (now - f.start) / f.duration;
				return raw < 1.02;
			});

		// Spawn float labels for collected fruits that arrived
		for (const f of completedCollected) {
			spawnFloatLabel(f.value, 'collected', f.x + 40, f.endY);
		}

		// Animate float labels
		floatLabels = floatLabels
			.map((fl) => {
				const progress = Math.min((now - fl.start) / fl.duration, 1);
				const driftY = fl.kind === 'missed' ? 30 * progress : -40 * progress;
				const driftX = 50 * progress;
				return {
					...fl,
					x: fl.baseX + driftX,
					y: fl.baseY + driftY,
					alpha: 1 - progress,
					scale: 1 + 0.15 * progress,
				};
			})
			.filter((fl) => now - fl.start < fl.duration);

		if (fallingFruits.length > 0 || floatLabels.length > 0) {
			requestAnimationFrame(tick);
		} else {
			animating = false;
		}
	};

	context.eventEmitter.subscribeOnMount({
		fruitCollected: (event) => spawnCollected(event.fruit, event.value),
		fruitMissed: (event) => {
			spawnMissed(event.fruit, event.value);
			spawnFloatLabel(event.value, 'missed', BIRD_X + 60, stateGame.birdY + 30);
			ensureAnimating();
		},
		fruitDecor: (event) => spawnDecor(event.fruit),
	});
</script>

<Container x={boardLayout.x} y={boardLayout.y} scale={boardLayout.scale}>
	{#each fallingFruits as fruit (fruit.id)}
		<Container x={fruit.x} y={fruit.y} alpha={fruit.alpha} scale={fruit.scale}>
			<Graphics
				draw={(g) => {
					g.clear();
					g.circle(0, 0, fruit.radius);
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
						fontWeight: '700',
						fill: fruit.kind === 'missed' ? 0xffd6d6 : 0xffffff,
						stroke: { color: 0x0b1633, width: 3 },
					}}
				/>
			{/if}
		</Container>
	{/each}

	{#each floatLabels as fl (fl.id)}
		<Container x={fl.x} y={fl.y} alpha={fl.alpha} scale={fl.scale}>
			<Text
				anchor={{ x: 0.5, y: 0.5 }}
				text={fruitLabel(fl.value)}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: 16,
					fontWeight: '800',
					fill: fl.kind === 'missed' ? 0xff6b6b : 0x9bde7e,
					stroke: { color: 0x0b1633, width: 3 },
				}}
			/>
		</Container>
	{/each}
</Container>
