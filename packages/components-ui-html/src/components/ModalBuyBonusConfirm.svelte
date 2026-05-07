<script lang="ts">
	import { Button, Popup } from 'components-shared';
	import { zIndex } from 'constants-shared/zIndex';
	import { stateBet, stateModal, stateUi, INFINITY_MARK } from 'state-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';
	import { numberToCurrencyString } from 'utils-shared/amount';

	import BaseIcon from './BaseIcon.svelte';
	import BaseTitle from './BaseTitle.svelte';
	import BaseContent from './BaseContent.svelte';
	import BaseScrollable from './BaseScrollable.svelte';
	import BaseButtonWrap from './BaseButtonWrap.svelte';
	import BaseButtonContent from './BaseButtonContent.svelte';
	import { stateBonus, stateBonusDerived } from '../stateBonus.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();

	const selectedBetModeData = $derived(stateBonusDerived.selectedBetModeData());
	const selectedCostMultiplier = $derived(selectedBetModeData?.costMultiplier ?? 1);
	const realCost = $derived(stateBet.betAmount * selectedCostMultiplier);

	const confirm = () => {
		stateBet.activeBetModeKey = stateBonus.selectedBetModeKey;

		if (stateBonusDerived.selectedBetModeData().type === 'buy') {
			eventEmitter.broadcast({ type: 'bet' });
		}

		if (stateBonusDerived.selectedBetModeData().type === 'activate') {
			stateUi.autoSpinsLossLimitText = INFINITY_MARK;
			stateUi.autoSpinsSingleWinLimitText = INFINITY_MARK;
		}
	};
</script>

{#if stateModal.modal?.name === 'buyBonusConfirm'}
	<Popup
		zIndex={zIndex.dialog}
		onclose={() => (stateModal.modal = stateBonus.buyBonusModal ?? { name: 'buyBonus' })}
	>
		<BaseContent maxWidth="500px">
			<BaseTitle>
				{selectedBetModeData.text.title}
			</BaseTitle>
			<BaseScrollable type="column">
				<div>{selectedBetModeData.text.dialog}</div>
				<div class="real-cost-confirm">
					<div>{selectedBetModeData.text.title}</div>
					<strong>
						<span>{i18nDerived.bet()} {numberToCurrencyString(stateBet.betAmount)}</span>
						<span>x{selectedCostMultiplier.toFixed(2)}</span>
						<span>{numberToCurrencyString(realCost)} {i18nDerived.realCost()}</span>
					</strong>
				</div>
			</BaseScrollable>
			<BaseButtonWrap type="max-width">
				<Button
					data-test="confirm-button"
					onclick={() => {
						confirm();
						eventEmitter.broadcast({ type: 'soundPressGeneral' });
						stateModal.modal = null;
					}}
				>
					<BaseIcon width="100%" height="3rem" />
					<BaseButtonContent>
						<span style="font-size: 1rem;">{i18nDerived.confirm()}</span>
					</BaseButtonContent>
				</Button>
			</BaseButtonWrap>
		</BaseContent>
	</Popup>
{/if}

<style lang="scss">
	.real-cost-confirm {
		margin-top: 0.85rem;
		padding: 0.75rem;
		border: 2px solid rgba(107, 61, 5, 0.35);
		border-radius: 0.5rem;
		background: rgba(255, 248, 232, 0.75);
		font-size: 0.82rem;
		font-weight: 700;
		line-height: 1.3;
		text-align: center;
	}

	.real-cost-confirm strong {
		display: block;
		margin-top: 0.25rem;
		font-size: 0.9rem;
		white-space: normal;
	}
</style>
