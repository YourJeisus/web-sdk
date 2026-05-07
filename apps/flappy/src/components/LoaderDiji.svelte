<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';

	type Props = {
		logoSrc: string;
		progress?: number;
		complete?: boolean;
		minVisibleMs?: number;
		oncomplete?: () => void;
	};

	const props: Props = $props();

	let loading = $state(true);
	let minVisibleElapsed = $state(false);

	const displayProgress = $derived(
		Math.max(0, Math.min(100, props.complete ? 100 : (props.progress ?? 0))),
	);

	onMount(() => {
		const timeout = window.setTimeout(() => {
			minVisibleElapsed = true;
		}, props.minVisibleMs ?? 300);

		return () => window.clearTimeout(timeout);
	});

	$effect(() => {
		if (!loading || !minVisibleElapsed || !props.complete) return;
		loading = false;
		props.oncomplete?.();
	});
</script>

{#if loading}
	<div class="loader-wrap" transition:fade>
		<div class="loader-content">
			<img class="diji-logo" src={props.logoSrc} alt="DIJI" draggable="false" />
			<div class="progress-container">
				<div class="progress-track">
					<div class="progress-fill" style={`width:${displayProgress}%;`}></div>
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
		transition: width 0.18s ease-out;
	}
</style>
