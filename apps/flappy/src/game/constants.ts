export const GAME_WIDTH = 1400;
export const GAME_HEIGHT = 1800;

export const BIRD_X = -120;
export const BIRD_RADIUS = 42;
export const BIRD_BASE_Y = 0;
export const BIRD_FLAP_OFFSET = -90;
export const BIRD_FLAP_DURATION = 220;
export const BIRD_GRAVITY = 3500;
export const BIRD_FLAP_IMPULSE = -900;
export const BIRD_MAX_VELOCITY = 1400;
export const BIRD_GRAV_CANCEL = 0.82;
export const BIRD_SPRING_K = 12.0;
export const BIRD_DAMPING_K = 5.0;
export const BIRD_FLAP_DAMPEN_ABOVE = 0.8;
export const BIRD_FLAP_BOOST_BELOW = 1.2;
export const BIRD_AUTO_FLAP_THRESHOLD = 80;
export const BIRD_RECENT_FLAP_WINDOW_MS = 350;
export const PIPE_SNAP_DISTANCE = 220;
export const PIPE_GAP_SAFETY_MARGIN = 24;

export const PIPE_WIDTH = 420;
export const PIPE_GAP = 380;
export const PIPE_GAP_START = 380;
export const PIPE_GAP_END = 80;
export const PIPE_PADDING_X = 160;
export const PIPE_SPACING = 1050;
export const PIPE_INTERVAL_MS = 1800;
export const PIPE_INTERVAL_MS_FAST = 1275;
export const PIPE_SPEED_INCREMENT = 0.18;

export const FRUIT_FLOAT_MS = 600;

export const HUD_MARGIN = 24;

export const COLLISION_FLASH_MS = 260;

// Ground layer
export const GROUND_TILE_HEIGHT = 500; // visible ground strip height
export const GROUND_SURFACE_Y = 405; // top of ground surface (fixed)

// Pipe gap vertical limits
export const PIPE_GAP_GROUND_MARGIN = 300; // min distance from gap bottom to ground surface
export const PIPE_GAP_CEILING_MARGIN = 40; // min distance from gap top to ceiling

// Crash approach tuning
export const CRASH_EASE_POWER = 2.5;
export const CRASH_FLAP_AMP_TOP = 1.35;
export const CRASH_FLAP_DAMP_BOTTOM = 0.3;
export const CRASH_GRAV_CANCEL_MIN = 0.15;

// Crash mode selection thresholds
export const GROUND_Y = GROUND_SURFACE_Y - BIRD_RADIUS; // 363 — bird can't go below ground
export const CRASH_BODY_THRESHOLD = 60; // px outside gap → body mode
export const CRASH_GROUND_VELOCITY = 200; // min downward velocity for ground mode
export const CRASH_GROUND_Y_THRESHOLD = 180; // min Y (below center) for ground mode

// Unreachable crash gap positioning
export const CRASH_GAP_SHRINK = 0.65; // crash pipe gap is 65% of normal
export const CRASH_GAP_MIN_DELTA = 250; // min Y distance from previous pipe gap

// Post-crash fall physics
export const POST_CRASH_ROTATION_SPEED = 3.5;
export const POST_CRASH_MAX_ROTATION = Math.PI / 2;
export const POST_CRASH_BOUNCE_DAMPING = 0.3;

// Edge mode (softened magnetic pull)
export const EDGE_MAGNET_STRENGTH = 300;
export const EDGE_POSITION_PULL_START = 0.65;
export const EDGE_POSITION_PULL_RATE = 0.08;
export const EDGE_FLAP_DAMPEN_START = 0.55;

// ── UI Color Palette ──────────────────────────────────────
export const UI_PIPE_GREEN = 0x4ec04e;
export const UI_PIPE_GREEN_DARK = 0x3a9a3a;
export const UI_GOLD = 0xffd166;
export const UI_GOLD_DARK = 0xccaa52;
export const UI_EARTH_BROWN = 0x8b6914;
export const UI_EARTH_DARK = 0x6b5010;
export const UI_SKY_BLUE = 0x4ab8e8;
export const UI_DANGER_RED = 0xef476f;
export const UI_MUTED = 0x9ca3af;
export const UI_DARK_BG = 0x2a3558;
export const UI_TEXT_WHITE = 0xffffff;
export const UI_TEXT_DARK = 0x1a1a1a;

// ── UI Sizing ─────────────────────────────────────────────
export const UI_BTN_W = 120;
export const UI_BTN_H = 48;
export const UI_BTN_SM_W = 56;
export const UI_BTN_SM_H = 48;
export const UI_BTN_PLAY_W = 160;
export const UI_BTN_PLAY_H = 56;
export const UI_BTN_RADIUS = 14;
export const UI_BTN_SHADOW = 4;
export const UI_PADDING = 16;
export const UI_BOTTOM_BAR_HEIGHT = 120;

export const WIN_LEVEL_THRESHOLDS = {
	SMALL: 2,
	MEDIUM: 10,
	BIG: 50,
	MEGA: 200,
};

export const WIN_LEVELS = {
	NONE: 0 as const,
	SMALL: 1 as const,
	MEDIUM: 2 as const,
	BIG: 3 as const,
	MEGA: 4 as const,
};

/** Gap for each pipe — constant (no progressive narrowing) */
export const gapForPipe = (_index: number, _totalPipes: number): number => {
	return PIPE_GAP_START;
};
