"""
Flappy Multiplier Calculations
Deterministic helpers for pipe/fruit/bonus generation
"""

import random
from typing import List
from game_config import config


def init_random_seed(simulation_id: int) -> None:
    random.seed(simulation_id)


def select_pipe_count(mode: str) -> int:
    pipe_min, pipe_max = config.mode_configs[mode]["pipe_range"]
    return random.randint(pipe_min, pipe_max)


def sample_pipe_multipliers(pipe_count: int, mode: str) -> List[int]:
    factors = list(config.mode_configs[mode]["pipe_factors"])
    random_range = config.mode_configs[mode].get("pipe_random_range")
    while len(factors) < pipe_count:
        if random_range:
            factors.append(random.randint(random_range[0], random_range[1]))
        else:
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


def sample_bonus_prizes(mode: str, count: int = 3) -> List[int]:
    prize_pool = config.bonus_prize_pool.get(mode, [50, 100, 150])
    return random.choices(prize_pool, k=count)


def select_win(mode: str) -> bool:
    win_chance = config.mode_configs[mode].get("win_chance", 0.2)
    return random.random() < win_chance
