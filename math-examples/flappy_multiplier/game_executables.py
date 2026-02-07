"""
Flappy Multiplier Game Executables
Entry points for Stake Engine Math SDK integration
"""

from typing import Dict, Any, List
from game_config import config
from gamestate import GameState


def _get_mode_name(mode_obj) -> str:
    if hasattr(mode_obj, "get_name"):
        return mode_obj.get_name()
    return mode_obj.name


def _get_mode_cost(mode_obj) -> float:
    if hasattr(mode_obj, "get_cost"):
        return mode_obj.get_cost()
    return getattr(mode_obj, "cost", 1.0)


def _get_mode_max_win(mode_obj) -> int:
    if hasattr(mode_obj, "get_wincap"):
        return mode_obj.get_wincap()
    return getattr(mode_obj, "max_win", 0)


def _get_mode_rtp(mode_obj) -> float:
    if hasattr(mode_obj, "get_rtp"):
        return mode_obj.get_rtp()
    return getattr(mode_obj, "rtp", getattr(mode_obj, "target_rtp", config.rtp))


def get_config() -> Dict[str, Any]:
    return {
        "game_id": config.game_id,
        "game_name": getattr(config, "game_name", config.working_name),
        "version": config.version,
        "rtp": config.rtp,
        "bet_modes": [
            {
                "name": _get_mode_name(mode),
                "cost": _get_mode_cost(mode),
                "max_win": _get_mode_max_win(mode),
                "target_rtp": _get_mode_rtp(mode),
            }
            for mode in config.bet_modes
        ],
        "difficulty_modes": list(config.mode_configs.keys()),
        "max_win_by_mode": config.max_win_by_mode,
    }


def run_simulation(simulation_id: int, mode: str = None) -> Dict[str, Any]:
    game = GameState()
    return game.run_spin(simulation_id, forced_mode=mode)


def run_batch_simulations(start_id: int, count: int, mode: str = None) -> List[Dict[str, Any]]:
    results = []
    for i in range(count):
        simulation_id = start_id + i
        result = run_simulation(simulation_id, mode)
        result["id"] = simulation_id
        results.append(result)
    return results


def validate_simulation(result: Dict[str, Any]) -> bool:
    if "events" not in result or "payoutMultiplier" not in result:
        return False

    if not isinstance(result["payoutMultiplier"], int):
        return False

    if result["payoutMultiplier"] < 0:
        return False

    events = result.get("events")
    if not isinstance(events, list) or len(events) < 3:
        return False

    for i, event in enumerate(events):
        if event.get("index") != i:
            return False

    if events[0].get("type") != "roundStart":
        return False
    if events[-1].get("type") != "finalWin":
        return False
    if events[-2].get("type") != "setWin":
        return False

    end_round_events = [e for e in events if e.get("type") == "endRound"]
    if len(end_round_events) != 1:
        return False

    round_start = events[0]
    mode = round_start.get("mode")
    if mode in config.max_win_by_mode:
        max_win_hundredths = config.max_win_by_mode[mode] * 100
        if result["payoutMultiplier"] > max_win_hundredths:
            return False

    pipe_count = round_start.get("pipeCount")
    pipe_events = [e for e in events if e.get("type") == "pipe"]
    if pipe_count is not None:
        # Bird must always crash into a pipe — never passes all
        if len(pipe_events) >= pipe_count:
            return False

    # Validate pipeMultipliers length matches pipeCount
    pipe_multipliers = round_start.get("pipeMultipliers")
    if pipe_multipliers is not None:
        if len(pipe_multipliers) != pipe_count:
            return False

    payout_multiplier = end_round_events[0].get("payoutMultiplier")

    # Payout 0 → must have 0 pipe events (immediate crash)
    if payout_multiplier == 0:
        if len(pipe_events) != 0:
            return False
        return True

    # Payout > 0 → verify accumulated mult matches declared payout
    payout_from_events = 100
    for event in events:
        if event.get("type") == "pipe":
            payout_from_events = int(round(payout_from_events * event.get("baseMult", 100) / 100))
        elif event.get("type") in ("fruitCollected", "fruitMissed"):
            payout_from_events = int(round(payout_from_events * event.get("value", 100) / 100))
        elif event.get("type") == "bonusEnd":
            payout_from_events = int(round(payout_from_events * event.get("value", 100) / 100))
    if payout_multiplier != payout_from_events:
        return False

    return True


def on_simulation_start(simulation_id: int):
    pass


def on_simulation_end(simulation_id: int, result: Dict[str, Any]):
    pass


def on_batch_start(start_id: int, count: int):
    pass


def on_batch_end(results: List[Dict[str, Any]]):
    pass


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
        print("Flappy Multiplier Game Executables")
        print("Usage:")
        print("  python game_executables.py config            - Show game configuration")
        print("  python game_executables.py simulate [id]     - Run single simulation")
        print("  python game_executables.py batch [start] [n] - Run batch of simulations")
        print("  python game_executables.py validate [id]     - Validate simulation output")
