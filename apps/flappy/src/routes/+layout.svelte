<script lang="ts">
	import { type Snippet } from 'svelte';
	import { page } from '$app/stores';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate, LoadI18n } from 'components-shared';
	import { stateMeta, stateBet } from 'state-shared';
	import Game from '../components/Game.svelte';
	import LoaderDiji from '../components/LoaderDiji.svelte';
	import { staticUrl } from '../game/assetUrl';
	import { setContext } from '../game/context';
	import { stateApp } from '../game/stateApp';
	import { flappyBetModeMeta, flappyGameRuleMeta } from '../game/meta';

	import messagesMap from '../i18n/messagesMap';

	type Props = { children: Snippet };

	const props: Props = $props();

	// Check if we're on demo page - skip authentication for demo mode
	const isDemo = $derived($page.url.pathname.startsWith('/demo'));
	const hasStakeEngineLaunchParams = $derived(
		$page.url.searchParams.has('sessionID') ||
		$page.url.searchParams.has('rgs_url') ||
		$page.url.searchParams.get('replay') === 'true',
	);
	const isStandalone = $derived(!isDemo && !hasStakeEngineLaunchParams);

	const dijiLogoUrl = staticUrl('ui/diji_logo.png');

	setContext();
	stateMeta.betModeMeta = flappyBetModeMeta;
	stateMeta.gameRuleMeta = flappyGameRuleMeta;
	stateBet.activeBetModeKey = 'EASY';

	$effect(() => {
		if (!isStandalone) return;
		if (stateBet.balanceAmount <= 0) stateBet.balanceAmount = 1000;
		if (stateBet.betAmount <= 0) stateBet.betAmount = 1;
		if (stateBet.wageredBetAmount <= 0) stateBet.wageredBetAmount = stateBet.betAmount;
	});
</script>

{#if isDemo}
	<!-- Demo mode: render children directly without Authenticate -->
	{@render props.children()}
{:else if isStandalone}
	<!-- Standalone local mode: no StakeEngine params, no RGS authentication -->
	<GlobalStyle>
		<LoadI18n {messagesMap}>
			<Game />
		</LoadI18n>
	</GlobalStyle>

	{@render props.children()}
{:else}
	<!-- Production mode: use full authentication flow -->
	<GlobalStyle>
		<Authenticate>
			<LoadI18n {messagesMap}>
				<Game />
			</LoadI18n>
		</Authenticate>
	</GlobalStyle>

	<LoaderDiji
		logoSrc={dijiLogoUrl}
		progress={stateApp.loadingProgress}
		complete={stateApp.loaded}
	/>

	{@render props.children()}
{/if}
