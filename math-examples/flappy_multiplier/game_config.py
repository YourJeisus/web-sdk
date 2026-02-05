"""
Flappy Multiplier Game Configuration
"""

from typing import Dict, List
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
        self.rtp = 0.97
        self.default_mode = "easy"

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
            "apple": {"value": 105, "kind": "positive"},
            "banana": {"value": 110, "kind": "positive"},
            "cherry": {"value": 125, "kind": "positive"},
            "strawberry": {"value": 150, "kind": "positive"},
            "blueberry": {"value": 200, "kind": "positive"},
            "golden_apple": {"value": 500, "kind": "positive"},
            "shield": {"value": 100, "kind": "shield"},
            "star": {"value": 100, "kind": "star"},
            "rotten": {"value": 90, "kind": "negative"},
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
                "fruit_slots_range": (3, 6),
                "decor_slots_range": (0, 2),
                "win_chance": 0.22,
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
                "fruit_slots_range": (4, 8),
                "decor_slots_range": (0, 2),
                "win_chance": 0.0295,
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
                "fruit_slots_range": (5, 10),
                "decor_slots_range": (0, 2),
                "win_chance": 0.00125,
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
                "fruit_slots_range": (6, 12),
                "decor_slots_range": (0, 2),
                "win_chance": 0.000019,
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

        self.bet_modes = [
            BetMode(name="easy", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["easy"], distributions=[]),
            BetMode(name="medium", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["medium"], distributions=[]),
            BetMode(name="hard", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["hard"], distributions=[]),
            BetMode(name="expert", cost=1.0, rtp=self.rtp, max_win=self.max_win_by_mode["expert"], distributions=[]),
        ]

    def get_mode_config(self, mode: str) -> Dict:
        return self.mode_configs[mode]

    def get_mode_max_win(self, mode: str) -> int:
        return self.max_win_by_mode[mode]


config = GameConfig()
