<script lang="ts">
	import { fade } from 'svelte/transition';
	import { waitForTimeout } from 'utils-shared/wait';

	type Props = {
		logoSrc: string;
		timeout?: number;
		oncomplete?: () => void;
	};

	const props: Props = $props();

	let loading = $state(true);

	async function handleLogoLoad() {
		await waitForTimeout(props.timeout ?? 2000);
		loading = false;
		props.oncomplete?.();
	}
</script>

{#if loading}
	<div class="loader-wrap" transition:fade>
		<div class="loader-content">
			<img class="diji-logo" src={props.logoSrc} alt="DIJI" draggable="false" onload={handleLogoLoad} />
			<div class="progress-container">
				<div class="progress-track">
					<div class="progress-fill"></div>
				</div>
			</div>
		</div>
	</div>
{/if}

<style lang="scss">
	.loader-wrap {
		position: absolute;
		inset: 0;
		z-index: 999;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #000000;
		overflow: hidden;
	}

	.loader-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 40px;
	}

	.diji-logo {
		width: min(200px, 48vw, 34vh);
		height: auto;
		object-fit: contain;
		user-select: none;
	}

	.progress-container {
		width: min(300px, 72vw);
	}

	.progress-track {
		width: 100%;
		height: 6px;
		background: #333333;
		border-radius: 3px;
		overflow: hidden;
	}

	.progress-fill {
		height: 100%;
		background: #ff0000;
		border-radius: 3px;
		animation: loading 2s ease-in-out infinite;
	}

	@keyframes loading {
		0% {
			width: 0%;
		}
		50% {
			width: 80%;
		}
		100% {
			width: 100%;
		}
	}
</style>
