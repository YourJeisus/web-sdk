<script lang="ts">
	// https://lingui.dev/installation#vite
	// https://lingui.dev/tutorials/javascript
	// https://lingui.dev/ref/vite-plugin

	import { stateI18nDerived } from 'state-shared';

	import { onMount, type Snippet } from 'svelte';

	import { stateUrlDerived, type Language } from 'state-shared';
	import type { MessagesMap } from 'utils-shared/i18n';

	type Props = {
		debug?: boolean;
		children: Snippet;
		messagesMap: MessagesMap;
	};

	const props: Props = $props();

	let loaded = $state(false);

	const loadMessages = (lang: Language) => {
		const baseMessages = props.messagesMap[lang] ?? props.messagesMap.en ?? {};
		const socialMessages = stateUrlDerived.social()
			? (props.messagesMap[`sweeps_${lang}`] ?? props.messagesMap.sweeps_en ?? {})
			: {};
		return { ...baseMessages, ...socialMessages };
	};

	onMount(() => {
		try {
			const messages = loadMessages(stateUrlDerived.lang());
			stateI18nDerived.init(stateUrlDerived.lang(), messages);
		} catch {
			try {
				const messages = loadMessages('en');
				stateI18nDerived.init('en', messages);
			} catch {
				stateI18nDerived.init('en', {});
			}
		}
		loaded = true;
	});
</script>

{#if loaded}
	{@render props.children()}
{/if}
