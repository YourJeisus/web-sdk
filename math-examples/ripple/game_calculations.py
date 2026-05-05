"""
RIPPLE Game Calculations
Physics formulas and mathematical functions for wave simulation
"""

import random
import math
from typing import Tuple, List
from game_events import Position, Island
from game_config import config


def init_random_seed(simulation_id: int):
    """
    Initialize random number generator with simulation ID.
    This ensures deterministic outcomes - same ID always produces same result.

    Args:
        simulation_id: Unique identifier for this simulation
    """
    random.seed(simulation_id)


def calculate_distance(pos1: Position, pos2: Position) -> float:
    """
    Calculate Euclidean distance between two positions.

    Args:
        pos1: First position
        pos2: Second position

    Returns:
        Distance in grid units
    """
    dx = pos1.x - pos2.x
    dy = pos1.y - pos2.y
    return math.sqrt(dx * dx + dy * dy)


def calculate_wave_force(initial_force: float, distance: float) -> float:
    """
    Calculate wave strength at a given distance from drop point.

    The wave force decreases with distance using an inverse relationship
    with a distance offset to prevent division by zero.

    Formula: force = initial_force * multiplier / (distance + offset)

    Args:
        initial_force: Player-selected force magnitude (5-10)
        distance: Distance from drop point to island

    Returns:
        Wave force at this distance
    """
    return (
        initial_force * config.wave_force_multiplier /
        (distance + config.wave_distance_offset)
    )


def calculate_displacement(wave_force: float, mass: float) -> float:
    """
    Calculate how far an island moves from wave force.

    Displacement is inversely proportional to mass, with random variance
    to add unpredictability. Anchors (infinite mass) never move.

    Formula: displacement = (wave_force / mass) * variance
    Where variance is random between 0.85 and 1.15

    Args:
        wave_force: Calculated wave strength
        mass: Island mass (1.0 to infinity)

    Returns:
        Displacement magnitude in grid units
    """
    # Anchors don't move
    if mass == float('inf'):
        return 0.0

    # Random variance for unpredictability
    variance = random.uniform(
        config.displacement_variance_min,
        config.displacement_variance_max
    )

    return (wave_force / mass) * variance


def calculate_direction_vector(origin: Position, target: Position) -> Tuple[float, float]:
    """
    Calculate normalized direction vector from origin to target.

    Args:
        origin: Starting position (drop point)
        target: Target position (island)

    Returns:
        Tuple (dx, dy) representing unit vector
    """
    dx = target.x - origin.x
    dy = target.y - origin.y

    # Calculate magnitude
    magnitude = math.sqrt(dx * dx + dy * dy)

    # Avoid division by zero
    if magnitude < 0.001:
        return (0.0, 1.0)  # Default to downward direction

    # Normalize
    return (dx / magnitude, dy / magnitude)


def apply_displacement(
    island_pos: Position,
    drop_point: Position,
    displacement: float
) -> Position:
    """
    Apply displacement to island position toward player's shore (downward).

    The wave pushes islands downward toward the player's shore (y=550),
    not away from the drop point. This creates the game mechanic where
    all islands move toward the player, but closer/lighter islands move more.

    Args:
        island_pos: Current island position
        drop_point: Wave origin point
        displacement: How far to move the island

    Returns:
        New position after displacement
    """
    # Direction is always DOWNWARD toward player shore
    # Also add slight horizontal randomness for visual variety
    from game_config import config
    import random

    # Horizontal randomness (-0.2 to +0.2)
    horizontal_variance = random.uniform(-0.2, 0.2)

    # Apply displacement downward (+y direction) with slight horizontal drift
    new_x = island_pos.x + displacement * horizontal_variance
    new_y = island_pos.y + displacement  # Always move downward

    return Position(new_x, new_y)


def is_island_collected(position: Position) -> bool:
    """
    Check if island has reached player's shore (collected).

    Args:
        position: Island position

    Returns:
        True if island is collected
    """
    return position.y >= config.player_shore_y


def is_island_lost(position: Position) -> bool:
    """
    Check if island went out of bounds or to opponent's shore.

    Args:
        position: Island position

    Returns:
        True if island is lost
    """
    # Top shore (opponent)
    if position.y <= config.opponent_shore_y:
        return True

    # Left or right bounds
    if position.x < 0 or position.x > config.grid_width:
        return True

    return False


def check_collision(
    new_pos: Position,
    existing_islands: List[Island],
    min_distance: float = None
) -> bool:
    """
    Check if a position would collide with existing islands.

    Args:
        new_pos: Position to check
        existing_islands: List of already placed islands
        min_distance: Minimum allowed separation (uses config default if None)

    Returns:
        True if collision detected
    """
    if min_distance is None:
        min_distance = config.min_island_distance

    min_dist_squared = min_distance * min_distance

    for island in existing_islands:
        dx = new_pos.x - island.position.x
        dy = new_pos.y - island.position.y
        dist_squared = dx * dx + dy * dy

        if dist_squared < min_dist_squared:
            return True

    return False


def generate_random_position(
    existing_islands: List[Island],
    max_attempts: int = 100
) -> Position:
    """
    Generate a random position that doesn't collide with existing islands.

    Islands are placed in the upper 2/3 of the grid so the wave can push them
    down to the player's shore.

    Args:
        existing_islands: Already placed islands to avoid
        max_attempts: Maximum tries before giving up

    Returns:
        Valid position

    Raises:
        RuntimeError: If unable to find valid position after max_attempts
    """
    for attempt in range(max_attempts):
        # Generate random position in upper 2/3 of grid
        # This gives islands room to be pushed toward player shore (y=550)
        x = random.uniform(50, config.grid_width - 50)
        y = random.uniform(
            config.opponent_shore_y + 80,   # Just below opponent shore
            config.player_shore_y - 200     # Upper 2/3 of playable area
        )

        pos = Position(x, y)

        # Check if position is valid
        if not check_collision(pos, existing_islands):
            return pos

    # Failed to find position
    raise RuntimeError(
        f"Could not find valid position after {max_attempts} attempts. "
        f"Try reducing island count or min_distance."
    )


def select_island_type() -> str:
    """
    Select random island type using weighted probabilities.

    Returns:
        Island type symbol (e.g., "COIN", "GOLD", etc.)
    """
    # Get weights
    symbols = list(config.island_weights.keys())
    weights = [config.island_weights[symbol] for symbol in symbols]

    # Weighted random choice
    return random.choices(symbols, weights=weights, k=1)[0]


def generate_island_value(island_type: str) -> float:
    """
    Generate random reward value within the range for this island type.

    Args:
        island_type: Type of island (e.g., "COIN", "GOLD")

    Returns:
        Reward value as bet multiplier
    """
    value_range = config.island_value_ranges[island_type]
    return random.uniform(value_range[0], value_range[1])


def generate_random_drop_point() -> Position:
    """
    Generate random drop point within the playable area.

    Returns:
        Random position in grid
    """
    x = random.uniform(100, config.grid_width - 100)
    y = random.uniform(
        config.opponent_shore_y + 150,
        config.player_shore_y - 150
    )
    return Position(x, y)


def generate_random_force(mode: str) -> float:
    """
    Generate random force within the range for difficulty mode.

    Args:
        mode: Difficulty mode (calm/storm/tsunami)

    Returns:
        Force magnitude
    """
    mode_config = config.get_mode_config(mode)
    force_range = mode_config["force_range"]
    return random.uniform(force_range[0], force_range[1])


def calculate_payout_multiplier(
    collected_islands: List[Island],
    has_star: bool
) -> float:
    """
    Calculate total payout multiplier from collected islands.

    Args:
        collected_islands: Islands that reached player shore
        has_star: Whether a STAR island was collected (doubles payout)

    Returns:
        Total payout as bet multiplier
    """
    total = 0.0

    for island in collected_islands:
        # Skip STAR - it doesn't add value, just multiplies
        if island.type == "STAR":
            continue

        total += island.value

    # Apply STAR bonus
    if has_star:
        total *= 2.0

    return total


def simulate_wave_physics(
    islands: List[Island],
    drop_point: Position,
    force: float
) -> List[Tuple[Island, Position, Position]]:
    """
    Simulate wave physics for all islands.

    For each island:
    1. Calculate distance to drop point
    2. Calculate wave force at that distance
    3. Calculate displacement based on island mass
    4. Apply displacement in direction away from drop point

    Args:
        islands: All islands in the round
        drop_point: Where wave originates
        force: Wave magnitude

    Returns:
        List of tuples: (island, start_position, end_position)
    """
    results = []

    for island in islands:
        start_pos = island.position

        # Calculate distance from drop point
        distance = calculate_distance(drop_point, start_pos)

        # Calculate wave force at this distance
        wave_force = calculate_wave_force(force, distance)

        # Get island mass
        mass = config.island_mass[island.type]

        # Calculate displacement
        displacement = calculate_displacement(wave_force, mass)

        # Apply displacement to get new position
        end_pos = apply_displacement(start_pos, drop_point, displacement)

        results.append((island, start_pos, end_pos))

    return results
