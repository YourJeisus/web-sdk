<script lang="ts">
	import { type Snippet } from 'svelte';
	import { page } from '$app/stores';
	import { GlobalStyle } from 'components-ui-html';
	import { Authenticate, LoadI18n } from 'components-shared';
	import { stateMeta, stateBet } from 'state-shared';
	import Game from '../components/Game.svelte';
	import LoaderDiji from '../components/LoaderDiji.svelte';
	import { setContext } from '../game/context';
	import { flappyBetModeMeta, flappyGameRuleMeta } from '../game/meta';

	import messagesMap from '../i18n/messagesMap';

	type Props = { children: Snippet };

	const props: Props = $props();

	// Check if we're on demo page - skip authentication for demo mode
	const isDemo = $derived($page.url.pathname.startsWith('/demo'));

	const dijiLogoUrl = './ui/diji_logo.png';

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

	<LoaderDiji logoSrc={dijiLogoUrl} />

	{@render props.children()}
{/if}
