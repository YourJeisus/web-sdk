import { i18n, type Messages } from '@lingui/core';
import { type Language } from './stateUrl.svelte';

type RawMessages = Record<string, unknown>;

export const stateI18n = $state({
	i18n,
	messages: {} as RawMessages,
});

export const stateI18nDerived = {
	init: (lang: Language, messages: Messages) => {
		stateI18n.messages = (messages ?? {}) as RawMessages;
		stateI18n.i18n.load(lang, messages as Messages);
		stateI18n.i18n.activate(lang);
	},
	translate: (value: string) => {
		const message = stateI18n.messages[value];
		return typeof message === 'string' ? message : value;
	},
};
