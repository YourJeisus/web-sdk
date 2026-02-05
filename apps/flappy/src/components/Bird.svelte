<script lang="ts">
	import { Graphics, Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { BIRD_BASE_Y, BIRD_FLAP_DURATION, BIRD_FLAP_OFFSET, BIRD_X } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	let rotation = $state(0);
	let crashed = $state(false);
	let flapActive = $state(false);
	let autopilotActive = false;

	const updateBirdY = () => {
		stateGame.birdY = stateGame.birdBaseY + stateGame.birdOffsetY;
	};

	const startAutopilot = () => {
		autopilotActive = true;
		const tick = () => {
			if (!autopilotActive) return;
			const delta = stateGame.birdTargetY - stateGame.birdBaseY;
			stateGame.birdBaseY += delta * 0.08;
			updateBirdY();
			requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	};

	const animateFlap = () => {
		if (flapActive || crashed) return;
		flapActive = true;
		const start = Date.now();
		const startOffset = stateGame.birdOffsetY;

		const tick = () => {
			const elapsed = Date.now() - start;
			const progress = Math.min(elapsed / BIRD_FLAP_DURATION, 1);
			const ease = Math.sin(progress * Math.PI);
			stateGame.birdOffsetY = startOffset + BIRD_FLAP_OFFSET * ease;
			updateBirdY();
			rotation = -0.3 + 0.6 * progress;
			if (progress < 1) {
				requestAnimationFrame(tick);
			} else {
				flapActive = false;
			}
		};

		requestAnimationFrame(tick);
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
			updateBirdY();
			rotation = 0;
		},
		roundStart: () => {
			crashed = false;
			rotation = 0;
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
			g.circle(0, 0, 26);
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
