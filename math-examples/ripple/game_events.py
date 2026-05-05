"""
RIPPLE Game Events
Event structure definitions for frontend communication
"""

from typing import Dict, List, Any, Optional
from dataclasses import dataclass, asdict


@dataclass
class Position:
    """2D position in grid coordinates"""
    x: float
    y: float

    def to_dict(self) -> Dict[str, float]:
        return {"x": self.x, "y": self.y}


@dataclass
class Island:
    """Island data structure"""
    id: str
    type: str
    position: Position
    value: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type,
            "position": self.position.to_dict(),
            "value": self.value
        }


@dataclass
class IslandMovement:
    """Movement trajectory for a single island"""
    id: str
    startPosition: Position
    endPosition: Position
    collected: bool

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "startPosition": self.startPosition.to_dict(),
            "endPosition": self.endPosition.to_dict(),
            "collected": self.collected
        }


@dataclass
class CollectedIsland:
    """Simplified island data for collection event"""
    id: str
    type: str
    value: float

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "type": self.type,
            "value": self.value
        }


class GameEvent:
    """Base class for all game events"""

    def __init__(self, index: int, event_type: str):
        self.index = index
        self.type = event_type

    def to_dict(self) -> Dict[str, Any]:
        """Convert event to dictionary for JSON serialization"""
        raise NotImplementedError("Subclasses must implement to_dict()")


class RevealEvent(GameEvent):
    """
    Reveals the initial game state including:
    - All islands with positions and values
    - Drop point selected by player
    - Force magnitude
    - Difficulty mode
    """

    def __init__(
        self,
        index: int,
        islands: List[Island],
        drop_point: Position,
        force: float,
        mode: str
    ):
        super().__init__(index, "reveal")
        self.islands = islands
        self.drop_point = drop_point
        self.force = force
        self.mode = mode

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "islands": [island.to_dict() for island in self.islands],
            "dropPoint": self.drop_point.to_dict(),
            "force": self.force,
            "mode": self.mode
        }


class WaveAnimationEvent(GameEvent):
    """
    Wave animation parameters for visual effect.
    Frontend uses this to render expanding wave circle.
    """

    def __init__(
        self,
        index: int,
        origin: Position,
        max_radius: float,
        duration: int = 2000
    ):
        super().__init__(index, "waveAnimation")
        self.origin = origin
        self.max_radius = max_radius
        self.duration = duration  # milliseconds

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "origin": self.origin.to_dict(),
            "maxRadius": self.max_radius,
            "duration": self.duration
        }


class IslandMovementEvent(GameEvent):
    """
    Island movement trajectories.
    Shows start and end positions for each island,
    and whether it was collected.
    """

    def __init__(self, index: int, movements: List[IslandMovement]):
        super().__init__(index, "islandMovement")
        self.movements = movements

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "movements": [movement.to_dict() for movement in self.movements]
        }


class CollectIslandsEvent(GameEvent):
    """
    Lists all collected islands and whether STAR bonus was triggered.
    """

    def __init__(
        self,
        index: int,
        collected: List[CollectedIsland],
        star_bonus: bool
    ):
        super().__init__(index, "collectIslands")
        self.collected = collected
        self.star_bonus = star_bonus

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "collected": [island.to_dict() for island in self.collected],
            "starBonus": self.star_bonus
        }


class SetWinEvent(GameEvent):
    """
    Sets the win amount with visual tier indication.

    Win levels:
    0 = no win
    1 = small win (< 5x)
    2 = medium win (5x - 20x)
    3 = big win (20x - 100x)
    4 = mega win (100x+)
    """

    def __init__(self, index: int, amount: int, win_level: int = 0):
        super().__init__(index, "setWin")
        self.amount = amount  # In hundredths (470 = 4.7x)
        self.win_level = win_level

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "amount": self.amount,
            "winLevel": self.win_level
        }


class FinalWinEvent(GameEvent):
    """
    Final confirmation of total win amount.
    Always the last event in the sequence.
    """

    def __init__(self, index: int, amount: int):
        super().__init__(index, "finalWin")
        self.amount = amount  # In hundredths

    def to_dict(self) -> Dict[str, Any]:
        return {
            "index": self.index,
            "type": self.type,
            "amount": self.amount
        }


def calculate_win_level(multiplier: float) -> int:
    """
    Determine win tier based on multiplier.

    Args:
        multiplier: Win amount as multiplier (e.g., 4.7 for 4.7x)

    Returns:
        Win level (0-4)
    """
    if multiplier <= 0:
        return 0
    elif multiplier < 5.0:
        return 1
    elif multiplier < 20.0:
        return 2
    elif multiplier < 100.0:
        return 3
    else:
        return 4


def multiplier_to_hundredths(multiplier: float) -> int:
    """
    Convert multiplier to hundredths format for storage.

    Args:
        multiplier: Float multiplier (e.g., 4.7)

    Returns:
        Integer in hundredths (e.g., 470)
    """
    return int(round(multiplier * 100))


def hundredths_to_multiplier(hundredths: int) -> float:
    """
    Convert hundredths format back to multiplier.

    Args:
        hundredths: Integer in hundredths (e.g., 470)

    Returns:
        Float multiplier (e.g., 4.7)
    """
    return hundredths / 100.0


def create_event_sequence(
    islands: List[Island],
    drop_point: Position,
    force: float,
    mode: str,
    movements: List[IslandMovement],
    collected: List[CollectedIsland],
    star_bonus: bool,
    total_multiplier: float
) -> List[Dict[str, Any]]:
    """
    Create complete event sequence for a game round.

    This is a convenience function that generates all events in proper order.

    Args:
        islands: All islands in the round
        drop_point: Where the player dropped the stone
        force: Wave force magnitude
        mode: Difficulty mode
        movements: Movement trajectories for all islands
        collected: Islands that reached player shore
        star_bonus: Whether STAR multiplier was activated
        total_multiplier: Final payout multiplier

    Returns:
        List of event dictionaries ready for JSON serialization
    """
    events = []
    index = 0

    # Event 1: Reveal initial state
    reveal = RevealEvent(index, islands, drop_point, force, mode)
    events.append(reveal.to_dict())
    index += 1

    # Event 2: Wave animation
    max_radius = max(800, 600)  # Ensure wave covers entire grid
    wave = WaveAnimationEvent(index, drop_point, max_radius, duration=2000)
    events.append(wave.to_dict())
    index += 1

    # Event 3: Island movements
    movement_event = IslandMovementEvent(index, movements)
    events.append(movement_event.to_dict())
    index += 1

    # Event 4: Collect islands (if any)
    collect_event = CollectIslandsEvent(index, collected, star_bonus)
    events.append(collect_event.to_dict())
    index += 1

    # Event 5: Set win amount
    amount_hundredths = multiplier_to_hundredths(total_multiplier)
    win_level = calculate_win_level(total_multiplier)
    set_win = SetWinEvent(index, amount_hundredths, win_level)
    events.append(set_win.to_dict())
    index += 1

    # Event 6: Final win confirmation
    final_win = FinalWinEvent(index, amount_hundredths)
    events.append(final_win.to_dict())

    return events
