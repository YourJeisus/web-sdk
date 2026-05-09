import { stateI18n } from 'state-shared';

import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
import { stateBet } from 'state-shared';

const NO_LOCALISATION_CURRENCY_MAP: Record<string, string> = {
	XGC: 'GC',
	XSC: 'SC',
};

// bookEventAmount: is the amount or win numbers in the events of books, e.g. the amount in setTotalWin bookEvent
// {
// 	"index": 3,
// 	"type": "setTotalWin",
// 	"amount": 100
// },
// if betting on $1,   100 bookEventAmount equals to $1.    betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $1,    50 bookEventAmount equals to $0.5.  betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5
// if betting on $0.5, 100 bookEventAmount equals to $0.5.  betAmountMultiplier is (100 / BOOK_AMOUNT_MULTIPLIER =) 1
// if betting on $0.5,  50 bookEventAmount equals to $0.25. betAmountMultiplier is ( 50 / BOOK_AMOUNT_MULTIPLIER =) 0.5

export const bookEventAmountToBetAmountMultiplier = (bookEventAmount: number) =>
	bookEventAmount / BOOK_AMOUNT_MULTIPLIER;

export const bookEventAmountToNormalisedAmount = (bookEventAmount: number) => {
	const betAmountMultiplier = bookEventAmountToBetAmountMultiplier(bookEventAmount);
	return stateBet.wageredBetAmount * betAmountMultiplier;
};

export const numberToFloat = (value: number) => Number.parseFloat(`${value}`);

const currencyFractionDigits = () => {
	try {
		return new Intl.NumberFormat(stateI18n.i18n.locale || 'en', {
			style: 'currency',
			currency: stateBet.currency,
		}).resolvedOptions().maximumFractionDigits;
	} catch {
		return 2;
	}
};

export const numberToCurrencyString = (value: number) => {
	if (stateBet.currency in NO_LOCALISATION_CURRENCY_MAP) {
		return `${NO_LOCALISATION_CURRENCY_MAP[stateBet.currency]} ${numberToFloat(value).toFixed(2)}`;
	}

	const fractionDigits = currencyFractionDigits();

	return stateI18n.i18n.number(value, {
		minimumFractionDigits: fractionDigits,
		maximumFractionDigits: fractionDigits,
		style: 'currency',
		currency: stateBet.currency,
		// numberingSystem: 'latn',
	});
};

const trimCompactZeros = (value: string) => value.replace(/\.0+$|(\.\d*[1-9])0+$/, '$1');

export const numberToCompactString = (value: number, fractionDigits = 2) => {
	const sign = value < 0 ? '-' : '';
	const abs = Math.abs(value);
	const safeFractionDigits = Math.max(0, Math.min(6, Math.trunc(fractionDigits)));

	const formatScaled = (scaled: number) => {
		if (scaled >= 100) return Math.round(scaled).toString();
		if (scaled >= 10) return trimCompactZeros(scaled.toFixed(1));
		return trimCompactZeros(scaled.toFixed(2));
	};

	if (abs >= 1_000_000) return `${sign}${formatScaled(abs / 1_000_000)}M`;
	if (abs >= 1_000) return `${sign}${formatScaled(abs / 1_000)}K`;
	return numberToFloat(value).toFixed(safeFractionDigits);
};

export const numberToCompactCurrencyString = (value: number) => {
	const compactValue = numberToCompactString(value, currencyFractionDigits());

	if (stateBet.currency in NO_LOCALISATION_CURRENCY_MAP) {
		return `${NO_LOCALISATION_CURRENCY_MAP[stateBet.currency]} ${compactValue}`;
	}

	try {
		const parts = new Intl.NumberFormat(stateI18n.i18n.locale || 'en', {
			style: 'currency',
			currency: stateBet.currency,
			currencyDisplay: 'narrowSymbol',
			minimumFractionDigits: 0,
			maximumFractionDigits: 0,
		}).formatToParts(0);
		const currencyIndex = parts.findIndex((part) => part.type === 'currency');
		const numberIndex = parts.findIndex((part) => part.type === 'integer');
		const currencyPart = parts[currencyIndex]?.value || stateBet.currency;

		if (currencyIndex >= 0 && numberIndex >= 0 && currencyIndex < numberIndex) {
			return `${currencyPart}${compactValue}`;
		}

		return `${compactValue} ${currencyPart}`;
	} catch {
		return `${compactValue} ${stateBet.currency}`;
	}
};

export const bookEventAmountToCurrencyString = (bookEventAmount: number) => {
	const normalisedAmount = bookEventAmountToNormalisedAmount(bookEventAmount);
	return numberToCurrencyString(normalisedAmount);
};
