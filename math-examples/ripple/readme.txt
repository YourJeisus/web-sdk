================================================================================
RIPPLE - Wave Physics Casino Game
================================================================================

GAME DESCRIPTION
--------------------------------------------------------------------------------
RIPPLE is an innovative casino game where players create waves to collect
floating islands. Drop a stone into the water and watch as the rippling wave
pushes islands toward your shore. Collect valuable islands to win - the closer
and lighter the islands, the more they'll move toward you!

THEME
--------------------------------------------------------------------------------
Ocean/tropical theme with floating treasure islands on calm waters. Players
interact by dropping stones that create expanding wave circles, pushing islands
across the grid toward collection zones.

GAME MECHANICS
--------------------------------------------------------------------------------

Grid System:
- Playing field: 800 x 600 units
- Player's shore (collection zone): Bottom edge (y >= 550)
- Opponent's shore (loss zone): Top edge (y <= 50)

How to Play:
1. A random arrangement of islands appears on the water
2. A wave is generated from a random drop point with random force
3. The wave pushes all islands outward from the drop point
4. Islands that reach your shore are collected (you win their value)
5. Islands that go out of bounds or reach opponent's shore are lost

Island Types:
+----------+--------+------+------------------+------------------------------+
| Type     | Chance | Mass | Value Range      | Special                      |
+----------+--------+------+------------------+------------------------------+
| COIN     | 40%    | 1.0  | 0.40x - 1.20x    | Common, moves easily         |
| GOLD     | 30%    | 2.5  | 1.20x - 4.00x    | Medium value and weight      |
| DIAMOND  | 15%    | 5.0  | 4.00x - 20.0x    | Heavy, valuable              |
| STAR     | 8%     | 1.5  | x2 multiplier    | Doubles total payout!        |
| CHEST    | 5%     | 2.0  | 9.60x - 80.0x    | Rare treasure jackpot        |
| ANCHOR   | 2%     | ∞    | 0                | Immovable obstacle           |
+----------+--------+------+------------------+------------------------------+

Difficulty Modes:
- Calm:    8-10 islands, force 5-7  (easier, fewer obstacles)
- Storm:   10-13 islands, force 6-8 (balanced gameplay)
- Tsunami: 12-15 islands, force 7-10 (challenging, more chaos)

Wave Physics:
- Wave force decreases with distance from drop point
- Lighter islands move farther than heavier islands
- ANCHOR islands never move (they're fixed in place)
- STAR islands are special: if collected, they DOUBLE your total payout!

STATISTICS
--------------------------------------------------------------------------------
- Target RTP: 96% (±0.5%)
- Hit Rate: ~40% of rounds result in a win
- Maximum Win: 5000x bet
- Volatility: Medium

PAYOUT EXAMPLES
--------------------------------------------------------------------------------
- Collect 1 COIN:              0.38x - 1.15x
- Collect 2 COINs + 1 GOLD:    1.91x - 6.15x
- Collect DIAMOND + STAR:      8.60x - 38.0x (doubled!)
- Collect CHEST + STAR:        19.0x - 154.0x (doubled!)

KEY FEATURES
--------------------------------------------------------------------------------
✓ Unique wave physics mechanic
✓ Visual illusion of control (outcomes pre-determined)
✓ Multiple island types with different behaviors
✓ STAR multiplier for exciting bonus potential
✓ Three difficulty modes for varied gameplay
✓ No freespins or bonus rounds (stateless design)

TECHNICAL SPECIFICATIONS
--------------------------------------------------------------------------------
Game ID: ripple
Version: 1.0.0
RGS Integration: Stake Engine Math SDK
File Format: JSONL with zstandard compression
Simulations: 100,000+ for production

OUTPUT FILES
--------------------------------------------------------------------------------
library/publish_files/
├── index.json           - Mode configuration for RGS
├── books_base.jsonl.zst - Compressed game events
└── lookUpTable_base_0.csv - Payout weights

FILE FORMAT
--------------------------------------------------------------------------------
Each simulation contains:
{
    "id": <simulation_number>,
    "events": [
        {"type": "reveal", ...},      - Initial island positions
        {"type": "waveAnimation", ...}, - Wave visualization
        {"type": "islandMovement", ...}, - Island trajectories
        {"type": "collectIslands", ...}, - Collected islands
        {"type": "setWin", ...},       - Win amount
        {"type": "finalWin", ...}      - Final confirmation
    ],
    "payoutMultiplier": <integer>      - Payout in hundredths (470 = 4.7x)
}

DEVELOPMENT NOTES
--------------------------------------------------------------------------------
- Physics is pre-calculated during simulation generation
- All outcomes are deterministic based on simulation_id
- Frontend animates the predetermined results
- Rust optimization algorithm adjusts weights for exact 96% RTP

AUTHOR
--------------------------------------------------------------------------------
Developed for Stake Engine platform
Date: January 2026

================================================================================
