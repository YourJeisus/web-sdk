<script lang="ts">
	import { type Snippet } from 'svelte';
	import { page } from '$app/stores';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate, LoaderStakeEngine, LoaderExample, LoadI18n } from 'components-shared';
	import { stateMeta, stateBet } from 'state-shared';
	import Game from '../components/Game.svelte';
	import { setContext } from '../game/context';
	import { flappyBetModeMeta, flappyGameRuleMeta } from '../game/meta';

	import messagesMap from '../i18n/messagesMap';

	type Props = { children: Snippet };

	const props: Props = $props();

	let showYourLoader = $state(false);

	// Check if we're on demo page - skip authentication for demo mode
	const isDemo = $derived($page.url.pathname.startsWith('/demo'));

	// Use simple relative URLs - static/ files end up at build root alongside index.html.
	// Avoid new URL(..., import.meta.url) which breaks on subpath deployments (e.g. /v3/).
	const loaderUrlStakeEngine = 'stake-engine-loader.gif';
	const loaderUrl = 'loader.gif';

	setContext();
	stateMeta.betModeMeta = flappyBetModeMeta;
	stateMeta.gameRuleMeta = flappyGameRuleMeta;
	stateBet.activeBetModeKey = 'EASY';
</script>

{#if isDemo}
	<!-- Demo mode: render children directly without Authenticate -->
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

	<LoaderStakeEngine src={loaderUrlStakeEngine} oncomplete={() => (showYourLoader = true)} />

	{#if showYourLoader}
		<LoaderExample src={loaderUrl} />
	{/if}

	{@render props.children()}
{/if}
