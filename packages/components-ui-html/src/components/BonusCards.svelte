<script lang="ts">
	import { INFINITY_MARK, stateBet, stateModal, stateUi, type BetModeData } from 'state-shared';
	import { Button } from 'components-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import BaseIcon from './BaseIcon.svelte';
	import BonusCard from './BonusCard.svelte';
	import BaseButtonContent from './BaseButtonContent.svelte';
	import { stateBonus, stateBonusDerived } from '../stateBonus.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	type Props = {
		list: BetModeData[];
	};

	const props: Props = $props();
	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();

	const costMultiplierText = (costMultiplier: number) => `x${costMultiplier.toFixed(2)}`;

	const confirmBonus = (betModeData: BetModeData) => {
		stateBonus.selectedBetModeKey = betModeData.mode;
		stateBet.activeBetModeKey = stateBonus.selectedBetModeKey;

		if (stateBonusDerived.selectedBetModeData().type === 'buy') {
			eventEmitter.broadcast({ type: 'bet' });
		}

		if (stateBonusDerived.selectedBetModeData().type === 'activate') {
			stateUi.autoSpinsLossLimitText = INFINITY_MARK;
			stateUi.autoSpinsSingleWinLimitText = INFINITY_MARK;
		}

		eventEmitter.broadcast({ type: 'soundPressGeneral' });
		stateModal.modal = null;
	};
</script>

{#each props.list as betModeData}
	{#if betModeData.type !== 'default'}
		<BonusCard>
			{#snippet title()}
				<div class="title">
					{betModeData.text.title}
				</div>
			{/snippet}

			{#snippet description()}
				{#if betModeData?.text?.description}
					<div class="description">
						{betModeData.text.description}
					</div>
				{/if}
			{/snippet}

			{#snippet price()}
				<div class="price">
					<div class="real-cost">
						{numberToCurrencyString(stateBet.betAmount * betModeData.costMultiplier)}
					</div>
					<div class="cost-breakdown">
						<span>{i18nDerived.bet()} {numberToCurrencyString(stateBet.betAmount)}</span>
						<span>{costMultiplierText(betModeData.costMultiplier)}</span>
						<span>{i18nDerived.realCost()}</span>
					</div>
				</div>
			{/snippet}

			{#snippet button()}
				<Button
					data-test={`buy-bonus-${betModeData.mode}`}
					onclick={() => confirmBonus(betModeData)}
					disabled={stateBet.betAmount <= 0 ||
						stateBet.balanceAmount < stateBet.betAmount * betModeData.costMultiplier}
				>
					<BaseIcon width="100%" height="2rem" border="2px solid white;" />
					<BaseButtonContent>
						<span style="font-size: 1rem;">{i18nDerived.confirm()}</span>
					</BaseButtonContent>
				</Button>
			{/snippet}
		</BonusCard>
	{/if}
{/each}

<style lang="scss">
	.title {
		font-size: 1rem;
		line-height: 1rem;
		text-align: center;
	}

	.description {
		font-size: 0.75rem;
		text-align: center;
		min-height: 4rem;
		white-space: pre-line;
		display: inline-flex;
		align-items: center;
	}

	.description:empty {
		display: none;
	}

	.price {
		text-align: center;
		white-space: nowrap;
	}

	.real-cost {
		font-size: 1rem;
		font-weight: 800;
		line-height: 1rem;
	}

	.cost-breakdown {
		margin-top: 0.25rem;
		font-size: 0.62rem;
		font-weight: 700;
		line-height: 0.8rem;
		white-space: normal;
	}
</style>
