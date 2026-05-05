"""
Flappy Multiplier Event Helpers
Pipe/fruit/feature event schema for payout-book driven rounds.
"""

from typing import Dict, List
from game_config import config


def multiplier_to_hundredths(multiplier: float) -> int:
    return int(round(multiplier * 100))


def hundredths_to_multiplier(amount: int) -> float:
    return amount / 100.0


def apply_factor(current: int, factor: int) -> int:
    return max(0, int(round(current * factor / 100)))


def visible_payout_from_events(events: List[Dict]) -> int:
    """Return the payout implied by visible multiplier events.

    The book payout must match this value. `endRound`, `setWin`, and
    `finalWin` are settlement events and must not alter the multiplier.
    """
    current = 100
    has_multiplier_event = False

    for event in events:
        event_type = event.get("type")
        factor = None
        if event_type == "pipe":
            factor = event.get("baseMult")
        elif event_type in ("fruitCollected", "fruitMissed"):
            factor = event.get("value")
        elif event_type == "bonusEnd":
            factor = event.get("value")

        if factor is None:
            continue

        current = apply_factor(current, int(factor))
        has_multiplier_event = True

    return current if has_multiplier_event else 0


def get_win_level(amount: int) -> int:
    multiplier = amount / 100
    if multiplier >= config.win_level_thresholds["mega"]:
        return 4
    if multiplier >= config.win_level_thresholds["big"]:
        return 3
    if multiplier >= config.win_level_thresholds["medium"]:
        return 2
    if multiplier >= config.win_level_thresholds["small"]:
        return 1
    return 0


def round_start_event(index: int, mode: str, pipe_count: int, speed_profile: str, pipe_multipliers: List[int] = None) -> Dict:
    event = {
        "index": index,
        "type": "roundStart",
        "mode": mode,
        "pipeCount": pipe_count,
        "speedProfile": speed_profile,
    }
    if pipe_multipliers is not None:
        event["pipeMultipliers"] = pipe_multipliers
    return event


def pipe_event(index: int, base_mult: int, pipe_index: int = None, cumulative: int = None) -> Dict:
    event = {
        "index": index,
        "type": "pipe",
        "baseMult": base_mult,
    }
    if pipe_index is not None:
        event["pipeIndex"] = pipe_index
    if cumulative is not None:
        event["cumulative"] = cumulative
    return event


def fruit_collected_event(index: int, fruit: str, value: int, bonus_id: int = None) -> Dict:
    event = {
        "index": index,
        "type": "fruitCollected",
        "fruit": fruit,
        "value": value,
    }
    if bonus_id is not None:
        event["bonusId"] = bonus_id
    return event


def fruit_missed_event(index: int, fruit: str, value: int) -> Dict:
    return {
        "index": index,
        "type": "fruitMissed",
        "fruit": fruit,
        "value": value,
    }


def fruit_decor_event(index: int, fruit: str) -> Dict:
    return {
        "index": index,
        "type": "fruitDecor",
        "fruit": fruit,
    }


def bonus_start_event(index: int, bonus_id: int, prizes: List[int], picked_index: int) -> Dict:
    return {
        "index": index,
        "type": "bonusStart",
        "bonusId": bonus_id,
        "prizes": prizes,
        "pickedIndex": picked_index,
    }


def bonus_end_event(index: int, bonus_id: int, value: int) -> Dict:
    return {
        "index": index,
        "type": "bonusEnd",
        "bonusId": bonus_id,
        "value": value,
    }


def shield_activated_event(index: int) -> Dict:
    return {
        "index": index,
        "type": "shieldActivated",
    }


def shield_used_event(index: int, pipe_index: int, base_mult: int) -> Dict:
    return {
        "index": index,
        "type": "shieldUsed",
        "pipeIndex": pipe_index,
        "baseMult": base_mult,
    }


def shield_crash_event(index: int, base_mult: int) -> Dict:
    return {
        "index": index,
        "type": "shieldCrash",
        "baseMult": base_mult,
    }


def end_round_event(index: int, payout_multiplier: int) -> Dict:
    return {
        "index": index,
        "type": "endRound",
        "payoutMultiplier": payout_multiplier,
    }


def set_win_event(index: int, amount: int) -> Dict:
    return {
        "index": index,
        "type": "setWin",
        "amount": amount,
        "winLevel": get_win_level(amount),
    }


def final_win_event(index: int, amount: int) -> Dict:
    return {
        "index": index,
        "type": "finalWin",
        "amount": amount,
    }
