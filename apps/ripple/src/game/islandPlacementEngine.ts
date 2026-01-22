/**
 * Island Placement Engine
 *
 * This engine converts server-provided zone-based island data into convincing
 * visual positions and trajectories based on the player's input.
 *
 * Key principle: The outcome (which islands are collected) is predetermined.
 * We generate positions that make this outcome look like a natural consequence
 * of the player's choices.
 *
 * Algorithm:
 * 1. For COLLECTED islands: Place on the "wave path" from drop point
 *    - Position them so they naturally end up at player's shore
 *    - Distance from drop corresponds to zone + force
 *
 * 2. For NON-COLLECTED islands: Place them in "miss positions"
 *    - Too far from wave path
 *    - Behind obstacles (ANCHOR)
 *    - Out of reach for the given force
 *    - Trajectory leads to loss (top/side edges)
 */

import type {
	ServerIslandData,
	IslandData,
	Position,
	IslandZone,
	IslandType,
	MovementData,
} from './typesBookEvent';
import { GRID } from './constants';

// Random helpers
const random = (min: number, max: number) => Math.random() * (max - min) + min;
const randomInt = (min: number, max: number) => Math.floor(random(min, max + 1));

/**
 * Zone Y-ranges for initial island placement
 * Player shore is at y=550, opponent shore at y=50
 */
const ZONE_Y_RANGES: Record<IslandZone, [number, number]> = {
	near: [420, 520], // Close to player shore - easy
	mid: [250, 420], // Middle area - medium
	far: [100, 250], // Far from player - hard
};

/**
 * Island mass for physics calculations
 */
const ISLAND_MASS: Record<IslandType, number> = {
	COIN: 1.0,
	GOLD: 2.5,
	DIAMOND: 5.0,
	STAR: 1.5,
	CHEST: 2.0,
	ANCHOR: Infinity,
};

/**
 * Check if position overlaps with existing positions
 */
function hasCollision(pos: Position, existing: Position[], minDistance: number = 70): boolean {
	return existing.some((p) => {
		const dx = pos.x - p.x;
		const dy = pos.y - p.y;
		return Math.sqrt(dx * dx + dy * dy) < minDistance;
	});
}

/**
 * Generate a position for a COLLECTED island
 * Places it on the wave path so it naturally reaches player's shore
 */
function placeCollectedIsland(
	island: ServerIslandData,
	dropPoint: Position,
	force: number,
	existingPositions: Position[]
): Position {
	// Calculate wave direction (from drop point toward player shore)
	// We want collected islands to be roughly in the wave's path

	// Wave spreads outward from drop point, bias toward player shore (bottom)
	// Collected islands should be:
	// 1. In a cone below the drop point
	// 2. At appropriate distance for their zone

	const zoneYRange = ZONE_Y_RANGES[island.zone];

	// Bias X position toward drop point's X (with some spread)
	// The spread depends on force - higher force = wider effective area
	const spreadFactor = force / 10; // 0.1 to 1.0
	const maxSpread = 150 * spreadFactor;

	let attempts = 0;
	const maxAttempts = 50;

	while (attempts < maxAttempts) {
		// X position: centered around drop point with spread
		const xOffset = random(-maxSpread, maxSpread);
		const x = Math.max(60, Math.min(GRID.WIDTH - 60, dropPoint.x + xOffset));

		// Y position: within zone range, but bias toward positions
		// that make sense given the drop point
		const y = random(zoneYRange[0], zoneYRange[1]);

		const pos = { x, y };

		if (!hasCollision(pos, existingPositions)) {
			return pos;
		}

		attempts++;
	}

	// Fallback: random position in zone
	return {
		x: random(60, GRID.WIDTH - 60),
		y: random(zoneYRange[0], zoneYRange[1]),
	};
}

/**
 * Generate a position for a NON-COLLECTED island
 * Places it where it won't reach player's shore
 */
function placeUncollectedIsland(
	island: ServerIslandData,
	dropPoint: Position,
	force: number,
	existingPositions: Position[],
	anchorPositions: Position[]
): Position {
	const zoneYRange = ZONE_Y_RANGES[island.zone];

	// Non-collected islands should be:
	// 1. Far from the wave path (to the sides)
	// 2. Behind anchors (if any)
	// 3. Too far for the given force (far zone with low force)

	let attempts = 0;
	const maxAttempts = 50;

	while (attempts < maxAttempts) {
		// Strategy: place far from drop point's X axis
		// This creates a visual reason why the wave "missed" this island

		let x: number;
		let y: number;

		const strategy = Math.random();

		if (strategy < 0.6) {
			// Strategy 1: Far to the side (most common for misses)
			const side = Math.random() < 0.5 ? -1 : 1;
			const offset = random(180, 350) * side;
			x = Math.max(40, Math.min(GRID.WIDTH - 40, dropPoint.x + offset));
			y = random(zoneYRange[0], zoneYRange[1]);
		} else if (strategy < 0.8 && anchorPositions.length > 0) {
			// Strategy 2: Behind an anchor (visual obstruction)
			const anchor = anchorPositions[randomInt(0, anchorPositions.length - 1)];
			// Place on the opposite side of anchor from drop point
			const dx = anchor.x - dropPoint.x;
			const dy = anchor.y - dropPoint.y;
			const dist = Math.sqrt(dx * dx + dy * dy);
			if (dist > 0) {
				x = anchor.x + (dx / dist) * random(50, 100);
				y = anchor.y + (dy / dist) * random(50, 100);
			} else {
				x = random(40, GRID.WIDTH - 40);
				y = random(zoneYRange[0], zoneYRange[1]);
			}
			x = Math.max(40, Math.min(GRID.WIDTH - 40, x));
			y = Math.max(zoneYRange[0], Math.min(zoneYRange[1], y));
		} else {
			// Strategy 3: Very far (out of force reach)
			x = random(40, GRID.WIDTH - 40);
			// Bias toward far zone for "too far to reach"
			y = random(Math.max(80, zoneYRange[0] - 50), Math.min(zoneYRange[1], 200));
		}

		const pos = { x, y };

		if (!hasCollision(pos, existingPositions)) {
			return pos;
		}

		attempts++;
	}

	// Fallback
	return {
		x: random(40, GRID.WIDTH - 40),
		y: random(zoneYRange[0], zoneYRange[1]),
	};
}

/**
 * Calculate end position for an island based on wave physics
 */
function calculateEndPosition(
	startPos: Position,
	dropPoint: Position,
	force: number,
	mass: number,
	shouldCollect: boolean
): Position {
	if (mass === Infinity) {
		// Anchors don't move
		return { ...startPos };
	}

	// Calculate wave direction and force
	const dx = startPos.x - dropPoint.x;
	const dy = startPos.y - dropPoint.y;
	const distance = Math.sqrt(dx * dx + dy * dy);

	// Wave force decreases with distance
	const waveForce = (force * 3020) / (distance + 10);

	// Displacement based on force and mass
	const variance = random(0.85, 1.15);
	const baseDisplacement = (waveForce / mass) * variance;

	if (shouldCollect) {
		// Must end up at player shore (y >= 550)
		// Calculate displacement needed to reach shore
		const neededY = GRID.PLAYER_SHORE_Y - startPos.y + random(10, 50);

		// X movement: push slightly away from drop point, but mostly down
		const angle = Math.atan2(dy, dx);
		const xPush = Math.cos(angle) * baseDisplacement * 0.2;

		return {
			x: Math.max(0, Math.min(GRID.WIDTH, startPos.x + xPush)),
			y: Math.max(startPos.y, GRID.PLAYER_SHORE_Y + random(5, 30)),
		};
	} else {
		// Various ways to "miss"
		const missType = Math.random();

		if (missType < 0.4) {
			// Doesn't reach shore (not enough force)
			const limitedDisplacement = baseDisplacement * random(0.2, 0.5);
			return {
				x: Math.max(0, Math.min(GRID.WIDTH, startPos.x + random(-30, 30))),
				y: Math.min(GRID.PLAYER_SHORE_Y - 50, startPos.y + limitedDisplacement),
			};
		} else if (missType < 0.7) {
			// Goes to opponent shore (pushed back)
			return {
				x: startPos.x + random(-50, 50),
				y: Math.max(0, GRID.OPPONENT_SHORE_Y - random(10, 40)),
			};
		} else {
			// Goes off side
			const side = startPos.x < GRID.WIDTH / 2 ? -1 : 1;
			return {
				x: side > 0 ? GRID.WIDTH + random(10, 50) : random(-50, -10),
				y: startPos.y + random(50, 150),
			};
		}
	}
}

/**
 * Main function: Place all islands based on server data and player input
 */
export function placeIslands(
	serverIslands: ServerIslandData[],
	collectedIds: string[],
	dropPoint: Position,
	force: number
): IslandData[] {
	const placedPositions: Position[] = [];
	const anchorPositions: Position[] = [];
	const result: IslandData[] = [];

	// Separate collected and uncollected
	const collectedSet = new Set(collectedIds);

	// First pass: place anchors (they don't move and block others)
	const anchors = serverIslands.filter((i) => i.type === 'ANCHOR');
	const nonAnchors = serverIslands.filter((i) => i.type !== 'ANCHOR');

	for (const anchor of anchors) {
		const zoneYRange = ZONE_Y_RANGES[anchor.zone];
		let pos: Position;
		let attempts = 0;

		do {
			pos = {
				x: random(80, GRID.WIDTH - 80),
				y: random(zoneYRange[0], zoneYRange[1]),
			};
			attempts++;
		} while (hasCollision(pos, placedPositions) && attempts < 30);

		placedPositions.push(pos);
		anchorPositions.push(pos);

		result.push({
			id: anchor.id,
			type: anchor.type,
			position: pos,
			value: anchor.value,
			zone: anchor.zone,
		});
	}

	// Second pass: place collected islands (on wave path)
	const collected = nonAnchors.filter((i) => collectedSet.has(i.id));
	for (const island of collected) {
		const pos = placeCollectedIsland(island, dropPoint, force, placedPositions);
		placedPositions.push(pos);

		result.push({
			id: island.id,
			type: island.type,
			position: pos,
			value: island.value,
			zone: island.zone,
		});
	}

	// Third pass: place uncollected islands (away from wave path)
	const uncollected = nonAnchors.filter((i) => !collectedSet.has(i.id));
	for (const island of uncollected) {
		const pos = placeUncollectedIsland(island, dropPoint, force, placedPositions, anchorPositions);
		placedPositions.push(pos);

		result.push({
			id: island.id,
			type: island.type,
			position: pos,
			value: island.value,
			zone: island.zone,
		});
	}

	return result;
}

/**
 * Generate movement data for all islands
 */
export function generateMovements(
	islands: IslandData[],
	collectedIds: string[],
	dropPoint: Position,
	force: number
): MovementData[] {
	const collectedSet = new Set(collectedIds);

	return islands.map((island) => {
		const shouldCollect = collectedSet.has(island.id);
		const mass = ISLAND_MASS[island.type];

		const endPosition = calculateEndPosition(island.position, dropPoint, force, mass, shouldCollect);

		const isCollected = endPosition.y >= GRID.PLAYER_SHORE_Y;
		const isLost =
			endPosition.y <= GRID.OPPONENT_SHORE_Y || endPosition.x <= 0 || endPosition.x >= GRID.WIDTH;

		return {
			id: island.id,
			startPosition: island.position,
			endPosition,
			collected: isCollected,
			lost: isLost,
		};
	});
}

/**
 * Convenience function: Process server reveal event with player input
 */
export function processServerReveal(
	serverIslands: ServerIslandData[],
	collectedIds: string[],
	dropPoint: Position,
	force: number
): {
	islands: IslandData[];
	movements: MovementData[];
} {
	const islands = placeIslands(serverIslands, collectedIds, dropPoint, force);
	const movements = generateMovements(islands, collectedIds, dropPoint, force);

	return { islands, movements };
}
