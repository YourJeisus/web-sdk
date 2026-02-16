<script lang="ts" module>
	import { stateBet, stateBetDerived, stateConfig } from 'state-shared';
</script>

<script lang="ts">
	import OnHotkey from './OnHotkey.svelte';

	const disabled = $derived(stateConfig.jurisdiction.disabledSpacebar);

	const spaceHoldOn = () => {
		if (disabled) return;
		stateBet.autoSpinsCounter = 0;
		stateBet.isSpaceHold = true;
		stateBetDerived.updateIsTurbo(true, { persistent: true });
	};

	const spaceHoldOff = () => {
		if (disabled) return;
		stateBet.isSpaceHold = false;
		stateBetDerived.updateIsTurbo(false, { persistent: true });
	};
</script>

{#if !disabled}
	<OnHotkey hotkey="Space" onhold={spaceHoldOn} onholdend={spaceHoldOff} />
{/if}
