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
	import { setContext } from '../../../game/context';
	import GameDemo from '../../../components/GameDemo.svelte';

	// Initialize context for demo mode (no RGS)
	setContext();
</script>

<GlobalStyle>
	<GameDemo />
</GlobalStyle>
