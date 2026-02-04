<script lang="ts">
	/**
	 * Demo Page
	 *
	 * Standalone demo page that bypasses RGS authentication.
	 * Access at /demo
	 *
	 * Uses +page@.svelte to completely reset layout chain (no parent layouts).
	 */
	import { GlobalStyle } from 'components-ui-html';
	import { LoadI18n } from 'components-shared';
	import { stateMeta, stateBet } from 'state-shared';
	import { setContext } from '../../../game/context';
	import { flappyBetModeMeta, flappyGameRuleMeta } from '../../../game/meta';
	import GameDemo from '../../../components/GameDemo.svelte';
	import messagesMap from '../../../i18n/messagesMap';

	// Initialize context for demo mode (no RGS)
	setContext();
	stateMeta.betModeMeta = flappyBetModeMeta;
	stateMeta.gameRuleMeta = flappyGameRuleMeta;
	stateBet.activeBetModeKey = 'easy';
	stateBet.balanceAmount = 1000;
	stateBet.betAmount = 1;
</script>

<GlobalStyle>
	<LoadI18n {messagesMap}>
		<GameDemo />
	</LoadI18n>
</GlobalStyle>
