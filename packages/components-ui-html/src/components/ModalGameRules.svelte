<script lang="ts">
	import type { Snippet } from 'svelte';

	import { Popup } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateMeta, stateModal } from 'state-shared';

	import BaseContent from './BaseContent.svelte';
	import BaseScrollable from './BaseScrollable.svelte';
	import BaseTitle from './BaseTitle.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';

	type Props = {
		children: Snippet;
	};

	const props: Props = $props();
</script>

{#if stateModal.modal?.name === 'gameRules'}
	<Popup zIndex={zIndex.modal} onclose={() => (stateModal.modal = null)}>
		<BaseContent maxWidth="100%">
			<BaseTitle>{i18nDerived.gameRules()}</BaseTitle>
			<BaseScrollable type="column">
				<div class="flappy-rules-list">
					{#each stateMeta.gameRuleMeta.gameRules as section}
						{#each section.containers as item}
							<article class="flappy-rule-card">
								<h3>{item.title}</h3>
								<p>{item.text}</p>
							</article>
						{/each}
					{/each}
				</div>
				{@render props.children()}
			</BaseScrollable>
		</BaseContent>
	</Popup>
{/if}
