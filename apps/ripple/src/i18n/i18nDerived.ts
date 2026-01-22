import { stateI18nDerived } from 'state-shared';

import { i18nDerived as i18nDerivedUiPixi } from 'components-ui-pixi';
import { i18nDerived as i18nDerivedUiHtml } from 'components-ui-html';

export const i18nDerived = {
	...i18nDerivedUiPixi,
	...i18nDerivedUiHtml,
	ripple: () => stateI18nDerived.translate('RIPPLE'),
	drop: () => stateI18nDerived.translate('DROP'),
	calm: () => stateI18nDerived.translate('CALM'),
	storm: () => stateI18nDerived.translate('STORM'),
	tsunami: () => stateI18nDerived.translate('TSUNAMI'),
	goldenWave: () => stateI18nDerived.translate('GOLDEN_WAVE'),
	starBonus: () => stateI18nDerived.translate('STAR_BONUS'),
	combo: () => stateI18nDerived.translate('COMBO'),
};
