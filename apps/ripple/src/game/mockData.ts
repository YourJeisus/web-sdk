/**
 * RIPPLE Mock Data Generator
 *
 * Generates realistic demo data for testing animations without RGS connection.
 *
 * NEW ARCHITECTURE (Zone-Based):
 * - Server (Math Engine) provides: zone-based islands + collected IDs + payout
 * - Frontend uses player input (drop point, force) to place islands convincingly
 * - This separates outcome determination from visualization
 */

import type {
	BookEvent,
	BookEventReveal,
	BookEventServerReveal,
	BookEventWaveAnimation,
	BookEventIslandMovement,
	BookEventCollectIslands,
	BookEventSetWin,
	BookEventFinalWin,
	IslandData,
	IslandType,
	IslandZone,
	ServerIslandData,
	GameMode,
	Position,
	MovementData,
} from './typesBookEvent';
import { processServerReveal } from './islandPlacementEngine';
import { GRID } from './constants';

// Random number helper
const random = (min: number, max: number) => Math.random() * (max - min) + min;
const randomInt = (min: number, max: number) => Math.floor(random(min, max + 1));
const randomChoice = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Island type weights (matching math engine)
const ISLAND_TYPES: { type: IslandType; weight: number; valueRange: [number, number] }[] = [
	{ type: 'COIN', weight: 50, valueRange: [0.03, 0.19] },
	{ type: 'GOLD', weight: 30, valueRange: [0.1, 0.7] },
	{ type: 'DIAMOND', weight: 10, valueRange: [0.5, 5.0] },
	{ type: 'STAR', weight: 5, valueRange: [2.0, 2.0] },
	{ type: 'CHEST', weight: 3, valueRange: [2.0, 20.0] },
	{ type: 'ANCHOR', weight: 2, valueRange: [0, 0] },
];

// Select random island type based on weights
function selectIslandType(): { type: IslandType; valueRange: [number, number] } {
	const totalWeight = ISLAND_TYPES.reduce((sum, t) => sum + t.weight, 0);
	let rand = Math.random() * totalWeight;

	for (const island of ISLAND_TYPES) {
		rand -= island.weight;
		if (rand <= 0) {
			return { type: island.type, valueRange: island.valueRange };
		}
	}
	return ISLAND_TYPES[0];
}

// Zone distribution weights (near = easy to collect, far = hard)
const ZONE_WEIGHTS: { zone: IslandZone; weight: number }[] = [
	{ zone: 'near', weight: 30 },
	{ zone: 'mid', weight: 45 },
	{ zone: 'far', weight: 25 },
];

// Select random zone based on weights
function selectZone(): IslandZone {
	const totalWeight = ZONE_WEIGHTS.reduce((sum, z) => sum + z.weight, 0);
	let rand = Math.random() * totalWeight;

	for (const z of ZONE_WEIGHTS) {
		rand -= z.weight;
		if (rand <= 0) {
			return z.zone;
		}
	}
	return 'mid';
}

/**
 * Collection probability by zone
 * These approximate what the real Math Engine would calculate
 */
const ZONE_COLLECTION_CHANCE: Record<IslandZone, number> = {
	near: 0.7, // 70% chance to collect islands in near zone
	mid: 0.4, // 40% chance for mid zone
	far: 0.15, // 15% chance for far zone
};

// Generate non-overlapping position
function generatePosition(existingPositions: Position[], minDistance: number = 80): Position {
	const margin = 60;
	let attempts = 0;
	const maxAttempts = 100;

	while (attempts < maxAttempts) {
		const pos = {
			x: random(margin, GRID.WIDTH - margin),
			y: random(GRID.OPPONENT_SHORE_Y + margin, GRID.PLAYER_SHORE_Y - margin),
		};

		const hasCollision = existingPositions.some((existing) => {
			const dx = pos.x - existing.x;
			const dy = pos.y - existing.y;
			return Math.sqrt(dx * dx + dy * dy) < minDistance;
		});

		if (!hasCollision) {
			return pos;
		}
		attempts++;
	}

	// Fallback - return random position
	return {
		x: random(margin, GRID.WIDTH - margin),
		y: random(GRID.OPPONENT_SHORE_Y + margin, GRID.PLAYER_SHORE_Y - margin),
	};
}

// Generate islands for a round
function generateIslands(count: number): IslandData[] {
	const islands: IslandData[] = [];
	const positions: Position[] = [];

	for (let i = 0; i < count; i++) {
		const { type, valueRange } = selectIslandType();
		const position = generatePosition(positions);
		positions.push(position);

		islands.push({
			id: `island_${i}`,
			type,
			position,
			value: Number(random(valueRange[0], valueRange[1]).toFixed(2)),
		});
	}

	return islands;
}

// Calculate wave physics (simplified version of math engine)
function calculateMovements(
	islands: IslandData[],
	dropPoint: Position,
	force: number
): { movements: MovementData[]; collected: IslandData[] } {
	const movements: MovementData[] = [];
	const collected: IslandData[] = [];

	const masses: Record<IslandType, number> = {
		COIN: 1.0,
		GOLD: 2.5,
		DIAMOND: 5.0,
		STAR: 1.5,
		CHEST: 2.0,
		ANCHOR: Infinity,
	};

	for (const island of islands) {
		const dx = island.position.x - dropPoint.x;
		const dy = island.position.y - dropPoint.y;
		const distance = Math.sqrt(dx * dx + dy * dy);

		// Wave force calculation (matching math engine)
		const waveForce = (force * 3020) / (distance + 10);
		const mass = masses[island.type];

		// Calculate displacement
		let displacement = 0;
		if (mass !== Infinity) {
			const variance = random(0.85, 1.15);
			displacement = (waveForce / mass) * variance;
		}

		// Direction: push away from drop point, but bias toward player shore
		const angle = Math.atan2(dy, dx);
		const pushX = Math.cos(angle) * displacement * 0.3;
		const pushY = displacement; // Main push is downward

		const endPosition = {
			x: Math.max(0, Math.min(GRID.WIDTH, island.position.x + pushX)),
			y: Math.min(GRID.HEIGHT, island.position.y + pushY),
		};

		const isCollected = endPosition.y >= GRID.PLAYER_SHORE_Y;
		const isLost = endPosition.y <= GRID.OPPONENT_SHORE_Y || endPosition.x <= 0 || endPosition.x >= GRID.WIDTH;

		movements.push({
			id: island.id,
			startPosition: island.position,
			endPosition,
			collected: isCollected,
			lost: isLost,
		});

		if (isCollected) {
			collected.push(island);
		}
	}

	return { movements, collected };
}

// Calculate payout from collected islands
function calculatePayout(collected: IslandData[], isGoldenWave: boolean): { total: number; winLevel: 0 | 1 | 2 | 3 | 4 } {
	if (collected.length === 0) {
		return { total: 0, winLevel: 0 };
	}

	let total = 0;
	let hasStar = false;
	let diamondCount = 0;
	let chestCount = 0;

	for (const island of collected) {
		if (island.type === 'STAR') {
			hasStar = true;
		} else {
			total += island.value;
			if (island.type === 'DIAMOND') diamondCount++;
			if (island.type === 'CHEST') chestCount++;
		}
	}

	// Apply multipliers
	if (hasStar) total *= 2;
	if (diamondCount >= 3) total *= 5;
	if (chestCount >= 2) total *= 10;
	if (isGoldenWave) total *= 10;

	// Cap at max win
	total = Math.min(total, 5000);

	// Determine win level
	let winLevel: 0 | 1 | 2 | 3 | 4 = 0;
	if (total >= 200) winLevel = 4;
	else if (total >= 50) winLevel = 3;
	else if (total >= 10) winLevel = 2;
	else if (total >= 2) winLevel = 1;

	return { total: Number(total.toFixed(2)), winLevel };
}

/**
 * Generate only the islands for interactive demo mode
 */
export function generateDemoIslands(options?: {
	mode?: GameMode;
	islandCount?: number;
}): { islands: IslandData[]; mode: GameMode } {
	const mode: GameMode = options?.mode || randomChoice(['calm', 'storm', 'tsunami']);

	const modeConfig = {
		calm: { islandRange: [8, 10] as [number, number] },
		storm: { islandRange: [10, 13] as [number, number] },
		tsunami: { islandRange: [12, 15] as [number, number] },
	};

	const config = modeConfig[mode];
	const islandCount = options?.islandCount || randomInt(config.islandRange[0], config.islandRange[1]);
	const islands = generateIslands(islandCount);

	return { islands, mode };
}

/**
 * Generate events from pre-generated islands and user input
 */
export function generateDemoEventsFromInput(options: {
	islands: IslandData[];
	dropPoint: Position;
	force: number;
	mode: GameMode;
	forceGoldenWave?: boolean;
}): BookEvent[] {
	const { islands, dropPoint, force, mode } = options;
	const isGoldenWave = options.forceGoldenWave || Math.random() < 0.008;

	// Calculate physics
	const { movements, collected } = calculateMovements(islands, dropPoint, force);

	// Calculate payout
	const { total, winLevel } = calculatePayout(collected, isGoldenWave);

	// Check for combos
	const hasStar = collected.some((i) => i.type === 'STAR');
	const diamondCount = collected.filter((i) => i.type === 'DIAMOND').length;
	const chestCount = collected.filter((i) => i.type === 'CHEST').length;

	let comboMultiplier = 1;
	let comboType: string | undefined;
	if (diamondCount >= 3) {
		comboMultiplier = 5;
		comboType = 'diamond_trio';
	} else if (chestCount >= 2) {
		comboMultiplier = 10;
		comboType = 'chest_pair';
	} else if (hasStar && chestCount >= 1) {
		comboMultiplier = 3;
		comboType = 'star_chest';
	}

	// Build event sequence (starting from waveAnimation, islands already revealed)
	const events: BookEvent[] = [];

	// 1. Wave animation event
	const waveEvent: BookEventWaveAnimation = {
		type: 'waveAnimation',
		index: 0,
		origin: dropPoint,
		maxRadius: 600,
		duration: 2000,
		isGoldenWave,
	};
	events.push(waveEvent);

	// 2. Island movement event
	const movementEvent: BookEventIslandMovement = {
		type: 'islandMovement',
		index: 1,
		movements,
	};
	events.push(movementEvent);

	// 3. Collect islands event
	const collectEvent: BookEventCollectIslands = {
		type: 'collectIslands',
		index: 2,
		collected: collected.map((i) => ({ id: i.id, type: i.type, value: i.value })),
		starBonus: hasStar,
		goldenWave: isGoldenWave,
		comboMultiplier,
		comboType: comboType as any,
	};
	events.push(collectEvent);

	// 4. Set win event (if there's a win)
	if (total > 0) {
		const setWinEvent: BookEventSetWin = {
			type: 'setWin',
			index: 3,
			amount: Math.round(total * 100),
			winLevel,
		};
		events.push(setWinEvent);
	}

	// 5. Final win event
	const finalWinEvent: BookEventFinalWin = {
		type: 'finalWin',
		index: 4,
		amount: Math.round(total * 100),
	};
	events.push(finalWinEvent);

	return events;
}

/**
 * Generate a complete demo round with all book events
 */
export function generateDemoRound(options?: {
	mode?: GameMode;
	forceGoldenWave?: boolean;
	islandCount?: number;
}): BookEvent[] {
	const mode: GameMode = options?.mode || randomChoice(['calm', 'storm', 'tsunami']);

	// Mode-specific settings
	const modeConfig = {
		calm: { islandRange: [8, 10], forceRange: [5, 7] },
		storm: { islandRange: [10, 13], forceRange: [6, 8] },
		tsunami: { islandRange: [12, 15], forceRange: [7, 10] },
	};

	const config = modeConfig[mode];
	const islandCount = options?.islandCount || randomInt(config.islandRange[0], config.islandRange[1]);
	const force = randomInt(config.forceRange[0], config.forceRange[1]);

	// Golden wave chance: 0.8% or forced
	const isGoldenWave = options?.forceGoldenWave || Math.random() < 0.008;

	// Generate islands
	const islands = generateIslands(islandCount);

	// Generate drop point (center-ish of the grid)
	const dropPoint: Position = {
		x: random(200, 600),
		y: random(150, 400),
	};

	// Calculate physics
	const { movements, collected } = calculateMovements(islands, dropPoint, force);

	// Calculate payout
	const { total, winLevel } = calculatePayout(collected, isGoldenWave);

	// Check for combos
	const hasStar = collected.some((i) => i.type === 'STAR');
	const diamondCount = collected.filter((i) => i.type === 'DIAMOND').length;
	const chestCount = collected.filter((i) => i.type === 'CHEST').length;

	let comboMultiplier = 1;
	let comboType: string | undefined;
	if (diamondCount >= 3) {
		comboMultiplier = 5;
		comboType = 'diamond_trio';
	} else if (chestCount >= 2) {
		comboMultiplier = 10;
		comboType = 'chest_pair';
	} else if (hasStar && chestCount >= 1) {
		comboMultiplier = 3;
		comboType = 'star_chest';
	}

	// Build event sequence
	const events: BookEvent[] = [];

	// 1. Reveal event
	const revealEvent: BookEventReveal = {
		type: 'reveal',
		index: 0,
		islands,
		dropPoint,
		force,
		mode,
		isGoldenWave,
	};
	events.push(revealEvent);

	// 2. Wave animation event
	const waveEvent: BookEventWaveAnimation = {
		type: 'waveAnimation',
		index: 1,
		origin: dropPoint,
		maxRadius: 600,
		duration: 2000,
		isGoldenWave,
	};
	events.push(waveEvent);

	// 3. Island movement event
	const movementEvent: BookEventIslandMovement = {
		type: 'islandMovement',
		index: 2,
		movements,
	};
	events.push(movementEvent);

	// 4. Collect islands event
	const collectEvent: BookEventCollectIslands = {
		type: 'collectIslands',
		index: 3,
		collected: collected.map((i) => ({ id: i.id, type: i.type, value: i.value })),
		starBonus: hasStar,
		goldenWave: isGoldenWave,
		comboMultiplier,
		comboType: comboType as any,
	};
	events.push(collectEvent);

	// 5. Set win event (if there's a win)
	if (total > 0) {
		const setWinEvent: BookEventSetWin = {
			type: 'setWin',
			index: 4,
			amount: Math.round(total * 100), // Convert to hundredths
			winLevel,
		};
		events.push(setWinEvent);
	}

	// 6. Final win event
	const finalWinEvent: BookEventFinalWin = {
		type: 'finalWin',
		index: 5,
		amount: Math.round(total * 100),
	};
	events.push(finalWinEvent);

	return events;
}

/**
 * Generate a "lucky" demo round with guaranteed big win
 */
export function generateLuckyDemoRound(): BookEvent[] {
	return generateDemoRound({
		mode: 'tsunami',
		forceGoldenWave: true,
		islandCount: 15,
	});
}

// ============================================================================
// ZONE-BASED SERVER MOCK FUNCTIONS
// These simulate what the real Math Engine (RGS) would return
// ============================================================================

/**
 * Generate zone-based server islands (no positions, just zones)
 * This simulates what the Math Engine would generate
 */
function generateServerIslands(count: number): ServerIslandData[] {
	const islands: ServerIslandData[] = [];

	for (let i = 0; i < count; i++) {
		const { type, valueRange } = selectIslandType();
		const zone = selectZone();

		islands.push({
			id: `island_${i}`,
			type,
			zone,
			value: Number(random(valueRange[0], valueRange[1]).toFixed(2)),
		});
	}

	return islands;
}

/**
 * Determine which islands are collected based on zone probabilities
 * This simulates the Math Engine's outcome calculation
 *
 * The real Math Engine uses pre-calculated outcomes from RTP-calibrated simulations.
 * This mock uses probabilistic selection that approximates similar hit rates.
 */
function determineCollectedIslands(
	islands: ServerIslandData[],
	forceModifier: number = 1.0
): string[] {
	const collected: string[] = [];

	for (const island of islands) {
		// Anchors are never collected
		if (island.type === 'ANCHOR') continue;

		// Base collection chance from zone
		const baseChance = ZONE_COLLECTION_CHANCE[island.zone];

		// Force modifier affects probability (higher force = more likely to collect)
		// This is purely visual - actual outcome is predetermined
		const adjustedChance = Math.min(baseChance * forceModifier, 0.95);

		if (Math.random() < adjustedChance) {
			collected.push(island.id);
		}
	}

	return collected;
}

/**
 * Calculate payout from collected island IDs
 */
function calculatePayoutFromIds(
	islands: ServerIslandData[],
	collectedIds: string[],
	isGoldenWave: boolean
): { total: number; winLevel: 0 | 1 | 2 | 3 | 4 } {
	const collectedSet = new Set(collectedIds);
	const collected = islands.filter((i) => collectedSet.has(i.id));

	if (collected.length === 0) {
		return { total: 0, winLevel: 0 };
	}

	let total = 0;
	let hasStar = false;
	let diamondCount = 0;
	let chestCount = 0;

	for (const island of collected) {
		if (island.type === 'STAR') {
			hasStar = true;
		} else {
			total += island.value;
			if (island.type === 'DIAMOND') diamondCount++;
			if (island.type === 'CHEST') chestCount++;
		}
	}

	// Apply multipliers
	if (hasStar) total *= 2;
	if (diamondCount >= 3) total *= 5;
	if (chestCount >= 2) total *= 10;
	if (isGoldenWave) total *= 10;

	// Cap at max win
	total = Math.min(total, 5000);

	// Determine win level
	let winLevel: 0 | 1 | 2 | 3 | 4 = 0;
	if (total >= 200) winLevel = 4;
	else if (total >= 50) winLevel = 3;
	else if (total >= 10) winLevel = 2;
	else if (total >= 2) winLevel = 1;

	return { total: Number(total.toFixed(2)), winLevel };
}

/**
 * Simulates a server response for zone-based architecture
 * Returns what the Math Engine (RGS) would send
 */
export function generateMockServerResponse(options?: {
	mode?: GameMode;
	forceGoldenWave?: boolean;
	islandCount?: number;
	forceModifier?: number;
}): BookEventServerReveal {
	const mode: GameMode = options?.mode || randomChoice(['calm', 'storm', 'tsunami']);

	const modeConfig = {
		calm: { islandRange: [8, 10] as [number, number] },
		storm: { islandRange: [10, 13] as [number, number] },
		tsunami: { islandRange: [12, 15] as [number, number] },
	};

	const config = modeConfig[mode];
	const islandCount = options?.islandCount || randomInt(config.islandRange[0], config.islandRange[1]);
	const isGoldenWave = options?.forceGoldenWave || Math.random() < 0.008;

	// Generate zone-based islands
	const islands = generateServerIslands(islandCount);

	// Determine collected (simulates Math Engine's predetermined outcome)
	const collected = determineCollectedIslands(islands, options?.forceModifier || 1.0);

	// Calculate payout
	const { total } = calculatePayoutFromIds(islands, collected, isGoldenWave);

	return {
		type: 'serverReveal',
		index: 0,
		islands,
		collected,
		mode,
		isGoldenWave,
		payoutMultiplier: Math.round(total * 100), // In hundredths
	};
}

/**
 * Generate a "lucky" server response with high payout
 */
export function generateLuckyServerResponse(): BookEventServerReveal {
	const mode: GameMode = 'tsunami';
	const islandCount = 15;
	const isGoldenWave = true;

	// Generate islands with bias toward valuable types
	const islands: ServerIslandData[] = [];
	for (let i = 0; i < islandCount; i++) {
		// Force more valuable islands for lucky spin
		const luckyTypes: { type: IslandType; valueRange: [number, number] }[] = [
			{ type: 'DIAMOND', valueRange: [2.0, 10.0] },
			{ type: 'CHEST', valueRange: [5.0, 50.0] },
			{ type: 'STAR', valueRange: [2.0, 2.0] },
			{ type: 'GOLD', valueRange: [0.3, 1.0] },
		];

		const typeData = luckyTypes[i % luckyTypes.length];
		const zone: IslandZone = i < 5 ? 'near' : i < 10 ? 'mid' : 'far';

		islands.push({
			id: `island_${i}`,
			type: typeData.type,
			zone,
			value: Number(random(typeData.valueRange[0], typeData.valueRange[1]).toFixed(2)),
		});
	}

	// Collect most of them (lucky spin!)
	const collected = islands
		.filter((i) => i.type !== 'ANCHOR' && Math.random() < 0.85)
		.map((i) => i.id);

	const { total } = calculatePayoutFromIds(islands, collected, isGoldenWave);

	return {
		type: 'serverReveal',
		index: 0,
		islands,
		collected,
		mode,
		isGoldenWave,
		payoutMultiplier: Math.round(total * 100),
	};
}

/**
 * Process server response with player input to generate visual events
 *
 * This is the key function for the new architecture:
 * 1. Takes server's zone-based data (outcome already determined)
 * 2. Takes player's input (drop point, force)
 * 3. Uses Island Placement Engine to generate convincing positions
 * 4. Returns events for animation
 */
export function processServerResponseWithPlayerInput(
	serverResponse: BookEventServerReveal,
	playerInput: { dropPoint: Position; force: number }
): BookEvent[] {
	const { dropPoint, force } = playerInput;
	const { islands: serverIslands, collected: collectedIds, mode, isGoldenWave, payoutMultiplier } = serverResponse;

	// Use Island Placement Engine to convert zone-based data to visual positions
	const { islands, movements } = processServerReveal(serverIslands, collectedIds, dropPoint, force);

	// Get collected island details for events
	const collectedSet = new Set(collectedIds);
	const collectedIslands = islands.filter((i) => collectedSet.has(i.id));

	// Check for combos
	const hasStar = collectedIslands.some((i) => i.type === 'STAR');
	const diamondCount = collectedIslands.filter((i) => i.type === 'DIAMOND').length;
	const chestCount = collectedIslands.filter((i) => i.type === 'CHEST').length;

	let comboMultiplier = 1;
	let comboType: 'diamond_trio' | 'chest_pair' | 'star_chest' | undefined;
	if (diamondCount >= 3) {
		comboMultiplier = 5;
		comboType = 'diamond_trio';
	} else if (chestCount >= 2) {
		comboMultiplier = 10;
		comboType = 'chest_pair';
	} else if (hasStar && chestCount >= 1) {
		comboMultiplier = 3;
		comboType = 'star_chest';
	}

	// Determine win level
	const total = payoutMultiplier / 100;
	let winLevel: 0 | 1 | 2 | 3 | 4 = 0;
	if (total >= 200) winLevel = 4;
	else if (total >= 50) winLevel = 3;
	else if (total >= 10) winLevel = 2;
	else if (total >= 2) winLevel = 1;

	// Build event sequence
	const events: BookEvent[] = [];

	// 1. Reveal event (with calculated positions)
	const revealEvent: BookEventReveal = {
		type: 'reveal',
		index: 0,
		islands,
		dropPoint,
		force,
		mode,
		isGoldenWave,
	};
	events.push(revealEvent);

	// 2. Wave animation event
	const waveEvent: BookEventWaveAnimation = {
		type: 'waveAnimation',
		index: 1,
		origin: dropPoint,
		maxRadius: 600,
		duration: 2000,
		isGoldenWave,
	};
	events.push(waveEvent);

	// 3. Island movement event
	const movementEvent: BookEventIslandMovement = {
		type: 'islandMovement',
		index: 2,
		movements,
	};
	events.push(movementEvent);

	// 4. Collect islands event
	const collectEvent: BookEventCollectIslands = {
		type: 'collectIslands',
		index: 3,
		collected: collectedIslands.map((i) => ({
			id: i.id,
			type: i.type,
			value: serverIslands.find((s) => s.id === i.id)?.value || i.value,
		})),
		starBonus: hasStar,
		goldenWave: isGoldenWave,
		comboMultiplier,
		comboType,
	};
	events.push(collectEvent);

	// 5. Set win event (if there's a win)
	if (payoutMultiplier > 0) {
		const setWinEvent: BookEventSetWin = {
			type: 'setWin',
			index: 4,
			amount: payoutMultiplier,
			winLevel,
		};
		events.push(setWinEvent);
	}

	// 6. Final win event
	const finalWinEvent: BookEventFinalWin = {
		type: 'finalWin',
		index: 5,
		amount: payoutMultiplier,
	};
	events.push(finalWinEvent);

	return events;
}

/**
 * Generate a complete zone-based demo round
 * This is the main entry point for the new interactive demo
 */
export function generateZoneBasedDemoRound(options: {
	dropPoint: Position;
	force: number;
	mode?: GameMode;
	forceGoldenWave?: boolean;
}): { serverResponse: BookEventServerReveal; events: BookEvent[] } {
	// 1. Generate mock server response (simulates RGS)
	const serverResponse = generateMockServerResponse({
		mode: options.mode,
		forceGoldenWave: options.forceGoldenWave,
		forceModifier: options.force / 7, // Normalize force to affect collection probability
	});

	// 2. Process with player input to generate visual events
	const events = processServerResponseWithPlayerInput(serverResponse, {
		dropPoint: options.dropPoint,
		force: options.force,
	});

	return { serverResponse, events };
}

/**
 * Generate a lucky zone-based demo round
 */
export function generateLuckyZoneBasedDemoRound(options: {
	dropPoint: Position;
	force: number;
}): { serverResponse: BookEventServerReveal; events: BookEvent[] } {
	const serverResponse = generateLuckyServerResponse();

	const events = processServerResponseWithPlayerInput(serverResponse, {
		dropPoint: options.dropPoint,
		force: options.force,
	});

	return { serverResponse, events };
}
