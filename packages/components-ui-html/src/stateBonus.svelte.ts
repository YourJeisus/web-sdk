import { stateMeta } from 'state-shared';

export const stateBonus = $state({
	selectedBetModeKey: 'BASE',
	buyBonusModal: null as null | { name: 'buyBonus'; buyKind?: string; parentMode?: string },
});

export const stateBonusDerived = {
	selectedBetModeData: () =>
		stateMeta.betModeMeta[stateBonus.selectedBetModeKey] ??
		stateMeta.betModeMeta[stateBonus.selectedBetModeKey.toUpperCase()] ??
		stateMeta.betModeMeta[stateBonus.selectedBetModeKey.toLowerCase()],
};
