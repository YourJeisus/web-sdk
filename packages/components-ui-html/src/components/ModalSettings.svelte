<script lang="ts">
	import { zIndex } from 'constants-shared/zIndex';
	import { Popup } from 'components-shared';
	import { stateModal, stateSound } from 'state-shared';

	import BaseTitle from './BaseTitle.svelte';
	import BaseContent from './BaseContent.svelte';
	import BaseScrollable from './BaseScrollable.svelte';
	import ModalSettingsSound from './ModalSettingsSound.svelte';
	import { i18nDerived } from '../i18n/i18nDerived';
</script>

{#if stateModal.modal?.name === 'settings'}
	<Popup zIndex={zIndex.modal} onclose={() => (stateModal.modal = null)}>
		<BaseContent maxWidth="100%">
			<BaseTitle>{i18nDerived.settings()}</BaseTitle>
			<BaseScrollable type="column">
				<wrap class="wrap">
					<ModalSettingsSound bind:value={stateSound.volumeValueMaster}>
						{i18nDerived.masterVolume()}
					</ModalSettingsSound>

					<ModalSettingsSound bind:value={stateSound.volumeValueMusic}>
						{i18nDerived.musicVolume()}
					</ModalSettingsSound>

					<ModalSettingsSound bind:value={stateSound.volumeValueSoundEffect}>
						{i18nDerived.soundEffectVolume()}
					</ModalSettingsSound>

					<div class="modal-actions">
						<button type="button" onclick={() => (stateModal.modal = { name: 'gameRules' })}>Rules</button>
						<button type="button" onclick={() => (stateModal.modal = { name: 'payTable' })}>Paytable</button>
					</div>
				</wrap>
			</BaseScrollable>
		</BaseContent>
	</Popup>
{/if}

<style lang="scss">
	.wrap {
		display: flex;
		flex-direction: column;
		gap: 1rem;

		@media (min-width: 480px) {
			min-width: 360px;
		}

		@media (min-width: 800px) {
			min-width: 480px;
		}
	}

	.modal-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.modal-actions button {
		cursor: pointer;
		border: 2px solid #6b3d05;
		border-radius: 999px;
		padding: 0.7rem 1rem;
		background: linear-gradient(180deg, #fff8e8 0%, #ffe9b8 70%, #d99220 100%);
		box-shadow:
			inset 0 2px 0 rgba(255, 255, 255, 0.6),
			0 3px 0 rgba(0, 0, 0, 0.18);
		color: #2a1a05;
		font-family: 'Bungee', sans-serif;
		font-weight: 800;
		text-transform: uppercase;
	}
</style>
