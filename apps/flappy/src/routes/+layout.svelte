<script lang="ts">
	import { type Snippet } from 'svelte';
	import { page } from '$app/stores';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate, LoaderStakeEngine, LoaderExample, LoadI18n } from 'components-shared';
	import { stateMeta } from 'state-shared';
	import Game from '../components/Game.svelte';
	import { setContext } from '../game/context';
	import { flappyBetModeMeta, flappyGameRuleMeta } from '../game/meta';

	import messagesMap from '../i18n/messagesMap';

	type Props = { children: Snippet };

	const props: Props = $props();

	let showYourLoader = $state(false);

	// Check if we're on demo page - skip authentication for demo mode
	const isDemo = $derived($page.url.pathname.startsWith('/demo'));

	// For now, use placeholder loaders - replace with actual loader assets
	const loaderUrlStakeEngine = new URL('../../static/stake-engine-loader.gif', import.meta.url).href;
	const loaderUrl = new URL('../../static/loader.gif', import.meta.url).href;

	setContext();
	stateMeta.betModeMeta = flappyBetModeMeta;
	stateMeta.gameRuleMeta = flappyGameRuleMeta;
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
