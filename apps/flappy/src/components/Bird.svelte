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
		BIRD_RADIUS,
		BIRD_RECENT_FLAP_WINDOW_MS,
		BIRD_SPRING_K,
		BIRD_X,
		CRASH_EASE_POWER,
		CRASH_GRAV_CANCEL_MIN,
		GAME_HEIGHT,
		PIPE_GAP,
		PIPE_GAP_SAFETY_MARGIN,
		PIPE_SNAP_DISTANCE,
		PIPE_SPACING,
		PIPE_WIDTH,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	import { onDestroy } from 'svelte';

	let rotation = $state(0);
	let crashed = $state(false);
	let autopilotActive = false;
	let velocityY = 0;
	let lastTs = 0;
	let lastFlapTime = 0;
	let lastAutoFlapTime = 0;
	let rafId = 0;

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

	/** Crash approach progress: 0 = just started, 1 = at pipe */
	const getCrashProgress = (): number => {
		if (stateGame.crashTargetY === null || stateGame.crashStartTime === 0) return 0;
		const crashPipeX = pipeXForIndex(stateGame.pipesPassed);
		const currentDistance = crashPipeX - PIPE_WIDTH / 2 - BIRD_X;
		const progress = 1 - clamp(currentDistance / PIPE_SPACING, 0, 1);
		return progress;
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

	/** Check if crash pipe's leading edge has reached the bird's position. */
	const checkCrashPipeReached = (): boolean => {
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (!crashPipe) return false;
		const crashPipeX = pipeXForIndex(stateGame.pipesPassed);
		// Pipe leading edge (left side) must have reached bird's right edge
		return crashPipeX - PIPE_WIDTH / 2 <= BIRD_X + BIRD_RADIUS;
	};

	const triggerCrash = () => {
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (crashPipe) {
			const gapHalf = PIPE_GAP / 2;
			const birdY = stateGame.birdBaseY;
			const gapTop = crashPipe.gapY - gapHalf;
			const gapBottom = crashPipe.gapY + gapHalf;
			const wasInGap = birdY > gapTop && birdY < gapBottom;

			if (wasInGap) {
				const distToTop = Math.abs(birdY - gapTop);
				const distToBottom = Math.abs(birdY - gapBottom);
				const newY =
					distToTop < distToBottom ? gapTop - 5 : gapBottom + 5;

				stateGame.birdBaseY = newY;
				stateGame.birdY = stateGame.birdBaseY;
			}
		}
		crashed = true;
		rotation = 1.2;
		autopilotActive = false;
		stateGame.crashed = true;
		context.eventEmitter.broadcast({ type: 'birdCrash' });
		context.eventEmitter.broadcast({ type: 'collisionFx' });
	};

	onDestroy(() => {
		autopilotActive = false;
		if (rafId) cancelAnimationFrame(rafId);
	});

	const startAutopilot = () => {
		autopilotActive = true;
		lastTs = 0;
		if (rafId) cancelAnimationFrame(rafId);
		const tick = (ts: number) => {
			if (!autopilotActive) return;
			// Pause physics during bonus overlay
			if (stateGame.bonus.phase !== 'hidden') {
				lastTs = 0;
				rafId = requestAnimationFrame(tick);
				return;
			}
			if (!lastTs) lastTs = ts;
			const deltaMs = ts - lastTs;
			lastTs = ts;
			const dt = Math.min(deltaMs / 1000, 0.05);

			// Ease-in blend from gap target to crash target (not instant switch)
			let targetY: number;
			if (stateGame.crashTargetY !== null) {
				const progress = getCrashProgress();
				const blend = Math.pow(progress, CRASH_EASE_POWER);
				const gapTarget = getTargetY();
				targetY = gapTarget + (stateGame.crashTargetY - gapTarget) * blend;
			} else {
				targetY = getTargetY();
			}
			const error = targetY - stateGame.birdBaseY;
			// error > 0 → bird is ABOVE target (needs to fall down)
			// error < 0 → bird is BELOW target (needs to rise up)
			const { proximity } = getPipeContext();
			const nearPipe = proximity < 1;

			// --- Autopilot strength ---
			const sinceFlap = Date.now() - lastFlapTime;
			const flapFade = clamp(sinceFlap / BIRD_RECENT_FLAP_WINDOW_MS, 0, 1);
			const recentFlap = sinceFlap < 500;
			const autopilot =
				stateGame.crashTargetY !== null
					? 0.7 + 0.3 * getCrashProgress()
					: nearPipe
						? Math.max(flapFade, 0.7 + 0.3 * (1 - proximity))
						: 0.3 + 0.7 * flapFade;

			// --- Layer 1: Gravity with partial cancellation ---
			// During crash: gravity always gets STRONGER (grav cancel fades)
			// Bird naturally falls — player must flap to stay up (and overshoots)
			let effectiveGravCancel = BIRD_GRAV_CANCEL;
			if (stateGame.crashTargetY !== null) {
				const blend = Math.pow(getCrashProgress(), CRASH_EASE_POWER);
				effectiveGravCancel = BIRD_GRAV_CANCEL - (BIRD_GRAV_CANCEL - CRASH_GRAV_CANCEL_MIN) * blend;
			}
			const gravFraction = 1 - autopilot * effectiveGravCancel;
			velocityY += BIRD_GRAVITY * gravFraction * dt;

			// --- Layer 2: Spring-damper toward target ---
			velocityY += error * BIRD_SPRING_K * autopilot * dt;
			velocityY *= 1 - BIRD_DAMPING_K * autopilot * dt;

			// --- Apply velocity ---
			velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
			stateGame.birdBaseY += velocityY * dt;

			// --- Crash magnetism: irresistible pull toward crash target ---
			if (stateGame.crashTargetY !== null) {
				const progress = getCrashProgress();
				const crashError = stateGame.crashTargetY - stateGame.birdBaseY;

				// Direct magnetism force — grows with progress, overwhelms player input
				const magnetStrength = 500 * Math.pow(progress, 1.5);
				velocityY += clamp(crashError * 3, -magnetStrength, magnetStrength) * dt;

				// Dampen velocity that fights crash direction (after 60% progress)
				if (progress > 0.6) {
					const dampFactor = Math.max(0, 1 - (progress - 0.6) * 2.5);
					if (stateGame.crashDirection === 1 && velocityY < 0) {
						velocityY *= dampFactor;
					} else if (stateGame.crashDirection === -1 && velocityY > 0) {
						velocityY *= dampFactor;
					}
				}
			}

			// --- Bounds clamp ---
			const maxY = GAME_HEIGHT * 0.5 - 40;
			stateGame.birdBaseY = clamp(stateGame.birdBaseY, -maxY, maxY);

			// --- Direct position pull: smoothly move bird toward crash target ---
			// Physics-based magnetism alone can't overcome gravity for large distances.
			// This bypasses physics and directly blends position toward crash target.
			if (stateGame.crashTargetY !== null) {
				const progress = getCrashProgress();
				if (progress > 0.4) {
					const t = (progress - 0.4) / 0.6; // 0 at 0.4, 1 at 1.0
					const pullStrength = t * t * t; // cubic ease-in: gentle early, strong late
					const pullRate = pullStrength * 0.15; // up to 15% of remaining distance per frame
					const crashErr = stateGame.crashTargetY - stateGame.birdBaseY;
					stateGame.birdBaseY += crashErr * pullRate;
					// Also align velocity toward crash target to prevent fighting
					if (pullStrength > 0.3) {
						velocityY += crashErr * pullStrength * 8 * dt;
					}
				}
			}

			// --- Auto-flap: simulate player flaps when player isn't pressing ---
			// Only during normal flight (not crash approach)
			// Bird drops below target → auto-flap fires → bird arcs up → repeat
			if (stateGame.crashTargetY === null && sinceFlap > 500) {
				const autoFlapCooldown = Date.now() - lastAutoFlapTime;
				// Bird is below target (positive Y = down) and still falling
				if (stateGame.birdBaseY > targetY + BIRD_AUTO_FLAP_THRESHOLD * 0.5 && velocityY > 50 && autoFlapCooldown > 320) {
					lastAutoFlapTime = Date.now();
					if (velocityY > 0) velocityY *= 0.4;
					velocityY += BIRD_FLAP_IMPULSE * 0.85;
					rotation = -0.6;
				}
			}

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

			// --- Adaptive crash direction: follow bird's position early in approach ---
			// Before 40% progress: crash target tracks nearest pipe edge
			// After 40%: direction locked, all forces commit
			if (stateGame.crashTargetY !== null && getCrashProgress() < 0.4) {
				const crashPipe = stateGame.pipes[stateGame.pipesPassed];
				if (crashPipe) {
					const newDir = stateGame.birdBaseY <= crashPipe.gapY ? -1 : 1;
					if (newDir !== stateGame.crashDirection) {
						stateGame.crashDirection = newDir as -1 | 1;
						const offset = (PIPE_GAP / 2 + 15) * newDir;
						stateGame.crashTargetY = crashPipe.gapY + offset;
					}
				}
			}

			// --- Collision detection: crash when crash pipe reaches bird ---
			if (stateGame.crashTargetY !== null && !crashed && checkCrashPipeReached()) {
				triggerCrash();
				return;
			}

			// --- Rotation (visual tilt based on velocity) ---
			if (Math.abs(velocityY) > 10) {
				rotation = clamp(velocityY / 600, -0.6, 0.8);
			} else {
				rotation *= 0.9;
			}

			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);
	};

	const animateFlap = () => {
		// Block flaps only when actually crashed — allow flaps during crash approach
		// (autopilot at strength 1.0 will overpower the flap and pull bird back to crash target)
		if (crashed) return;
		lastFlapTime = Date.now();

		const targetY = stateGame.crashTargetY ?? getTargetY();
		const error = targetY - stateGame.birdBaseY;

		let impulseScale = 1;
		if (stateGame.crashTargetY !== null) {
			const progress = getCrashProgress();
			if (progress < 0.5) {
				// Early: slight amplification (player overshoots = their fault)
				impulseScale = 1.0 + 1.5 * Math.pow(progress, 2);
			} else {
				// Late: fade out flaps so direct position pull wins
				// 0.5→1.0x, 0.7→0.5x, 0.9→0.1x, 1.0→0x
				impulseScale = Math.max(0, 1 - (progress - 0.5) * 2);
			}
		} else if (error > 0) {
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
			stateGame.crashStartTime = 0;
			stateGame.crashDirection = 0;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
			rotation = 0;
		},
		roundStart: () => {
			crashed = false;
			rotation = 0;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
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
