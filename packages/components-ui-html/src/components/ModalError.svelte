<script lang="ts">
	import { Popup } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateModal } from 'state-shared';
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

	function formatInsufficientFunds(error: any) {
		const requiredAmount = Number(error?.requiredAmount);
		const balanceAmount = Number(error?.balanceAmount);
		const hasAmounts = Number.isFinite(requiredAmount) && Number.isFinite(balanceAmount);
		if (hasAmounts) {
			return `You do not have enough balance for this action. Required: ${numberToCurrencyString(requiredAmount)}. Balance: ${numberToCurrencyString(balanceAmount)}. Lower your bet or add funds.`;
		}
		return 'You do not have enough balance for this bet. Lower your bet or add funds.';
	}

	function normalizeError(error: any): NormalizedError {
		const code = valueToText(error?.code ?? error?.error ?? error?.name).trim();
		const message = valueToText(error?.userMessage ?? error?.message).trim();
		const rawText = `${code} ${message} ${valueToText(error)}`.toLowerCase();

		if (error?.userMessage) {
			return {
				title: valueToText(error?.title).trim() || 'Notice',
				message,
			};
		}

		if (
			code.toUpperCase() === 'ERR_IPB'
			|| rawText.includes('err_ipb')
			|| rawText.includes('insufficient')
			|| rawText.includes('not enough')
			|| rawText.includes('low balance')
			|| rawText.includes('no funds')
			|| rawText.includes('insufficient_funds')
		) {
			return {
				title: 'Insufficient funds',
				message: formatInsufficientFunds(error),
			};
		}

		if (
			rawText.includes('err_val')
			|| rawText.includes('invalid amount')
			|| rawText.includes('invalid bet')
		) {
			return {
				title: 'Invalid bet amount',
				message: 'The bet amount is not valid. Choose a different bet amount and try again.',
			};
		}

		if (rawText.includes('err_bet_limit') || rawText.includes('bet limit')) {
			return {
				title: 'Bet limit reached',
				message: 'This bet is outside the allowed limits. Choose a different bet amount and try again.',
			};
		}

		if (rawText.includes('err_game_disabled') || rawText.includes('game disabled')) {
			return {
				title: 'Game unavailable',
				message: 'This game is currently unavailable. Please try again later.',
			};
		}

		if (
			rawText.includes('failed to fetch')
			|| rawText.includes('network')
			|| rawText.includes('load failed')
		) {
			return {
				title: 'Connection problem',
				message: 'The game could not reach the server. Check your connection and try again.',
			};
		}

		if (
			rawText.includes('unauthorized')
			|| rawText.includes('forbidden')
			|| rawText.includes('session')
			|| rawText.includes('auth')
		) {
			return {
				title: 'Session problem',
				message: 'Your game session could not be verified. Refresh the game and try again.',
			};
		}

		if (rawText.includes('empty state') || rawText.includes('round')) {
			return {
				title: 'Round could not start',
				message: 'The server did not return a playable round. Please try again.',
			};
		}

		return {
			title: 'Something went wrong',
			message: 'We could not complete this action. Please try again.',
		};
	}
</script>

{#if stateModal.modal?.name === 'error'}
	<Popup zIndex={zIndex.modal} onclose={() => (stateModal.modal = null)}>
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
