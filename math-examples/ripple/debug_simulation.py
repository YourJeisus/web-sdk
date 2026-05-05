"""
Debug script to visualize wave physics
"""

from gamestate import GameState
from game_calculations import init_random_seed

def debug_simulation(simulation_id: int = 42):
    """Run simulation with detailed output"""

    init_random_seed(simulation_id)
    game = GameState()

    # Get mode and config
    mode = game.select_difficulty_mode()
    mode_config = game.config.get_mode_config(mode)

    print(f"\nMode: {mode}")
    print(f"Player Shore (collect): y >= {game.config.player_shore_y}")
    print(f"Opponent Shore (loss): y <= {game.config.opponent_shore_y}")
    print(f"Grid: {game.config.grid_width} x {game.config.grid_height}")

    # Run full simulation
    result = game.run_spin(simulation_id)

    # Show island details
    print(f"\nIslands and Movement:")
    print(f"{'ID':<12} {'Type':<8} {'Mass':<6} {'Start Y':<8} {'End Y':<8} {'Displacement':<12} {'Status'}")
    print("=" * 85)

    for event in game.events:
        if event['type'] == 'islandMovement':
            for movement in event['movements']:
                island_id = movement['id']
                # Find corresponding island
                island = next(i for i in game.islands if i.id == island_id)

                start_y = movement['startPosition']['y']
                end_y = movement['endPosition']['y']
                displacement = end_y - start_y
                mass = game.config.island_mass[island.type]

                status = "COLLECTED" if movement['collected'] else (
                    "LOST" if (end_y <= 50 or end_y < 0 or movement['endPosition']['x'] < 0
                    or movement['endPosition']['x'] > 800) else "REMAINING"
                )

                print(f"{island_id:<12} {island.type:<8} {mass:<6.1f} "
                      f"{start_y:<8.1f} {end_y:<8.1f} {displacement:<12.1f} {status}")

    # Show drop point and force
    reveal_event = game.events[0]
    drop_point = reveal_event['dropPoint']
    force = reveal_event['force']

    print(f"\nDrop Point: ({drop_point['x']:.1f}, {drop_point['y']:.1f})")
    print(f"Force: {force:.2f}")

    summary = game.get_state_summary()
    print(f"\nResult: {summary['payout_multiplier']:.2f}x")
    print(f"Collected: {summary['collected_islands']} islands")

if __name__ == "__main__":
    import sys
    sim_id = int(sys.argv[1]) if len(sys.argv) > 1 else 42
    debug_simulation(sim_id)
