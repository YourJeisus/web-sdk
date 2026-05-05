"""
RIPPLE Game Override
Custom overrides for Stake Engine SDK base functionality

This module provides game-specific overrides for the SDK's base State class.
Since RIPPLE is not a traditional slot game, we override several methods
to accommodate wave physics simulation.
"""

from typing import Dict, Any, Optional


class GameStateOverride:
    """
    Override class for customizing SDK behavior.

    This class is first in the Method Resolution Order (MRO) and
    can modify or extend actions from the base state.py file.

    For RIPPLE, we need to override:
    - reset_book(): Initialize wave-specific parameters
    - Additional hooks for physics simulation
    """

    def reset_book(self) -> None:
        """
        Reset the book to initial state before each simulation.

        Extends base reset_book() to add RIPPLE-specific parameters.
        """
        # Call parent reset_book if it exists
        if hasattr(super(), 'reset_book'):
            super().reset_book()

        # Initialize book structure according to SDK format
        self.book = {
            "id": getattr(self, 'sim', 0) + 1,
            "payoutMultiplier": 0,
            "events": [],
            "criteria": getattr(self, 'criteria', 'basegame'),
        }

        # Reset wave-specific state
        self.reset_wave_state()

    def reset_wave_state(self) -> None:
        """
        Reset wave physics state for new simulation.

        This is called at the start of each simulation to ensure
        clean state for wave calculations.
        """
        # Island tracking
        self.islands = []
        self.collected_islands = []
        self.lost_islands = []

        # Wave parameters
        self.drop_point = None
        self.wave_force = 0.0

        # Payout tracking
        self.base_payout = 0.0
        self.star_bonus_active = False
        self.total_payout = 0.0

    def finalize_book(self) -> None:
        """
        Finalize book data after simulation completes.

        Ensures all required fields are present and properly formatted.
        """
        # Ensure payoutMultiplier is integer (hundredths)
        if isinstance(self.book.get('payoutMultiplier'), float):
            self.book['payoutMultiplier'] = int(round(self.book['payoutMultiplier'] * 100))

        # Add analytics fields if available
        if hasattr(self, 'base_payout'):
            self.book['baseGameWins'] = self.base_payout
        if hasattr(self, 'total_payout'):
            self.book['freeGameWins'] = 0.0  # RIPPLE has no freespins

    def add_event(self, event: Dict[str, Any]) -> None:
        """
        Add an event to the current book.

        Args:
            event: Event dictionary to add
        """
        if 'events' not in self.book:
            self.book['events'] = []

        # Ensure event has an index
        if 'index' not in event:
            event['index'] = len(self.book['events'])

        self.book['events'].append(event)

    def set_payout(self, multiplier: float) -> None:
        """
        Set the payout multiplier for this round.

        Args:
            multiplier: Payout as bet multiplier (e.g., 4.7 for 4.7x)
        """
        self.total_payout = multiplier
        self.book['payoutMultiplier'] = int(round(multiplier * 100))

    def get_payout_hundredths(self) -> int:
        """
        Get payout multiplier in hundredths format.

        Returns:
            Integer payout (e.g., 470 for 4.7x)
        """
        return self.book.get('payoutMultiplier', 0)

    def record_analytics(self, key: str, value: Any) -> None:
        """
        Record analytics data for force files.

        Args:
            key: Metric name
            value: Metric value
        """
        # This method should be integrated with SDK's force recording
        # For standalone use, we can store in a separate dict
        if not hasattr(self, '_analytics'):
            self._analytics = {}
        self._analytics[key] = value


class RippleStateExtensions:
    """
    Additional state extensions specific to RIPPLE game mechanics.

    These methods provide wave physics state management.
    """

    def initialize_wave_simulation(
        self,
        mode: str,
        drop_point: tuple,
        force: float
    ) -> None:
        """
        Initialize parameters for wave physics simulation.

        Args:
            mode: Difficulty mode (calm/storm/tsunami)
            drop_point: (x, y) coordinates of wave origin
            force: Wave force magnitude
        """
        self.current_mode = mode
        self.drop_point = drop_point
        self.wave_force = force

    def track_island_collection(
        self,
        island_id: str,
        island_type: str,
        value: float,
        collected: bool
    ) -> None:
        """
        Track island collection for analytics.

        Args:
            island_id: Unique island identifier
            island_type: Type of island (COIN, GOLD, etc.)
            value: Island reward value
            collected: Whether island was collected
        """
        if collected:
            self.record_analytics(f'collected_{island_type}', 1)
            self.base_payout += value

    def apply_star_bonus(self) -> None:
        """
        Apply STAR island bonus (2x multiplier).
        """
        self.star_bonus_active = True
        self.total_payout = self.base_payout * 2.0
        self.record_analytics('star_bonus_applied', 1)

    def get_simulation_summary(self) -> Dict[str, Any]:
        """
        Get summary of current simulation for debugging.

        Returns:
            Dict with simulation statistics
        """
        return {
            'mode': getattr(self, 'current_mode', 'unknown'),
            'islands_total': len(getattr(self, 'islands', [])),
            'islands_collected': len(getattr(self, 'collected_islands', [])),
            'islands_lost': len(getattr(self, 'lost_islands', [])),
            'base_payout': getattr(self, 'base_payout', 0.0),
            'star_bonus': getattr(self, 'star_bonus_active', False),
            'total_payout': getattr(self, 'total_payout', 0.0),
            'payout_hundredths': self.get_payout_hundredths(),
        }
