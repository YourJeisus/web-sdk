export type FlappyViewportTier =
	| 'desktop'
	| 'laptop'
	| 'popout'
	| 'ultra-short'
	| 'mobile-l'
	| 'mobile-m'
	| 'mobile-s';

export type DifficultyLayoutVariant = 'stack' | 'grid';

export interface DifficultyUiProfile {
	variant: DifficultyLayoutVariant;
	buttonWidth: number;
	buttonHeight: number;
	gap: number;
	columnGap: number;
	fontSize: number;
	labelFontSize: number;
	labelGap: number;
	sectionGap: number;
	leftInset: number;
	bottomInset: number;
}

export interface UtilityUiProfile {
	buttonWidth: number;
	buttonHeight: number;
	gap: number;
	menuFontSize: number;
	soundFontSize: number;
	edgeInset: number;
	bottomInset: number;
}

export interface FlappyUiViewportProfile {
	tier: FlappyViewportTier;
	isPortrait: boolean;
	isPortraitMobile: boolean;
	isUltraShort: boolean;
	difficulty: DifficultyUiProfile;
	utility: UtilityUiProfile;
}

const makeProfile = (
	tier: FlappyViewportTier,
	isPortrait: boolean,
	difficulty: DifficultyUiProfile,
	utility: UtilityUiProfile,
): FlappyUiViewportProfile => ({
	tier,
	isPortrait,
	isPortraitMobile: isPortrait && tier.startsWith('mobile'),
	isUltraShort: tier === 'ultra-short',
	difficulty,
	utility,
});

export const getFlappyUiViewportProfile = (
	width: number,
	height: number,
): FlappyUiViewportProfile => {
	const isPortrait = height > width;

	if (!isPortrait) {
		if (height < 260 || width <= 420) {
			return makeProfile(
				'ultra-short',
				false,
				{
					variant: 'grid',
					buttonWidth: 78,
					buttonHeight: 22,
					gap: 4,
					columnGap: 6,
					fontSize: 9,
					labelFontSize: 6,
					labelGap: 11,
					sectionGap: 14,
					leftInset: 8,
					bottomInset: 6,
				},
				{
					buttonWidth: 28,
					buttonHeight: 24,
					gap: 4,
					menuFontSize: 12,
					soundFontSize: 10,
					edgeInset: 6,
					bottomInset: 8,
				},
			);
		}

		if (width <= 860 || height < 500) {
			return makeProfile(
				'popout',
				false,
				{
					variant: 'stack',
					buttonWidth: 96,
					buttonHeight: 30,
					gap: 6,
					columnGap: 0,
					fontSize: 12,
					labelFontSize: 8,
					labelGap: 14,
					sectionGap: 22,
					leftInset: 10,
					bottomInset: 10,
				},
				{
					buttonWidth: 36,
					buttonHeight: 30,
					gap: 6,
					menuFontSize: 14,
					soundFontSize: 12,
					edgeInset: 10,
					bottomInset: 10,
				},
			);
		}

		if (width < 1180 || height < 620) {
			return makeProfile(
				'laptop',
				false,
				{
					variant: 'stack',
					buttonWidth: 110,
					buttonHeight: 34,
					gap: 7,
					columnGap: 0,
					fontSize: 14,
					labelFontSize: 8,
					labelGap: 15,
					sectionGap: 24,
					leftInset: 16,
					bottomInset: 12,
				},
				{
					buttonWidth: 42,
					buttonHeight: 36,
					gap: 7,
					menuFontSize: 16,
					soundFontSize: 13,
					edgeInset: 14,
					bottomInset: 12,
				},
			);
		}

		return makeProfile(
			'desktop',
			false,
			{
				variant: 'stack',
				buttonWidth: 118,
				buttonHeight: 36,
				gap: 8,
				columnGap: 0,
				fontSize: 15,
				labelFontSize: 9,
				labelGap: 16,
				sectionGap: 26,
				leftInset: 18,
				bottomInset: 14,
			},
			{
				buttonWidth: 46,
				buttonHeight: 40,
				gap: 8,
				menuFontSize: 18,
				soundFontSize: 14,
				edgeInset: 16,
				bottomInset: 14,
			},
		);
	}

	if (width <= 340) {
		return makeProfile(
			'mobile-s',
			true,
			{
				variant: 'grid',
				buttonWidth: 74,
				buttonHeight: 30,
				gap: 6,
				columnGap: 8,
				fontSize: 10,
				labelFontSize: 7,
				labelGap: 13,
				sectionGap: 16,
				leftInset: 8,
				bottomInset: 8,
			},
			{
				buttonWidth: 34,
				buttonHeight: 30,
				gap: 6,
				menuFontSize: 14,
				soundFontSize: 10,
				edgeInset: 8,
				bottomInset: 10,
			},
		);
	}

	if (width <= 390) {
		return makeProfile(
			'mobile-m',
			true,
			{
				variant: 'grid',
				buttonWidth: 80,
				buttonHeight: 32,
				gap: 7,
				columnGap: 8,
				fontSize: 11,
				labelFontSize: 8,
				labelGap: 14,
				sectionGap: 18,
				leftInset: 10,
				bottomInset: 9,
			},
			{
				buttonWidth: 36,
				buttonHeight: 32,
				gap: 7,
				menuFontSize: 15,
				soundFontSize: 11,
				edgeInset: 10,
				bottomInset: 10,
			},
		);
	}

	return makeProfile(
		'mobile-l',
		true,
		{
			variant: 'grid',
			buttonWidth: 88,
			buttonHeight: 34,
			gap: 8,
			columnGap: 10,
			fontSize: 12,
			labelFontSize: 8,
			labelGap: 15,
			sectionGap: 20,
			leftInset: 12,
			bottomInset: 10,
		},
		{
			buttonWidth: 38,
			buttonHeight: 34,
			gap: 8,
			menuFontSize: 16,
			soundFontSize: 12,
			edgeInset: 12,
			bottomInset: 12,
		},
	);
};
