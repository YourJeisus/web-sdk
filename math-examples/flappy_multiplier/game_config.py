"""
Flappy Multiplier Game Configuration
"""

from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass

try:
    from src.config.config import Config
    from src.config.betmode import BetMode
    from src.config.distributions import Distribution
    SDK_AVAILABLE = True
except ImportError:
    SDK_AVAILABLE = False

    @dataclass
    class BetMode:
        name: str
        cost: float
        max_win: int = 1000
        rtp: float = 0.97
        distributions: List[object] = None

        def __post_init__(self):
            if self.distributions is None:
                self.distributions = []

    class Config:
        def __init__(self):
            self.game_id = ""
            self.bet_modes = []

    class Distribution:
        def __init__(self, criteria, quota, win_criteria=None, conditions=None):
            self._criteria = criteria
            self._quota = quota
            self._win_criteria = win_criteria
            self._conditions = conditions or {}


class GameConfig(Config):
    def __init__(self):
        super().__init__()
        self.game_id = "flappy_multiplier"
        self.game_name = "Flappy Multiplier"
        self.working_name = "Flappy Multiplier"
        self.version = "0.0.1"
        self.provider_number = 1
        self.rtp = 0.96
        self.default_mode = "easy"
        self.buy_features = ("star", "shield")

        self.max_win_by_mode = {
            "easy": 50,
            "medium": 250,
            "hard": 2500,
            "expert": 50000,
        }

        self.win_level_thresholds = {
            "small": 2,
            "medium": 10,
            "big": 50,
            "mega": 200,
        }

        self.fruit_defs = {
            "apple": {"value": 115, "kind": "positive"},
            "banana": {"value": 130, "kind": "positive"},
            "cherry": {"value": 160, "kind": "positive"},
            "strawberry": {"value": 200, "kind": "positive"},
            "blueberry": {"value": 300, "kind": "positive"},
            "golden_apple": {"value": 500, "kind": "positive"},
            "shield": {"value": 100, "kind": "shield"},
            "star": {"value": 100, "kind": "star"},
            "rotten": {"value": 80, "kind": "negative"},
            "poison": {"value": 50, "kind": "poison"},
        }

        self.bonus_prize_pool = {
            "easy": [150, 200, 250],
            "medium": [150, 200, 250],
            "hard": [150, 200, 250, 300],
            "expert": [150, 200, 250, 300],
        }

        self.mode_configs: Dict[str, Dict] = {
            "easy": {
                "pipe_range": (6, 6),
                "pipe_factors": [110, 115, 120, 125, 130, 135],
                "pipe_random_range": None,
                "fruit_slots_range": (0, 2),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 65,
                    "banana": 35,
                },
                "decor_fruit_pool": {
                    "apple": 40,
                    "banana": 30,
                    "cherry": 15,
                    "strawberry": 10,
                    "blueberry": 3,
                    "golden_apple": 2,
                },
                "speed_profile": "normal",
            },
            "medium": {
                "pipe_range": (8, 8),
                "pipe_factors": [120, 125, 130, 135, 140, 145, 150, 155],
                "pipe_random_range": None,
                "fruit_slots_range": (1, 2),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 35,
                    "banana": 30,
                    "cherry": 20,
                    "strawberry": 15,
                },
                "decor_fruit_pool": {
                    "apple": 35,
                    "banana": 25,
                    "cherry": 20,
                    "strawberry": 15,
                    "blueberry": 3,
                    "golden_apple": 2,
                },
                "speed_profile": "normal",
            },
            "hard": {
                "pipe_range": (10, 10),
                "pipe_factors": [130, 135, 140, 145, 150, 160, 170, 180, 190, 200],
                "pipe_random_range": None,
                "fruit_slots_range": (1, 3),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 20,
                    "banana": 18,
                    "cherry": 15,
                    "strawberry": 12,
                    "blueberry": 8,
                    "golden_apple": 2,
                    "shield": 6,
                    "star": 6,
                    "rotten": 13,
                },
                "decor_fruit_pool": {
                    "apple": 28,
                    "banana": 22,
                    "cherry": 20,
                    "strawberry": 18,
                    "blueberry": 8,
                    "golden_apple": 4,
                },
                "speed_profile": "fast",
            },
            "expert": {
                "pipe_range": (15, 15),
                "pipe_factors": [150, 155, 160, 170, 200, 250, 300, 350, 400, 450],
                "pipe_random_range": (500, 1000),
                "fruit_slots_range": (1, 3),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 15,
                    "banana": 12,
                    "cherry": 10,
                    "strawberry": 8,
                    "blueberry": 6,
                    "golden_apple": 3,
                    "shield": 6,
                    "star": 6,
                    "rotten": 20,
                    "poison": 14,
                },
                "decor_fruit_pool": {
                    "apple": 26,
                    "banana": 22,
                    "cherry": 18,
                    "strawberry": 16,
                    "blueberry": 10,
                    "golden_apple": 8,
                },
                "speed_profile": "fast",
            },
        }

        self.buy_mode_configs: Dict[str, Dict] = {}
        for base_mode in self.mode_configs:
            for feature in self.buy_features:
                mode_name = f"{base_mode}_{feature}"
                self.buy_mode_configs[mode_name] = {
                    "base_mode": base_mode,
                    "feature": feature,
                }

        # Cost multipliers are priced from the guaranteed-feature expected payout
        # at the 96% target RTP. Re-run the estimator after math tuning.
        self.buy_cost_multipliers = {
            "easy_star": 2.86,
            "easy_shield": 2.29,
            "medium_star": 3.23,
            "medium_shield": 4.01,
            "hard_star": 3.84,
            "hard_shield": 5.35,
            "expert_star": 3.86,
            "expert_shield": 6.15,
        }

        self.bet_modes = [
            BetMode(name="easy", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["easy"], distributions=[]),
            BetMode(name="medium", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["medium"], distributions=[]),
            BetMode(name="hard", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["hard"], distributions=[]),
            BetMode(name="expert", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["expert"], distributions=[]),
            *[
                BetMode(
                    name=mode_name,
                    cost=self.buy_cost_multipliers[mode_name],
                    rtp=self.rtp,
                    max_win=self.max_win_by_mode[data["base_mode"]],
                    distributions=[],
                )
                for mode_name, data in self.buy_mode_configs.items()
            ],
        ]

    def resolve_bet_mode(self, mode: Optional[str]) -> Tuple[str, Optional[str], str]:
        requested_mode = mode or self.default_mode
        if requested_mode in self.mode_configs:
            return requested_mode, None, requested_mode
        if requested_mode in self.buy_mode_configs:
            data = self.buy_mode_configs[requested_mode]
            return data["base_mode"], data["feature"], requested_mode
        raise KeyError(f"Unknown Flappy bet mode: {requested_mode}")

    def get_mode_config(self, mode: str) -> Dict:
        return self.mode_configs[mode]

    def get_mode_max_win(self, mode: str) -> int:
        return self.max_win_by_mode[mode]


config = GameConfig()
