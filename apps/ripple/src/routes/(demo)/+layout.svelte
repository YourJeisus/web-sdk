<script lang="ts">
	/**
	 * Demo Layout - bypasses Authenticate component
	 */
	import { type Snippet } from 'svelte';
	import { GlobalStyle } from 'components-ui-html';
	import { setContext } from '../../game/context';

	type Props = { children: Snippet };

	const props: Props = $props();

	// Set context for demo mode (no RGS)
	setContext();
</script>

<GlobalStyle>
	{@render props.children()}
</GlobalStyle>
