"""
RIPPLE Game Configuration
Wave physics casino game for Stake Engine Math SDK

This file defines the GameConfig class which inherits from the SDK's Config class.
It contains all game parameters including grid dimensions, island types, physics
constants, and payout configurations.

When placed in math-sdk/games/ripple/, this will integrate with the SDK.
For standalone testing, a minimal Config base class is provided.
"""

from typing import Dict, Tuple, List, Any
from dataclasses import dataclass

# Try to import from SDK, fall back to local definitions for standalone testing
try:
    from src.config.config import Config
    from src.config.betmode import BetMode
    from src.config.distributions import Distribution
    SDK_AVAILABLE = True
except ImportError:
    SDK_AVAILABLE = False

    # Minimal implementations for standalone testing
    @dataclass
    class BetMode:
        """Betting mode configuration"""
        name: str
        cost: float
        max_win: int = 5000
        target_rtp: float = 0.96
        distributions: Dict[str, float] = None

        def __post_init__(self):
            if self.distributions is None:
                self.distributions = {
                    "wincap": 0.001,
                    "standard": 0.999,
                }

    class Config:
        """Base config class for standalone testing"""
        def __init__(self):
            self.game_id = ""
            self.symbols = []
            self.paytable = {}
            self.bet_modes = []
            self.reels = {}

    class Distribution:
        """Minimal Distribution for standalone"""
        def __init__(self, criteria, quota, win_criteria=None, conditions=None):
            self._criteria = criteria
            self._quota = quota
            self._win_criteria = win_criteria
            self._conditions = conditions or {}


class GameConfig(Config):
    """
    Main configuration class for RIPPLE game.

    This class defines all game parameters including:
    - Grid dimensions and boundaries
    - Island types (symbols) with weights and properties
    - Physics parameters (mass, force ranges)
    - Reward ranges and paytable
    - Difficulty modes
    - RTP targets

    Inherits from SDK Config class for full integration.
    """

    def __init__(self):
        super().__init__()

        # ================================================================
        # Game Identification
        # ================================================================
        self.game_id: str = "ripple"
        self.game_name: str = "RIPPLE"
        self.working_name: str = "RIPPLE Wave Physics"
        self.version: str = "1.0.0"
        self.provider_number: int = 1

        # ================================================================
        # Grid System Configuration
        # ================================================================
        self.grid_width: int = 800
        self.grid_height: int = 600
        self.player_shore_y: int = 550  # Bottom shore (collection zone)
        self.opponent_shore_y: int = 50  # Top shore (loss zone)

        # Collision detection
        self.min_island_distance: float = 60.0  # Minimum separation between islands

        # ================================================================
        # Symbols (Island Types)
        # ================================================================
        # Required by Stake Engine SDK - defines all symbol types
        self.symbols: List[str] = [
            "COIN",      # Common, light, low value
            "GOLD",      # Uncommon, medium weight, medium value
            "DIAMOND",   # Rare, heavy, high value
            "STAR",      # Special: doubles total payout
            "CHEST",     # Very rare, jackpot
            "ANCHOR",    # Immovable obstacle
        ]

        # Special symbols categorization (SDK requirement)
        self.special_symbols: Dict[str, List[str]] = {
            "wild": [],
            "scatter": ["STAR"],  # STAR acts like a scatter bonus
            "multiplier": [],
        }

        # ================================================================
        # Paytable (SDK Requirement)
        # ================================================================
        # Format: (count, symbol) -> base_multiplier
        # Actual values are randomized within island_value_ranges
        self.paytable: Dict[Tuple[int, str], float] = {
            (1, "COIN"): 1.0,
            (1, "GOLD"): 3.0,
            (1, "DIAMOND"): 15.0,
            (1, "STAR"): 0.0,      # No direct payout, acts as multiplier
            (1, "CHEST"): 50.0,
            (1, "ANCHOR"): 0.0,    # Obstacle, no payout
        }

        # ================================================================
        # Island Type Distribution Weights
        # ================================================================
        # Used for weighted random selection of island types
        self.island_weights: Dict[str, int] = {
            "COIN": 40,      # 40% probability
            "GOLD": 30,      # 30% probability
            "DIAMOND": 15,   # 15% probability
            "STAR": 8,       # 8% probability
            "CHEST": 5,      # 5% probability
            "ANCHOR": 2,     # 2% probability (obstacle)
        }

        # ================================================================
        # Island Mass (Physics Property)
        # ================================================================
        # Higher mass = less displacement from wave force
        self.island_mass: Dict[str, float] = {
            "COIN": 1.0,
            "GOLD": 2.5,
            "DIAMOND": 5.0,
            "STAR": 1.5,
            "CHEST": 2.0,
            "ANCHOR": float('inf'),  # Immovable
        }

        # ================================================================
        # Reward Value Ranges
        # ================================================================
        # (min, max) in bet multipliers - actual value randomized
        # FINAL CALIBRATION for 96% RTP with ~40% hit rate
        # Iteration 6: Increased by ~1% from 95.19% RTP
        self.island_value_ranges: Dict[str, Tuple[float, float]] = {
            "COIN": (0.40, 1.20),     # Main source of wins (+1%)
            "GOLD": (1.20, 4.02),     # Medium reward (+1%)
            "DIAMOND": (4.02, 20.1),  # High reward (+1%)
            "STAR": (2.0, 2.0),       # Always x2 multiplier
            "CHEST": (9.6, 80.2),     # Jackpot potential (+1%)
            "ANCHOR": (0.0, 0.0),
        }

        # ================================================================
        # Bet Modes (SDK Requirement)
        # ================================================================
        # RIPPLE doesn't use reels, but SDK requires reel_weights condition
        # Use empty dict as placeholder
        ripple_conditions = {
            "reel_weights": {},  # Required by SDK, empty for RIPPLE
            "force_wincap": False,
            "force_freegame": False,
        }

        self.bet_modes: List[BetMode] = [
            BetMode(
                name="base",
                cost=1.0,
                rtp=0.96,               # Target 96% RTP
                max_win=5000,           # Maximum win is 5000x bet
                auto_close_disabled=False,
                is_feature=False,
                is_buybonus=False,
                distributions=[
                    Distribution(
                        criteria="wincap",
                        quota=0.0001,
                        win_criteria=5000.0,
                        conditions=ripple_conditions,
                    ),
                    Distribution(
                        criteria="bigwin",
                        quota=0.01,
                        win_criteria=20.0,
                        conditions=ripple_conditions,
                    ),
                    Distribution(
                        criteria="loss",
                        quota=0.5899,
                        win_criteria=0.0,
                        conditions=ripple_conditions,
                    ),
                    Distribution(
                        criteria="basegame",
                        quota=0.40,
                        conditions=ripple_conditions,
                    ),
                ],
            )
        ]

        # ================================================================
        # Difficulty Mode Configurations
        # ================================================================
        # Each mode affects island count and force range
        self.mode_configs: Dict[str, Dict[str, Tuple[int, int]]] = {
            "calm": {
                "island_count": (8, 10),    # Min-max islands
                "force_range": (5, 7),      # Min-max force
            },
            "storm": {
                "island_count": (10, 13),
                "force_range": (6, 8),
            },
            "tsunami": {
                "island_count": (12, 15),
                "force_range": (7, 10),
            },
        }

        # Default difficulty mode
        self.default_mode: str = "storm"

        # ================================================================
        # Physics Constants
        # ================================================================
        # Final calibration for ~40% hit rate and 96% RTP
        self.wave_force_multiplier: float = 3210.0  # Iteration 5: Final calibration
        self.wave_distance_offset: float = 10.0     # Prevents division by zero
        self.displacement_variance_min: float = 0.85
        self.displacement_variance_max: float = 1.15

        # ================================================================
        # RTP Calibration Settings
        # ================================================================
        self.target_rtp: float = 0.96
        self.rtp_tolerance: float = 0.005  # ±0.5% acceptable deviation
        self.target_hit_rate_min: float = 0.40  # Minimum 40% rounds should win
        self.target_hit_rate_max: float = 0.50  # Maximum 50% rounds should win
        self.wincap: int = 5000  # SDK wincap attribute

        # ================================================================
        # SDK Compatibility - Reel Data (Not Used for RIPPLE)
        # ================================================================
        # RIPPLE doesn't use traditional reels, but SDK may expect this
        self.num_reels: int = 0
        self.num_rows: List[int] = []
        self.include_padding: bool = False
        self.reels: Dict[str, Any] = {}

        # ================================================================
        # Freespin Configuration (Not Used for RIPPLE)
        # ================================================================
        # RIPPLE is stateless with no freespins
        self.freespin_triggers: Dict[str, Dict[int, int]] = {
            "basegame": {},
            "freegame": {},
        }
        self.anticipation_triggers: Dict[str, int] = {
            "basegame": 0,
            "freegame": 0,
        }

    def get_mode_config(self, mode: str = None) -> Dict[str, Tuple[int, int]]:
        """
        Get configuration for a specific difficulty mode.

        Args:
            mode: Difficulty mode name (calm/storm/tsunami).
                  If None, returns default mode config.

        Returns:
            Dict with island_count and force_range tuples
        """
        if mode is None:
            mode = self.default_mode

        if mode not in self.mode_configs:
            raise ValueError(f"Unknown mode: {mode}. Available: {list(self.mode_configs.keys())}")

        return self.mode_configs[mode]

    def get_island_weight_sum(self) -> int:
        """Calculate total weight for normalization"""
        return sum(self.island_weights.values())

    def validate_config(self) -> bool:
        """
        Validate configuration consistency.

        Returns:
            True if configuration is valid

        Raises:
            ValueError: If configuration is invalid
        """
        # Verify all symbols have corresponding data
        for symbol in self.symbols:
            if symbol not in self.island_weights:
                raise ValueError(f"Symbol {symbol} missing from island_weights")
            if symbol not in self.island_mass:
                raise ValueError(f"Symbol {symbol} missing from island_mass")
            if symbol not in self.island_value_ranges:
                raise ValueError(f"Symbol {symbol} missing from island_value_ranges")
            if (1, symbol) not in self.paytable:
                raise ValueError(f"Symbol {symbol} missing from paytable")

        # Verify grid boundaries
        if self.player_shore_y >= self.grid_height:
            raise ValueError("Player shore outside grid bounds")
        if self.opponent_shore_y < 0:
            raise ValueError("Opponent shore outside grid bounds")

        # Verify mode configs
        for mode_name, mode_config in self.mode_configs.items():
            if "island_count" not in mode_config or "force_range" not in mode_config:
                raise ValueError(f"Mode {mode_name} missing required configuration")

        return True


# Singleton instance for easy import
config = GameConfig()

# Validate on module load
config.validate_config()
