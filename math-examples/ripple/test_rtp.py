"""
RTP and Hit Rate Testing Script
Runs multiple simulations to calculate statistics
"""

from gamestate import GameState
from game_events import hundredths_to_multiplier
import statistics


def run_rtp_test(num_simulations: int = 1000, verbose: bool = False):
    """
    Run multiple simulations to calculate RTP and hit rate.

    Args:
        num_simulations: Number of rounds to simulate
        verbose: Print detailed output
    """
    print(f"\n{'='*60}")
    print(f"RIPPLE RTP Test - {num_simulations} simulations")
    print(f"{'='*60}\n")

    total_payout = 0.0
    total_bet = num_simulations  # Each bet is 1x
    winning_rounds = 0
    payouts = []

    star_bonus_count = 0
    collected_by_type = {
        "COIN": 0,
        "GOLD": 0,
        "DIAMOND": 0,
        "STAR": 0,
        "CHEST": 0,
        "ANCHOR": 0
    }

    mode_wins = {"calm": 0, "storm": 0, "tsunami": 0}
    mode_total = {"calm": 0, "storm": 0, "tsunami": 0}

    for sim_id in range(1, num_simulations + 1):
        game = GameState()
        result = game.run_spin(sim_id)

        payout = hundredths_to_multiplier(result['payoutMultiplier'])
        payouts.append(payout)
        total_payout += payout

        # Track mode stats
        mode_total[game.mode] += 1
        if payout > 0:
            winning_rounds += 1
            mode_wins[game.mode] += 1

        # Track collected islands by type
        for island in game.collected_islands:
            collected_by_type[island.type] += 1

        # Track star bonus
        if any(i.type == "STAR" for i in game.collected_islands):
            star_bonus_count += 1

        if verbose and sim_id % 100 == 0:
            print(f"  Completed {sim_id} simulations...")

    # Calculate statistics
    rtp = (total_payout / total_bet) * 100
    hit_rate = (winning_rounds / num_simulations) * 100

    # Win distribution
    zero_wins = sum(1 for p in payouts if p == 0)
    small_wins = sum(1 for p in payouts if 0 < p < 5)
    medium_wins = sum(1 for p in payouts if 5 <= p < 20)
    big_wins = sum(1 for p in payouts if 20 <= p < 100)
    mega_wins = sum(1 for p in payouts if p >= 100)

    max_win = max(payouts)
    avg_win = statistics.mean([p for p in payouts if p > 0]) if winning_rounds > 0 else 0

    print(f"RTP: {rtp:.2f}%")
    print(f"Target RTP: 96.00% (±0.5%)")
    print(f"RTP Status: {'✓ OK' if 95.5 <= rtp <= 96.5 else '✗ NEEDS ADJUSTMENT'}")

    print(f"\nHit Rate: {hit_rate:.1f}%")
    print(f"Target Hit Rate: 40-50%")
    print(f"Hit Rate Status: {'✓ OK' if 40 <= hit_rate <= 50 else '✗ NEEDS ADJUSTMENT'}")

    print(f"\nWin Distribution:")
    print(f"  No win:     {zero_wins:5d} ({zero_wins/num_simulations*100:.1f}%)")
    print(f"  Small (<5x):{small_wins:5d} ({small_wins/num_simulations*100:.1f}%)")
    print(f"  Medium (5-20x): {medium_wins:4d} ({medium_wins/num_simulations*100:.1f}%)")
    print(f"  Big (20-100x):  {big_wins:4d} ({big_wins/num_simulations*100:.1f}%)")
    print(f"  Mega (100x+):   {mega_wins:4d} ({mega_wins/num_simulations*100:.1f}%)")

    print(f"\nMax Win: {max_win:.2f}x")
    print(f"Average Win (when winning): {avg_win:.2f}x")

    print(f"\nStar Bonus Triggered: {star_bonus_count} times ({star_bonus_count/num_simulations*100:.1f}%)")

    print(f"\nCollected Islands by Type:")
    total_collected = sum(collected_by_type.values())
    for island_type, count in collected_by_type.items():
        pct = count / total_collected * 100 if total_collected > 0 else 0
        print(f"  {island_type:8s}: {count:5d} ({pct:.1f}%)")

    print(f"\nMode Statistics:")
    for mode in ["calm", "storm", "tsunami"]:
        total = mode_total[mode]
        wins = mode_wins[mode]
        win_pct = wins / total * 100 if total > 0 else 0
        print(f"  {mode:8s}: {total:4d} rounds, {wins:4d} wins ({win_pct:.1f}% hit rate)")

    print(f"\n{'='*60}\n")

    return {
        "rtp": rtp,
        "hit_rate": hit_rate,
        "max_win": max_win,
        "avg_win": avg_win
    }


if __name__ == "__main__":
    import sys

    num_sims = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    run_rtp_test(num_sims, verbose=True)
