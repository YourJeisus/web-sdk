import type { BetModeMeta, GameRuleData } from 'state-shared';

const modeCopy = {
	easy: {
		title: 'EASY',
		dialog: 'Gentle pipes, safer fruit bonuses.',
		button: 'EASY',
		tickerIdle: 'EASY MODE',
		tickerSpin: 'FLY SAFE',
		maxWin: 50,
	},
	medium: {
		title: 'MEDIUM',
		dialog: 'Balanced pipes and fruit bonuses.',
		button: 'MEDIUM',
		tickerIdle: 'MEDIUM MODE',
		tickerSpin: 'GOOD LUCK',
		maxWin: 250,
	},
	hard: {
		title: 'HARD',
		dialog: 'Tighter pipes, bigger rewards.',
		button: 'HARD',
		tickerIdle: 'HARD MODE',
		tickerSpin: 'HOLD ON',
		maxWin: 2500,
	},
	expert: {
		title: 'EXPERT',
		dialog: 'Narrow pipes, rare huge bonuses.',
		button: 'EXPERT',
		tickerIdle: 'EXPERT MODE',
		tickerSpin: 'FULL FOCUS',
		maxWin: 50000,
	},
} as const;

const emptyAssets = {
	icon: '',
	dialogImage: '',
	dialogVolatility: '',
	volatility: '',
	button: '',
};

const buyCosts = {
	easy_star: 2.86,
	easy_shield: 2.29,
	medium_star: 3.23,
	medium_shield: 4.01,
	hard_star: 3.84,
	hard_shield: 5.35,
	expert_star: 3.86,
	expert_shield: 6.15,
} as const;

const defaultMode = (mode: keyof typeof modeCopy) => {
	const { maxWin, ...text } = modeCopy[mode];
	return {
		mode,
		costMultiplier: 1.0,
		type: 'default' as const,
		parent: '',
		children: '',
		assets: emptyAssets,
		text,
		maxWin,
	};
};

const buyMode = (
	mode: keyof typeof modeCopy,
	feature: 'star' | 'shield',
	costMultiplier: number,
) => {
	const isStar = feature === 'star';
	const title = `${modeCopy[mode].title} ${isStar ? 'STAR' : 'SHIELD'}`;
	return {
		mode: `${mode}_${feature}`,
		costMultiplier,
		type: 'buy' as const,
		parent: mode,
		children: feature,
		assets: emptyAssets,
		text: {
			title,
			dialog: isStar
				? `Guarantees the Star bonus game in ${modeCopy[mode].title} difficulty.`
				: `Guarantees a Shield in ${modeCopy[mode].title} difficulty; the first crash is absorbed and flight resumes.`,
			description: isStar ? 'Guaranteed Star bonus mini-game.' : 'Guaranteed Shield extra life.',
			button: 'BUY',
			tickerIdle: 'PLACE YOUR BET',
			tickerSpin: isStar ? 'STAR BUY ACTIVE' : 'SHIELD BUY ACTIVE',
			betAmountLabel: title,
		},
		maxWin: modeCopy[mode].maxWin,
	};
};

export const flappyBetModeMeta: BetModeMeta = {
	EASY: defaultMode('easy'),
	MEDIUM: defaultMode('medium'),
	HARD: defaultMode('hard'),
	EXPERT: defaultMode('expert'),
	EASY_STAR: buyMode('easy', 'star', buyCosts.easy_star),
	MEDIUM_STAR: buyMode('medium', 'star', buyCosts.medium_star),
	HARD_STAR: buyMode('hard', 'star', buyCosts.hard_star),
	EXPERT_STAR: buyMode('expert', 'star', buyCosts.expert_star),
	EASY_SHIELD: buyMode('easy', 'shield', buyCosts.easy_shield),
	MEDIUM_SHIELD: buyMode('medium', 'shield', buyCosts.medium_shield),
	HARD_SHIELD: buyMode('hard', 'shield', buyCosts.hard_shield),
	EXPERT_SHIELD: buyMode('expert', 'shield', buyCosts.expert_shield),
};

const gameRules: GameRuleData[] = [
	{
		title: 'GAME RULES',
		rows: 3,
		columns: 1,
		containers: [
			{
				title: 'FLIGHT',
				text:
					'The flight path is pre-determined. Each pipe multiplies the current multiplier. Fruits and bonuses multiply (or reduce) the total.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MULTIPLIERS',
				text:
					'Pipes and fruits are multiplicative. Total win equals play amount × (product of pipe factors and fruit/bonus multipliers).',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'RTP',
				text: 'The theoretical RTP target for all modes and buy features is 96%.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
		],
	},
	{
		title: 'MODES',
		rows: 4,
		columns: 1,
		containers: [
			{
				title: 'EASY',
				text: 'Gentle pipes, safer fruit bonuses. Max win 50x.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MEDIUM',
				text: 'Balanced risk and reward. Max win 250x.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'HARD',
				text: 'Tighter pipes, bigger rewards. Max win 2500x.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
			{
				title: 'EXPERT',
				text: 'Narrow pipes, rare huge bonuses. Max win 50000x.',
				image: '',
				imagePosition: 'left',
				row: 3,
				column: 0,
			},
		],
	},
	{
		title: 'USER INTERFACE GUIDE',
		rows: 5,
		columns: 1,
		containers: [
			{
				title: 'SETTINGS',
				text: 'MENU BUTTON | Opens the settings modal for volume controls.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'SOUND',
				text: 'SOUND BUTTON | Quick mute/unmute toggle for master audio.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'BONUS BUY',
				text: 'SHIELD / STAR BUTTONS | Buy the selected feature for the active difficulty when the jurisdiction allows it.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
			{
				title: 'AUTO / TURBO',
				text: 'AUTO BUTTON | Opens autoplay settings. TURBO BUTTON | Toggles faster round animation.',
				image: '',
				imagePosition: 'left',
				row: 3,
				column: 0,
			},
			{
				title: 'BET CONTROLS',
				text: 'BOTTOM BAR | Decrease/increase bet and start or stop the round.',
				image: '',
				imagePosition: 'left',
				row: 4,
				column: 0,
			},
		],
	},
];

const payTable: GameRuleData[] = [
	{
		title: 'PAYTABLE',
		rows: 1,
		columns: 1,
		containers: [
			{
				title: 'PIPE + FRUIT VALUES',
				text:
					'PIPES: x1.10–x10.00 by difficulty and pipe index. FRUITS: Apple x1.15, Banana x1.30, Cherry x1.60, Strawberry x2.00, Blueberry x3.00, Golden Apple x5.00, Rotten x0.80, Poison x0.50. Shield is x1.00 plus one absorbed crash; Star is x1.00 plus a picked bonus prize.',
				image: '',
				imagePosition: 'top',
				row: 0,
				column: 0,
			},
		],
	},
];

export const flappyGameRuleMeta = {
	gameRules,
	payTable,
	splashScreen: [],
};
