<script lang="ts">
	import { Sprite, Container } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';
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
		CRASH_BODY_THRESHOLD,
		CRASH_EASE_POWER,
		CRASH_GRAV_CANCEL_MIN,
		CRASH_GROUND_VELOCITY,
		CRASH_GROUND_Y_THRESHOLD,
		EDGE_FLAP_DAMPEN_START,
		EDGE_MAGNET_STRENGTH,
		EDGE_POSITION_PULL_RATE,
		EDGE_POSITION_PULL_START,
		GAME_HEIGHT,
		GROUND_Y,
		PIPE_GAP,
		PIPE_GAP_START,
		PIPE_GAP_SAFETY_MARGIN,
		PIPE_INTERVAL_MS,
		PIPE_INTERVAL_MS_FAST,
		PIPE_SNAP_DISTANCE,
		PIPE_SPACING,
		PIPE_WIDTH,
		POST_CRASH_BOUNCE_DAMPING,
		POST_CRASH_MAX_ROTATION,
		POST_CRASH_ROTATION_SPEED,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	import { onDestroy } from 'svelte';

	// Bird sprite dimensions (image is 708x603)
	const BIRD_SPRITE_W = BIRD_RADIUS * 3.75;
	const BIRD_SPRITE_H = BIRD_SPRITE_W * (603 / 708);

	let rotation = $state(0);
	let crashed = $state(false);
	let postCrashActive = $state(false);
	let autopilotActive = false;
	let velocityY = 0;
	let lastTs = 0;
	let lastFlapTime = 0;
	let lastAutoFlapTime = 0;
	let rafId = 0;
	let crashModeLocal: 'body' | 'edge' | 'ground' | null = null;
	let crashModeChosen = false;
	let flapHistory: number[] = [];

	const FLAP_PRESSURE_WINDOW_MS = 950;
	const FLAP_PRESSURE_MAX_WEIGHT = 5;
	const CRASH_COMMIT_START = 0.42;
	const CRASH_TARGET_EDGE_MARGIN = 14;
	const CRASH_TARGET_BODY_MARGIN = 24;

	const clamp = (value: number, min: number, max: number) =>
		Math.min(max, Math.max(min, value));

	const pruneFlapHistory = (now = Date.now()) => {
		flapHistory = flapHistory.filter((ts) => now - ts <= FLAP_PRESSURE_WINDOW_MS);
	};

	const getFlapPressure = (now = Date.now()) => {
		pruneFlapHistory(now);
		if (!flapHistory.length) return 0;
		let weighted = 0;
		for (const ts of flapHistory) {
			const age = now - ts;
			weighted += clamp(1 - age / FLAP_PRESSURE_WINDOW_MS, 0, 1);
		}
		return clamp(weighted / FLAP_PRESSURE_MAX_WEIGHT, 0, 1);
	};

	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * PIPE_SPACING;
	const clampIndex = (value: number) =>
		clamp(value, 0, Math.max(0, stateGame.pipes.length - 1));

	const getPipeSpeedPxPerSec = () => {
		const interval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		const scaled =
			(PIPE_SPACING * stateGame.speedMultiplier) /
			Math.max(1, interval) /
			Math.max(0.01, stateBetDerived.timeScale());
		return scaled * 1000;
	};

	type CrashPipeGeometry = {
		gapY: number;
		gapTop: number;
		gapBottom: number;
		left: number;
		right: number;
	};

	const getCrashPipeGeometry = (): CrashPipeGeometry | null => {
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (!crashPipe) return null;
		const pipeX = pipeXForIndex(stateGame.pipesPassed);
		const halfGap = crashPipe.gap / 2;
		return {
			gapY: crashPipe.gapY,
			gapTop: crashPipe.gapY - halfGap,
			gapBottom: crashPipe.gapY + halfGap,
			left: pipeX - PIPE_WIDTH / 2,
			right: pipeX + PIPE_WIDTH / 2,
		};
	};

	const estimateTimeToPipeSec = () => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return 0.35;
		const distX = geometry.left - (BIRD_X + BIRD_RADIUS);
		const speed = getPipeSpeedPxPerSec();
		if (speed <= 1) return 0.35;
		return clamp(distX / speed, 0.05, 1.6);
	};

	const estimateTimeToGroundSec = (gravityScale = 1): number | null => {
		const a = 0.5 * BIRD_GRAVITY * gravityScale;
		const b = velocityY;
		const c = stateGame.birdBaseY - GROUND_Y;

		if (Math.abs(a) < 1e-6) {
			if (b <= 0) return null;
			const t = -c / b;
			return t > 0 ? t : null;
		}

		const d = b * b - 4 * a * c;
		if (d < 0) return null;
		const sqrtD = Math.sqrt(d);
		const t1 = (-b + sqrtD) / (2 * a);
		const t2 = (-b - sqrtD) / (2 * a);
		const roots = [t1, t2].filter((root) => root > 0);
		if (!roots.length) return null;
		return Math.min(...roots);
	};

	const setCrashDirection = (direction: -1 | 1, mode: 'body' | 'edge', pressure = 0) => {
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (!crashPipe) return;
		stateGame.crashDirection = direction;
		const gapHalf = crashPipe.gap / 2;
		const baseMargin =
			mode === 'body' ? CRASH_TARGET_BODY_MARGIN : CRASH_TARGET_EDGE_MARGIN;
		const pressureBoost = mode === 'body' ? pressure * 48 : pressure * 20;
		const birdY = stateGame.birdBaseY;

		if (direction === -1) {
			// Crash into TOP pipe — target = nearest point on top pipe body
			const edgeY = crashPipe.gapY - gapHalf - baseMargin - pressureBoost;
			// If bird is already above the edge, keep target near bird (body hit)
			stateGame.crashTargetY = Math.min(edgeY, birdY - baseMargin);
		} else {
			// Crash into BOTTOM pipe — target = nearest point on bottom pipe body
			const edgeY = crashPipe.gapY + gapHalf + baseMargin + pressureBoost;
			// If bird is already below the edge, keep target near bird (body hit)
			stateGame.crashTargetY = Math.max(edgeY, birdY + baseMargin);
		}
	};

	const getPipeContext = () => {
		if (!stateGame.pipes.length) {
			return {
				currentIndex: 0,
				nextIndex: 0,
				pipe0: { gapY: BIRD_BASE_Y, gap: PIPE_GAP_START },
				pipe1: { gapY: BIRD_BASE_Y, gap: PIPE_GAP_START },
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
		const isFirst =
			Math.abs(nearestX - pipeXForIndex(currentIndex)) <=
			Math.abs(nearestX - pipeXForIndex(nextIndex));
		const nearestPipe = isFirst ? pipe0 : pipe1;
		const gapY = nearestPipe.gapY;
		const pipeGap = nearestPipe.gap ?? PIPE_GAP;
		const halfGap = pipeGap / 2 - PIPE_GAP_SAFETY_MARGIN;
		const softHalfGap = halfGap + pipeGap * 0.15 * proximity;
		return clamp(posY, gapY - softHalfGap, gapY + softHalfGap);
	};

	type CrashHit = 'top' | 'bottom';

	const checkCrashCollision = (): CrashHit | null => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return null;

		const birdLeft = BIRD_X - BIRD_RADIUS;
		const birdRight = BIRD_X + BIRD_RADIUS;
		const overlapX = birdRight >= geometry.left && birdLeft <= geometry.right;
		if (!overlapX) return null;

		const birdTop = stateGame.birdBaseY - BIRD_RADIUS;
		const birdBottom = stateGame.birdBaseY + BIRD_RADIUS;

		if (birdTop <= geometry.gapTop) return 'top';
		if (birdBottom >= geometry.gapBottom) return 'bottom';
		return null;
	};

	const applyCommitAssist = (progress: number, dt: number) => {
		if (stateGame.crashDirection === 0 || stateGame.crashTargetY === null) return;
		const crashPipe = stateGame.pipes[stateGame.pipesPassed];
		if (!crashPipe) return;

		const commit = clamp((progress - CRASH_COMMIT_START) / (1 - CRASH_COMMIT_START), 0, 1);
		if (commit <= 0) return;

		const pressure = getFlapPressure();
		const error = stateGame.crashTargetY - stateGame.birdBaseY;

		if (stateGame.crashDirection === -1) {
			// TOP CRASH: never create upward movement — only sustain player's flap
			// If bird is moving up (from player flap), reduce gravity to extend the arc
			const sinceFlap = Date.now() - lastFlapTime;
			if (velocityY < 0 && sinceFlap < 800) {
				// Bird is rising from player's flap — sustain it by reducing damping
				velocityY *= 1 + 0.3 * commit * dt;
			}
			// Gentle position pull only when bird is ABOVE the gap (already on target side)
			if (stateGame.birdBaseY < crashPipe.gapY - crashPipe.gap / 2 && commit > 0.6) {
				stateGame.birdBaseY += error * commit * 0.03;
			}
		} else {
			// BOTTOM CRASH: gravity helps — apply normal assist
			const accelCap = (260 + pressure * 340) * commit * commit;
			velocityY += clamp(error * 9, -accelCap, accelCap) * dt;
			if (commit > 0.6) {
				stateGame.birdBaseY += error * commit * 0.045;
			}
		}
	};

	const forceLatePipeCollision = (progress: number) => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return false;

		const birdLeft = BIRD_X - BIRD_RADIUS;
		const birdRight = BIRD_X + BIRD_RADIUS;
		const overlapX = birdRight >= geometry.left && birdLeft <= geometry.right;
		if (!overlapX) return false;

		const birdTop = stateGame.birdBaseY - BIRD_RADIUS;
		const birdBottom = stateGame.birdBaseY + BIRD_RADIUS;
		const stillInsideGap = birdTop > geometry.gapTop && birdBottom < geometry.gapBottom;
		if (!stillInsideGap) return false;

		// Force impact at latest while pipe is still visually intersecting bird zone.
		const nearTrailingExit =
			geometry.right <= birdLeft + 6 && geometry.right >= birdLeft - 24;
		if (progress > 0.88 || nearTrailingExit) {
			triggerCrash('forced');
			return true;
		}
		return false;
	};

	/**
	 * Choose crash mode based on bird trajectory prediction.
	 * Called once when crashTargetY is first set.
	 */
	const chooseCrashMode = (): 'body' | 'edge' | 'ground' => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return 'body';

		const pressure = getFlapPressure();
		const tEstimate = estimateTimeToPipeSec();
		const predictedY =
			stateGame.birdBaseY +
			velocityY * tEstimate +
			0.5 * BIRD_GRAVITY * 0.45 * tEstimate * tEstimate;
		const crashPipeGap = stateGame.pipes[stateGame.pipesPassed]?.gap ?? PIPE_GAP;
		const distFromGap = Math.abs(predictedY - geometry.gapY) - crashPipeGap / 2;
		const timeToGround = estimateTimeToGroundSec(0.95);

		const groundCandidate =
			pressure < 0.16 &&
			stateGame.birdBaseY > CRASH_GROUND_Y_THRESHOLD &&
			velocityY > CRASH_GROUND_VELOCITY * 0.7 &&
			timeToGround !== null &&
			timeToGround < tEstimate * 0.95;

		if (groundCandidate) {
			stateGame.crashDirection = 1;
			return 'ground';
		}

		// Direction: only allow top crash (-1) when bird is ALREADY above gap
		// or has strong upward momentum. Never set -1 if it requires artificial upward force.
		const birdY = stateGame.birdBaseY;
		let direction: -1 | 1;
		if (birdY < geometry.gapTop) {
			// Bird is ABOVE the gap — gravity naturally pulls into top pipe
			direction = -1;
		} else if (birdY > geometry.gapBottom) {
			// Bird is BELOW the gap — gravity naturally pulls into bottom pipe
			direction = 1;
		} else if (velocityY < -200) {
			// Strong upward momentum from player flap — will overshoot
			direction = -1;
		} else {
			// Bird is IN the gap — always fall to bottom pipe (gravity does the work)
			direction = 1;
		}

		const isBody = pressure > 0.5 || distFromGap > CRASH_BODY_THRESHOLD * 0.45;
		const mode: 'body' | 'edge' = isBody ? 'body' : 'edge';
		setCrashDirection(direction, mode, pressure);
		return mode;
	};

	const triggerCrash = (hit: CrashHit | 'forced' = 'forced') => {
		const geometry = getCrashPipeGeometry();
		if (geometry) {
			if (hit === 'top') {
				stateGame.birdBaseY = Math.min(
					stateGame.birdBaseY,
					geometry.gapTop - BIRD_RADIUS + 1,
				);
			} else if (hit === 'bottom') {
				stateGame.birdBaseY = Math.max(
					stateGame.birdBaseY,
					geometry.gapBottom + BIRD_RADIUS - 1,
				);
			} else if (stateGame.crashDirection !== 0) {
				const pipeGap = stateGame.pipes[stateGame.pipesPassed]?.gap ?? PIPE_GAP;
				const edgeY =
					geometry.gapY + (pipeGap / 2 + BIRD_RADIUS + 2) * stateGame.crashDirection;
				stateGame.birdBaseY = edgeY;
			}
			stateGame.birdY = stateGame.birdBaseY;
		}
		crashed = true;
		postCrashActive = true;
		autopilotActive = false;
		stateGame.crashed = true;
		context.eventEmitter.broadcast({ type: 'birdCrash' });
		context.eventEmitter.broadcast({ type: 'collisionFx' });

		// Start post-crash falling animation
		startPostCrashFall();
	};

	/** Trigger ground crash (bird fell below GROUND_Y) */
	const triggerGroundCrash = () => {
		stateGame.birdBaseY = GROUND_Y;
		stateGame.birdY = GROUND_Y;
		crashed = true;
		postCrashActive = false; // Already at ground
		autopilotActive = false;
		stateGame.crashed = true;
		rotation = POST_CRASH_MAX_ROTATION;
		context.eventEmitter.broadcast({ type: 'birdCrash' });
		context.eventEmitter.broadcast({ type: 'collisionFx' });
	};

	/** Post-crash: bird falls with full gravity, rotates nose-down, bounces off ground */
	const startPostCrashFall = () => {
		let fallVelocity = velocityY > 0 ? velocityY * 0.5 : 50;
		let fallLastTs = 0;
		let bounced = false;

		const fallTick = (ts: number) => {
			if (!postCrashActive) return;
			if (!fallLastTs) fallLastTs = ts;
			const dt = Math.min((ts - fallLastTs) / 1000, 0.05);
			fallLastTs = ts;

			// Full gravity
			fallVelocity += BIRD_GRAVITY * dt;
			stateGame.birdBaseY += fallVelocity * dt;

			// Rotation toward nose-down
			if (rotation < POST_CRASH_MAX_ROTATION) {
				rotation = Math.min(POST_CRASH_MAX_ROTATION, rotation + POST_CRASH_ROTATION_SPEED * dt);
			}

			// Ground collision with bounce
			if (stateGame.birdBaseY >= GROUND_Y) {
				stateGame.birdBaseY = GROUND_Y;
				if (!bounced && Math.abs(fallVelocity) > 50) {
					// Small bounce
					fallVelocity = -fallVelocity * POST_CRASH_BOUNCE_DAMPING;
					bounced = true;
				} else {
					// Settled
					fallVelocity = 0;
					stateGame.birdBaseY = GROUND_Y;
					stateGame.birdY = GROUND_Y;
					postCrashActive = false;
					return;
				}
			}

			stateGame.birdY = stateGame.birdBaseY;
			rafId = requestAnimationFrame(fallTick);
		};
		rafId = requestAnimationFrame(fallTick);
	};

	onDestroy(() => {
		autopilotActive = false;
		postCrashActive = false;
		if (rafId) cancelAnimationFrame(rafId);
	});

	const startAutopilot = () => {
		autopilotActive = true;
		lastTs = 0;
		crashModeLocal = null;
		crashModeChosen = false;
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

			// --- Phase B: Choose crash mode on first frame with crashTargetY ---
			if (stateGame.crashTargetY !== null && !crashModeChosen) {
				crashModeLocal = chooseCrashMode();
				crashModeChosen = true;
				stateGame.crashMode = crashModeLocal;
			}

			// --- Phase C: Pre-crash physics (varies by mode) ---
			if (crashModeLocal === 'body') {
				tickBodyMode(dt, ts);
			} else if (crashModeLocal === 'ground') {
				tickGroundMode(dt, ts);
			} else if (crashModeLocal === 'edge') {
				tickEdgeMode(dt, ts);
			} else {
				tickNormal(dt, ts);
			}

			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);
	};

	// ─────────────────────────────────────────────
	// Normal flight (no crash target)
	// ─────────────────────────────────────────────
	const tickNormal = (dt: number, _ts: number) => {
		const targetY = getTargetY();
		const error = targetY - stateGame.birdBaseY;
		const { proximity } = getPipeContext();
		const nearPipe = proximity < 1;

		const sinceFlap = Date.now() - lastFlapTime;
		const flapFade = clamp(sinceFlap / BIRD_RECENT_FLAP_WINDOW_MS, 0, 1);
		const autopilot = nearPipe
			? Math.max(flapFade, 0.7 + 0.3 * (1 - proximity))
			: 0.3 + 0.7 * flapFade;

		// Gravity with partial cancellation
		const gravFraction = 1 - autopilot * BIRD_GRAV_CANCEL;
		velocityY += BIRD_GRAVITY * gravFraction * dt;

		// Spring-damper
		velocityY += error * BIRD_SPRING_K * autopilot * dt;
		velocityY *= 1 - BIRD_DAMPING_K * autopilot * dt;

		velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
		stateGame.birdBaseY += velocityY * dt;

		// Bounds
		const maxY = GAME_HEIGHT * 0.5 - 40;
		stateGame.birdBaseY = clamp(stateGame.birdBaseY, -maxY, maxY);

		// Auto-flap (only when crash is NOT imminent — prevents fake last-second jumps)
		const crashImminent = stateGame.crashTargetY !== null ||
			(stateGame.pipes.length > 0 && stateGame.pipesPassed >= stateGame.pipes.length - 1);
		if (sinceFlap > 500 && !crashImminent) {
			const autoFlapCooldown = Date.now() - lastAutoFlapTime;
			if (stateGame.birdBaseY > targetY + BIRD_AUTO_FLAP_THRESHOLD * 0.5 && velocityY > 50 && autoFlapCooldown > 320) {
				lastAutoFlapTime = Date.now();
				if (velocityY > 0) velocityY *= 0.4;
				velocityY += BIRD_FLAP_IMPULSE * 0.85;
				rotation = -0.6;
			}
		}

		// Smooth pipe guidance
		if (nearPipe) {
			const clamped = getPipeClampedY(stateGame.birdBaseY);
			if (Math.abs(clamped - stateGame.birdBaseY) > 0.5) {
				const lerpStrength = (1 - proximity) * 0.15;
				stateGame.birdBaseY += (clamped - stateGame.birdBaseY) * lerpStrength;
				velocityY *= 1 - (1 - proximity) * 0.08;
			}
		}

		stateGame.birdY = stateGame.birdBaseY;

		// Rotation
		if (Math.abs(velocityY) > 10) {
			rotation = clamp(velocityY / 600, -0.6, 0.8);
		} else {
			rotation *= 0.9;
		}
	};

	// ─────────────────────────────────────────────
	// Body mode: bird naturally misses the gap
	// No magnet, no position pull — just fading autopilot
	// ─────────────────────────────────────────────
	const tickBodyMode = (dt: number, _ts: number) => {
		const progress = getCrashProgress();

		// Autopilot fades: 1.0 → 0.3 (bird "loses focus")
		const autopilot = Math.max(0.3, 1.0 - progress * 0.7);

		// Gravity cancel degrades with progress
		let gravCancelFade = progress * 0.58;
		if (stateGame.crashDirection === -1) {
			// Top crash: check if player recently flapped
			const sinceFlap = Date.now() - lastFlapTime;
			if (sinceFlap < 600 && velocityY < 0) {
				// Player's flap is active — sustain it by keeping more gravity cancel
				// This EXTENDS the player's jump arc, not creates a new one
				gravCancelFade = progress * 0.35;
			} else {
				// No recent flap — full gravity pulls bird down naturally
				gravCancelFade = Math.min(1, progress * 0.85);
			}
		}
		const effectiveGravCancel = BIRD_GRAV_CANCEL * (1 - gravCancelFade);
		const gravFraction = 1 - autopilot * effectiveGravCancel;
		velocityY += BIRD_GRAVITY * gravFraction * dt;

		// Weak spring toward gap target (fading) — creates natural drift
		const gapTarget = getTargetY();
		const error = gapTarget - stateGame.birdBaseY;
		const springFade = Math.max(0, 1 - progress * 1.5); // goes to 0 by 67% progress
		velocityY += error * BIRD_SPRING_K * autopilot * springFade * dt;
		velocityY *= 1 - BIRD_DAMPING_K * autopilot * 0.62 * dt;

		velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
		stateGame.birdBaseY += velocityY * dt;

		// Bounds
		const maxY = GAME_HEIGHT * 0.5 - 40;
		stateGame.birdBaseY = clamp(stateGame.birdBaseY, -maxY, maxY);

		// Anti-gap drift: push AWAY from gap center, but only DOWNWARD
		// Never push bird upward artificially — only gravity + player flaps move bird up
		if (progress > 0.3) {
			const crashPipe = stateGame.pipes[stateGame.pipesPassed];
			if (crashPipe) {
				const gapDist = stateGame.birdBaseY - crashPipe.gapY;
				const gapHalf = crashPipe.gap / 2;
				if (Math.abs(gapDist) < gapHalf + 30) {
					const pushDir = gapDist >= 0 ? 1 : -1;
					// Only push downward (pushDir=1), never upward
					if (pushDir === 1) {
						const pushStrength = 200 * Math.pow(progress, 2);
						velocityY += pushStrength * dt;
					}
				}
			}
		}

		applyCommitAssist(progress, dt);
		if (progress > 0.65) {
			const dir = stateGame.crashDirection || 1;
			const sameDir = dir === 1 ? velocityY > 0 : velocityY < 0;
			if (!sameDir) velocityY *= 0.55;
			velocityY = clamp(velocityY, -620, 620);
		}

		stateGame.birdY = stateGame.birdBaseY;

		// Collision detection
		const hit = checkCrashCollision();
		if (!crashed && hit) {
			triggerCrash(hit);
			return;
		}
		if (!crashed && forceLatePipeCollision(progress)) {
			return;
		}

		// Rotation
		if (Math.abs(velocityY) > 10) {
			rotation = clamp(velocityY / 600, -0.6, 0.8);
		} else {
			rotation *= 0.9;
		}
	};

	// ─────────────────────────────────────────────
	// Edge mode: softened magnetic pull toward gap edge
	// ─────────────────────────────────────────────
	const tickEdgeMode = (dt: number, _ts: number) => {
		const progress = getCrashProgress();

		// Target blend: gap → crash target (ease-in)
		const blend = Math.pow(progress, CRASH_EASE_POWER);
		const gapTarget = getTargetY();
		const targetY = gapTarget + ((stateGame.crashTargetY ?? gapTarget) - gapTarget) * blend;

		const error = targetY - stateGame.birdBaseY;
		// Autopilot strength
		const autopilot = 0.7 + 0.3 * progress;

		// Gravity with degrading cancel
		let effectiveGravCancel = BIRD_GRAV_CANCEL;
		const gravBlend = Math.pow(progress, CRASH_EASE_POWER);
		effectiveGravCancel = BIRD_GRAV_CANCEL - (BIRD_GRAV_CANCEL - CRASH_GRAV_CANCEL_MIN) * gravBlend;
		const gravFraction = 1 - autopilot * effectiveGravCancel;
		velocityY += BIRD_GRAVITY * gravFraction * dt;

		// Spring-damper
		velocityY += error * BIRD_SPRING_K * autopilot * dt;
		velocityY *= 1 - BIRD_DAMPING_K * autopilot * dt;

		velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
		stateGame.birdBaseY += velocityY * dt;

		// Softened magnetism (was 500, now EDGE_MAGNET_STRENGTH = 300)
		const crashError = (stateGame.crashTargetY ?? 0) - stateGame.birdBaseY;
		const magnetStrength = EDGE_MAGNET_STRENGTH * Math.pow(progress, 1.5);
		velocityY += clamp(crashError * 3, -magnetStrength, magnetStrength) * dt;

		// Dampen velocity fighting crash direction (after 60%)
		if (progress > 0.6) {
			const dampFactor = Math.max(0, 1 - (progress - 0.6) * 2.5);
			if (stateGame.crashDirection === 1 && velocityY < 0) {
				velocityY *= dampFactor;
			} else if (stateGame.crashDirection === -1 && velocityY > 0) {
				velocityY *= dampFactor;
			}
		}

		// Bounds
		const maxY = GAME_HEIGHT * 0.5 - 40;
		stateGame.birdBaseY = clamp(stateGame.birdBaseY, -maxY, maxY);

		// Direct position pull — later start (0.65) and slower rate (0.08)
		if (progress > EDGE_POSITION_PULL_START) {
			const t = (progress - EDGE_POSITION_PULL_START) / (1 - EDGE_POSITION_PULL_START);
			const pullStrength = t * t * t;
			const pullRate = pullStrength * EDGE_POSITION_PULL_RATE;
			const pullErr = (stateGame.crashTargetY ?? 0) - stateGame.birdBaseY;
			stateGame.birdBaseY += pullErr * pullRate;
			if (pullStrength > 0.3) {
				velocityY += pullErr * pullStrength * 8 * dt;
			}
		}

		stateGame.birdY = stateGame.birdBaseY;

		applyCommitAssist(progress, dt);
		if (progress > 0.62) {
			const dir = stateGame.crashDirection || 1;
			const sameDir = dir === 1 ? velocityY > 0 : velocityY < 0;
			if (!sameDir) velocityY *= 0.45;
			velocityY = clamp(velocityY, -560, 560);
		}

		// Collision detection
		const hit = checkCrashCollision();
		if (!crashed && hit) {
			triggerCrash(hit);
			return;
		}
		if (!crashed && forceLatePipeCollision(progress)) {
			return;
		}

		// Rotation
		if (Math.abs(velocityY) > 10) {
			rotation = clamp(velocityY / 600, -0.6, 0.8);
		} else {
			rotation *= 0.9;
		}
	};

	// ─────────────────────────────────────────────
	// Ground mode: bird falls to ground (player can
	// weakly flap but can't save)
	// ─────────────────────────────────────────────
	const tickGroundMode = (dt: number, _ts: number) => {
		// Almost no autopilot — bird is "exhausted"
		const autopilot = 0.15;
		const effectiveGravCancel = 0.05; // nearly no gravity compensation

		const gravFraction = 1 - autopilot * effectiveGravCancel;
		velocityY += BIRD_GRAVITY * gravFraction * dt;

		// Very weak spring — bird drifts downward
		const targetY = getTargetY();
		const error = targetY - stateGame.birdBaseY;
		velocityY += error * BIRD_SPRING_K * autopilot * 0.3 * dt;
		velocityY *= 1 - BIRD_DAMPING_K * autopilot * 0.3 * dt;

		velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
		stateGame.birdBaseY += velocityY * dt;

		// Rotation: slowly tilting nose-down
		if (rotation < POST_CRASH_MAX_ROTATION * 0.6) {
			rotation += POST_CRASH_ROTATION_SPEED * 0.3 * dt;
		}

		stateGame.birdY = stateGame.birdBaseY;

		// Pipe collision still possible while diving.
		const hit = checkCrashCollision();
		if (!crashed && hit) {
			triggerCrash(hit);
			return;
		}
		if (!crashed && forceLatePipeCollision(getCrashProgress())) {
			return;
		}

		// Ground collision
		if (stateGame.birdBaseY >= GROUND_Y) {
			triggerGroundCrash();
			return;
		}
	};

	const animateFlap = () => {
		if (crashed) return;
		const now = Date.now();
		lastFlapTime = now;
		flapHistory.push(now);
		pruneFlapHistory(now);
		const pressure = getFlapPressure(now);

		if (crashModeLocal === 'ground') {
			// Weakened flaps — bird is exhausted (×0.4)
			if (velocityY > 0) velocityY *= 0.4;
			velocityY += BIRD_FLAP_IMPULSE * 0.4;
			rotation = -0.4;
			return;
		}

		if (crashModeLocal === 'body') {
			const progress = getCrashProgress();
			const crashPipe = stateGame.pipes[stateGame.pipesPassed];

			// Near crash pipe — natural flaps, no artificial amplification
			// Progressive gap shrinking makes the gap tight enough for natural misses
			if (crashPipe && progress > 0.3) {
				const gapHalf = crashPipe.gap / 2;
				const distFromGapCenter = Math.abs(stateGame.birdBaseY - crashPipe.gapY);

				if (distFromGapCenter < gapHalf + 50) {
					if (velocityY > 0) velocityY *= 0.3;

					if (stateGame.crashDirection === 1 && progress > 0.55) {
						// Committed to bottom crash — suppress late rescue flaps
						velocityY += BIRD_FLAP_IMPULSE * 0.45;
						rotation = -0.45;
						return;
					}

					// Standard flap with mild pressure boost — no forced overshoot
					const amp = 1.0 + pressure * 0.3;
					velocityY += BIRD_FLAP_IMPULSE * amp;
					rotation = -0.7;
					return;
				}
			}

			// Normal full-strength flap (bird is far from gap — no danger)
			if (velocityY > 0) velocityY *= 0.4;
			velocityY += BIRD_FLAP_IMPULSE;
			rotation = -0.6;
			return;
		}

		// Edge mode or normal: existing flap logic
		const targetY = stateGame.crashTargetY ?? getTargetY();
		const error = targetY - stateGame.birdBaseY;

		let impulseScale = 1;
		if (crashModeLocal === 'edge') {
			const progress = getCrashProgress();
			if (progress < EDGE_FLAP_DAMPEN_START) {
				impulseScale = 0.95 + pressure * 0.25;
			} else {
				// Late phase: quickly attenuate user flaps to avoid oscillation.
				const fade = Math.max(
					0,
					1 - (progress - EDGE_FLAP_DAMPEN_START) / (1 - EDGE_FLAP_DAMPEN_START),
				);
				impulseScale = fade * (0.65 + pressure * 0.2);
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
			if (crashed) return;
			crashed = true;
			autopilotActive = false;
			stateGame.crashed = true;
			if (!postCrashActive) {
				postCrashActive = true;
				startPostCrashFall();
			}
		},
		birdReset: () => {
			crashed = false;
			postCrashActive = false;
			crashModeLocal = null;
			crashModeChosen = false;
			stateGame.birdBaseY = BIRD_BASE_Y;
			stateGame.birdTargetY = BIRD_BASE_Y;
			stateGame.birdOffsetY = 0;
			stateGame.birdY = stateGame.birdBaseY;
			stateGame.crashStartTime = 0;
			stateGame.crashDirection = 0;
			stateGame.crashMode = null;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
			flapHistory = [];
			rotation = 0;
		},
		roundStart: () => {
			crashed = false;
			postCrashActive = false;
			crashModeLocal = null;
			crashModeChosen = false;
			stateGame.crashMode = null;
			rotation = 0;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
			flapHistory = [];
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
	<Sprite
		key="bird"
		x={BIRD_X}
		y={stateGame.birdY}
		rotation={rotation}
		width={BIRD_SPRITE_W}
		height={BIRD_SPRITE_H}
		anchor={0.5}
		tint={crashed ? 0xff5a5a : 0xffffff}
	/>
</Container>
