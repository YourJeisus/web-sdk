<script lang="ts">
	import { onMount } from 'svelte';

	import { EnablePixiExtension } from 'components-pixi';
	import { EnableHotkey } from 'components-shared';
	import { MainContainer } from 'components-layout';
	import { App } from 'pixi-svelte';
	import { GameVersion, Modals } from 'components-ui-html';

	import { getContext } from '../game/context';
	import EnableGameActor from './EnableGameActor.svelte';
	import GameField from './GameField.svelte';
	import PipeManager from './PipeManager.svelte';
	import Bird from './Bird.svelte';
	import FruitManager from './FruitManager.svelte';
	import CollisionFx from './CollisionFx.svelte';
	import EnableSound from './EnableSound.svelte';
	import Sound from './Sound.svelte';
	import FlappyPrototypeOverlay from './FlappyPrototypeOverlay.svelte';

	const context = getContext();

	onMount(() => (context.stateLayout.showLoadingScreen = true));
</script>

<App>
	<EnableHotkey />
	<EnableGameActor />
	<EnablePixiExtension />
	<EnableSound />
	<Sound />

	{#if !context.stateLayout.showLoadingScreen}
		<GameField />
		<MainContainer>
			<PipeManager />
			<Bird />
			<FruitManager />
		</MainContainer>

		<CollisionFx />
	{/if}
</App>

<FlappyPrototypeOverlay onloaded={() => (context.stateLayout.showLoadingScreen = false)} />

<Modals useCustomGameInfoModals>
	{#snippet version()}
		<GameVersion version="0.0.1" />
	{/snippet}
</Modals>

<style lang="scss">
	:global(.pop-up-wrap) {
		font-family: 'Fredoka', 'Bungee', 'Montserrat', sans-serif;
	}

	:global(.blur-layer) {
		background: rgba(10, 8, 24, 0.56) !important;
		backdrop-filter: blur(2px) !important;
		-webkit-backdrop-filter: blur(2px) !important;
	}

	:global(.ui-popup-standard-content-wrap) {
		max-width: min(92vw, 520px) !important;
		max-height: min(86vh, 680px);
		overflow: hidden;
		padding: 22px;
		color: #2a1a05;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe9b8 100%);
		border: 5px solid #6b3d05;
		border-radius: 22px;
		box-shadow:
			inset 0 3px 0 rgba(255, 255, 255, 0.6),
			0 12px 40px rgba(0, 0, 0, 0.5);
	}

	:global(.ui-modal-title-wrap) {
		font-family: 'Bungee', sans-serif;
		font-size: 1.25rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #6b1208;
		text-shadow: 0 2px 0 #ffe27a;
	}

	:global(.close-button) {
		width: 2.7rem !important;
		height: 2.7rem !important;
		margin: 0.5rem;
		border: 3px solid #6b3d05 !important;
		border-radius: 999px;
		color: #6b3d05 !important;
		background: linear-gradient(180deg, #fff8e8 0%, #ffd270 62%, #d99220 100%) !important;
		box-shadow:
			inset 0 2px 0 rgba(255, 255, 255, 0.6),
			0 4px 0 rgba(0, 0, 0, 0.24);
		line-height: 1 !important;
	}

	:global(.flappy-rules-list) {
		display: flex;
		max-height: min(62vh, 520px);
		flex-direction: column;
		gap: 10px;
		overflow-y: auto;
		padding-right: 4px;
	}

	:global(.flappy-rule-card) {
		padding: 12px;
		border: 2px solid #c87d12;
		border-radius: 12px;
		background: linear-gradient(180deg, #fff 0%, #f8eecc 100%);
		box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.7);
	}

	:global(.flappy-rule-card h3) {
		margin: 0 0 6px;
		font-family: 'Bungee', sans-serif;
		font-size: 0.78rem;
		letter-spacing: 0.06em;
		color: #6b1208;
	}

	:global(.flappy-rule-card p) {
		margin: 0;
		font-family: 'Montserrat', sans-serif;
		font-size: 0.86rem;
		font-weight: 700;
		line-height: 1.45;
		color: #6b3d05;
	}

	:global(.bonus-card-wrap) {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		min-width: 206px !important;
		max-width: 232px !important;
		padding: 15px 14px !important;
		gap: 0.65rem !important;
		border: 4px solid #6b3d05;
		border-radius: 16px !important;
		background:
			radial-gradient(circle at 50% 32%, rgba(255, 255, 255, 0.18) 0 18%, transparent 34%),
			radial-gradient(circle at 50% 42%, rgba(255, 217, 104, 0.23) 0 5%, transparent 25%),
			linear-gradient(180deg, #8b4dff 0%, #6330d2 34%, #3c168e 70%, #22106b 100%) !important;
		box-shadow:
			inset 0 3px 0 rgba(255, 255, 255, 0.24),
			inset 0 -5px 0 rgba(0, 0, 0, 0.32),
			inset 0 0 0 2px #ffe27a,
			0 4px 0 rgba(0, 0, 0, 0.34),
			0 12px 20px rgba(0, 0, 0, 0.3);
		text-align: center !important;
		color: #fff;
	}

	:global(.bonus-card-wrap::before) {
		content: '';
		position: absolute;
		inset: -52%;
		z-index: 0;
		background: repeating-conic-gradient(
			from 24deg at 50% 50%,
			rgba(255, 226, 122, 0.24) 0deg 7deg,
			rgba(255, 255, 255, 0.06) 7deg 9deg,
			transparent 9deg 17deg
		);
		mix-blend-mode: screen;
		pointer-events: none;
	}

	:global(.bonus-card-wrap::after) {
		content: '';
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 42%;
		z-index: 0;
		border-radius: 12px 12px 50% 50% / 12px 12px 100% 100%;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.04) 72%, transparent);
		pointer-events: none;
	}

	:global(.bonus-card-wrap .info) {
		position: relative;
		z-index: 1;
		gap: 0.45rem !important;
	}

	:global(.bonus-card-wrap .title) {
		font-family: 'Bungee', sans-serif;
		font-size: 1.12rem !important;
		line-height: 1.14rem !important;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: #fff;
		text-shadow: 0 2px 0 #6b1208, 0 4px 0 rgba(0, 0, 0, 0.28);
	}

	:global(.bonus-card-wrap .description) {
		min-height: 2.45rem !important;
		align-items: center;
		justify-content: center;
		color: #fff8e8;
		font-family: 'Montserrat', sans-serif;
		font-size: 0.78rem !important;
		font-weight: 800;
		line-height: 1.02 !important;
		text-shadow: 0 1px 1px rgba(0, 0, 0, 0.42);
	}

	:global(.bonus-card-wrap .price) {
		display: grid;
		justify-items: center;
		gap: 0.25rem;
		color: #6b3d05;
	}

	:global(.bonus-card-wrap .real-cost) {
		min-width: 76%;
		padding: 0.2rem 0.58rem 0.26rem;
		border: 2px solid #6b3d05;
		border-radius: 999px;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe27a 52%, #d99220 100%);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.68),
		0 2px 3px rgba(0, 0, 0, 0.34);
		font-family: 'Bungee', sans-serif;
		font-size: 1rem !important;
		line-height: 1 !important;
		color: #6b3d05;
		text-shadow: 0 1px 0 rgba(255, 255, 255, 0.45);
	}

	:global(.bonus-card-wrap .cost-breakdown) {
		max-width: 100%;
		margin-top: 0 !important;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.18rem;
		font-size: 0.62rem !important;
		font-weight: 900 !important;
		line-height: 0.78rem !important;
		color: rgba(255, 248, 232, 0.9);
		text-shadow: 0 1px 1px rgba(0, 0, 0, 0.42);
	}

	:global(.bonus-card-wrap .cost-breakdown span) {
		display: inline-flex;
		align-items: center;
		min-height: 0.95rem;
		padding: 0 0.18rem;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.22);
		white-space: nowrap;
	}

	:global(.bonus-card-wrap > .button),
	:global(.ui-modal-button-wrap .button[data-test='confirm-button']) {
		position: relative;
		z-index: 1;
		min-height: 42px;
		font-family: 'Bungee', sans-serif;
	}

	:global(.bonus-card-wrap > .button .rectangle),
	:global(.ui-modal-button-wrap .button[data-test='confirm-button'] .rectangle) {
		--width-value: 100% !important;
		--height-value: 42px !important;
		--background-value: linear-gradient(180deg, #ffd968 0%, #ff9a1f 52%, #d65c0a 100%) !important;
		--border-value: 3px solid #6b1208 !important;
		border-radius: 999px !important;
		box-shadow:
			inset 0 3px 0 rgba(255, 255, 255, 0.46),
			inset 0 -4px 0 rgba(0, 0, 0, 0.24),
			0 4px 0 rgba(0, 0, 0, 0.26),
			0 8px 14px rgba(214, 40, 15, 0.28);
	}

	:global(.bonus-card-wrap > .button .base-button-content),
	:global(.ui-modal-button-wrap .button[data-test='confirm-button'] .base-button-content) {
		font-family: 'Bungee', sans-serif;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		text-shadow: 0 2px 0 rgba(0, 0, 0, 0.32);
	}

	:global(.bonus-card-wrap > .button .base-button-content span),
	:global(.ui-modal-button-wrap .button[data-test='confirm-button'] .base-button-content span) {
		font-size: 0.86rem !important;
	}

	:global(.real-cost-confirm) {
		border: 3px solid #6b3d05 !important;
		border-radius: 14px !important;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe9b8 100%) !important;
		box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.64);
		color: #6b3d05;
	}

	:global(.real-cost-confirm strong) {
		display: flex !important;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.3rem;
		font-family: 'Bungee', sans-serif;
		color: #6b1208;
	}

	:global(.real-cost-confirm strong span) {
		display: inline-flex;
		align-items: center;
		min-height: 1.55rem;
		padding: 0.16rem 0.46rem 0.2rem;
		border: 2px solid #6b3d05;
		border-radius: 999px;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe27a 55%, #d99220 100%);
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
		font-size: 0.74rem;
		white-space: nowrap;
	}

	:global(.ui-popup-standard-content-wrap > .bonus-content-portrait) {
		position: relative !important;
		left: auto !important;
		top: auto !important;
		transform: none !important;
		width: min-content;
		max-width: 100%;
		z-index: 1;
		gap: 0.75rem !important;
	}

	:global(.ui-popup-standard-content-wrap > .bonus-content-portrait.scaled) {
		transform: none !important;
	}

	:global(.pop-up-wrap .toggle-wrap) {
		position: relative;
		z-index: 1;
		justify-content: center;
		gap: 0.55rem !important;
	}

	:global(.pop-up-wrap .toggle-wrap .amount) {
		min-width: 3.4rem;
		font-family: 'Bungee', sans-serif;
		font-size: 0.9rem;
		color: #6b3d05;
		text-align: center;
		text-shadow: 0 1px 0 rgba(255, 255, 255, 0.62);
	}

	:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button']),
	:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button']) {
		width: 40px;
		height: 40px;
		flex: 0 0 40px;
	}

	:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button'] .rectangle),
	:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button'] .rectangle) {
		--width-value: 40px !important;
		--height-value: 40px !important;
		--background-value: linear-gradient(180deg, #fff8e8 0%, #ffd270 60%, #d99220 100%) !important;
		--border-value: 3px solid #6b3d05 !important;
		border-radius: 999px !important;
		box-shadow:
			inset 0 2px 0 rgba(255, 255, 255, 0.58),
			inset 0 -3px 0 rgba(0, 0, 0, 0.2),
			0 3px 0 rgba(0, 0, 0, 0.23);
	}

	:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button'] .base-button-content),
	:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button'] .base-button-content) {
		font-family: 'Bungee', sans-serif;
		color: #6b3d05;
		text-shadow: 0 1px 0 rgba(255, 255, 255, 0.52);
	}

	:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button'] .base-button-content span),
	:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button'] .base-button-content span) {
		font-size: 1.35rem !important;
		line-height: 1;
	}

	@media (max-width: 520px), (max-height: 520px) {
		:global(.ui-popup-standard-content-wrap) {
			max-width: calc(100vw - 18px) !important;
			max-height: calc(100vh - 18px);
			padding: 14px 12px;
			border-width: 4px;
			border-radius: 18px;
			gap: 0.75rem;
		}

		:global(.ui-modal-title-wrap) {
			font-size: 1rem;
			line-height: 1.05;
		}

		:global(.bonus-card-wrap) {
			min-width: 214px !important;
			max-width: 228px !important;
			padding: 13px 12px !important;
			border-width: 3px;
			border-radius: 14px !important;
		}

		:global(.bonus-card-wrap .title) {
			font-size: 1.08rem !important;
			line-height: 1.1rem !important;
		}

		:global(.bonus-card-wrap .description) {
			min-height: 2.15rem !important;
			font-size: 0.73rem !important;
			line-height: 0.9rem !important;
		}

		:global(.bonus-card-wrap .real-cost) {
			font-size: 0.98rem !important;
		}

		:global(.bonus-card-wrap .cost-breakdown) {
			gap: 0.14rem;
			font-size: 0.61rem !important;
			line-height: 0.76rem !important;
		}

		:global(.bonus-card-wrap .cost-breakdown span) {
			min-height: 0.82rem;
			padding: 0 0.13rem;
		}

		:global(.bonus-card-wrap > .button),
		:global(.ui-modal-button-wrap .button[data-test='confirm-button']) {
			min-height: 38px;
		}

		:global(.bonus-card-wrap > .button .rectangle),
		:global(.ui-modal-button-wrap .button[data-test='confirm-button'] .rectangle) {
			--height-value: 38px !important;
			border-width: 2.5px !important;
		}

		:global(.bonus-card-wrap > .button .base-button-content span),
		:global(.ui-modal-button-wrap .button[data-test='confirm-button'] .base-button-content span) {
			font-size: 0.74rem !important;
		}

		:global(.real-cost-confirm) {
			margin-top: 0.55rem !important;
			padding: 0.55rem !important;
			font-size: 0.72rem !important;
		}

		:global(.real-cost-confirm strong span) {
			min-height: 1.35rem;
			padding: 0.1rem 0.34rem 0.14rem;
			font-size: 0.58rem;
		}

		:global(.ui-popup-standard-content-wrap > .bonus-content-portrait) {
			gap: 0.55rem !important;
		}

		:global(.pop-up-wrap .toggle-wrap) {
			gap: 0.4rem !important;
		}

		:global(.pop-up-wrap .toggle-wrap .amount) {
			min-width: 2.8rem;
			font-size: 0.72rem;
		}

		:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button']),
		:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button']) {
			width: 32px;
			height: 32px;
			flex-basis: 32px;
		}

		:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button'] .rectangle),
		:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button'] .rectangle) {
			--width-value: 32px !important;
			--height-value: 32px !important;
			border-width: 2px !important;
		}

		:global(.pop-up-wrap .toggle-wrap .button[data-test='down-button'] .base-button-content span),
		:global(.pop-up-wrap .toggle-wrap .button[data-test='up-button'] .base-button-content span) {
			font-size: 1.05rem !important;
		}
	}

	@media (max-width: 520px) and (min-height: 600px) {
		:global(.bonus-card-wrap) {
			min-width: 258px !important;
			max-width: 276px !important;
			padding: 17px 16px !important;
			gap: 0.78rem !important;
		}

		:global(.bonus-card-wrap .info) {
			gap: 0.58rem !important;
		}

		:global(.bonus-card-wrap .title) {
			font-size: 1.28rem !important;
			line-height: 1.3rem !important;
		}

		:global(.bonus-card-wrap .description) {
			min-height: 2.55rem !important;
			font-size: 0.9rem !important;
			line-height: 1.04rem !important;
		}

		:global(.bonus-card-wrap .real-cost) {
			font-size: 1.18rem !important;
		}

		:global(.bonus-card-wrap .cost-breakdown) {
			gap: 0.2rem;
			font-size: 0.68rem !important;
			line-height: 0.84rem !important;
		}

		:global(.bonus-card-wrap > .button) {
			min-height: 46px;
		}

		:global(.bonus-card-wrap > .button .rectangle) {
			--height-value: 46px !important;
		}

		:global(.bonus-card-wrap > .button .base-button-content span) {
			font-size: 0.9rem !important;
		}
	}
</style>
