<script lang="ts">
	import { Container, Text, Graphics } from 'pixi-svelte';
	import { FadeContainer, LoadingProgress } from 'components-pixi';
	import { MainContainer } from 'components-layout';

	import { getContext } from '../game/context';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		onloaded: () => void;
	};

	const props: Props = $props();
	const context = getContext();
	const layout = $derived(context.stateLayoutDerived.mainLayout());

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
			x={layout.width * 0.5}
			y={layout.height * 0.5}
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
						-layout.width / 2,
						-layout.height / 2,
						layout.width,
						layout.height
					);
					g.fill({ color: 0x66d3ff });
					g.rect(-layout.width / 2, layout.height / 2 - Math.max(82, layout.height * 0.16), layout.width, Math.max(82, layout.height * 0.16));
					g.fill({ color: 0xd18b2d });
					g.rect(-layout.width / 2, layout.height / 2 - Math.max(112, layout.height * 0.2), layout.width, 34);
					g.fill({ color: 0x75c82f });
				}}
			/>

			<!-- Game Title -->
			<Text
				y={-100}
				anchor={{ x: 0.5, y: 0.5 }}
				text={i18nDerived.flappy()}
				style={{
					fontFamily: 'Bungee',
					fontSize: 76,
					fontWeight: '400',
					fill: 0xffd166,
					stroke: { color: 0x6b1208, width: 7 },
					dropShadow: { color: 0x6b3d05, blur: 0, distance: 5 },
				}}
			/>

			<!-- Subtitle -->
			<Text
				y={0}
				anchor={{ x: 0.5, y: 0.5 }}
				text={i18nDerived.flappyMultiplier()}
				style={{
					fontFamily: 'proxima-nova',
					fontSize: 22,
					fontWeight: '700',
					fill: 0xfff8e8,
					stroke: { color: 0x6b1208, width: 3 },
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
							g.fill({ color: 0x2a1a05, alpha: 0.72 });
							g.stroke({ color: 0x6b3d05, width: 3 });
						}}
					/>
					<!-- Progress bar fill -->
					<Graphics
						draw={(g) => {
							g.clear();
							const progress = context.stateApp.loadingProgress || 0;
							const width = Math.max(0, (progress / 100) * 296);
							g.roundRect(-148, -8, width, 16, 8);
							g.fill({ color: 0xff9a1f });
						}}
					/>
					<Text
						y={30}
						anchor={{ x: 0.5, y: 0.5 }}
						text={`${i18nDerived.loading()} ${Math.round(context.stateApp.loadingProgress || 0)}%`}
						style={{
							fontFamily: 'Bungee',
							fontSize: 13,
							fill: 0x6b3d05,
						}}
					/>
				</Container>
			{/if}

			<!-- Press to Continue -->
			{#if showPressToContinue}
				<Text
					y={100}
					anchor={{ x: 0.5, y: 0.5 }}
					text={i18nDerived.clickToContinue()}
					style={{
						fontFamily: 'Bungee',
						fontSize: 15,
						fontWeight: '600',
						fill: 0xffffff,
						stroke: { color: 0x6b1208, width: 3 },
					}}
					alpha={Math.sin(Date.now() / 500) * 0.3 + 0.7}
				/>
			{/if}
		</Container>
	</MainContainer>
</FadeContainer>
