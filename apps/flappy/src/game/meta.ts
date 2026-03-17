import type { BetModeMeta, GameRuleData } from 'state-shared';

export const flappyBetModeMeta: BetModeMeta = {
	EASY: {
		mode: 'easy',
		costMultiplier: 1.0,
		type: 'default',
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'EASY',
			dialog: 'Gentle pipes, safer fruit bonuses.',
			button: 'EASY',
			tickerIdle: 'EASY MODE',
			tickerSpin: 'FLY SAFE',
		},
		maxWin: 50,
	},
	MEDIUM: {
		mode: 'medium',
		costMultiplier: 1.0,
		type: 'default',
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'MEDIUM',
			dialog: 'Balanced pipes and fruit bonuses.',
			button: 'MEDIUM',
			tickerIdle: 'MEDIUM MODE',
			tickerSpin: 'GOOD LUCK',
		},
		maxWin: 250,
	},
	HARD: {
		mode: 'hard',
		costMultiplier: 1.0,
		type: 'default',
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'HARD',
			dialog: 'Tighter pipes, bigger rewards.',
			button: 'HARD',
			tickerIdle: 'HARD MODE',
			tickerSpin: 'HOLD ON',
		},
		maxWin: 2500,
	},
	EXPERT: {
		mode: 'expert',
		costMultiplier: 1.0,
		type: 'default',
		parent: '',
		children: '',
		assets: {
			icon: '',
			dialogImage: '',
			dialogVolatility: '',
			volatility: '',
			button: '',
		},
		text: {
			title: 'EXPERT',
			dialog: 'Narrow pipes, rare huge bonuses.',
			button: 'EXPERT',
			tickerIdle: 'EXPERT MODE',
			tickerSpin: 'FULL FOCUS',
		},
		maxWin: 50000,
	},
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
				text: 'The theoretical RTP for all modes is 97%.',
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
				text: 'SHIELD / STAR BUTTONS | Open the buy-bonus flow when the jurisdiction allows it.',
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
					'PIPES: 0.02x–0.30x per pipe (mode dependent). FRUITS: Apple +0.10x, Banana +0.20x, Strawberry +1.00x, Golden Apple +2–5x, Rotten -0.10x, Poison -50% (Expert). Bonus adds a picked prize.',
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
