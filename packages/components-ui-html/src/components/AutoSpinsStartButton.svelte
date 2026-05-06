<script lang="ts">
	import { Button } from 'components-shared';
	import {
		stateUi,
		stateBet,
		stateModal,
		stateBetDerived,
		AUTO_SPINS_TEXT_OPTION_MAP,
	} from 'state-shared';
	import { getContextEventEmitter } from 'utils-event-emitter';

	import BaseIcon from './BaseIcon.svelte';
	import BaseButtonContent from './BaseButtonContent.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
	import type { EmitterEventModal } from '../types';

	const { eventEmitter } = getContextEventEmitter<EmitterEventModal>();

	const startAutoBet = () => {
		const autoSpinsCount = AUTO_SPINS_TEXT_OPTION_MAP[stateUi.autoSpinsText];
		stateBet.autoSpinsCounter = autoSpinsCount;
		stateBet.autoSpinsInitialCounter = autoSpinsCount;
		stateBet.autoSpinsLossLimitAmount = Infinity;
		stateBet.autoSpinsSingleWinLimitAmount = Infinity;
		if (stateBetDerived.activeBetMode().type === 'buy') stateBet.activeBetModeKey = 'BASE';
		eventEmitter.broadcast({ type: 'soundPressGeneral' });
		eventEmitter.broadcast({ type: 'autoBet' });
		stateModal.modal = null;
	};
</script>

<Button disabled={!stateBetDerived.isBetCostAvailable()} onclick={startAutoBet}>
	<BaseIcon
		width="100%"
		height="3rem"
		background="linear-gradient(180deg, #6ee06a 0%, #2bb13a 58%, #0d6f20 100%)"
		border="3px #ffe27a solid"
	/>
	<BaseButtonContent>
		<span class="start-label">{i18nDerived.startAutoplay()}</span>
	</BaseButtonContent>
</Button>

<style lang="scss">
	.start-label {
		font-size: 1rem;
		font-weight: 800;
		color: #fff8e8;
		text-shadow:
			0 1px 0 rgba(0, 0, 0, 0.85),
			0 0 8px rgba(255, 226, 122, 0.75);
	}
</style>
