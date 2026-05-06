<script lang="ts">
	import { getContextLayout } from 'utils-layout';
	import { stateUi, AUTO_SPINS_TEXT_OPTIONS } from 'state-shared';
	import { OptionsGrid } from 'components-shared';

	import BaseIcon from './BaseIcon.svelte';
	import BaseButtonContent from './BaseButtonContent.svelte';

	const { stateLayoutDerived } = getContextLayout();
	const AUTO_SPINS_TEXT_OPTIONS_PORTRAIT = AUTO_SPINS_TEXT_OPTIONS.filter(
		(value) => value !== '1000',
	);

	const options = $derived(
		stateLayoutDerived.layoutType() === 'landscape'
			? AUTO_SPINS_TEXT_OPTIONS_PORTRAIT
			: AUTO_SPINS_TEXT_OPTIONS,
	);
</script>

<OptionsGrid
	value={stateUi.autoSpinsText}
	{options}
	onchange={(value) => (stateUi.autoSpinsText = value)}
>
	{#snippet option({ option })}
		{@const selected = option === stateUi.autoSpinsText}
		<BaseIcon
			width="100%"
			height="2rem"
			background={selected
				? 'linear-gradient(180deg, #35d8ff 0%, #1478e8 58%, #083f8f 100%)'
				: 'linear-gradient(180deg, #2a2344 0%, #0a0814 100%)'}
			border={selected ? '3px #ffe27a solid' : '2px rgba(255, 255, 255, 0.32) solid'}
		/>
		<BaseButtonContent>
			<span
				style="font-size: 1rem;"
				class:selected
				class:infinity={option === '∞'}
				data-test="round-options"
			>
				{option}
			</span>
		</BaseButtonContent>
	{/snippet}
</OptionsGrid>

<style lang="scss">
	.infinity {
		font-size: 1.5rem;
		line-height: 1rem;
		margin-top: 0.3rem;
	}

	.selected {
		color: #fff8e8;
		text-shadow:
			0 0 6px rgba(255, 226, 122, 0.9),
			0 1px 2px rgba(0, 0, 0, 0.75);
	}
</style>
