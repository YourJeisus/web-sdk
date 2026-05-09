import type { BetModeMeta, GameRuleData } from 'state-shared';

const modeCopy = {
	easy: {
		title: 'EASY',
		dialog: 'Gentle pipes, safer fruit bonuses.',
		button: 'EASY',
		tickerIdle: 'EASY MODE',
		tickerSpin: 'FLY SAFE',
		maxWin: 75,
	},
	medium: {
		title: 'MEDIUM',
		dialog: 'Balanced pipes and fruit bonuses.',
		button: 'MEDIUM',
		tickerIdle: 'MEDIUM MODE',
		tickerSpin: 'GOOD LUCK',
		maxWin: 500,
	},
	hard: {
		title: 'HARD',
		dialog: 'Tighter pipes, bigger rewards.',
		button: 'HARD',
		tickerIdle: 'HARD MODE',
		tickerSpin: 'HOLD ON',
		maxWin: 5000,
	},
	expert: {
		title: 'EXPERT',
		dialog: 'Narrow pipes, rare huge bonuses.',
		button: 'EXPERT',
		tickerIdle: 'EXPERT MODE',
		tickerSpin: 'FULL FOCUS',
		maxWin: 25000,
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
	easy_star: 6.52,
	easy_shield: 2.66,
	medium_star: 19.27,
	medium_shield: 2.23,
	hard_star: 52.18,
	hard_shield: 3.25,
	expert_star: 105.12,
	expert_shield: 6.0,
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
				? `Opens the Star feature in ${modeCopy[mode].title} difficulty with a server-side card reveal.`
				: `Opens a Shield in ${modeCopy[mode].title} difficulty; one pipe crash is absorbed and flight resumes.`,
			description: isStar ? 'Star card reveal feature.' : 'Shield extra life feature.',
			button: 'PLAY',
			tickerIdle: 'READY',
			tickerSpin: isStar ? 'STAR FEATURE ACTIVE' : 'SHIELD FEATURE ACTIVE',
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
				text: 'The final win is selected from the server result book first. The client visualizes the pre-generated pipe, fruit, shield, and star events.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MULTIPLIERS',
				text: 'Pipes provide the base flight curve. Fruits and feature events are generated cap-aware so visible bonuses do not imply impossible win amounts.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'RTP',
				text: 'The theoretical RTP target remains 97.00% for base modes and 96.50% for feature modes after the 25,000x Expert cap retune.',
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
				text: 'Low volatility. 6 pipes. Max win 75x.',
				image: '',
				imagePosition: 'left',
				row: 0,
				column: 0,
			},
			{
				title: 'MEDIUM',
				text: 'Medium volatility. 8 pipes. Max win 500x.',
				image: '',
				imagePosition: 'left',
				row: 1,
				column: 0,
			},
			{
				title: 'HARD',
				text: 'High volatility. 10 pipes. Max win 5000x.',
				image: '',
				imagePosition: 'left',
				row: 2,
				column: 0,
			},
			{
				title: 'EXPERT',
				text: 'Narrow pipes, rare huge bonuses. Max win 25000x.',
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
				text: 'SHIELD / STAR BUTTONS | Open the selected feature for the active difficulty when the jurisdiction allows it.',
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
				text: 'BOTTOM BAR | Decrease/increase the play amount and start or stop the round.',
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
		title: 'WIN VALUES',
		rows: 1,
		columns: 1,
		containers: [
			{
				title: 'PIPE + FRUIT VALUES',
				text: 'PIPES: Easy x1.05–x1.35, Medium x1.07–x1.78, Hard x1.10–x2.40, Expert x1.15–x3.00. FRUITS: Apple x1.04–x1.05, Banana x1.08–x1.10, Cherry x1.15–x1.25, Strawberry x1.30–x1.50, Blueberry x1.60–x2.20, Golden Fruit up to x50, Rotten x0.90–x0.80, Poison x0.60–x0.50. Star costs: Easy x6.52, Medium x19.27, Hard x52.18, Expert x105.12. Shield costs: Easy x2.66, Medium x2.23, Hard x3.25, Expert x6.00. Pipe/fruit ranges, controls, and game flow are unchanged by the Expert cap retune.',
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
