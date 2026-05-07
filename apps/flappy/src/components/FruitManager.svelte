<script lang="ts">
	import { Container, Sprite } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import { BIRD_X, GAME_HEIGHT, GAME_WIDTH, PIPE_WIDTH } from '../game/constants';
	import BitmapNumber from './BitmapNumber.svelte';
	import type { FruitType } from '../game/typesBookEvent';
	import { delay, seededFloat } from '../game/helpers';

	// ── FruitType → sprite asset key ─────────────────
	const FRUIT_KEY: Record<FruitType, string> = {
		apple: 'fruitApple',
		banana: 'fruitBanana',
		cherry: 'fruitCherry',
		strawberry: 'fruitStrawberry',
		blueberry: 'fruitBlueberry',
		golden_apple: 'fruitGoldenApple',
		shield: 'fruitShield',
		star: 'fruitStar',
		rotten: 'fruitRotten',
		poison: 'fruitPoison',
	};

	// ── FruitType → natural aspect ratio (width / height) ──
	const FRUIT_ASPECT: Record<FruitType, number> = {
		apple: 356 / 374,
		banana: 432 / 351,
		cherry: 1,
		strawberry: 286 / 336,
		blueberry: 1,
		golden_apple: 256 / 380,
		shield: 1070 / 1384,
		star: 611 / 661,
		rotten: 420 / 470,
		poison: 542 / 578,
	};

	/** Compute width & height that fit within `size` while keeping aspect ratio */
	const fruitDims = (fruit: FruitType, size: number) => {
		const aspect = FRUIT_ASPECT[fruit] ?? 1;
		if (aspect >= 1) {
			// wider than tall — width = size, height scales down
			return { w: size, h: size / aspect };
		} else {
			// taller than wide — height = size, width scales down
			return { w: size * aspect, h: size };
		}
	};

	// ── FruitType → display multiplier value (hundredths) ──
	const FRUIT_VALUE: Record<FruitType, number> = {
		apple: 105,
		banana: 110,
		cherry: 125,
		strawberry: 150,
		blueberry: 220,
		golden_apple: 500,
		shield: 100,
		star: 100,
		rotten: 80,
		poison: 50,
	};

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
		size: number;
		start: number;
		duration: number;
	};

	/** A floating multiplier label that rises, grows, and fades */
	type FloatLabel = {
		id: number;
		value: number;
		kind: 'collected' | 'missed' | 'pipe';
		baseX: number;
		baseY: number;
		x: number;
		y: number;
		alpha: number;
		scale: number;
		start: number;
		duration: number;
	};

	type PendingCollected = {
		id: number;
		fruit: FruitType;
		value: number;
		arrived: boolean;
		arrival: Promise<void>;
		resolveArrival: () => void;
	};

	const FALL_DURATION_COLLECTED = 650;
	const FALL_DURATION_MISSED = 850;
	const FALL_DURATION_DECOR = 1200;
	const FLOAT_DURATION_COLLECTED = 1500;
	const FLOAT_DURATION_MISSED = 1000;
	const FLOAT_DURATION_PIPE = 1400;
	const STAR_DROP_PIPE_CLEARANCE = PIPE_WIDTH * 0.55;
	const STAR_DROP_WINDOW_TIMEOUT_MS = 900;

	const FRUIT_SIZE = 110; // game units for collected/missed
	const FRUIT_SIZE_DECOR = 78;

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const pipeSpacing = $derived(context.stateGameDerived.pipeSpacing());

	let fallingFruits = $state<FallingFruit[]>([]);
	let floatLabels = $state<FloatLabel[]>([]);
	let nextId = 0;
	let animating = false;
	let preReleasedStar: PendingCollected | null = null;

	/** Short badge label for inline display: "x1.5", "x2" */
	const badgeLabel = (value: number) => {
		const v = Math.abs(value) / 100;
		const sign = value < 0 ? '-' : '';
		const str = v.toFixed(2).replace(/\.?0+$/, '');
		return `${sign}x${str}`;
	};

	const ensureAnimating = () => {
		if (!animating) {
			animating = true;
			requestAnimationFrame(tick);
		}
	};

	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * pipeSpacing;
	const pipePassFloatAnchor = (pipeIndex: number) => {
		const pipe = stateGame.pipes[pipeIndex];
		if (!pipe) return null;
		const x = pipeXForIndex(pipe.index);
		if (Math.abs(x - BIRD_X) > PIPE_WIDTH * 1.25) return null;
		return { x, y: pipe.gapY };
	};

	const isPipeInStarDropLane = () =>
		stateGame.pipes.some((pipe) =>
			Math.abs(pipeXForIndex(pipe.index) - BIRD_X) < STAR_DROP_PIPE_CLEARANCE,
		);

	const waitForStarDropWindow = async () => {
		const started = Date.now();
		while (
			stateGame.isRoundActive
			&& !stateGame.crashed
			&& stateGame.bonus.phase === 'hidden'
			&& isPipeInStarDropLane()
			&& Date.now() - started < STAR_DROP_WINDOW_TIMEOUT_MS
		) {
			await delay(16);
		}
	};

	/** Collected fruit: falls straight down from above, directly onto the bird */
	const spawnCollected = (fruit: FruitType, value: number) => {
		const id = nextId++;
		const seed = seededFloat(id * 37 + 13);

		// Small X jitter so fruits don't stack in a perfect line
		const x = BIRD_X + (seed - 0.5) * 40;
		const size = fruit === 'star' ? FRUIT_SIZE * 2 : FRUIT_SIZE;
		// Start fully off-screen: half the sprite + margin
		const startY = -GAME_HEIGHT / 2 - size - 20;
		const endY = stateGame.birdY;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value, kind: 'collected',
				x, startY, endY, y: startY,
				alpha: 1, scale: 1.0, size,
				start: Date.now(), duration: FALL_DURATION_COLLECTED,
			},
		];
		ensureAnimating();
		return id;
	};

	const preReleaseStar = (value: number) => {
		if (preReleasedStar || stateGame.crashed) return;
		let resolveArrival = () => {};
		const arrival = new Promise<void>((resolve) => {
			resolveArrival = resolve;
		});
		const id = spawnCollected('star', value);
		preReleasedStar = {
			id,
			fruit: 'star',
			value,
			arrived: false,
			arrival,
			resolveArrival,
		};
	};

	/** Missed fruit: falls straight down, offset to the side of the bird — full brightness */
	const spawnMissed = (fruit: FruitType, value: number) => {
		const id = nextId++;
		const seed = seededFloat(id * 53 + 7);

		// Offset 120-280px to the left or right of the bird
		const side = seed > 0.5 ? 1 : -1;
		const offset = 120 + seededFloat(id * 19 + 3) * 160;
		const x = BIRD_X + side * offset;
		const startY = -GAME_HEIGHT / 2 - FRUIT_SIZE - 20;
		const endY = GAME_HEIGHT / 2 + FRUIT_SIZE + 20;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value, kind: 'missed',
				x, startY, endY, y: startY,
				alpha: 1, scale: 1.0, size: FRUIT_SIZE,
				start: Date.now(), duration: FALL_DURATION_MISSED,
			},
		];
		ensureAnimating();
	};

	/** Decor/ambient fruit: falls across the field, same look as other fruits */
	const spawnDecor = (fruit: FruitType) => {
		const id = nextId++;
		const seed = seededFloat(id * 61 + 17);

		// Random X across the visible field width
		const x = (seed - 0.5) * GAME_WIDTH * 0.5;
		const startY = -GAME_HEIGHT / 2 - FRUIT_SIZE - 20;
		const endY = GAME_HEIGHT / 2 + FRUIT_SIZE + 20;

		fallingFruits = [
			...fallingFruits,
			{
				id, fruit, value: FRUIT_VALUE[fruit] ?? 100, kind: 'decor',
				x, startY, endY, y: startY,
				alpha: 1, scale: 1.0, size: FRUIT_SIZE,
				start: Date.now(), duration: FALL_DURATION_DECOR,
			},
		];
		ensureAnimating();
	};

	const spawnFloatLabel = (value: number, kind: 'collected' | 'missed' | 'pipe', atX: number, atY: number) => {
		const id = nextId++;
		const duration = kind === 'collected' ? FLOAT_DURATION_COLLECTED
			: kind === 'pipe' ? FLOAT_DURATION_PIPE
			: FLOAT_DURATION_MISSED;
		floatLabels = [
			...floatLabels,
			{
				id, value, kind,
				baseX: atX, baseY: atY,
				x: atX, y: atY,
				alpha: 1, scale: 1,
				start: Date.now(), duration,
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

				// Collected fruits: track bird's current Y (homing effect)
				let endY = f.endY;
				if (f.kind === 'collected') {
					endY = stateGame.birdY;
				}

				// Ease-in for collected (accelerating fall), linear for others
				const t = f.kind === 'collected' ? progress * progress : progress;

				// Straight vertical interpolation
				const y = f.startY + (endY - f.startY) * t;

				const scale = f.scale;

				// Alpha: decor fades near bottom; missed stays full brightness
				let alpha = f.alpha;
				if (f.kind === 'decor' && progress > 0.8) {
					alpha = f.alpha * (1 - (progress - 0.8) / 0.2);
				}

				if (progress >= 1 && f.kind === 'collected') {
					completedCollected.push({ ...f, endY });
				}

				return { ...f, y, endY, scale, alpha };
			})
			.filter((f) => {
				const raw = (now - f.start) / f.duration;
				return raw < 1.02;
			});

		// Spawn float labels for collected fruits that arrived
		for (const f of completedCollected) {
			spawnFloatLabel(f.value, 'collected', f.x, f.endY);
			if (preReleasedStar?.id === f.id) {
				preReleasedStar.arrived = true;
				preReleasedStar.resolveArrival();
			}
		}

		// Animate float labels
		floatLabels = floatLabels
			.map((fl) => {
				const progress = Math.min((now - fl.start) / fl.duration, 1);

				if (fl.kind === 'collected') {
					// Collected: rise up, grow 1→2.2x, hold visible then fade
					const eased = 1 - (1 - progress) * (1 - progress); // ease-out quadratic
					const fadeStart = 0.5;
					const alpha = progress < fadeStart ? 1 : 1 - (progress - fadeStart) / (1 - fadeStart);
					return {
						...fl,
						x: fl.baseX,
						y: fl.baseY - 100 * eased,
						alpha,
						scale: 1 + 1.2 * eased,
					};
				} else if (fl.kind === 'pipe') {
					// Pipe: rise up, scale 1→1.8x, hold then fade
					const eased = 1 - (1 - progress) * (1 - progress);
					const fadeStart = 0.5;
					const alpha = progress < fadeStart ? 1 : 1 - (progress - fadeStart) / (1 - fadeStart);
					return {
						...fl,
						x: fl.baseX,
						y: fl.baseY - 90 * eased,
						alpha,
						scale: 1 + 0.8 * eased,
					};
				} else {
					// Missed: drift down-right, hold then fade
					const fadeStart = 0.4;
					const alpha = progress < fadeStart ? 1 : 1 - (progress - fadeStart) / (1 - fadeStart);
					return {
						...fl,
						x: fl.baseX + 50 * progress,
						y: fl.baseY + 30 * progress,
						alpha,
						scale: 1 + 0.15 * progress,
					};
				}
			})
			.filter((fl) => now - fl.start < fl.duration);

		if (fallingFruits.length > 0 || floatLabels.length > 0) {
			requestAnimationFrame(tick);
		} else {
			animating = false;
		}
	};

	context.eventEmitter.subscribeOnMount({
		roundStart: () => {
			preReleasedStar = null;
		},
		pipePassed: (event) => {
			if (stateGame.crashed) return;
			const anchor = pipePassFloatAnchor(event.pipeIndex);
			if (!anchor) return;
			spawnFloatLabel(event.baseMult, 'pipe', anchor.x, anchor.y);
			ensureAnimating();
		},
		fruitIncoming: (event) => {
			if (event.fruit !== 'star') return;
			preReleaseStar(event.value);
		},
		fruitCollected: async (event) => {
			if (stateGame.crashed && event.fruit !== 'star') return;
			if (event.fruit === 'star') {
				if (preReleasedStar?.fruit === 'star' && preReleasedStar.value === event.value) {
					await preReleasedStar.arrival;
					preReleasedStar = null;
					return delay(120);
				}
				await waitForStarDropWindow();
			}
			spawnCollected(event.fruit, event.value);
			if (event.fruit === 'star') {
				return delay(FALL_DURATION_COLLECTED + 120);
			}
		},
		fruitMissed: (event) => {
			if (stateGame.crashed) return;
			// Rotten/poison hit the bird (bad fruit collected); others fly past
			if (event.fruit === 'rotten' || event.fruit === 'poison') {
				spawnCollected(event.fruit, event.value);
			} else {
				spawnMissed(event.fruit, event.value);
				spawnFloatLabel(event.value, 'missed', BIRD_X + 60, stateGame.birdY + 30);
				ensureAnimating();
			}
		},
		fruitDecor: (event) => {
			if (stateGame.crashed) return;
			spawnDecor(event.fruit);
		},
	});
</script>

<Container x={boardLayout.x} y={boardLayout.y} scale={boardLayout.scale}>
	{#each fallingFruits as fruit (fruit.id)}
		{@const dims = fruitDims(fruit.fruit, fruit.size)}
		<Container x={fruit.x} y={fruit.y} alpha={fruit.alpha} scale={fruit.scale}>
			<!-- Fruit sprite (proportional) -->
			<Sprite
				key={FRUIT_KEY[fruit.fruit] ?? 'fruitApple'}
				width={dims.w}
				height={dims.h}
				anchor={0.5}
			/>

			{#if fruit.value !== 0}
				<!-- Multiplier badge — top-right, flies with the fruit -->
				<Container x={fruit.size * 0.35} y={-fruit.size * 0.55 - 25}>
					<BitmapNumber text={badgeLabel(fruit.value)} height={50} />
				</Container>
			{/if}
		</Container>
	{/each}

	{#each floatLabels as fl (fl.id)}
		<Container x={fl.x} y={fl.y} alpha={fl.alpha} scale={fl.scale}>
			<Container y={-22}>
				<BitmapNumber
					text={badgeLabel(fl.value)}
					height={45}
					anchor={0.5}
				/>
			</Container>
		</Container>
	{/each}
</Container>
