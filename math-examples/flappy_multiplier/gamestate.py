"""
Flappy Multiplier Game State
Core game logic and simulation engine
"""

import json
import random
from pathlib import Path
from typing import Dict, Any, Optional, List, Tuple, Set

from game_config import config

WEIGHTS_FILE = Path(__file__).parent / "crash_weights.json"
_crash_weights_cache: Dict[str, Any] = {}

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
    shield_crash_event,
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
        self.bet_mode = self.config.default_mode
        self.buy_feature = None
        self.pipe_multipliers = []
        self.pipe_count = 0
        self.payout_hundredths = 0

    def select_mode(self, forced_mode: Optional[str] = None) -> str:
        if forced_mode is not None:
            return forced_mode
        modes = list(self.config.mode_configs.keys())
        return random.choice(modes)

    def _select_crash_position(self, max_pipe_count: int) -> int:
        global _crash_weights_cache
        if not _crash_weights_cache and WEIGHTS_FILE.exists():
            with open(WEIGHTS_FILE) as f:
                _crash_weights_cache = json.load(f)

        mode_data = _crash_weights_cache.get(self.mode)
        if mode_data and "weights" in mode_data:
            weights = mode_data["weights"][:max_pipe_count]
            if len(weights) == max_pipe_count:
                return random.choices(range(max_pipe_count), weights=weights, k=1)[0]

        return random.randint(0, max_pipe_count - 1)

    def _generate_fruit_schedule(self, pipe_range: range, exclude: Optional[Set[str]] = None) -> Tuple[Dict, Dict]:
        """Generate fruit and decor schedules for a range of pipes."""
        excluded = exclude or set()
        count = len(pipe_range)
        fruit_schedule: Dict[int, List[str]] = {}
        decor_schedule: Dict[int, List[str]] = {}
        if count <= 0:
            return fruit_schedule, decor_schedule

        fruit_total = min(select_fruit_count(self.mode), count)
        pipe_indices = list(pipe_range)
        random.shuffle(pipe_indices)
        for pi in pipe_indices[:fruit_total]:
            fname = sample_fruit_name(self.mode)
            if excluded:
                while fname in excluded:
                    fname = sample_fruit_name(self.mode)
            fruit_schedule[pi] = [fname]

        decor_total = min(select_decor_fruit_count(self.mode), count)
        empty_pipes = [i for i in pipe_range if not fruit_schedule.get(i)]
        random.shuffle(empty_pipes)
        for pi in empty_pipes[:decor_total]:
            decor_schedule[pi] = [sample_decor_fruit_name(self.mode)]

        return fruit_schedule, decor_schedule

    def _process_fruit(self, fruit: str, events: list, index: int, current: int, cap: int, bonus_id: int) -> Tuple[int, int, int]:
        """Process a single fruit — append events, update multiplier. Returns (index, current, bonus_id)."""
        if fruit == "shield":
            events.append(fruit_collected_event(index, fruit, 100))
            return index + 1, current, bonus_id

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
            return index + 1, current, bonus_id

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
        return index + 1, current, bonus_id

    def _emit_pipe_segment(self, events: list, index: int, current: int, cap: int, bonus_id: int,
                           pipe_range: range, fruit_schedule: Dict, decor_schedule: Dict) -> Tuple[int, int, int]:
        """Emit pipe + fruit/decor events for a range of pipes. Returns (index, current, bonus_id)."""
        for pipe_index in pipe_range:
            base_mult = self.pipe_multipliers[pipe_index]
            base_mult, current = self._apply_bounds(base_mult, current, cap)
            events.append(pipe_event(index, base_mult))
            index += 1

            for decor_fruit in decor_schedule.get(pipe_index, []):
                events.append(fruit_decor_event(index, decor_fruit))
                index += 1

            for fruit in fruit_schedule.get(pipe_index, []):
                index, current, bonus_id = self._process_fruit(fruit, events, index, current, cap, bonus_id)

        return index, current, bonus_id

    def run_spin(self, simulation_id: int, forced_mode: Optional[str] = None, forced_crash_at: Optional[int] = None) -> Dict[str, Any]:
        init_random_seed(simulation_id)

        self.bet_mode = self.select_mode(forced_mode)
        self.mode, self.buy_feature, _ = self.config.resolve_bet_mode(self.bet_mode)
        mode_config = self.config.mode_configs[self.mode]

        max_pipe_count = select_pipe_count(self.mode)
        self.pipe_count = max_pipe_count
        self.pipe_multipliers = sample_pipe_multipliers(max_pipe_count, self.mode)

        # Always consume the random draw for crash position to keep PRNG aligned
        natural_crash = self._select_crash_position(max_pipe_count)
        if forced_crash_at is not None:
            crash1 = min(forced_crash_at, max_pipe_count - 1)
        else:
            crash1 = natural_crash

        cap = self.config.get_mode_max_win(self.mode) * 100

        exclude_fruits: Set[str] = set()
        if self.buy_feature in ("shield", "star"):
            exclude_fruits.add(self.buy_feature)

        if self.buy_feature == "shield" and max_pipe_count > 1:
            crash1 = min(crash1, max_pipe_count - 2)

        # --- Phase 1 fruit schedule (pipes 0..crash1-1) ---
        fruit_schedule_1, decor_schedule_1 = self._generate_fruit_schedule(
            range(crash1),
            exclude=exclude_fruits,
        )

        # Check if shield was collected before crash
        shield_collected = self.buy_feature == "shield" or any(
            f == "shield" for fruits in fruit_schedule_1.values() for f in fruits
        )

        # --- Determine second crash if shield gives extra life ---
        shield_crash_pipe = None
        crash2 = None
        fruit_schedule_2: Dict[int, List[str]] = {}
        decor_schedule_2: Dict[int, List[str]] = {}

        if shield_collected and crash1 < max_pipe_count - 1:
            shield_crash_pipe = crash1
            remaining = max_pipe_count - crash1 - 1
            if remaining > 0:
                crash2 = crash1 + 1 + self._select_crash_position(remaining)
                crash2 = min(crash2, max_pipe_count)
            else:
                crash2 = max_pipe_count

            # Extended section fruits (no shield — already used)
            ext_range = range(crash1, crash2)
            fruit_schedule_2, decor_schedule_2 = self._generate_fruit_schedule(
                ext_range,
                exclude=exclude_fruits | {"shield"},
            )

        actual_passed = crash2 if crash2 is not None else crash1
        self.passed_pipe_count = actual_passed

        # --- Build event list ---
        events = []
        index = 0

        rs_event = round_start_event(index, self.mode, self.pipe_count, mode_config["speed_profile"], pipe_multipliers=self.pipe_multipliers)
        if shield_crash_pipe is not None:
            rs_event["shieldCrashPipe"] = shield_crash_pipe
        events.append(rs_event)
        index += 1

        current = 100
        bonus_id = 0

        if self.buy_feature == "shield":
            events.append(fruit_collected_event(index, "shield", 100))
            index += 1
        elif self.buy_feature == "star":
            index, current, bonus_id = self._process_fruit(
                "star",
                events,
                index,
                current,
                cap,
                bonus_id,
            )

        # Phase 1: pipes 0..crash1-1
        index, current, bonus_id = self._emit_pipe_segment(
            events, index, current, cap, bonus_id,
            range(crash1), fruit_schedule_1, decor_schedule_1,
        )

        # Shield crash: bird crashes at pipe crash1, shield absorbs
        if shield_crash_pipe is not None:
            crash_pipe_mult = self.pipe_multipliers[crash1]
            events.append(shield_crash_event(index, crash_pipe_mult))
            index += 1

            # Phase 2: pass the restored crash pipe, then continue until the second crash.
            index, current, bonus_id = self._emit_pipe_segment(
                events, index, current, cap, bonus_id,
                range(crash1, crash2), fruit_schedule_2, decor_schedule_2,
            )

        payout = current if actual_passed > 0 or self.buy_feature == "star" else 0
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
            "bet_mode": self.bet_mode,
            "buy_feature": self.buy_feature,
            "pipe_count": self.pipe_count,
            "payout_multiplier": self.payout_hundredths / 100.0,
            "payout_hundredths": self.payout_hundredths,
        }

    @staticmethod
    def _apply_bounds(value: int, current: int, cap: int) -> (int, int):
        next_total = int(round(current * value / 100))
        if next_total > cap:
            value = max(0, int(cap * 100 / max(1, current)))
            next_total = int(round(current * value / 100))
            while next_total > cap and value > 0:
                value -= 1
                next_total = int(round(current * value / 100))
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
