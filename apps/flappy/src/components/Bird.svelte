<script lang="ts">
	import { Graphics, Container } from 'pixi-svelte';
	import { getContext } from '../game/context';
	import { BIRD_BASE_Y, BIRD_FLAP_DURATION, BIRD_FLAP_OFFSET, BIRD_X, GAME_WIDTH, GAME_HEIGHT } from '../game/constants';
	import { stateGame } from '../game/stateGame.svelte';

	const context = getContext();
	const boardLayout = $derived(context.stateGameDerived.boardLayout());

	let rotation = $state(0);
	let crashed = $state(false);
	let flapActive = $state(false);

	const animateFlap = () => {
		if (flapActive || crashed) return;
		flapActive = true;
		const start = Date.now();
		const startY = stateGame.birdY;

		const tick = () => {
			const elapsed = Date.now() - start;
			const progress = Math.min(elapsed / BIRD_FLAP_DURATION, 1);
			const ease = Math.sin(progress * Math.PI);
			stateGame.birdY = startY + BIRD_FLAP_OFFSET * ease;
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
		},
		birdReset: () => {
			crashed = false;
			stateGame.birdY = BIRD_BASE_Y;
			rotation = 0;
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
