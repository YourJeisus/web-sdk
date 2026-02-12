"""
Flappy Multiplier Game State
Core game logic and simulation engine
"""

import random
from typing import Dict, Any, Optional

from game_config import config
from game_calculations import (
    init_random_seed,
    select_pipe_count,
    sample_pipe_multipliers,
    select_fruit_count,
    sample_fruit_name,
    select_decor_fruit_count,
    sample_decor_fruit_name,
    sample_bonus_prizes,
)
from game_events import (
    round_start_event,
    pipe_event,
    fruit_collected_event,
    fruit_missed_event,
    fruit_decor_event,
    bonus_start_event,
    bonus_end_event,
    end_round_event,
    set_win_event,
    final_win_event,
)


class GameState:
    """
    Main game state class that handles round simulation.

    The run_spin() method simulates one complete game round.
    """

    def __init__(self, game_config=None):
        self.config = game_config if game_config is not None else config
        self.events = []
        self.mode = self.config.default_mode
        self.pipe_multipliers = []
        self.pipe_count = 0
        self.payout_hundredths = 0

    def select_mode(self, forced_mode: Optional[str] = None) -> str:
        if forced_mode is not None:
            return forced_mode
        modes = list(self.config.mode_configs.keys())
        return random.choice(modes)

    def run_spin(self, simulation_id: int, forced_mode: Optional[str] = None) -> Dict[str, Any]:
        init_random_seed(simulation_id)

        self.mode = self.select_mode(forced_mode)
        mode_config = self.config.mode_configs[self.mode]

        max_pipe_count = select_pipe_count(self.mode)
        self.pipe_count = max_pipe_count
        self.pipe_multipliers = sample_pipe_multipliers(max_pipe_count, self.mode)
        self.passed_pipe_count = random.randint(0, max_pipe_count - 1)

        cap = self.config.get_mode_max_win(self.mode) * 100

        events = []
        index = 0
        events.append(round_start_event(index, self.mode, self.pipe_count, mode_config["speed_profile"], pipe_multipliers=self.pipe_multipliers))
        index += 1

        current = 100
        shield_active = False
        bonus_id = 0

        fruit_schedule = {i: [] for i in range(self.passed_pipe_count)}
        decor_schedule = {i: [] for i in range(self.passed_pipe_count)}
        if self.passed_pipe_count > 0:
            # Max 1 fruit per pipe — shuffle pipe indices, assign one each
            fruit_total = min(select_fruit_count(self.mode), self.passed_pipe_count)
            pipe_indices = list(range(self.passed_pipe_count))
            random.shuffle(pipe_indices)
            for pipe_index in pipe_indices[:fruit_total]:
                fruit_schedule[pipe_index] = [sample_fruit_name(self.mode)]

            # Decor only on pipes that have no fruit
            decor_total = min(select_decor_fruit_count(self.mode), self.passed_pipe_count)
            empty_pipes = [i for i in range(self.passed_pipe_count) if not fruit_schedule[i]]
            random.shuffle(empty_pipes)
            for pipe_index in empty_pipes[:decor_total]:
                decor_schedule[pipe_index] = [sample_decor_fruit_name(self.mode)]

        for pipe_index in range(self.passed_pipe_count):
            base_mult = self.pipe_multipliers[pipe_index]
            base_mult, current = self._apply_bounds(base_mult, current, cap)
            events.append(pipe_event(index, base_mult))
            index += 1

            for decor_fruit in decor_schedule.get(pipe_index, []):
                events.append(fruit_decor_event(index, decor_fruit))
                index += 1

            for fruit in fruit_schedule.get(pipe_index, []):

                if fruit == "shield":
                    shield_active = True
                    events.append(fruit_collected_event(index, fruit, 100))
                    index += 1
                    continue

                if fruit in ("rotten", "poison") and shield_active:
                    shield_active = False
                    continue

                if fruit == "star":
                    bonus_id += 1
                    events.append(fruit_collected_event(index, fruit, 100, bonus_id))
                    index += 1
                    prizes = sample_bonus_prizes(self.mode, count=3)
                    picked_index = random.randrange(len(prizes))
                    events.append(bonus_start_event(index, bonus_id, prizes, picked_index))
                    index += 1
                    bonus_value = prizes[picked_index]
                    bonus_value, current = self._apply_bounds(bonus_value, current, cap)
                    events.append(bonus_end_event(index, bonus_id, bonus_value))
                    index += 1
                    continue

                if fruit == "golden_apple":
                    value = 500
                elif fruit == "poison":
                    value = 50
                else:
                    value = self.config.fruit_defs[fruit]["value"]

                value, current = self._apply_bounds(value, current, cap)

                if fruit in ("rotten", "poison"):
                    events.append(fruit_missed_event(index, fruit, value))
                else:
                    events.append(fruit_collected_event(index, fruit, value))
                index += 1

        payout = current if self.passed_pipe_count > 0 else 0
        events.append(end_round_event(index, payout))
        index += 1
        events.append(set_win_event(index, payout))
        index += 1
        events.append(final_win_event(index, payout))

        self.events = events
        self.payout_hundredths = payout

        self._record_analytics()

        return {"events": events, "payoutMultiplier": payout}

    def _record_analytics(self):
        self.record(f"mode_{self.mode}", 1)
        if self.payout_hundredths > 0:
            self.record("win_round", 1)
        else:
            self.record("loss_round", 1)

    def record(self, key: str, value: Any):
        # SDK hook placeholder
        pass

    def get_state_summary(self) -> Dict[str, Any]:
        return {
            "mode": self.mode,
            "pipe_count": self.pipe_count,
            "payout_multiplier": self.payout_hundredths / 100.0,
            "payout_hundredths": self.payout_hundredths,
        }

    @staticmethod
    def _apply_bounds(value: int, current: int, cap: int) -> (int, int):
        next_total = int(round(current * value / 100))
        if next_total > cap:
            value = max(0, int(round(cap * 100 / max(1, current))))
            next_total = cap
        if next_total < 1:
            value = max(0, value)
            next_total = max(1, next_total)
        return value, next_total


def run_test_simulation(simulation_id: int = 12345, mode: str = None) -> Dict[str, Any]:
    game = GameState()
    result = game.run_spin(simulation_id, forced_mode=mode)

    print()
    print("=" * 60)
    print(f"Flappy Multiplier Test Simulation #{simulation_id}")
    print("=" * 60)

    summary = game.get_state_summary()
    print(f"Mode: {summary['mode']}")
    print(f"Pipe Count: {summary['pipe_count']}")
    print(f"Payout: {summary['payout_multiplier']:.2f}x ({summary['payout_hundredths']} hundredths)")
    print(f"Event Count: {len(result['events'])}")
    print("=" * 60)
    print()

    return result


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        sim_id = int(sys.argv[1])
        mode = sys.argv[2] if len(sys.argv) > 2 else None
        run_test_simulation(sim_id, mode)
    else:
        print("Running 5 test simulations...")
        print()
        for i in range(5):
            run_test_simulation(1000 + i)
