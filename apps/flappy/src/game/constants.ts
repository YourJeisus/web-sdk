export const GAME_WIDTH = 1400;
export const GAME_HEIGHT = 700;

export const BIRD_X = -120;
export const BIRD_BASE_Y = 0;
export const BIRD_FLAP_OFFSET = -90;
export const BIRD_FLAP_DURATION = 220;
export const BIRD_GRAVITY = 1500;
export const BIRD_FLAP_IMPULSE = -560;
export const BIRD_MAX_VELOCITY = 900;
export const BIRD_GRAV_CANCEL = 0.75;
export const BIRD_SPRING_K = 8.0;
export const BIRD_DAMPING_K = 3.5;
export const BIRD_FLAP_DAMPEN_ABOVE = 0.8;
export const BIRD_FLAP_BOOST_BELOW = 1.2;
export const BIRD_AUTO_FLAP_THRESHOLD = 80;
export const BIRD_RECENT_FLAP_WINDOW_MS = 350;
export const PIPE_SNAP_DISTANCE = 220;
export const PIPE_GAP_SAFETY_MARGIN = 24;

export const PIPE_WIDTH = 120;
export const PIPE_GAP = 280;
export const PIPE_PADDING_X = 140;
export const PIPE_SPACING = GAME_WIDTH;
export const PIPE_INTERVAL_MS = 3600;
export const PIPE_INTERVAL_MS_FAST = 2550;
export const PIPE_SPEED_INCREMENT = 0.06;

export const FRUIT_FLOAT_MS = 600;

export const HUD_MARGIN = 24;

export const COLLISION_FLASH_MS = 260;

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
