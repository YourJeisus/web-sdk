"""
RTP and Hit Rate Testing Script
Runs multiple simulations to calculate statistics
"""

import csv
from pathlib import Path

from gamestate import GameState
from game_events import hundredths_to_multiplier
from game_config import config


def lookup_outcomes(mode: str):
    path = Path(__file__).parent / "library" / "lookup_tables" / f"lookUpTable_{mode}_0.csv"
    if not path.exists():
        return []

    rows = []
    with open(path, newline="") as f:
        for row in csv.reader(f):
            if len(row) < 3:
                continue
            rows.append((int(row[2]), int(row[1])))
    return rows


def run_rtp_test(num_simulations: int = 1000, mode: str = None, verbose: bool = False):
    print()
    print("=" * 60)
    title_mode = mode if mode is not None else "random"
    print(f"Flappy Multiplier RTP Test ({title_mode}) - {num_simulations} simulations")
    print("=" * 60)
    print()

    total_payout = 0.0
    _, _, resolved_mode = config.resolve_bet_mode(mode)
    cost = next(
        (getattr(bet_mode, "cost", 1.0) for bet_mode in config.bet_modes if bet_mode.name == resolved_mode),
        1.0,
    )
    payouts = []
    weights = []

    lookup_rows = lookup_outcomes(mode) if mode is not None else []
    if lookup_rows:
        for payout, weight in lookup_rows:
            payouts.append(hundredths_to_multiplier(payout))
            weights.append(weight)
        total_weight = sum(weights)
        total_bet = total_weight * cost
        total_payout = sum(payout * weight for payout, weight in zip(payouts, weights))
        winning_rounds = sum(weight for payout, weight in zip(payouts, weights) if payout > 0)
        num_simulations = len(payouts)
    else:
        total_bet = num_simulations * cost
        winning_rounds = 0

        for sim_id in range(1, num_simulations + 1):
            game = GameState()
            result = game.run_spin(sim_id, forced_mode=mode)

            payout = hundredths_to_multiplier(result["payoutMultiplier"])
            payouts.append(payout)
            weights.append(1)
            total_payout += payout

            if payout > 0:
                winning_rounds += 1

            if verbose and sim_id % 100 == 0:
                print(f"  Completed {sim_id} simulations...")

    rtp = (total_payout / total_bet) * 100
    total_weight = sum(weights)
    hit_rate = (winning_rounds / total_weight) * 100

    zero_wins = sum(weight for p, weight in zip(payouts, weights) if p == 0)
    small_wins = sum(weight for p, weight in zip(payouts, weights) if 0 < p < 5)
    medium_wins = sum(weight for p, weight in zip(payouts, weights) if 5 <= p < 20)
    big_wins = sum(weight for p, weight in zip(payouts, weights) if 20 <= p < 100)
    mega_wins = sum(weight for p, weight in zip(payouts, weights) if p >= 100)

    max_win = max(payouts) if payouts else 0
    avg_win = (
        sum(p * weight for p, weight in zip(payouts, weights) if p > 0) / winning_rounds
        if winning_rounds > 0 else 0
    )

    target_rtp = config.get_feature_target_rtp(mode) * 100

    print(f"RTP: {rtp:.2f}%")
    print(f"Bet cost multiplier: {cost:.2f}x")
    print(f"Target RTP: {target_rtp:.2f}% (±0.5%)")
    print(f"RTP Status: {'OK' if target_rtp - 0.5 <= rtp <= target_rtp + 0.5 else 'NEEDS ADJUSTMENT'}")
    print(f"Note: High-volatility modes (expert) require 500k+ sims to converge")

    print()
    print(f"Hit Rate: {hit_rate:.1f}%")
    print("Target Hit Rate: >= 5%")
    print(f"Hit Rate Status: {'OK' if hit_rate >= 5 else 'NEEDS ADJUSTMENT'}")

    print()
    print("Win Distribution:")
    print(f"  No win:     {zero_wins:5d} ({zero_wins/total_weight*100:.1f}%)")
    print(f"  Small (<5x):{small_wins:5d} ({small_wins/total_weight*100:.1f}%)")
    print(f"  Medium (5-20x): {medium_wins:4d} ({medium_wins/total_weight*100:.1f}%)")
    print(f"  Big (20-100x):  {big_wins:4d} ({big_wins/total_weight*100:.1f}%)")
    print(f"  Mega (100x+):   {mega_wins:4d} ({mega_wins/total_weight*100:.1f}%)")

    print()
    print(f"Max Win: {max_win:.2f}x")
    print(f"Average Win (when winning): {avg_win:.2f}x")

    print()
    print("=" * 60)
    print()

    return {
        "rtp": rtp,
        "hit_rate": hit_rate,
        "max_win": max_win,
        "avg_win": avg_win,
    }


if __name__ == "__main__":
    import sys

    num_sims = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    mode = sys.argv[2] if len(sys.argv) > 2 else None
    run_rtp_test(num_sims, mode=mode, verbose=True)
