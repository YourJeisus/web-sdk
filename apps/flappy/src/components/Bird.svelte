<script lang="ts">
	import { Graphics, Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { stateGame } from '../game/stateGame.svelte';
	import {
		BIRD_AUTO_FLAP_THRESHOLD,
		BIRD_BASE_Y,
		BIRD_DAMPING_K,
		BIRD_FLAP_BOOST_BELOW,
		BIRD_FLAP_DAMPEN_ABOVE,
		BIRD_FLAP_IMPULSE,
		BIRD_GRAV_CANCEL,
		BIRD_GRAVITY,
		BIRD_MAX_VELOCITY,
		BIRD_RECENT_FLAP_WINDOW_MS,
		BIRD_SPRING_K,
		BIRD_X,
		GAME_HEIGHT,
		PIPE_GAP,
		PIPE_GAP_SAFETY_MARGIN,
		PIPE_SNAP_DISTANCE,
		PIPE_SPACING,
		PIPE_WIDTH,
	} from '../game/constants';

	const BIRD_RADIUS = 26;

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	let rotation = $state(0);
	let crashed = $state(false);
	let autopilotActive = false;
	let velocityY = 0;
	let lastTs = 0;
	let lastFlapTime = 0;

	const clamp = (value: number, min: number, max: number) =>
		Math.min(max, Math.max(min, value));

	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * PIPE_SPACING;
	const clampIndex = (value: number) =>
		clamp(value, 0, Math.max(0, stateGame.pipes.length - 1));

	const getPipeContext = () => {
		if (!stateGame.pipes.length) {
			return {
				currentIndex: 0,
				nextIndex: 0,
				pipe0: { gapY: BIRD_BASE_Y },
				pipe1: { gapY: BIRD_BASE_Y },
				x0: 0,
				x1: 0,
				t: 0,
				proximity: 1,
				nearestX: 0,
			};
		}
		const raw = Math.floor((BIRD_X - stateGame.activePipeX) / PIPE_SPACING);
		const currentIndex = clampIndex(raw);
		const nextIndex = clampIndex(currentIndex + 1);
		const pipe0 = stateGame.pipes[currentIndex] ?? stateGame.pipes[0];
		const pipe1 = stateGame.pipes[nextIndex] ?? pipe0;
		const x0 = pipeXForIndex(currentIndex);
		const x1 = pipeXForIndex(nextIndex);
		const tRaw = x0 === x1 ? 0 : (BIRD_X - x0) / (x1 - x0);
		const t = clamp(tRaw, 0, 1);
		const nearestX = Math.abs(x0 - BIRD_X) <= Math.abs(x1 - BIRD_X) ? x0 : x1;
		const proximity = clamp(Math.abs(nearestX - BIRD_X) / PIPE_SNAP_DISTANCE, 0, 1);
		return { currentIndex, nextIndex, pipe0, pipe1, x0, x1, t, proximity, nearestX };
	};

	const getTargetY = () => {
		const { pipe0, pipe1, t } = getPipeContext();
		const smooth = t * t * (3 - 2 * t);
		return pipe0.gapY + (pipe1.gapY - pipe0.gapY) * smooth;
	};

	/** Compute clamped Y within pipe gap. Returns the clamped position. */
	const getPipeClampedY = (posY: number) => {
		if (!stateGame.pipes.length) return posY;
		const { currentIndex, nextIndex, nearestX, pipe0, pipe1, proximity } = getPipeContext();
		if (Math.abs(nearestX - BIRD_X) > PIPE_SNAP_DISTANCE) return posY;
		const gapY =
			Math.abs(nearestX - pipeXForIndex(currentIndex)) <=
			Math.abs(nearestX - pipeXForIndex(nextIndex))
				? pipe0.gapY
				: pipe1.gapY;
		const halfGap = PIPE_GAP / 2 - PIPE_GAP_SAFETY_MARGIN;
		const softHalfGap = halfGap + PIPE_GAP * 0.15 * proximity;
		return clamp(posY, gapY - softHalfGap, gapY + softHalfGap);
	};

	/** Check if crash pipe has reached the bird's X position. No gap check — crash is unconditional. */
	const checkCrashPipeReached = (): boolean => {
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (!crashPipe) return false;
		const crashPipeX = pipeXForIndex(stateGame.pipesPassed);
		// Crash when pipe's leading edge reaches the bird
		return crashPipeX - PIPE_WIDTH / 2 <= BIRD_X + BIRD_RADIUS;
	};

	const triggerCrash = () => {
		crashed = true;
		rotation = 1.2;
		autopilotActive = false;
		stateGame.crashed = true;
		context.eventEmitter.broadcast({ type: 'birdCrash' });
		context.eventEmitter.broadcast({ type: 'collisionFx' });
	};

	const startAutopilot = () => {
		autopilotActive = true;
		lastTs = 0;
		const tick = (ts: number) => {
			if (!autopilotActive) return;
			if (!lastTs) lastTs = ts;
			const deltaMs = ts - lastTs;
			lastTs = ts;
			const dt = Math.min(deltaMs / 1000, 0.05);

			const targetY = stateGame.crashTargetY !== null ? stateGame.crashTargetY : getTargetY();
			const error = targetY - stateGame.birdBaseY;
			// error > 0 → bird is ABOVE target (needs to fall down)
			// error < 0 → bird is BELOW target (needs to rise up)
			const { proximity } = getPipeContext();
			const nearPipe = proximity < 1;

			// --- Autopilot strength ---
			// When crash target set: full strength always (no flap interference)
			// Otherwise: reduces right after a player flap, ramps back to full
			// Near pipes: always strong (at least 0.7, up to 1.0)
			const sinceFlap = Date.now() - lastFlapTime;
			const flapFade = clamp(sinceFlap / BIRD_RECENT_FLAP_WINDOW_MS, 0, 1);
			const autopilot =
				stateGame.crashTargetY !== null
					? 1.0
					: nearPipe
						? Math.max(flapFade, 0.7 + 0.3 * (1 - proximity))
						: 0.3 + 0.7 * flapFade;

			// --- Layer 1: Gravity with partial cancellation ---
			const gravFraction = 1 - autopilot * BIRD_GRAV_CANCEL;
			velocityY += BIRD_GRAVITY * gravFraction * dt;

			// --- Layer 2: Spring-damper toward target ---
			velocityY += error * BIRD_SPRING_K * autopilot * dt;
			velocityY *= 1 - BIRD_DAMPING_K * autopilot * dt;

			// --- Apply velocity ---
			velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
			stateGame.birdBaseY += velocityY * dt;

			// --- Bounds clamp ---
			const maxY = GAME_HEIGHT * 0.5 - 40;
			stateGame.birdBaseY = clamp(stateGame.birdBaseY, -maxY, maxY);

			// --- Layer 3: Smooth pipe guidance ---
			// Skip when crash target is set — bird should fly toward pipe body, not gap
			if (nearPipe && stateGame.crashTargetY === null) {
				const clamped = getPipeClampedY(stateGame.birdBaseY);
				if (Math.abs(clamped - stateGame.birdBaseY) > 0.5) {
					const lerpStrength = (1 - proximity) * 0.15;
					stateGame.birdBaseY += (clamped - stateGame.birdBaseY) * lerpStrength;
					velocityY *= 1 - (1 - proximity) * 0.08;
				}
			}

			stateGame.birdY = stateGame.birdBaseY;

			// --- Collision detection: crash when crash pipe reaches bird ---
			if (stateGame.crashTargetY !== null && !crashed && checkCrashPipeReached()) {
				// Snap bird Y to nearest pipe edge for visual clarity
				const crashPipe = stateGame.pipes[stateGame.pipesPassed];
				if (crashPipe) {
					const gapHalf = PIPE_GAP / 2;
					const distToTop = Math.abs(stateGame.birdBaseY - (crashPipe.gapY - gapHalf));
					const distToBottom = Math.abs(stateGame.birdBaseY - (crashPipe.gapY + gapHalf));
					if (distToTop < distToBottom) {
						stateGame.birdBaseY = crashPipe.gapY - gapHalf - BIRD_RADIUS * 0.3;
					} else {
						stateGame.birdBaseY = crashPipe.gapY + gapHalf + BIRD_RADIUS * 0.3;
					}
					stateGame.birdY = stateGame.birdBaseY;
				}
				triggerCrash();
				return; // Stop tick — autopilot is now off
			}

			// --- Rotation (visual tilt based on velocity) ---
			if (Math.abs(velocityY) > 10) {
				rotation = clamp(velocityY / 600, -0.6, 0.8);
			} else {
				rotation *= 0.9;
			}

			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	};

	const animateFlap = () => {
		// Block flaps when crashed or when crash target is set (bird heading to pipe body)
		if (crashed || stateGame.crashTargetY !== null) return;
		lastFlapTime = Date.now();

		const targetY = getTargetY();
		const error = targetY - stateGame.birdBaseY;

		let impulseScale = 1;
		if (error > 0) {
			impulseScale = BIRD_FLAP_DAMPEN_ABOVE;
		} else if (error < -BIRD_AUTO_FLAP_THRESHOLD * 0.5) {
			impulseScale = BIRD_FLAP_BOOST_BELOW;
		}

		if (velocityY > 0) velocityY *= 0.4;
		velocityY += BIRD_FLAP_IMPULSE * impulseScale;
		rotation = -0.6;
	};

	context.eventEmitter.subscribeOnMount({
		birdFlap: () => animateFlap(),
		birdCrash: () => {
			crashed = true;
			rotation = 1.2;
			autopilotActive = false;
		},
		birdReset: () => {
			crashed = false;
			stateGame.birdBaseY = BIRD_BASE_Y;
			stateGame.birdTargetY = BIRD_BASE_Y;
			stateGame.birdOffsetY = 0;
			stateGame.birdY = stateGame.birdBaseY;
			velocityY = 0;
			lastFlapTime = 0;
			rotation = 0;
		},
		roundStart: () => {
			crashed = false;
			rotation = 0;
			velocityY = 0;
			lastFlapTime = 0;
			startAutopilot();
		},
		roundEnd: () => {
			autopilotActive = false;
		},
	});
</script>

<Container
	x={boardLayout.x}
	y={boardLayout.y}
	scale={boardLayout.scale}
>
	<Graphics
		x={BIRD_X}
		y={stateGame.birdY}
		rotation={rotation}
		draw={(g) => {
			g.clear();
			g.circle(0, 0, BIRD_RADIUS);
			g.fill({ color: crashed ? 0xff5a5a : 0xffd166 });
				g.moveTo(20, 0);
				g.lineTo(38, -6);
				g.lineTo(38, 6);
				g.closePath();
				g.fill({ color: 0xff9f1c });
			g.circle(-6, -6, 4);
			g.fill({ color: 0x111111 });
		}}
	/>
</Container>
