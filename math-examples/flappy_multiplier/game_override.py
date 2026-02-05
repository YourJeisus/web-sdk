"""
Flappy Multiplier Game Override
Custom overrides for Stake Engine SDK base functionality
"""

from typing import Dict, Any


class GameStateOverride:
    """Minimal override hooks for Flappy Multiplier."""

    def reset_book(self) -> None:
        if hasattr(super(), "reset_book"):
            super().reset_book()

        self.book = {
            "id": getattr(self, "sim", 0) + 1,
            "payoutMultiplier": 0,
            "events": [],
            "criteria": getattr(self, "criteria", "basegame"),
        }

    def add_event(self, event: Dict[str, Any]) -> None:
        if "events" not in self.book:
            self.book["events"] = []

        if "index" not in event:
            event["index"] = len(self.book["events"])

        self.book["events"].append(event)

    def set_payout_hundredths(self, amount: int) -> None:
        self.book["payoutMultiplier"] = int(amount)
