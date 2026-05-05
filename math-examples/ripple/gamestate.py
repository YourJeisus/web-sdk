"""
RIPPLE Game State
Core game logic and simulation engine
"""

import random
from typing import List, Dict, Any, Optional, Tuple
from game_config import config
from game_events import (
    Position, Island, IslandMovement, CollectedIsland,
    create_event_sequence, multiplier_to_hundredths
)
from game_calculations import (
    init_random_seed, select_island_type, generate_island_value,
    generate_random_position, generate_random_drop_point,
    generate_random_force, simulate_wave_physics,
    is_island_collected, is_island_lost, calculate_payout_multiplier
)


class GameState:
    """
    Main game state class that handles round simulation.

    This class is the entry point for Stake Engine SDK.
    The run_spin() method simulates one complete game round.
    """

    def __init__(self, game_config=None):
        """
        Initialize game state.

        Args:
            game_config: Optional custom config (uses default if None)
        """
        self.config = game_config if game_config is not None else config
        self.gametype = "basegame"
        self.events: List[Dict[str, Any]] = []
        self.payout_multiplier: float = 0.0
        self.islands: List[Island] = []
        self.collected_islands: List[Island] = []
        self.lost_islands: List[Island] = []
        self.mode: str = self.config.default_mode

    def generate_island_map(self, island_count: int) -> List[Island]:
        """
        Generate a random map of islands with types, positions, and values.

        Args:
            island_count: Number of islands to generate

        Returns:
            List of Island objects
        """
        islands = []

        for i in range(island_count):
            # Select random type using weighted probabilities
            island_type = select_island_type()

            # Generate collision-free position
            position = generate_random_position(islands)

            # Generate reward value
            value = generate_island_value(island_type)

            # Create island object
            island = Island(
                id=f"island_{i}",
                type=island_type,
                position=position,
                value=value
            )

            islands.append(island)

        return islands

    def select_difficulty_mode(self, forced_mode: Optional[str] = None) -> str:
        """
        Select difficulty mode for this round.

        Args:
            forced_mode: Specific mode to use (None for random selection)

        Returns:
            Mode name (calm/storm/tsunami)
        """
        if forced_mode is not None:
            return forced_mode

        # Random selection with equal probability
        modes = list(self.config.mode_configs.keys())
        return random.choice(modes)

    def run_spin(
        self,
        simulation_id: int,
        forced_mode: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Run a complete game round simulation.

        This is the main entry point called by Stake Engine SDK.

        Steps:
        1. Initialize deterministic random with simulation_id
        2. Select difficulty mode
        3. Generate island map
        4. Generate drop parameters (position, force)
        5. Simulate wave physics
        6. Determine collected/lost islands
        7. Calculate payout
        8. Generate events for frontend
        9. Return result

        Args:
            simulation_id: Unique ID for deterministic randomness
            forced_mode: Optional specific difficulty mode

        Returns:
            Dict with 'events' list and 'payoutMultiplier' (in hundredths)
        """
        # Step 1: Initialize deterministic random
        init_random_seed(simulation_id)

        # Step 2: Select difficulty mode
        self.mode = self.select_difficulty_mode(forced_mode)
        mode_config = self.config.get_mode_config(self.mode)

        # Step 3: Generate island map
        island_count_range = mode_config["island_count"]
        island_count = random.randint(island_count_range[0], island_count_range[1])
        self.islands = self.generate_island_map(island_count)

        # Step 4: Generate drop parameters
        drop_point = generate_random_drop_point()
        force = generate_random_force(self.mode)

        # Step 5: Simulate wave physics
        physics_results = simulate_wave_physics(self.islands, drop_point, force)

        # Step 6: Determine outcomes for each island
        movements: List[IslandMovement] = []
        self.collected_islands = []
        self.lost_islands = []
        remaining_islands = []

        for island, start_pos, end_pos in physics_results:
            # Update island position
            island.position = end_pos

            # Determine if collected or lost
            is_collected = is_island_collected(end_pos)
            is_lost = is_island_lost(end_pos)

            if is_collected:
                self.collected_islands.append(island)
            elif is_lost:
                self.lost_islands.append(island)
            else:
                remaining_islands.append(island)

            # Create movement data for frontend
            movement = IslandMovement(
                id=island.id,
                startPosition=start_pos,
                endPosition=end_pos,
                collected=is_collected
            )
            movements.append(movement)

        # Step 7: Calculate payout
        has_star = any(island.type == "STAR" for island in self.collected_islands)
        self.payout_multiplier = calculate_payout_multiplier(
            self.collected_islands,
            has_star
        )

        # Cap at max win
        max_win = self.config.bet_modes[0].get_wincap()
        if self.payout_multiplier > max_win:
            self.payout_multiplier = max_win

        # Step 8: Generate events
        collected_data = [
            CollectedIsland(
                id=island.id,
                type=island.type,
                value=island.value
            )
            for island in self.collected_islands
        ]

        self.events = create_event_sequence(
            islands=self.islands,
            drop_point=drop_point,
            force=force,
            mode=self.mode,
            movements=movements,
            collected=collected_data,
            star_bonus=has_star,
            total_multiplier=self.payout_multiplier
        )

        # Step 9: Record for analytics (optional)
        self._record_analytics()

        # Return result in Stake Engine format
        return {
            "events": self.events,
            "payoutMultiplier": multiplier_to_hundredths(self.payout_multiplier)
        }

    def _record_analytics(self):
        """
        Record analytics data to force file.

        This is used by the SDK for analysis and optimization.
        """
        # Record collected island types
        for island in self.collected_islands:
            self.record(f"collected_{island.type}", 1)

        # Record total collected count
        self.record("total_collected", len(self.collected_islands))

        # Record win level
        if self.payout_multiplier > 0:
            self.record("win_round", 1)
        else:
            self.record("loss_round", 1)

        # Record mode
        self.record(f"mode_{self.mode}", 1)

    def record(self, key: str, value: Any):
        """
        Record analytics data (SDK integration point).

        In actual Stake Engine SDK, this writes to force files.
        For standalone testing, this can be a no-op or log to file.

        Args:
            key: Metric name
            value: Metric value
        """
        # TODO: Integrate with actual SDK recording mechanism
        # For now, this is a placeholder
        pass

    def get_state_summary(self) -> Dict[str, Any]:
        """
        Get a human-readable summary of current game state.

        Useful for debugging and testing.

        Returns:
            Dict with state information
        """
        return {
            "mode": self.mode,
            "total_islands": len(self.islands),
            "collected_islands": len(self.collected_islands),
            "lost_islands": len(self.lost_islands),
            "payout_multiplier": self.payout_multiplier,
            "payout_hundredths": multiplier_to_hundredths(self.payout_multiplier),
            "has_star_bonus": any(i.type == "STAR" for i in self.collected_islands),
            "island_types": {
                island_type: sum(1 for i in self.islands if i.type == island_type)
                for island_type in self.config.symbols
            },
            "collected_types": {
                island_type: sum(1 for i in self.collected_islands if i.type == island_type)
                for island_type in self.config.symbols
            }
        }


# Convenience function for quick testing
def run_test_simulation(simulation_id: int = 12345, mode: str = None) -> Dict[str, Any]:
    """
    Run a single test simulation and print results.

    Args:
        simulation_id: Simulation ID for deterministic randomness
        mode: Optional difficulty mode

    Returns:
        Simulation result
    """
    game = GameState()
    result = game.run_spin(simulation_id, forced_mode=mode)

    print(f"\n{'='*60}")
    print(f"RIPPLE Test Simulation #{simulation_id}")
    print(f"{'='*60}")

    summary = game.get_state_summary()
    print(f"\nMode: {summary['mode']}")
    print(f"Total Islands: {summary['total_islands']}")
    print(f"Collected: {summary['collected_islands']}")
    print(f"Lost: {summary['lost_islands']}")
    print(f"Payout: {summary['payout_multiplier']:.2f}x ({summary['payout_hundredths']} hundredths)")
    print(f"STAR Bonus: {'Yes' if summary['has_star_bonus'] else 'No'}")

    print(f"\nIsland Distribution:")
    for island_type, count in summary['island_types'].items():
        collected = summary['collected_types'].get(island_type, 0)
        print(f"  {island_type:8s}: {count} total, {collected} collected")

    print(f"\nEvent Count: {len(result['events'])}")
    print(f"\n{'='*60}\n")

    return result


# Allow running as standalone script for testing
if __name__ == "__main__":
    import sys

    # Run test simulations
    if len(sys.argv) > 1:
        sim_id = int(sys.argv[1])
        mode = sys.argv[2] if len(sys.argv) > 2 else None
        run_test_simulation(sim_id, mode)
    else:
        # Run multiple test simulations
        print("Running 5 test simulations...\n")
        for i in range(5):
            run_test_simulation(1000 + i)
