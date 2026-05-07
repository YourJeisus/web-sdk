"""
Flappy Multiplier Game State
Core payout-book driven simulation engine.
"""

import random
from typing import Dict, Any, Optional, List, Tuple

from game_config import config, PayoutBookEntry
from game_calculations import (
    init_random_seed,
    select_pipe_count,
    sample_pipe_multipliers,
    select_decor_fruit_count,
    sample_decor_fruit_name,
    sample_fruit_name,
    sample_star_card,
    sample_star_cards,
)
from game_events import (
    apply_factor,
    round_start_event,
    pipe_event,
    fruit_collected_event,
    fruit_missed_event,
    fruit_decor_event,
    bonus_start_event,
    bonus_end_event,
    shield_activated_event,
    shield_used_event,
    end_round_event,
    set_win_event,
    final_win_event,
    visible_payout_from_events,
)


class GameState:
    """
    Main game state class that handles one complete round simulation.

    A payout-book target is sampled first to shape volatility. The published
    payout is then settled from the visible pipe, fruit, shield, and star
    events so replayed events always reproduce the win amount.
    """

    def __init__(self, game_config=None):
        self.config = game_config if game_config is not None else config
        self.events = []
        self.mode = self.config.default_mode
        self.bet_mode = self.config.default_mode
        self.buy_feature = None
        self.organic_star = False
        self.pipe_multipliers: List[int] = []
        self.pipe_count = 0
        self.payout_hundredths = 0
        self.passed_pipe_count = 0

    def select_mode(self, forced_mode: Optional[str] = None) -> str:
        if forced_mode is not None:
            return forced_mode
        modes = list(self.config.mode_configs.keys())
        return random.choice(modes)

    def _sample_base_payout(self) -> int:
        entries = self.config.get_base_payout_book(self.mode)
        return self._weighted_entry_choice(entries).payout

    def _sample_shield_payout(self) -> int:
        base = self._sample_base_payout()
        if base > 0:
            return base
        return self.config.shield_configs[self.mode]["floor"]

    def _sample_star_path(self) -> int:
        base = self._sample_base_payout()
        if base > 0:
            return base
        return self.config.star_configs[self.mode]["path_floor"]

    def _sample_target_payout(self) -> Tuple[int, Optional[int]]:
        cap = self.config.get_mode_max_win(self.mode) * 100
        if self.buy_feature == "shield":
            return min(cap, self._sample_shield_payout()), None
        if self._has_star_feature():
            path = self._sample_star_path()
            card = sample_star_card(self.mode)
            return min(cap, apply_factor(path, card)), card
        return min(cap, self._sample_base_payout()), None

    def _has_star_feature(self) -> bool:
        return self.buy_feature == "star" or self.organic_star

    def _select_pipe_count(self) -> int:
        if self.buy_feature == "shield":
            shield_pipe_count = self.config.shield_configs[self.mode].get("pipe_count")
            if shield_pipe_count is not None:
                return int(shield_pipe_count)
        return select_pipe_count(self.mode)

    @staticmethod
    def _weighted_entry_choice(entries: List[PayoutBookEntry]) -> PayoutBookEntry:
        weights = [entry.weight for entry in entries]
        return random.choices(entries, weights=weights, k=1)[0]

    def _pipe_product_after(self, count: int) -> int:
        current = 100
        for factor in self.pipe_multipliers[:count]:
            current = apply_factor(current, factor)
        return current

    def _apply_pipe_slice(self, current: int, start_index: int, end_index: int) -> int:
        for factor in self.pipe_multipliers[start_index:end_index]:
            current = apply_factor(current, factor)
        return current

    def _pipe_count_for_target(self, target: int) -> int:
        if target <= 0:
            return 0
        max_passable = max(1, self.pipe_count - 1)
        passed = 1
        current = 100
        for i, factor in enumerate(self.pipe_multipliers[:max_passable], start=1):
            next_current = apply_factor(current, factor)
            if next_current <= max(target, 100) or i <= 1:
                passed = i
                current = next_current
            else:
                break
        if target >= self._pipe_product_after(max_passable):
            passed = max_passable
        return max(1, min(max_passable, passed))

    def _shield_use_pipe(self, passed: int) -> int:
        sc = self.config.shield_configs[self.mode]
        min_pre = sc["min_pre"]
        min_post = sc["min_post"]
        win_start, win_end = sc["window"]
        min_passed = min(self.pipe_count - 1, min_pre + min_post)
        passed = max(passed, min_passed)
        last_allowed = min(win_end, passed - min_post + 1, self.pipe_count - min_post)
        first_allowed = max(win_start, min_pre + 1)
        if last_allowed < first_allowed:
            first_allowed = max(1, min(passed, first_allowed))
            last_allowed = first_allowed
        # Return zero-based pipe index that absorbs the crash.
        return random.randint(first_allowed, last_allowed) - 1

    def _star_pipe(self, passed: int) -> int:
        sc = self.config.star_configs[self.mode]
        win_start, win_end = sc["window"]
        min_post = sc["min_post"]
        last_allowed = min(win_end, passed - min_post)
        first_allowed = win_start
        if last_allowed < first_allowed:
            first_allowed = max(1, min(passed, first_allowed))
            last_allowed = first_allowed
        # Return one-based "after pipe N" position for placing the star event.
        return random.randint(first_allowed, last_allowed)

    def _forced_pipe_minimum(self) -> int:
        if self.buy_feature == "shield":
            sc = self.config.shield_configs[self.mode]
            return min(self.pipe_count - 1, sc["min_pre"] + sc["min_post"])
        if self._has_star_feature():
            sc = self.config.star_configs[self.mode]
            return min(self.pipe_count - 1, sc["window"][0] + sc["min_post"])
        return 0

    def _decorate_pipe(self, events: list, index: int, pipe_index: int, occupied: bool) -> int:
        if occupied:
            return index
        if select_decor_fruit_count(self.mode) <= 0:
            return index
        if random.random() < 0.22:
            events.append(fruit_decor_event(index, sample_decor_fruit_name(self.mode)))
            return index + 1
        return index

    def _candidate_fruit(
        self,
        current: int,
        target: int,
        cap: int,
        forbidden_negative: bool,
        gold_used: bool,
        future_pipe_start: int,
        future_pipe_end: int,
    ) -> Optional[Tuple[str, int]]:
        values = self.config.fruit_values_by_mode[self.mode]
        candidates: List[Tuple[str, int]] = []

        def fits_cap_after_future(value: int) -> bool:
            next_value = apply_factor(current, value)
            return self._apply_pipe_slice(next_value, future_pipe_start, future_pipe_end) <= cap

        if target < current and forbidden_negative:
            return None

        if target < current:
            for fruit in ("poison", "rotten"):
                value = values.get(fruit)
                if isinstance(value, int):
                    candidates.append((fruit, value))
        else:
            for fruit in ("apple", "banana", "cherry", "strawberry", "blueberry"):
                value = values.get(fruit)
                if isinstance(value, int):
                    next_value = apply_factor(current, value)
                    if (
                        next_value <= cap
                        and next_value <= max(target, current * 2)
                        and fits_cap_after_future(value)
                    ):
                        candidates.append((fruit, value))

            gold_values = values.get("golden_apple")
            if isinstance(gold_values, tuple) and not gold_used:
                for value in gold_values:
                    next_value = apply_factor(current, value)
                    # Cap-aware: never show a gold value that would be visibly truncated.
                    if next_value <= cap and next_value <= max(target, current) and fits_cap_after_future(value):
                        candidates.append(("golden_apple", value))

        if not candidates:
            return None

        if target >= current:
            candidates.sort(key=lambda item: abs(target - apply_factor(current, item[1])))
        else:
            candidates.sort(key=lambda item: apply_factor(current, item[1]))
        best = candidates[: min(3, len(candidates))]
        return random.choice(best)

    def _emit_fruit_if_useful(
        self,
        events: list,
        index: int,
        current: int,
        target: int,
        cap: int,
        pipe_index: int,
        shield_use_pipe: Optional[int],
        star_after_pipe: Optional[int] = None,
        gold_used: bool = False,
        future_pipe_start: int = 0,
        future_pipe_end: int = 0,
    ) -> Tuple[int, int, bool, bool]:
        if target <= 0:
            return index, current, False, gold_used
        if random.random() > 0.45 and abs(target - current) < max(20, current * 0.25):
            return index, current, False, gold_used

        shield_negative_guard = (
            self.config.shield_configs[self.mode]["min_post"]
            if shield_use_pipe is not None
            else 0
        )
        forbidden_negative = (
            shield_use_pipe is not None
            and pipe_index >= shield_use_pipe
            and pipe_index < shield_use_pipe + shield_negative_guard
        ) or (
            star_after_pipe is not None
            and pipe_index + 1 >= star_after_pipe
            and pipe_index + 1 <= star_after_pipe + 2
        )
        fruit = self._candidate_fruit(
            current,
            target,
            cap,
            forbidden_negative,
            gold_used,
            future_pipe_start,
            future_pipe_end,
        )
        if fruit is None:
            return index, current, False, gold_used

        fruit_name, value = fruit
        current = apply_factor(current, value)
        if fruit_name in ("rotten", "poison"):
            events.append(fruit_missed_event(index, fruit_name, value))
        else:
            events.append(fruit_collected_event(index, fruit_name, value))
        return index + 1, current, True, gold_used or fruit_name == "golden_apple"

    def _emit_pipes_and_features(
        self,
        target: int,
        selected_star_card: Optional[int],
    ) -> Tuple[List[Dict[str, Any]], int]:
        mode_config = self.config.mode_configs[self.mode]
        cap = self.config.get_mode_max_win(self.mode) * 100
        passed = max(self._pipe_count_for_target(target), self._forced_pipe_minimum())
        passed = min(max(0, passed), self.pipe_count - 1)

        shield_use_pipe = self._shield_use_pipe(passed) if self.buy_feature == "shield" and passed > 0 else None
        if shield_use_pipe is not None:
            passed = max(passed, shield_use_pipe + self.config.shield_configs[self.mode]["min_post"])
            passed = min(passed, self.pipe_count - 1)
        star_after_pipe = self._star_pipe(passed) if self._has_star_feature() and passed > 0 else None

        events: List[Dict[str, Any]] = []
        index = 0
        rs_event = round_start_event(
            index,
            self.mode,
            self.pipe_count,
            mode_config["speed_profile"],
            pipe_multipliers=self.pipe_multipliers,
        )
        if shield_use_pipe is not None:
            rs_event["shieldUsePipe"] = shield_use_pipe
            rs_event["shieldCrashPipe"] = shield_use_pipe
        if star_after_pipe is not None:
            rs_event["starPipe"] = star_after_pipe
        events.append(rs_event)
        index += 1

        current = 100
        bonus_id = 0
        if self.buy_feature == "shield":
            events.append(shield_activated_event(index))
            index += 1

        gold_used = False
        for pipe_index in range(passed):
            if shield_use_pipe is not None and pipe_index == shield_use_pipe:
                events.append(shield_used_event(index, pipe_index, self.pipe_multipliers[pipe_index]))
                index += 1

            factor = self.pipe_multipliers[pipe_index]
            if apply_factor(current, factor) > cap:
                break
            current = apply_factor(current, factor)
            events.append(pipe_event(index, factor, pipe_index=pipe_index + 1, cumulative=current))
            index += 1

            occupied = False
            if star_after_pipe is not None and pipe_index + 1 == star_after_pipe:
                bonus_id += 1
                card_value = selected_star_card if selected_star_card is not None else sample_star_card(self.mode)
                future_pipe_start = pipe_index + 1
                future_pipe_end = passed
                allowed_cards = [
                    value
                    for value, _ in self.config.star_decks[self.mode]
                    if self._apply_pipe_slice(apply_factor(current, value), future_pipe_start, future_pipe_end) <= cap
                ]
                if not allowed_cards:
                    allowed_cards = [
                        value
                        for value, _ in self.config.star_decks[self.mode]
                        if apply_factor(current, value) <= cap
                    ]
                if allowed_cards and card_value not in allowed_cards:
                    card_value = sample_star_card(self.mode, max_value=max(allowed_cards))
                cards, picked_index = sample_star_cards(self.mode, card_value)
                events.append(fruit_collected_event(index, "star", 100, bonus_id))
                index += 1
                events.append(bonus_start_event(index, bonus_id, cards, picked_index))
                index += 1
                current = apply_factor(current, card_value)
                events.append(bonus_end_event(index, bonus_id, card_value))
                index += 1
                occupied = True

            fruit_target = target
            if (
                star_after_pipe is not None
                and selected_star_card
                and pipe_index + 1 <= star_after_pipe
            ):
                fruit_target = max(1, int(round(target * 100 / selected_star_card)))

            index, current, did_fruit, gold_used = self._emit_fruit_if_useful(
                events,
                index,
                current,
                fruit_target,
                cap,
                pipe_index,
                shield_use_pipe,
                star_after_pipe,
                gold_used,
                pipe_index + 1,
                passed,
            )
            occupied = occupied or did_fruit
            index = self._decorate_pipe(events, index, pipe_index, occupied)

        return events, index

    def run_spin(
        self,
        simulation_id: int,
        forced_mode: Optional[str] = None,
        forced_payout_hundredths: Optional[int] = None,
        forced_star_card: Optional[int] = None,
    ) -> Dict[str, Any]:
        init_random_seed(simulation_id)

        self.bet_mode = self.select_mode(forced_mode)
        self.mode, self.buy_feature, _ = self.config.resolve_bet_mode(self.bet_mode)
        self.organic_star = (
            self.buy_feature is None
            and random.random() < self.config.organic_star_candidate_chances.get(self.mode, 0)
        )

        self.pipe_count = self._select_pipe_count()
        self.pipe_multipliers = sample_pipe_multipliers(self.pipe_count, self.mode)

        if forced_payout_hundredths is None:
            target_payout, selected_star_card = self._sample_target_payout()
        else:
            target_payout = forced_payout_hundredths
            selected_star_card = forced_star_card

        cap = self.config.get_mode_max_win(self.mode) * 100
        target_payout = min(cap, max(0, int(target_payout)))

        events, index = self._emit_pipes_and_features(target_payout, selected_star_card)
        visible_payout = min(cap, visible_payout_from_events(events))

        events.append(end_round_event(index, visible_payout))
        index += 1
        events.append(set_win_event(index, visible_payout))
        index += 1
        events.append(final_win_event(index, visible_payout))

        self.events = events
        self.payout_hundredths = visible_payout
        self.passed_pipe_count = len([event for event in events if event["type"] == "pipe"])

        self._record_analytics()

        return {"events": events, "payoutMultiplier": visible_payout}

    def _record_analytics(self):
        self.record(f"mode_{self.mode}", 1)
        if self.buy_feature:
            self.record(f"feature_{self.buy_feature}", 1)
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


def run_test_simulation(simulation_id: int = 12345, mode: str = None) -> Dict[str, Any]:
    game = GameState()
    result = game.run_spin(simulation_id, forced_mode=mode)

    print()
    print("=" * 60)
    print(f"Flappy Multiplier Test Simulation #{simulation_id}")
    print("=" * 60)

    summary = game.get_state_summary()
    print(f"Mode: {summary['mode']}")
    print(f"Bet Mode: {summary['bet_mode']}")
    print(f"Feature: {summary['buy_feature'] or 'none'}")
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
