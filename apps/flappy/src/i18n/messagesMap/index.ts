import { mergeMessagesMaps } from 'utils-shared/i18n';
import { messagesMap as messagesMapUiPixi } from 'components-ui-pixi';
import { messagesMap as messagesMapUiHtml } from 'components-ui-html';

import en from './en';
import sweepsEn from './sweeps_en';
import zh from './zh';
import pt from './pt';
import es from './es';
import ru from './ru';
import tr from './tr';

const messagesMapGame = {
	en,
	sweeps_en: sweepsEn,
	zh,
	pt,
	es,
	ru,
	tr,
};

const messagesMap = mergeMessagesMaps([messagesMapGame, messagesMapUiPixi, messagesMapUiHtml]);

export default messagesMap;
