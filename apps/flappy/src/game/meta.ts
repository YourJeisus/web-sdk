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
			dialog: 'Large gates, smaller multipliers.',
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
			dialog: 'Balanced gates and multipliers.',
			button: 'MEDIUM',
			tickerIdle: 'MEDIUM MODE',
			tickerSpin: 'GOOD LUCK',
		},
		maxWin: 150,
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
			dialog: 'Tight gates, bigger rewards.',
			button: 'HARD',
			tickerIdle: 'HARD MODE',
			tickerSpin: 'HOLD ON',
		},
		maxWin: 400,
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
			dialog: 'Narrow gates, rare huge multipliers.',
			button: 'EXPERT',
			tickerIdle: 'EXPERT MODE',
			tickerSpin: 'FULL FOCUS',
		},
		maxWin: 1000,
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
					'The flight path is pre-determined. Each gate adds its multiplier to your total. If a collision occurs, the round ends.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MULTIPLIERS',
				text:
					'Gate multipliers are additive. Total win equals play amount × (sum of passed gate multipliers).',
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
				text: 'Large gates, smaller multipliers. Max win 50x.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MEDIUM',
				text: 'Balanced risk and reward. Max win 150x.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'HARD',
				text: 'Tight gates, bigger rewards. Max win 400x.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
			{
				title: 'EXPERT',
				text: 'Narrow gates, rare huge multipliers. Max win 1000x.',
				image: '',
				imagePosition: 'left',
				row: 3,
				column: 0,
			},
		],
	},
	{
		title: 'USER INTERFACE GUIDE',
		rows: 4,
		columns: 1,
		containers: [
			{
				title: 'PLAY',
				text: 'PLAY BUTTON | Starts a round.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'FLAP',
				text: 'FLAP BUTTON | Visual only, does not affect outcome.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'SPEED',
				text: 'SPEED BUTTON | Toggles faster animations.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
			{
				title: 'SOUND',
				text: 'SOUND BUTTON | Mute or unmute game audio.',
				image: '',
				imagePosition: 'left',
				row: 3,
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
				title: 'GATE MULTIPLIERS',
				text:
					'EASY: 1.05x–2x | MEDIUM: 1.1x–5x | HARD: 1.2x–12x | EXPERT: 1.5x–1000x',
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
