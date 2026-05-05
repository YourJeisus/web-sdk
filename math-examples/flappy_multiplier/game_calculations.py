"""
Flappy Multiplier Calculations
Deterministic helpers for payout-book driven event generation.
"""

import random
from typing import List, Optional
from game_config import config


def init_random_seed(simulation_id: int) -> None:
    random.seed(simulation_id)


def select_pipe_count(mode: str) -> int:
    pipe_min, pipe_max = config.mode_configs[mode]["pipe_range"]
    return random.randint(pipe_min, pipe_max)


def sample_pipe_multipliers(pipe_count: int, mode: str) -> List[int]:
    factors = list(config.mode_configs[mode]["pipe_factors"])
    while len(factors) < pipe_count:
        factors.append(factors[-1])
    return factors[:pipe_count]


def select_fruit_count(mode: str) -> int:
    fruit_min, fruit_max = config.mode_configs[mode]["fruit_slots_range"]
    return random.randint(fruit_min, fruit_max)


def select_decor_fruit_count(mode: str) -> int:
    decor_min, decor_max = config.mode_configs[mode]["decor_slots_range"]
    return random.randint(decor_min, decor_max)


def sample_fruit_name(mode: str) -> str:
    pool = config.mode_configs[mode]["fruit_pool"]
    names = list(pool.keys())
    weights = [pool[name] for name in names]
    return random.choices(names, weights=weights, k=1)[0]


def sample_decor_fruit_name(mode: str) -> str:
    pool = config.mode_configs[mode]["decor_fruit_pool"]
    names = list(pool.keys())
    weights = [pool[name] for name in names]
    return random.choices(names, weights=weights, k=1)[0]


def sample_star_card(mode: str, max_value: Optional[int] = None) -> int:
    deck = config.star_decks[mode]
    if max_value is not None:
        filtered = [(value, weight) for value, weight in deck if value <= max_value]
        if filtered:
            deck = filtered
    values = [value for value, _ in deck]
    weights = [weight for _, weight in deck]
    return random.choices(values, weights=weights, k=1)[0]


def sample_star_cards(mode: str, selected_value: int, count: int = 3) -> tuple[List[int], int]:
    """Return a committed three-card set and selected index.

    The selected value is inserted once, then decoys are sampled from the same
    deck. The frontend treats this as a reveal, not as fake player-influenced
    randomness.
    """
    cards = [selected_value]
    while len(cards) < count:
        decoy = sample_star_card(mode)
        if len(cards) == count - 1 and all(card == selected_value for card in cards) and decoy == selected_value:
            alternatives = [value for value, _ in config.star_decks[mode] if value != selected_value]
            if alternatives:
                decoy = random.choice(alternatives)
        cards.append(decoy)
    random.shuffle(cards)
    return cards, cards.index(selected_value)
