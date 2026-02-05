"""
Debug script for Flappy Multiplier simulation
"""

from gamestate import GameState
from game_calculations import init_random_seed


def debug_simulation(simulation_id: int = 42, mode: str = None):
    init_random_seed(simulation_id)
    game = GameState()

    result = game.run_spin(simulation_id, forced_mode=mode)
    summary = game.get_state_summary()

    print()
    print("=" * 60)
    print("Flappy Multiplier Debug Simulation")
    print("=" * 60)
    print(f"Mode: {summary['mode']}")
    print(f"Pipe Count: {summary['pipe_count']}")
    print(f"Payout: {summary['payout_multiplier']:.2f}x")

    print()
    print("Events:")
    for event in result["events"]:
        print(event)

    print()
    print("=" * 60)
    print()


if __name__ == "__main__":
    import sys

    sim_id = int(sys.argv[1]) if len(sys.argv) > 1 else 42
    mode = sys.argv[2] if len(sys.argv) > 2 else None
    debug_simulation(sim_id, mode)
