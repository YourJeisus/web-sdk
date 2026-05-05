"""
RIPPLE Game Executables
Entry points for Stake Engine Math SDK integration
"""

from typing import Dict, Any, List
from game_config import config
from gamestate import GameState


def get_config() -> Dict[str, Any]:
    """
    Return game configuration for Stake Engine SDK.

    This is called by the SDK to understand game parameters.

    Returns:
        Dict with game configuration
    """
    return {
        "game_id": config.game_id,
        "game_name": config.game_name,
        "version": config.version,
        "symbols": config.symbols,
        "paytable": {
            f"{count}_{symbol}": value
            for (count, symbol), value in config.paytable.items()
        },
        "bet_modes": [
            {
                "name": mode.name,
                "cost": mode.cost,
                "max_win": mode.max_win,
                "target_rtp": mode.target_rtp,
            }
            for mode in config.bet_modes
        ],
        "difficulty_modes": list(config.mode_configs.keys()),
        "grid": {
            "width": config.grid_width,
            "height": config.grid_height,
            "player_shore_y": config.player_shore_y,
            "opponent_shore_y": config.opponent_shore_y,
        },
        "island_types": {
            symbol: {
                "weight": config.island_weights[symbol],
                "mass": config.island_mass[symbol],
                "value_range": config.island_value_ranges[symbol],
            }
            for symbol in config.symbols
        },
    }


def run_simulation(simulation_id: int, mode: str = None) -> Dict[str, Any]:
    """
    Run a single simulation and return results.

    This is the main entry point called by the SDK for each simulation.

    Args:
        simulation_id: Unique identifier for deterministic randomness
        mode: Optional difficulty mode (calm/storm/tsunami)

    Returns:
        Dict with events list and payoutMultiplier
    """
    game = GameState()
    return game.run_spin(simulation_id, forced_mode=mode)


def run_batch_simulations(
    start_id: int,
    count: int,
    mode: str = None
) -> List[Dict[str, Any]]:
    """
    Run multiple simulations in batch.

    Args:
        start_id: Starting simulation ID
        count: Number of simulations to run
        mode: Optional difficulty mode

    Returns:
        List of simulation results
    """
    results = []
    for i in range(count):
        simulation_id = start_id + i
        result = run_simulation(simulation_id, mode)
        result["id"] = simulation_id
        results.append(result)
    return results


def get_symbols() -> List[str]:
    """
    Return list of symbols for the game.

    Required by Stake Engine SDK.

    Returns:
        List of symbol names
    """
    return config.symbols


def get_paytable() -> Dict[str, float]:
    """
    Return paytable for the game.

    Required by Stake Engine SDK.

    Returns:
        Dict mapping symbol combinations to payouts
    """
    return {
        f"{count}_{symbol}": value
        for (count, symbol), value in config.paytable.items()
    }


def validate_simulation(result: Dict[str, Any]) -> bool:
    """
    Validate that a simulation result is correctly formatted.

    Args:
        result: Simulation result to validate

    Returns:
        True if valid
    """
    # Check required keys
    if "events" not in result or "payoutMultiplier" not in result:
        return False

    # Check payoutMultiplier is integer (hundredths)
    if not isinstance(result["payoutMultiplier"], int):
        return False

    # Check payoutMultiplier is non-negative
    if result["payoutMultiplier"] < 0:
        return False

    # Check max win
    max_win_hundredths = config.bet_modes[0].max_win * 100
    if result["payoutMultiplier"] > max_win_hundredths:
        return False

    # Check events is a list
    if not isinstance(result["events"], list):
        return False

    # Check expected event count (6 events)
    if len(result["events"]) != 6:
        return False

    # Check event types
    expected_types = [
        "reveal", "waveAnimation", "islandMovement",
        "collectIslands", "setWin", "finalWin"
    ]
    for i, event in enumerate(result["events"]):
        if event.get("type") != expected_types[i]:
            return False
        if event.get("index") != i:
            return False

    return True


# SDK hook functions

def on_simulation_start(simulation_id: int):
    """Hook called before simulation starts."""
    pass


def on_simulation_end(simulation_id: int, result: Dict[str, Any]):
    """Hook called after simulation ends."""
    pass


def on_batch_start(start_id: int, count: int):
    """Hook called before batch simulation starts."""
    pass


def on_batch_end(results: List[Dict[str, Any]]):
    """Hook called after batch simulation ends."""
    pass


# Entry point for direct execution
if __name__ == "__main__":
    import json
    import sys

    if len(sys.argv) > 1:
        command = sys.argv[1]

        if command == "config":
            print(json.dumps(get_config(), indent=2))

        elif command == "simulate":
            sim_id = int(sys.argv[2]) if len(sys.argv) > 2 else 1
            mode = sys.argv[3] if len(sys.argv) > 3 else None
            result = run_simulation(sim_id, mode)
            print(json.dumps(result, indent=2))

        elif command == "batch":
            start_id = int(sys.argv[2]) if len(sys.argv) > 2 else 1
            count = int(sys.argv[3]) if len(sys.argv) > 3 else 10
            results = run_batch_simulations(start_id, count)
            print(json.dumps(results, indent=2))

        elif command == "validate":
            sim_id = int(sys.argv[2]) if len(sys.argv) > 2 else 1
            result = run_simulation(sim_id)
            is_valid = validate_simulation(result)
            print(f"Simulation {sim_id} valid: {is_valid}")

        else:
            print(f"Unknown command: {command}")
            print("Usage: python game_executables.py [config|simulate|batch|validate] [args...]")
    else:
        print("RIPPLE Game Executables")
        print("Usage:")
        print("  python game_executables.py config            - Show game configuration")
        print("  python game_executables.py simulate [id]     - Run single simulation")
        print("  python game_executables.py batch [start] [n] - Run batch of simulations")
        print("  python game_executables.py validate [id]     - Validate simulation output")
