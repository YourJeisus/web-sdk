import { stateSound } from 'state-shared';

export type SoundChannel = 'music' | 'effects';

const RESTORE_VOLUME_VALUE = 50;

let rememberedMusicValue = stateSound.volumeValueMusic || RESTORE_VOLUME_VALUE;
let rememberedEffectsValue = stateSound.volumeValueSoundEffect || RESTORE_VOLUME_VALUE;
let rememberedAllValues = {
	music: rememberedMusicValue,
	effects: rememberedEffectsValue,
};
let audioGestureReceived = false;

export function markAudioGestureReceived() {
	audioGestureReceived = true;
}

export function canPlayAudio() {
	return audioGestureReceived;
}

export function syncHiddenMasterVolume() {
	if (stateSound.volumeValueMaster === 100) return;
	stateSound.volumeValueMaster = 100;
}

export function isAllSoundOff() {
	return stateSound.volumeValueMusic <= 0 && stateSound.volumeValueSoundEffect <= 0;
}

function rememberCurrentValues() {
	rememberedAllValues = {
		music: stateSound.volumeValueMusic,
		effects: stateSound.volumeValueSoundEffect,
	};
	if (stateSound.volumeValueMusic > 0) rememberedMusicValue = stateSound.volumeValueMusic;
	if (stateSound.volumeValueSoundEffect > 0)
		rememberedEffectsValue = stateSound.volumeValueSoundEffect;
}

function getChannelValue(channel: SoundChannel) {
	return channel === 'music' ? stateSound.volumeValueMusic : stateSound.volumeValueSoundEffect;
}

function setChannelValue(channel: SoundChannel, value: number) {
	if (channel === 'music') stateSound.volumeValueMusic = value;
	if (channel === 'effects') stateSound.volumeValueSoundEffect = value;
}

function rememberedChannelValue(channel: SoundChannel) {
	return channel === 'music' ? rememberedMusicValue : rememberedEffectsValue;
}

function setRememberedChannelValue(channel: SoundChannel, value: number) {
	if (channel === 'music') rememberedMusicValue = value;
	if (channel === 'effects') rememberedEffectsValue = value;
}

export function toggleAllSound() {
	syncHiddenMasterVolume();

	if (isAllSoundOff()) {
		const music = rememberedAllValues.music || rememberedMusicValue || RESTORE_VOLUME_VALUE;
		const effects = rememberedAllValues.effects || rememberedEffectsValue || RESTORE_VOLUME_VALUE;
		stateSound.volumeValueMusic = music;
		stateSound.volumeValueSoundEffect = effects;
		return;
	}

	rememberCurrentValues();
	stateSound.volumeValueMusic = 0;
	stateSound.volumeValueSoundEffect = 0;
}

export function toggleSoundChannel(channel: SoundChannel) {
	syncHiddenMasterVolume();

	const currentValue = getChannelValue(channel);
	if (currentValue <= 0) {
		setChannelValue(channel, rememberedChannelValue(channel) || RESTORE_VOLUME_VALUE);
		return;
	}

	setRememberedChannelValue(channel, currentValue);
	setChannelValue(channel, 0);
}
