<script lang="ts">
	import { Sprite, Container, Graphics } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';
	import { getContext } from '../game/context';
	import { stateGame, stateGameDerived, type CrashContact, type CrashPlan } from '../game/stateGame.svelte';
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
		CRASH_GROUND_VELOCITY,
		CRASH_GROUND_Y_THRESHOLD,
		GAME_HEIGHT,
		GROUND_Y,
		PIPE_GAP,
		PIPE_GAP_START,
		PIPE_GAP_SAFETY_MARGIN,
		PIPE_INTERVAL_MS,
		PIPE_INTERVAL_MS_FAST,
		PIPE_SNAP_DISTANCE,
		PIPE_WIDTH,
		POST_CRASH_BOUNCE_DAMPING,
		POST_CRASH_MAX_ROTATION,
		POST_CRASH_ROTATION_SPEED,
	} from '../game/constants';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());
	const pipeSpacing = $derived(context.stateGameDerived.pipeSpacing());

	import { onDestroy, onMount } from 'svelte';

	// Bird sprite dimensions — anim: 1000x700, armor: 1621x1144, die: 1148x796
	const BIRD_SPRITE_W = BIRD_RADIUS * 7.5;
	const BIRD_SPRITE_H = BIRD_SPRITE_W * (700 / 1000);
	const BIRD_ARMOR_H = BIRD_SPRITE_W * (1144 / 1621);
	const BIRD_DIE_H = BIRD_SPRITE_W * (796 / 1148);

	// Wing animation: ping-pong cycle [0,1,2,3,2,1] at ~10fps
	const ANIM_SEQUENCE = [0, 1, 2, 3, 2, 1];
	const ANIM_FRAME_MS = 100;
	const ANIM_KEYS = ['birdAnim0', 'birdAnim1', 'birdAnim2', 'birdAnim3'] as const;

	let animSeqIndex = 0;
	let animTimer = 0;
	let currentFrame = $state(0);
	let armored = $state(false);
	let shieldAvailable = $state(false);
	let armorTimeout: ReturnType<typeof setTimeout> | null = null;
	let shieldRecoveryTimeout: ReturnType<typeof setTimeout> | null = null;
	let shieldRecoveryActive = $state(false);
	let shieldGlowAlpha = $state(0);
	let shieldGlowRotation = $state(0);
	let armorFadeAlpha = $state(0); // >0 means armor is fading out

	const SHIELD_CRASH_DURATION_MS = 700;
	const SHIELD_RECOVERY_DURATION_MS = 1500;
	const ARMOR_FADE_FRAMES = 15; // ~250ms at 60fps

	// Glow ray constants
	const GLOW_RAY_COUNT = 12;
	const GLOW_RAY_LENGTH = BIRD_RADIUS * 5;
	const GLOW_RAY_HALF_WIDTH = 14;

	const drawGlowRays = (g: { clear: () => void; circle: (x: number, y: number, r: number) => void; fill: (opts: { color: number; alpha: number }) => void; poly: (pts: number[]) => void }) => {
		g.clear();
		// Central bright glow
		g.circle(0, 0, BIRD_RADIUS * 2);
		g.fill({ color: 0xfff8e0, alpha: 0.5 });
		g.circle(0, 0, BIRD_RADIUS * 1.2);
		g.fill({ color: 0xffffff, alpha: 0.35 });
		// Rays
		for (let i = 0; i < GLOW_RAY_COUNT; i++) {
			const angle = (i * Math.PI * 2) / GLOW_RAY_COUNT;
			const cos = Math.cos(angle);
			const sin = Math.sin(angle);
			const perpCos = Math.cos(angle + Math.PI / 2);
			const perpSin = Math.sin(angle + Math.PI / 2);
			g.poly([
				perpCos * GLOW_RAY_HALF_WIDTH, perpSin * GLOW_RAY_HALF_WIDTH,
				cos * GLOW_RAY_LENGTH, sin * GLOW_RAY_LENGTH,
				-perpCos * GLOW_RAY_HALF_WIDTH, -perpSin * GLOW_RAY_HALF_WIDTH,
			]);
			g.fill({ color: 0xffd166, alpha: 0.35 });
		}
	};

	$effect(() => {
		stateGame.shieldAvailable = shieldAvailable;
		stateGame.shieldArmored = armored;
		stateGame.shieldRecoveryActive = shieldRecoveryActive;
		stateGame.shieldGlowAlpha = shieldGlowAlpha;
	});

	/** Smooth shield recovery: bird rises in armor to gap level, armor fades, then flight resumes */
	const startShieldRecovery = () => {
		postCrashActive = false;
		shieldRecoveryActive = true;
		stateGame.shieldRecoveryActive = true;

		// Freeze world scrolling during recovery
		stateGame.worldPaused = true;
		stateGame.terminalWorldPaused = false;

		// Reset crash state so event handler can continue (restore gap, etc.)
		// Keep armored = true — bird rises in armor
		crashed = false;
		stateGame.crashed = false;
		crashModeLocal = null;
		crashModeChosen = false;
		stateGame.crashTargetY = null;
		stateGame.crashStartTime = 0;
		stateGame.crashDirection = 0;
		stateGame.crashMode = null;
		stateGame.crashPlan = null;
		stateGame.crashContact = null;
		stateGame.crashValidContact = false;
		stateGame.crashPipeIndex = -1;

		const startY = stateGame.birdBaseY;
		// Rise to the normal gap level of the crash pipe
		const normalGapY = stateGameDerived.pipeGapForIndex(stateGame.pipesPassed);
		const targetY = normalGapY;
		const startRotation = rotation;
		const startTime = performance.now();
		// Armor fade duration: ~15 frames at 60fps
		const armorFadeDuration = ARMOR_FADE_FRAMES * (1000 / 60); // ~250ms
		const armorFadeStart = SHIELD_RECOVERY_DURATION_MS * 0.65;

		context.eventEmitter.broadcast({ type: 'shieldBreak' });

		const recoveryTick = (now: number) => {
			if (!shieldRecoveryActive) return;

			const elapsed = now - startTime;
			const t = Math.min(elapsed / SHIELD_RECOVERY_DURATION_MS, 1);

			// Glow: fade in 0→0.10, full 0.10→0.60, fade out 0.60→0.90
			if (t < 0.10) {
				shieldGlowAlpha = t / 0.10;
			} else if (t < 0.60) {
				shieldGlowAlpha = 1;
			} else if (t < 0.90) {
				shieldGlowAlpha = Math.max(0, 1 - (t - 0.60) / 0.30);
			} else {
				shieldGlowAlpha = 0;
			}

			// Rays rotate
			shieldGlowRotation += 0.025;

			// Rise: ease-out cubic from t=0.06 to t=0.60
			const riseStart = 0.06;
			const riseEnd = 0.60;
			if (t < riseStart) {
				// Brief hover at crash position
			} else if (t <= riseEnd) {
				const riseT = (t - riseStart) / (riseEnd - riseStart);
				const eased = 1 - Math.pow(1 - riseT, 3);
				stateGame.birdBaseY = startY + (targetY - startY) * eased;
				stateGame.birdY = stateGame.birdBaseY;
			} else {
				stateGame.birdBaseY = targetY;
				stateGame.birdY = targetY;
			}

			// Armor fade: starts at 65% of recovery, lasts ~15 frames
			if (elapsed >= armorFadeStart) {
				const fadeElapsed = elapsed - armorFadeStart;
				const fadeT = Math.min(fadeElapsed / armorFadeDuration, 1);
				armorFadeAlpha = 1 - fadeT;
				if (fadeT >= 1) {
					armored = false;
					armorFadeAlpha = 0;
				}
			}

			// Rotation: smoothly from crash angle to slight nose-up
			rotation = startRotation + ((-0.35) - startRotation) * (1 - Math.pow(1 - t, 2));

			// Wing animation during recovery (underneath armor)
			animTimer += 16;
			if (animTimer >= ANIM_FRAME_MS) {
				animTimer %= ANIM_FRAME_MS;
				animSeqIndex = (animSeqIndex + 1) % ANIM_SEQUENCE.length;
				currentFrame = ANIM_SEQUENCE[animSeqIndex];
			}

			if (t < 1) {
				rafId = requestAnimationFrame(recoveryTick);
			} else {
				// Recovery complete — unfreeze world
				shieldRecoveryActive = false;
				shieldGlowAlpha = 0;
				armorFadeAlpha = 0;
				armored = false;
				stateGame.shieldRecoveryActive = false;
				stateGame.worldPaused = false;
				stateGame.terminalWorldPaused = false;
				rotation = -0.3;
				velocityY = 0;
				startAutopilot();
			}
		};

		rafId = requestAnimationFrame(recoveryTick);
	};

	/** Shield crash-and-recover: bird visually crashes, falls, then shield breaks and bird flies back up */
	const shieldCrashAndRecover = () => {
		shieldAvailable = false;
		armored = true;
		shieldRecoveryActive = true;
		stateGame.shieldRecoveryActive = true;
		if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }

		// Phase 1: visual crash (bird falls, rotates — same as normal crash)
		crashed = true;
		postCrashActive = true;
		autopilotActive = false;
		stateGame.crashed = true;
		context.eventEmitter.broadcast({ type: 'birdCrash' });
		context.eventEmitter.broadcast({ type: 'collisionFx' });
		startPostCrashFall();

		// Phase 2: after brief fall, begin dramatic recovery
		if (shieldRecoveryTimeout) clearTimeout(shieldRecoveryTimeout);
		shieldRecoveryTimeout = setTimeout(() => {
			shieldRecoveryTimeout = null;
			startShieldRecovery();
		}, SHIELD_CRASH_DURATION_MS);
	};

	let rotation = $state(0);
	let crashed = $state(false);
	let postCrashActive = $state(false);
	let autopilotActive = false;
	let velocityY = 0;
	let lastTs = 0;
	let lastFlapTime = 0;
	let lastAutoFlapTime = 0;
	let rafId = 0;
	let idleRafId = 0;
	let idleLastTs = 0;
	let crashModeLocal: CrashPlan | null = null;
	let crashModeChosen = false;
	let flapHistory: number[] = [];

	const FLAP_PRESSURE_WINDOW_MS = 950;
	const FLAP_PRESSURE_MAX_WEIGHT = 5;
	const CRASH_EDGE_CONTACT_PAD = BIRD_RADIUS + 24;
	const CRASH_TARGET_BODY_MARGIN = BIRD_RADIUS + 56;
	const IDLE_BOB_AMPLITUDE = 18;
	const IDLE_BOB_PERIOD_MS = 1850;

	const clamp = (value: number, min: number, max: number) =>
		Math.min(max, Math.max(min, value));

	const smoothstep = (from: number, to: number, value: number) => {
		const t = clamp((value - from) / (to - from), 0, 1);
		return t * t * (3 - 2 * t);
	};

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

	const pipeXForIndex = (index: number) => stateGame.activePipeX + index * pipeSpacing;
	const clampIndex = (value: number) =>
		clamp(value, 0, Math.max(0, stateGame.pipes.length - 1));

	const getPipeSpeedPxPerSec = () => {
		const interval =
			stateGame.speedProfile === 'fast' ? PIPE_INTERVAL_MS_FAST : PIPE_INTERVAL_MS;
		const scaled =
			(pipeSpacing * stateGame.speedMultiplier * stateBetDerived.timeScale()) /
			Math.max(1, interval);
		return scaled * 1000;
	};

	type CrashPipeGeometry = {
		index: number;
		gapY: number;
		gapTop: number;
		gapBottom: number;
		left: number;
		right: number;
	};

	const getCrashPipeIndex = () =>
		stateGame.crashPipeIndex >= 0 ? stateGame.crashPipeIndex : stateGame.pipesPassed;

	const getCrashPipeGeometry = (): CrashPipeGeometry | null => {
		const crashPipeIndex = getCrashPipeIndex();
		const crashPipe = stateGame.pipes[crashPipeIndex];
		if (!crashPipe) return null;
		const pipeX = pipeXForIndex(crashPipeIndex);
		const halfGap = crashPipe.gap / 2;
		return {
			index: crashPipeIndex,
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

	const setCrashDirection = (direction: -1 | 1, pressure = 0) => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return;
		stateGame.crashDirection = direction;
		const baseMargin = CRASH_TARGET_BODY_MARGIN;
		const pressureBoost = pressure * 72;
		const bottomDriftBoost = (1 - pressure) * 36;
		const birdY = stateGame.birdBaseY;

		if (direction === -1) {
			const edgeY = geometry.gapTop - baseMargin - pressureBoost;
			stateGame.crashTargetY = Math.min(edgeY, birdY - baseMargin);
		} else {
			const edgeY = geometry.gapBottom + baseMargin + pressureBoost * 0.35 + bottomDriftBoost;
			stateGame.crashTargetY = Math.max(edgeY, birdY + baseMargin);
		}
	};

	const choosePipeSidePlan = (geometry: CrashPipeGeometry, pressure: number): CrashPlan => {
		const birdY = stateGame.birdBaseY;
		const upwardIntent = clamp(-velocityY / 700, 0, 1);
		const downwardIntent = clamp(velocityY / 700, 0, 1);
		const topTargetY = geometry.gapTop - CRASH_TARGET_BODY_MARGIN - pressure * 64;
		const bottomTargetY = geometry.gapBottom + CRASH_TARGET_BODY_MARGIN + (1 - pressure) * 42;
		const topDistance = Math.abs(birdY - topTargetY);
		const bottomDistance = Math.abs(birdY - bottomTargetY);
		const topBias =
			pressure * 340 +
			upwardIntent * 220 +
			(birdY <= geometry.gapY ? 75 : 0);
		const bottomBias =
			(1 - pressure) * 170 +
			downwardIntent * 180 +
			(birdY >= geometry.gapY ? 75 : 0);

		return topDistance - topBias <= bottomDistance - bottomBias ? 'topEdge' : 'bottomEdge';
	};

	const chooseTerminalCrashPlan = (allowGround: boolean): CrashPlan => {
		const geometry = getCrashPipeGeometry();
		if (!geometry) return 'ground';

		const pressure = getFlapPressure();
		const tEstimate = estimateTimeToPipeSec();
		const timeToGround = estimateTimeToGroundSec(0.95);
		const nearGround = stateGame.birdBaseY > Math.max(CRASH_GROUND_Y_THRESHOLD, geometry.gapBottom + 60);
		const groundCandidate =
			allowGround &&
			pressure < 0.2 &&
			velocityY > CRASH_GROUND_VELOCITY * 0.55 &&
			timeToGround !== null &&
			(timeToGround < tEstimate * 1.05 || nearGround);

		if (groundCandidate) return 'ground';
		return choosePipeSidePlan(geometry, pressure);
	};

	const retargetTerminalPipePlan = (progress: number) => {
		if (progress > 0.6) return;
		const nextPlan = chooseTerminalCrashPlan(false);
		if (nextPlan === 'ground' || nextPlan === crashModeLocal) return;
		setCrashPlan(nextPlan);
		crashModeLocal = nextPlan;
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
		const raw = Math.floor((BIRD_X - stateGame.activePipeX) / pipeSpacing);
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
		const crashPipeX = pipeXForIndex(getCrashPipeIndex());
		const currentDistance = crashPipeX - PIPE_WIDTH / 2 - BIRD_X;
		const progress = 1 - clamp(currentDistance / pipeSpacing, 0, 1);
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

		if (stateGame.birdBaseY <= geometry.gapTop - CRASH_EDGE_CONTACT_PAD) return 'top';
		if (stateGame.birdBaseY >= geometry.gapBottom + CRASH_EDGE_CONTACT_PAD) return 'bottom';
		return null;
	};

	const isBirdCenterInsideGap = (geometry: CrashPipeGeometry) =>
		stateGame.birdBaseY > geometry.gapTop - CRASH_EDGE_CONTACT_PAD &&
		stateGame.birdBaseY < geometry.gapBottom + CRASH_EDGE_CONTACT_PAD;

	const buildPipeContact = (
		hit: CrashHit,
		geometry: CrashPipeGeometry,
	): CrashContact => ({
		type: 'pipe',
		side: hit,
		pipeIndex: geometry.index,
		birdY: stateGame.birdBaseY,
		gapTop: geometry.gapTop,
		gapBottom: geometry.gapBottom,
		pipeLeft: geometry.left,
		pipeRight: geometry.right,
		overlapX: true,
		valid: true,
	});

	const recordPipeContact = (hit: CrashHit, geometry: CrashPipeGeometry) => {
		stateGame.crashContact = buildPipeContact(hit, geometry);
		stateGame.crashValidContact = true;
		stateGame.crashPipeIndex = geometry.index;
	};

	const recordGroundContact = () => {
		stateGame.crashContact = {
			type: 'ground',
			birdY: GROUND_Y,
			groundY: GROUND_Y,
			valid: true,
		};
		stateGame.crashValidContact = true;
		stateGame.crashPipeIndex = getCrashPipeIndex();
	};

	const setCrashPlan = (plan: CrashPlan) => {
		crashModeLocal = plan;
		stateGame.crashPlan = plan;
		stateGame.crashMode = plan;

		const geometry = getCrashPipeGeometry();
		if (plan === 'ground' || !geometry) {
			stateGame.crashDirection = 1;
			stateGame.crashTargetY = GROUND_Y;
			if (stateGame.crashStartTime === 0) stateGame.crashStartTime = Date.now();
			return;
		}

		let direction: -1 | 1;
		if (plan === 'topEdge') {
			direction = -1;
		} else if (plan === 'bottomEdge') {
			direction = 1;
		} else {
			const birdY = stateGame.birdBaseY;
			if (birdY < geometry.gapTop) direction = -1;
			else if (birdY > geometry.gapBottom) direction = 1;
			else if (velocityY < -200) direction = -1;
			else direction = 1;
		}

		setCrashDirection(direction, getFlapPressure());
		if (stateGame.crashStartTime === 0) stateGame.crashStartTime = Date.now();
	};

	const steerLateGapPassToGround = (progress: number) => {
		if (shieldAvailable || armored || stateGame.shieldUsedPipeIndex !== null) return false;

		const geometry = getCrashPipeGeometry();
		if (!geometry) return false;

		const birdLeft = BIRD_X - BIRD_RADIUS;
		const birdRight = BIRD_X + BIRD_RADIUS;
		const overlapX = birdRight >= geometry.left && birdLeft <= geometry.right;
		const passedPipe = geometry.right < birdLeft - 8;

		if ((overlapX || passedPipe) && isBirdCenterInsideGap(geometry) && progress > 0.82) {
			stateGame.terminalWorldPaused = true;
			setCrashPlan('ground');
			return true;
		}
		return false;
	};

	const chooseCrashMode = (): CrashPlan => {
		const plan = chooseTerminalCrashPlan(true);
		setCrashPlan(plan);
		return plan;
	};

	const triggerCrash = (hit: CrashHit) => {
		// Cancel pending shield timeouts — prevent armor activating on dead bird
		if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }

		const geometry = getCrashPipeGeometry();
		if (!geometry) {
			setCrashPlan('ground');
			return;
		}

		if (hit === 'top') {
			stateGame.birdBaseY = Math.min(
				stateGame.birdBaseY,
				geometry.gapTop - CRASH_EDGE_CONTACT_PAD,
			);
		} else {
			stateGame.birdBaseY = Math.max(
				stateGame.birdBaseY,
				geometry.gapBottom + CRASH_EDGE_CONTACT_PAD,
			);
		}
		stateGame.birdY = stateGame.birdBaseY;
		recordPipeContact(hit, geometry);

		// Shield absorbs — crash visually, then recover
		if ((shieldAvailable || armored) && !crashed) {
			shieldCrashAndRecover();
			return;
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
		// Snap to ground
		stateGame.birdBaseY = GROUND_Y;
		stateGame.birdY = GROUND_Y;
		recordGroundContact();

		// Cancel pending shield timeouts — prevent armor activating on dead bird
		if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }

		// Shield absorbs — crash visually, then recover
		if ((shieldAvailable || armored) && !crashed) {
			shieldCrashAndRecover();
			return;
		}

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
		shieldRecoveryActive = false;
		if (rafId) cancelAnimationFrame(rafId);
		if (idleRafId) cancelAnimationFrame(idleRafId);
		if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }
		if (shieldRecoveryTimeout) { clearTimeout(shieldRecoveryTimeout); shieldRecoveryTimeout = null; }
	});

	const tickIdle = (ts: number) => {
		const canIdle =
			!stateGame.isRoundActive &&
			!stateGame.crashed &&
			!crashed &&
			!postCrashActive &&
			!shieldRecoveryActive &&
			stateGame.bonus.phase === 'hidden';

		if (!canIdle) {
			idleLastTs = 0;
			idleRafId = requestAnimationFrame(tickIdle);
			return;
		}

		if (!idleLastTs) idleLastTs = ts;
		const deltaMs = ts - idleLastTs;
		idleLastTs = ts;

		animTimer += deltaMs;
		if (animTimer >= ANIM_FRAME_MS) {
			animTimer %= ANIM_FRAME_MS;
			animSeqIndex = (animSeqIndex + 1) % ANIM_SEQUENCE.length;
			currentFrame = ANIM_SEQUENCE[animSeqIndex];
		}

		const phase = (ts % IDLE_BOB_PERIOD_MS) / IDLE_BOB_PERIOD_MS;
		const bob = Math.sin(phase * Math.PI * 2) * IDLE_BOB_AMPLITUDE;
		stateGame.birdBaseY = BIRD_BASE_Y;
		stateGame.birdTargetY = BIRD_BASE_Y;
		stateGame.birdOffsetY = bob;
		stateGame.birdY = BIRD_BASE_Y + bob;
		rotation = Math.sin(phase * Math.PI * 2 + Math.PI / 8) * 0.08;

		idleRafId = requestAnimationFrame(tickIdle);
	};

	if (typeof window !== 'undefined') {
		idleRafId = requestAnimationFrame(tickIdle);
	}

	const startAutopilot = () => {
		autopilotActive = true;
		lastTs = 0;
		crashModeLocal = null;
		crashModeChosen = false;
		if (rafId) cancelAnimationFrame(rafId);
		const tick = (ts: number) => {
			if (!autopilotActive) return;
			// Pause physics during bonus overlay
			if (stateGame.bonus.phase !== 'hidden' || stateGame.worldPaused) {
				lastTs = 0;
				rafId = requestAnimationFrame(tick);
				return;
			}
			if (!lastTs) lastTs = ts;
			const deltaMs = ts - lastTs;
			lastTs = ts;
			const dt = Math.min(deltaMs / 1000, 0.05);

			// --- Wing animation frame cycling ---
			animTimer += deltaMs;
			if (animTimer >= ANIM_FRAME_MS) {
				animTimer %= ANIM_FRAME_MS;
				animSeqIndex = (animSeqIndex + 1) % ANIM_SEQUENCE.length;
				currentFrame = ANIM_SEQUENCE[animSeqIndex];
			}

			// --- Phase B: Choose crash mode on first frame with crashTargetY ---
			if (stateGame.crashTargetY !== null && !crashModeChosen) {
				if (stateGame.crashPlan) {
					setCrashPlan(stateGame.crashPlan);
					crashModeLocal = stateGame.crashPlan;
				} else {
					crashModeLocal = chooseCrashMode();
				}
				crashModeChosen = true;
			}
			if (stateGame.crashPlan && stateGame.crashPlan !== crashModeLocal) {
				setCrashPlan(stateGame.crashPlan);
				crashModeChosen = true;
			}

			// --- Phase C: Pre-crash physics (varies by mode) ---
			if (
				crashModeLocal === 'pipe' ||
				crashModeLocal === 'topEdge' ||
				crashModeLocal === 'bottomEdge'
			) {
				tickPipeCrashMode(dt);
			} else if (crashModeLocal === 'ground') {
				tickGroundMode(dt);
			} else {
				tickNormal(dt, ts);
			}

			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);
	};

	onMount(() => {
		if (stateGame.isRoundActive && !stateGame.crashed && !autopilotActive) {
			startAutopilot();
		}
	});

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

		// Bounds (asymmetric: ceiling vs ground)
		const ceilY = -(GAME_HEIGHT * 0.5 - 40);
		stateGame.birdBaseY = clamp(stateGame.birdBaseY, ceilY, GROUND_Y);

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
	// Terminal pipe plan: keep visible player input, then bias to the nearest
	// valid non-gap target so the final contact is pipe body or ground.
	// ─────────────────────────────────────────────
	const tickPipeCrashMode = (dt: number) => {
		const progress = getCrashProgress();
		const geometry = getCrashPipeGeometry();
		if (!geometry) {
			setCrashPlan('ground');
			tickGroundMode(dt);
			return;
		}
		retargetTerminalPipePlan(progress);

		const autopilot = Math.max(0.2, 0.55 - progress * 0.35);
		const gravCancelFade = progress * 0.6;
		const effectiveGravCancel = BIRD_GRAV_CANCEL * (1 - gravCancelFade);
		const gravFraction = 1 - autopilot * effectiveGravCancel;
		velocityY += BIRD_GRAVITY * gravFraction * dt;

		const gapTarget = getTargetY();
		const direction = stateGame.crashDirection || (stateGame.birdBaseY <= geometry.gapY ? -1 : 1);
		const bodyTarget = stateGame.crashTargetY ?? (
			direction === -1
				? geometry.gapTop - CRASH_TARGET_BODY_MARGIN
				: geometry.gapBottom + CRASH_TARGET_BODY_MARGIN
		);
		const terminalBlend = smoothstep(0.2, 0.66, progress);
		const commitBlend = smoothstep(0.52, 0.78, progress);
		const targetBlend = Math.max(terminalBlend, commitBlend);
		const targetY = gapTarget + (bodyTarget - gapTarget) * targetBlend;
		const gapError = gapTarget - stateGame.birdBaseY;
		const bodyError = targetY - stateGame.birdBaseY;
		const gapSpring = Math.max(0, 1 - targetBlend);
		const bodySpring = 0.28 + terminalBlend * 1.75 + commitBlend * 1.1;
		velocityY += gapError * BIRD_SPRING_K * autopilot * gapSpring * dt;
		velocityY += bodyError * BIRD_SPRING_K * bodySpring * dt;
		velocityY *= 1 - BIRD_DAMPING_K * (autopilot * 0.38 + terminalBlend * 0.34 + commitBlend * 0.22) * dt;

		velocityY = clamp(velocityY, -BIRD_MAX_VELOCITY, BIRD_MAX_VELOCITY);
		stateGame.birdBaseY += velocityY * dt;
		if (commitBlend > 0 && isBirdCenterInsideGap(geometry)) {
			const forcedTarget = direction === -1
				? geometry.gapTop - CRASH_EDGE_CONTACT_PAD
				: geometry.gapBottom + CRASH_EDGE_CONTACT_PAD;
			const forcedError = forcedTarget - stateGame.birdBaseY;
			const correction = clamp(commitBlend * commitBlend * 0.12, 0, 0.16);
			stateGame.birdBaseY += forcedError * correction;
			velocityY += forcedError * BIRD_SPRING_K * 0.32 * commitBlend * dt;
		}

		// Bounds (asymmetric: ceiling vs ground)
		const ceilY = -(GAME_HEIGHT * 0.5 - 40);
		stateGame.birdBaseY = clamp(stateGame.birdBaseY, ceilY, GROUND_Y);

		stateGame.birdY = stateGame.birdBaseY;

		if (!crashed && stateGame.birdBaseY >= GROUND_Y) {
			triggerGroundCrash();
			return;
		}

		const hit = checkCrashCollision();
		if (!crashed && hit) {
			triggerCrash(hit);
			return;
		}
		if (!crashed && steerLateGapPassToGround(progress)) {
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
	const tickGroundMode = (dt: number) => {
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
		if (!crashed && steerLateGapPassToGround(getCrashProgress())) {
			return;
		}

		// Ground collision
		if (stateGame.birdBaseY >= GROUND_Y) {
			triggerGroundCrash();
			return;
		}
	};

	const animateFlap = () => {
		if (!stateGame.isRoundActive) return;
		if (crashed) return;
		if (stateGame.bonus.phase !== 'hidden' || stateGame.worldPaused || shieldRecoveryActive) return;
		const now = Date.now();
		lastFlapTime = now;
		flapHistory.push(now);
		pruneFlapHistory(now);

		if (crashModeLocal === 'ground') {
			const terminalFreeze = stateGame.terminalWorldPaused;
			const impulseScale = terminalFreeze ? 0.08 : 0.22;
			if (velocityY > 0 && !terminalFreeze) velocityY *= 0.55;
			velocityY += BIRD_FLAP_IMPULSE * impulseScale;
			rotation = -0.4;
			return;
		}

		if (
			crashModeLocal === 'pipe' ||
			crashModeLocal === 'topEdge' ||
			crashModeLocal === 'bottomEdge'
		) {
			const progress = getCrashProgress();
			const terminalBlend = smoothstep(0.25, 0.72, progress);
			const direction = stateGame.crashDirection;
			const impulseScale = direction === 1
				? Math.max(0.06, 0.36 - terminalBlend * 0.28)
				: direction === -1
					? 0.78 + terminalBlend * 0.42
					: 0.45;
			if (velocityY > 0) {
				const downwardDamping = direction === 1
					? 0.65 + terminalBlend * 0.28
					: 0.25;
				velocityY *= downwardDamping;
			} else if (direction === 1) {
				velocityY *= 1 - terminalBlend * 0.45;
			}
			velocityY += BIRD_FLAP_IMPULSE * impulseScale;
			rotation = -0.6;
			return;
		}

		// Normal flap logic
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
			if (crashed) return;
			const hit = checkCrashCollision();
			if (hit) {
				triggerCrash(hit);
				return;
			}
			if (stateGame.birdBaseY >= GROUND_Y) {
				triggerGroundCrash();
				return;
			}
			setCrashPlan('ground');
			crashModeChosen = true;
			// Cancel pending shield timeouts — prevent armor activating on dead bird
			if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }
		},
		fruitCollected: (event) => {
			if (event.fruit === 'shield') {
				// Don't schedule armor if bird is already crashed
				if (crashed || stateGame.crashed) return;
				shieldAvailable = true;
				// Delay armor activation to match fruit fall animation (650ms)
				if (armorTimeout) clearTimeout(armorTimeout);
				armorTimeout = setTimeout(() => {
					// Double-check crash state when timeout fires
					if (!crashed && !stateGame.crashed && shieldAvailable) armored = true;
				}, 650 / Math.max(0.01, stateBetDerived.timeScale()));
			}
		},
		birdReset: () => {
			const resetY = stateGame.isRoundActive && !stateGame.crashed
				? stateGame.birdY
				: BIRD_BASE_Y;
			crashed = false;
			postCrashActive = false;
			shieldRecoveryActive = false;
			shieldGlowAlpha = 0;
			shieldGlowRotation = 0;
			armorFadeAlpha = 0;
			stateGame.worldPaused = false;
			stateGame.terminalWorldPaused = false;
			crashModeLocal = null;
			crashModeChosen = false;
			shieldAvailable = false;
			armored = false;
			if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }
			if (shieldRecoveryTimeout) { clearTimeout(shieldRecoveryTimeout); shieldRecoveryTimeout = null; }
			animSeqIndex = 0;
			animTimer = 0;
			currentFrame = 0;
			stateGame.birdBaseY = resetY;
			stateGame.birdTargetY = BIRD_BASE_Y;
			stateGame.birdOffsetY = 0;
			stateGame.birdY = stateGame.birdBaseY;
			stateGame.crashStartTime = 0;
			stateGame.crashDirection = 0;
			stateGame.crashMode = null;
			stateGame.crashPlan = null;
			stateGame.crashContact = null;
			stateGame.crashValidContact = false;
			stateGame.crashPipeIndex = -1;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
			flapHistory = [];
			rotation = 0;
		},
		roundStart: () => {
			crashed = false;
			postCrashActive = false;
			shieldRecoveryActive = false;
			shieldGlowAlpha = 0;
			shieldGlowRotation = 0;
			armorFadeAlpha = 0;
			stateGame.worldPaused = false;
			stateGame.terminalWorldPaused = false;
			crashModeLocal = null;
			crashModeChosen = false;
			shieldAvailable = false;
			armored = false;
			if (armorTimeout) { clearTimeout(armorTimeout); armorTimeout = null; }
			if (shieldRecoveryTimeout) { clearTimeout(shieldRecoveryTimeout); shieldRecoveryTimeout = null; }
			animSeqIndex = 0;
			animTimer = 0;
			currentFrame = 0;
			stateGame.crashMode = null;
			stateGame.crashPlan = null;
			stateGame.crashContact = null;
			stateGame.crashValidContact = false;
			stateGame.crashPipeIndex = -1;
			rotation = 0;
			velocityY = 0;
			lastFlapTime = 0;
			lastAutoFlapTime = 0;
			flapHistory = [];
			startAutopilot();
		},
		roundEnd: () => {
			autopilotActive = false;
			stateGame.terminalWorldPaused = false;
		},
	});
</script>

<Container
	x={boardLayout.x}
	y={boardLayout.y}
	scale={boardLayout.scale}
>
	<!-- Shield recovery glow rays (behind bird, zIndex ensures it stays behind) -->
	{#if shieldGlowAlpha > 0}
		<Container x={BIRD_X} y={stateGame.birdY} rotation={shieldGlowRotation} alpha={shieldGlowAlpha} zIndex={0}>
			<Graphics draw={drawGlowRays} />
		</Container>
	{/if}

	<!-- Bird sprite(s) -->
	{#if armorFadeAlpha > 0}
		<!-- Armor fade-out: normal bird underneath, fading armor on top -->
		<Sprite
			key={ANIM_KEYS[currentFrame]}
			x={BIRD_X}
			y={stateGame.birdY}
			rotation={rotation}
			width={BIRD_SPRITE_W}
			height={BIRD_SPRITE_H}
			anchor={0.5}
			zIndex={1}
		/>
		<Sprite
			key="birdArmor"
			x={BIRD_X}
			y={stateGame.birdY}
			rotation={rotation}
			width={BIRD_SPRITE_W}
			height={BIRD_ARMOR_H}
			anchor={0.5}
			alpha={armorFadeAlpha}
			zIndex={2}
		/>
	{:else}
		<Sprite
			key={armored ? 'birdArmor' : crashed ? 'birdDie' : ANIM_KEYS[currentFrame]}
			x={BIRD_X}
			y={stateGame.birdY}
			rotation={rotation}
			width={BIRD_SPRITE_W}
			height={armored ? BIRD_ARMOR_H : crashed ? BIRD_DIE_H : BIRD_SPRITE_H}
			anchor={0.5}
			zIndex={1}
		/>
	{/if}
</Container>
