import { mergeMessagesMaps } from 'utils-shared/i18n';
import { messagesMap as messagesMapUiPixi } from 'components-ui-pixi';
import { messagesMap as messagesMapUiHtml } from 'components-ui-html';

import { baseMessages, socialMessages } from './catalog';

const socialMessagesMap = Object.fromEntries(
	Object.entries(socialMessages).map(([lang, messages]) => [`sweeps_${lang}`, messages]),
);

const messagesMapGame = {
	...baseMessages,
	po: baseMessages.pl,
	...socialMessagesMap,
	sweeps_po: socialMessages.pl,
};

const messagesMap = mergeMessagesMaps([messagesMapGame, messagesMapUiPixi, messagesMapUiHtml]);

export default messagesMap;
