"""
Flappy Multiplier Game Configuration

The publishable math source of truth is the generated lookup/book table:
1. use the payout books as volatility targets while authoring a round path;
2. emit fixed pipe, fruit, shield, and star events;
3. settle the round to the multiplier implied by those visible events.
"""

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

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


PAYOUT_WEIGHT_SCALE = 1_000_000


def multiplier_to_hundredths(value: float) -> int:
    return int(round(value * 100))


def percent_to_weight(percent: float) -> int:
    return int(round(percent * PAYOUT_WEIGHT_SCALE))


@dataclass(frozen=True)
class PayoutBookEntry:
    payout: int
    percent: float

    @property
    def weight(self) -> int:
        return percent_to_weight(self.percent)


class GameConfig(Config):
    def __init__(self):
        super().__init__()
        self.game_id = "flappy_multiplier"
        self.game_name = "Flappy Multiplier"
        self.working_name = "Flappy Multiplier"
        self.version = "0.0.1"
        self.provider_number = 1
        self.rtp = 0.97
        self.feature_rtp = 0.965
        self.default_mode = "easy"
        self.buy_features = ("star", "shield")

        self.max_win_by_mode = {
            "easy": 75,
            "medium": 500,
            "hard": 5000,
            "expert": 50000,
        }

        self.win_level_thresholds = {
            "small": 2,
            "medium": 10,
            "big": 50,
            "mega": 200,
        }

        self.fruit_values_by_mode = {
            "easy": {
                "apple": 104,
                "banana": 108,
                "cherry": 115,
                "golden_apple": (300, 500),
            },
            "medium": {
                "apple": 104,
                "banana": 108,
                "cherry": 118,
                "strawberry": 130,
                "blueberry": 160,
                "golden_apple": (500, 1000),
                "rotten": 90,
            },
            "hard": {
                "apple": 105,
                "banana": 110,
                "cherry": 122,
                "strawberry": 140,
                "blueberry": 185,
                "golden_apple": (800, 2000),
                "rotten": 85,
                "poison": 60,
            },
            "expert": {
                "apple": 105,
                "banana": 110,
                "cherry": 125,
                "strawberry": 150,
                "blueberry": 220,
                "golden_apple": (1500, 5000),
                "rotten": 80,
                "poison": 50,
            },
        }

        self.fruit_defs = {
            "apple": {"kind": "positive"},
            "banana": {"kind": "positive"},
            "cherry": {"kind": "positive"},
            "strawberry": {"kind": "positive"},
            "blueberry": {"kind": "positive"},
            "golden_apple": {"kind": "positive"},
            "shield": {"kind": "shield"},
            "star": {"kind": "star"},
            "rotten": {"kind": "negative"},
            "poison": {"kind": "poison"},
        }

        self.star_decks = {
            "easy": [(200, 58), (300, 27), (600, 12), (1500, 3)],
            "medium": [(200, 52), (500, 30), (1200, 15), (4000, 3)],
            "hard": [(300, 55), (800, 28), (2500, 14), (12000, 3)],
            "expert": [(500, 58), (1500, 28), (5000, 11), (25000, 3)],
        }

        self.shield_configs = {
            "easy": {"enabled": True, "min_pre": 3, "min_post": 3, "window": (4, 4), "floor": 115, "pipe_count": 7},
            "medium": {"enabled": True, "min_pre": 3, "min_post": 3, "window": (4, 6), "floor": 162},
            "hard": {"enabled": True, "min_pre": 4, "min_post": 3, "window": (5, 7), "floor": 300},
            "expert": {"enabled": True, "min_pre": 5, "min_post": 3, "window": (6, 9), "floor": 589},
        }

        self.star_configs = {
            "easy": {"window": (2, 4), "min_post": 2, "path_floor": 41},
            "medium": {"window": (3, 5), "min_post": 2, "path_floor": 64},
            "hard": {"window": (3, 7), "min_post": 3, "path_floor": 65},
            "expert": {"window": (4, 10), "min_post": 3, "path_floor": 73},
        }

        self.organic_star_chances = {
            "easy": 0.002,
            "medium": 0.004,
            "hard": 0.007,
            "expert": 0.010,
        }

        # Organic Star candidates are generated more often than the final
        # weighted target so the lookup optimizer has enough path variety.
        self.organic_star_candidate_chances = {
            mode: min(0.05, chance * 5)
            for mode, chance in self.organic_star_chances.items()
        }

        self.mode_configs: Dict[str, Dict] = {
            "easy": {
                "pipe_range": (6, 6),
                "pipe_factors": [105, 108, 112, 118, 127, 135],
                "fruit_slots_range": (0, 2),
                "decor_slots_range": (0, 1),
                "fruit_pool": {"apple": 60, "banana": 30, "cherry": 10},
                "decor_fruit_pool": {
                    "apple": 45,
                    "banana": 30,
                    "cherry": 15,
                    "golden_apple": 10,
                },
                "speed_profile": "normal",
            },
            "medium": {
                "pipe_range": (8, 8),
                "pipe_factors": [107, 110, 114, 120, 130, 142, 158, 178],
                "fruit_slots_range": (1, 2),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 34,
                    "banana": 28,
                    "cherry": 20,
                    "strawberry": 10,
                    "blueberry": 3,
                    "golden_apple": 1,
                    "rotten": 4,
                },
                "decor_fruit_pool": {
                    "apple": 34,
                    "banana": 25,
                    "cherry": 18,
                    "strawberry": 14,
                    "blueberry": 6,
                    "golden_apple": 3,
                },
                "speed_profile": "normal",
            },
            "hard": {
                "pipe_range": (10, 10),
                "pipe_factors": [110, 114, 120, 128, 138, 150, 166, 185, 210, 240],
                "fruit_slots_range": (1, 3),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 25,
                    "banana": 23,
                    "cherry": 18,
                    "strawberry": 12,
                    "blueberry": 5,
                    "golden_apple": 2,
                    "rotten": 11,
                    "poison": 4,
                },
                "decor_fruit_pool": {
                    "apple": 28,
                    "banana": 22,
                    "cherry": 20,
                    "strawberry": 17,
                    "blueberry": 9,
                    "golden_apple": 4,
                },
                "speed_profile": "fast",
            },
            "expert": {
                "pipe_range": (15, 15),
                "pipe_factors": [115, 118, 122, 127, 133, 140, 150, 162, 176, 192, 210, 230, 252, 275, 300],
                "fruit_slots_range": (1, 3),
                "decor_slots_range": (0, 1),
                "fruit_pool": {
                    "apple": 20,
                    "banana": 18,
                    "cherry": 16,
                    "strawberry": 12,
                    "blueberry": 6,
                    "golden_apple": 2,
                    "rotten": 18,
                    "poison": 8,
                },
                "decor_fruit_pool": {
                    "apple": 25,
                    "banana": 20,
                    "cherry": 18,
                    "strawberry": 16,
                    "blueberry": 12,
                    "golden_apple": 9,
                },
                "speed_profile": "fast",
            },
        }

        self.payout_books: Dict[str, List[PayoutBookEntry]] = {
            "easy": self._make_payout_book([
                (0, 45.5850),
                (0.20, 8.0000),
                (0.50, 10.0000),
                (0.80, 10.0000),
                (1.10, 10.0000),
                (1.60, 7.0000),
                (2.50, 4.0000),
                (4.00, 2.5000),
                (7.00, 1.5000),
                (15.00, 1.0000),
                (30.00, 0.3650),
                (75.00, 0.0500),
            ]),
            "medium": self._make_payout_book([
                (0, 59.1333),
                (0.10, 8.0000),
                (0.30, 8.0000),
                (0.60, 8.0000),
                (1.00, 7.0000),
                (1.60, 4.0000),
                (2.50, 2.5000),
                (4.00, 1.5000),
                (8.00, 1.0000),
                (20.00, 0.5000),
                (60.00, 0.2500),
                (150.00, 0.0800),
                (500.00, 0.0367),
            ]),
            "hard": self._make_payout_book([
                (0, 72.2193),
                (0.05, 6.0000),
                (0.20, 6.0000),
                (0.50, 5.0000),
                (1.00, 4.0000),
                (2.00, 3.0000),
                (4.00, 2.0000),
                (8.00, 1.0000),
                (20.00, 0.5000),
                (60.00, 0.2000),
                (200.00, 0.0600),
                (800.00, 0.0150),
                (2500.00, 0.0030),
                (5000.00, 0.0027),
            ]),
            "expert": self._make_payout_book([
                (0, 81.847762),
                (0.02, 5.0000),
                (0.10, 5.0000),
                (0.30, 4.0000),
                (0.80, 2.0000),
                (1.50, 1.0000),
                (3.00, 0.6000),
                (8.00, 0.3000),
                (25.00, 0.1200),
                (100.00, 0.0800),
                (500.00, 0.0400),
                (2500.00, 0.0100),
                (10000.00, 0.0020),
                (50000.00, 0.000238),
            ]),
        }

        self.buy_mode_configs: Dict[str, Dict] = {}
        for base_mode in self.mode_configs:
            for feature in self.buy_features:
                mode_name = f"{base_mode}_{feature}"
                self.buy_mode_configs[mode_name] = {
                    "base_mode": base_mode,
                    "feature": feature,
                }

        # UI/RGS cost is the total stake multiplier: base bet * (1 + featurePrice).
        self.buy_cost_multipliers = {
            "easy_star": 6.52,
            "easy_shield": 2.66,
            "medium_star": 19.27,
            "medium_shield": 2.23,
            "hard_star": 52.18,
            "hard_shield": 3.25,
            "expert_star": 117.25,
            "expert_shield": 6.00,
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
                    rtp=self.feature_rtp,
                    max_win=self.max_win_by_mode[data["base_mode"]],
                    distributions=[],
                )
                for mode_name, data in self.buy_mode_configs.items()
            ],
        ]

    def _make_payout_book(self, rows: List[Tuple[float, float]]) -> List[PayoutBookEntry]:
        entries = [PayoutBookEntry(multiplier_to_hundredths(multiplier), percent) for multiplier, percent in rows]
        total_percent = round(sum(entry.percent for entry in entries), 6)
        if total_percent != 100:
            raise ValueError(f"Payout book percent total must be 100, got {total_percent}")
        return entries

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

    def get_fruit_value(self, mode: str, fruit: str) -> int:
        value = self.fruit_values_by_mode[mode][fruit]
        if isinstance(value, tuple):
            return value[0]
        return value

    def get_base_payout_book(self, mode: str) -> List[PayoutBookEntry]:
        return self.payout_books[mode]

    def get_feature_target_rtp(self, bet_mode: str) -> float:
        _, feature, _ = self.resolve_bet_mode(bet_mode)
        return self.feature_rtp if feature else self.rtp


config = GameConfig()
