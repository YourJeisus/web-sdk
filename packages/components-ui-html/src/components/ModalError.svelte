<script lang="ts">
	import { Popup } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateI18nDerived, stateModal } from 'state-shared';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import BaseContent from './BaseContent.svelte';
	import BaseTitle from './BaseTitle.svelte';

	type NormalizedError = {
		title: string;
		message: string;
	};

	function valueToText(value: unknown): string {
		if (value === null || value === undefined) return '';
		if (typeof value === 'string') return value;
		if (value instanceof Error) return value.message;
		try {
			return JSON.stringify(value);
		} catch {
			return String(value);
		}
	}

	function t(key: string) {
		return stateI18nDerived.translate(key);
	}

	function formatInsufficientFunds(error: any) {
		const requiredAmount = Number(error?.requiredAmount);
		const balanceAmount = Number(error?.balanceAmount);
		const hasAmounts = Number.isFinite(requiredAmount) && Number.isFinite(balanceAmount);
		if (hasAmounts) {
			return `${t('INSUFFICIENT_FUNDS_WITH_AMOUNTS')} ${t('REQUIRED')}: ${numberToCurrencyString(requiredAmount)}. ${t('BALANCE')}: ${numberToCurrencyString(balanceAmount)}. ${t('LOWER_BET_OR_ADD_FUNDS')}`;
		}
		return `${t('INSUFFICIENT_FUNDS_GENERIC')} ${t('LOWER_BET_OR_ADD_FUNDS')}`;
	}

	function normalizeError(error: any): NormalizedError {
		const code = valueToText(error?.code ?? error?.error ?? error?.name).trim();
		const message = valueToText(error?.userMessage ?? error?.message).trim();
		const rawText = `${code} ${message} ${valueToText(error)}`.toLowerCase();

		if (error?.userMessage) {
			return {
				title: valueToText(error?.title).trim() || t('NOTICE'),
				message,
			};
		}

		if (
			code.toUpperCase() === 'ERR_IPB' ||
			rawText.includes('err_ipb') ||
			rawText.includes('insufficient') ||
			rawText.includes('not enough') ||
			rawText.includes('low balance') ||
			rawText.includes('no funds') ||
			rawText.includes('insufficient_funds')
		) {
			return {
				title: t('INSUFFICIENT_FUNDS_TITLE'),
				message: formatInsufficientFunds(error),
			};
		}

		if (
			rawText.includes('err_val') ||
			rawText.includes('invalid amount') ||
			rawText.includes('invalid bet')
		) {
			return {
				title: t('INVALID_BET_AMOUNT_TITLE'),
				message: t('INVALID_BET_AMOUNT_MESSAGE'),
			};
		}

		if (rawText.includes('err_bet_limit') || rawText.includes('bet limit')) {
			return {
				title: t('BET_LIMIT_REACHED_TITLE'),
				message: t('BET_LIMIT_REACHED_MESSAGE'),
			};
		}

		if (rawText.includes('err_game_disabled') || rawText.includes('game disabled')) {
			return {
				title: t('GAME_UNAVAILABLE_TITLE'),
				message: t('GAME_UNAVAILABLE_MESSAGE'),
			};
		}

		if (
			rawText.includes('failed to fetch') ||
			rawText.includes('network') ||
			rawText.includes('load failed')
		) {
			return {
				title: t('CONNECTION_PROBLEM_TITLE'),
				message: t('CONNECTION_PROBLEM_MESSAGE'),
			};
		}

		if (
			rawText.includes('unauthorized') ||
			rawText.includes('forbidden') ||
			rawText.includes('session') ||
			rawText.includes('auth')
		) {
			return {
				title: t('SESSION_PROBLEM_TITLE'),
				message: t('SESSION_PROBLEM_MESSAGE'),
			};
		}

		if (rawText.includes('empty state') || rawText.includes('round')) {
			return {
				title: t('ROUND_COULD_NOT_START_TITLE'),
				message: t('ROUND_COULD_NOT_START_MESSAGE'),
			};
		}

		return {
			title: t('SOMETHING_WENT_WRONG_TITLE'),
			message: t('SOMETHING_WENT_WRONG_MESSAGE'),
		};
	}
</script>

{#if stateModal.modal?.name === 'error'}
	<Popup zIndex={zIndex.modal + 20} onclose={() => (stateModal.modal = null)}>
		<BaseContent maxWidth="100%">
			{@const error = stateModal.modal?.error}
			{@const normalized = normalizeError(error)}
			<BaseTitle>
				<span data-test="error-title">{normalized.title}</span>
			</BaseTitle>
			<div class="error-text" data-test="error-message">
				{normalized.message}
			</div>
		</BaseContent>
	</Popup>
{/if}

<style lang="scss">
	.error-text {
		max-width: min(480px, 84vw);
		border-radius: 8px;
		border: 1px solid rgba(255, 110, 86, 0.9);
		background: rgba(80, 12, 8, 0.42);
		white-space: normal;
		padding: 1rem;
		text-align: center;
		line-height: 1.35;
	}
</style>
