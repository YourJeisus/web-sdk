import { stateI18nDerived } from 'state-shared';

import { i18nDerived as i18nDerivedUiPixi } from 'components-ui-pixi';
import { i18nDerived as i18nDerivedUiHtml } from 'components-ui-html';

export const i18nDerived = {
	...i18nDerivedUiPixi,
	...i18nDerivedUiHtml,
	t: (key: string) => stateI18nDerived.translate(key),
	// Game identity
	flappy: () => stateI18nDerived.translate('FLAPPY'),
	flappyMultiplier: () => stateI18nDerived.translate('FLAPPY_MULTIPLIER'),
	// Buttons
	flap: () => stateI18nDerived.translate('FLAP'),
	speed: () => stateI18nDerived.translate('SPEED'),
	fast: () => stateI18nDerived.translate('FAST'),
	// Modes
	easy: () => stateI18nDerived.translate('EASY'),
	medium: () => stateI18nDerived.translate('MEDIUM'),
	hard: () => stateI18nDerived.translate('HARD'),
	expert: () => stateI18nDerived.translate('EXPERT'),
	// HUD
	mode: () => stateI18nDerived.translate('MODE'),
	multi: () => stateI18nDerived.translate('MULTI'),
	pipes: () => stateI18nDerived.translate('PIPES'),
	fruits: () => stateI18nDerived.translate('FRUITS'),
	// Win labels
	niceWin: () => stateI18nDerived.translate('NICE_WIN'),
	greatWin: () => stateI18nDerived.translate('GREAT_WIN'),
	bigWin: () => stateI18nDerived.translate('BIG_WIN'),
	megaWin: () => stateI18nDerived.translate('MEGA_WIN'),
	totalWin: () => stateI18nDerived.translate('TOTAL_WIN'),
	youWon: () => stateI18nDerived.translate('YOU_WON'),
	// Bonus
	bonus: () => stateI18nDerived.translate('BONUS'),
	pickACard: () => stateI18nDerived.translate('PICK_A_CARD'),
	yourPick: () => stateI18nDerived.translate('YOUR_PICK'),
	tapToContinue: () => stateI18nDerived.translate('TAP_TO_CONTINUE'),
	bonusLabel: () => stateI18nDerived.translate('BONUS_LABEL'),
	// UI Controls
	shield: () => stateI18nDerived.translate('SHIELD'),
	star: () => stateI18nDerived.translate('STAR'),
	buyStar: () => stateI18nDerived.translate('BUY_STAR'),
	buyShield: () => stateI18nDerived.translate('BUY_SHIELD'),
	turbo: () => stateI18nDerived.translate('TURBO'),
	menu: () => stateI18nDerived.translate('MENU'),
	play: () => stateI18nDerived.translate('PLAY'),
	stop: () => stateI18nDerived.translate('STOP'),
	autoSpin: () => stateI18nDerived.translate('AUTO_SPIN'),
	balance: () => stateI18nDerived.translate('BALANCE'),
	win: () => stateI18nDerived.translate('WIN'),
	betLabel: () => stateI18nDerived.translate('BET_LABEL'),
	soundOn: () => stateI18nDerived.translate('SOUND_ON'),
	soundOff: () => stateI18nDerived.translate('SOUND_OFF'),
	// Loading
	loading: () => stateI18nDerived.translate('LOADING'),
	clickToContinue: () => stateI18nDerived.translate('CLICK_TO_CONTINUE'),
};
