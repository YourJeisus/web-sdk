<script lang="ts">
	import { Container, Text, Graphics, REM } from 'pixi-svelte';
	import { FadeContainer, LoadingProgress } from 'components-pixi';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';

	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const context = getContext();

	let showPressToContinue = $state(false);
	let hasClicked = $state(false);

	// Watch for loading complete
	$effect(() => {
		if (context.stateApp.loaded && !showPressToContinue) {
			showPressToContinue = true;
		}
	});

	function handleClick() {
		if (!hasClicked && context.stateApp.loaded) {
			hasClicked = true;
			// Small delay for visual feedback
			setTimeout(() => props.onloaded(), 300);
		}
	}
</script>

<FadeContainer show={!hasClicked}>
	<MainContainer>
		<Container
			x={context.stateLayoutDerived.mainLayout().width * 0.5}
			y={context.stateLayoutDerived.mainLayout().height * 0.5}
			eventMode="static"
			cursor="pointer"
			onclick={handleClick}
		>
			<!-- Background gradient -->
			<Graphics
				x={0}
				y={0}
				anchor={{ x: 0.5, y: 0.5 }}
				draw={(g) => {
					g.clear();
					g.rect(
						-context.stateLayoutDerived.mainLayout().width / 2,
						-context.stateLayoutDerived.mainLayout().height / 2,
						context.stateLayoutDerived.mainLayout().width,
						context.stateLayoutDerived.mainLayout().height
					);
					g.fill({ color: 0x1a3a5c });
				}}
			/>

			<!-- Game Title -->
			<Text
				y={-100}
				anchor={{ x: 0.5, y: 0.5 }}
				text="RIPPLE"
				style={{
					fontFamily: 'proxima-nova',
					fontSize: REM * 6,
					fontWeight: '900',
					fill: 0x00bfff,
					dropShadow: {
						color: 0x003366,
						blur: 10,
						distance: 5,
					},
				}}
			/>

			<!-- Subtitle -->
			<Text
				y={0}
				anchor={{ x: 0.5, y: 0.5 }}
				text="Wave Physics Casino Game"
				style={{
					fontFamily: 'proxima-nova',
					fontSize: REM * 2,
					fontWeight: '400',
					fill: 0x87ceeb,
				}}
			/>

			<!-- Loading Progress -->
			{#if !context.stateApp.loaded}
				<Container y={100}>
					<!-- Progress bar background -->
					<Graphics
						draw={(g) => {
							g.clear();
							g.roundRect(-150, -10, 300, 20, 10);
							g.fill({ color: 0x0a1929 });
							g.stroke({ color: 0x00bfff, width: 2 });
						}}
					/>
					<!-- Progress bar fill -->
					<Graphics
						draw={(g) => {
							g.clear();
							const progress = context.stateApp.progress || 0;
							const width = Math.max(0, (progress / 100) * 296);
							g.roundRect(-148, -8, width, 16, 8);
							g.fill({ color: 0x00bfff });
						}}
					/>
					<Text
						y={30}
						anchor={{ x: 0.5, y: 0.5 }}
						text={`Loading... ${Math.round(context.stateApp.progress || 0)}%`}
						style={{
							fontFamily: 'proxima-nova',
							fontSize: REM * 1.2,
							fill: 0xffffff,
						}}
					/>
				</Container>
			{/if}

			<!-- Press to Continue -->
			{#if showPressToContinue}
				<Text
					y={100}
					anchor={{ x: 0.5, y: 0.5 }}
					text="Click anywhere to continue"
					style={{
						fontFamily: 'proxima-nova',
						fontSize: REM * 1.5,
						fontWeight: '600',
						fill: 0xffffff,
					}}
					alpha={Math.sin(Date.now() / 500) * 0.3 + 0.7}
				/>
			{/if}
		</Container>
	</MainContainer>
</FadeContainer>
