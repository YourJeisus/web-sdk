#!/usr/bin/env python3
"""
RTP Calibrator for Flappy Multiplier

Finds geometric distribution weights P(k) ~ alpha^k for crash position k
such that the expected RTP matches the target (96%).

Algorithm:
1. Monte Carlo: estimate E[payout|k] for each crash position k
2. Binary search: find alpha where sum(w[k] * E[payout|k]) / 100 = target_rtp
3. Save weights to crash_weights.json
"""

import json
import random
import time
from pathlib import Path
from typing import Dict, List, Tuple

from game_config import config
import gamestate as gamestate_module
from gamestate import GameState, WEIGHTS_FILE

SAMPLES_PER_POSITION = 10000
TARGET_RTP = 0.96
TOLERANCE = 0.005  # ±0.5%


def estimate_expected_payouts(mode: str, samples: int = SAMPLES_PER_POSITION) -> Dict[str, List[float]]:
    """Monte Carlo: for each k=0..max_pipes-1, estimate E[payout|k], E[base|k], E[bonus|k].

    Uses a wide spread of sim_ids to avoid bias from sequential ranges.
    Each (k, s) pair gets a unique sim_id via hashing to ensure independence.
    """
    import hashlib

    mode_config = config.mode_configs[mode]
    pipe_min, pipe_max = mode_config["pipe_range"]
    max_pipes = pipe_max  # fixed pipe count per mode

    expected_total = [0.0] * max_pipes
    expected_base = [0.0] * max_pipes
    expected_bonus = [0.0] * max_pipes

    for k in range(max_pipes):
        total_payout = 0.0
        total_base = 0.0
        total_bonus = 0.0

        for s in range(samples):
            # Generate a well-distributed sim_id from (mode, k, s)
            h = hashlib.md5(f"{mode}:{k}:{s}".encode()).digest()
            sim_id = int.from_bytes(h[:4], 'big') % 10_000_000 + 1
            game = GameState()
            result = game.run_spin(sim_id, forced_mode=mode, forced_crash_at=k)

            payout = result["payoutMultiplier"]
            total_payout += payout

            bonus_contribution = 0.0
            for event in result["events"]:
                if event["type"] == "bonusEnd":
                    bonus_contribution += event["value"]

            total_bonus += bonus_contribution
            total_base += (payout - bonus_contribution) if payout > 0 else 0

        expected_total[k] = total_payout / samples
        expected_base[k] = total_base / samples
        expected_bonus[k] = total_bonus / samples

        if k == 0:
            print(f"  k={k}: E[payout]={expected_total[k]:.2f} (0 = crash, no payout)")
        else:
            print(f"  k={k}: E[payout]={expected_total[k]:.2f} ({expected_total[k]/100:.2f}x)")

    return {
        "total": expected_total,
        "base": expected_base,
        "bonus": expected_bonus,
    }


def compute_geometric_weights(max_pipes: int, alpha: float) -> List[float]:
    """Compute normalized geometric weights P(k) ~ alpha^k."""
    raw = [alpha ** k for k in range(max_pipes)]
    total = sum(raw)
    return [w / total for w in raw]


def compute_rtp(weights: List[float], expected_payouts: List[float]) -> float:
    """Compute expected RTP = sum(w[k] * E[payout|k]) / 100."""
    return sum(w * ep for w, ep in zip(weights, expected_payouts)) / 100.0


def find_alpha(expected_payouts: List[float], target_rtp: float = TARGET_RTP, tolerance: float = TOLERANCE, mode: str = "") -> Tuple[float, float, List[float]]:
    """Binary search for alpha where RTP matches target."""
    max_pipes = len(expected_payouts)

    # Search bounds
    lo, hi = 0.01, 10.0

    # Verify bounds bracket the target
    rtp_lo = compute_rtp(compute_geometric_weights(max_pipes, lo), expected_payouts)
    rtp_hi = compute_rtp(compute_geometric_weights(max_pipes, hi), expected_payouts)

    if rtp_lo > target_rtp:
        print(f"  WARNING: Even alpha={lo} gives RTP={rtp_lo:.4f} > target={target_rtp}")
        print(f"  RTP is too high even with maximum early crashes. Adjusting pipe factors needed.")
        weights = compute_geometric_weights(max_pipes, lo)
        return lo, rtp_lo, weights

    if rtp_hi < target_rtp:
        print(f"  WARNING: Even alpha={hi} gives RTP={rtp_hi:.4f} < target={target_rtp}")
        print(f"  RTP is too low even with maximum late crashes. Adjusting pipe factors needed.")
        weights = compute_geometric_weights(max_pipes, hi)
        return hi, rtp_hi, weights

    # Binary search
    for iteration in range(100):
        mid = (lo + hi) / 2
        weights = compute_geometric_weights(max_pipes, mid)
        rtp = compute_rtp(weights, expected_payouts)

        if abs(rtp - target_rtp) <= tolerance / 10:  # tight inner tolerance for search
            return mid, rtp, weights

        if rtp < target_rtp:
            lo = mid
        else:
            hi = mid

    weights = compute_geometric_weights(max_pipes, mid)
    rtp = compute_rtp(weights, expected_payouts)
    return mid, rtp, weights


def calibrate_mode(mode: str, target_rtp: float = TARGET_RTP, samples: int = SAMPLES_PER_POSITION) -> Dict:
    """Calibrate crash weights for a single mode."""
    print(f"\n{'='*60}")
    print(f"Calibrating mode: {mode}")
    print(f"{'='*60}")

    print(f"\nPhase 1: Estimating expected payouts ({samples} samples per position)...")
    start = time.time()
    payouts = estimate_expected_payouts(mode, samples)
    elapsed = time.time() - start
    print(f"Estimation complete in {elapsed:.1f}s")

    print(f"\nPhase 2: Binary search for alpha (target RTP = {target_rtp*100:.1f}%)...")
    alpha, achieved_rtp, weights = find_alpha(payouts["total"], target_rtp, mode=mode)

    # Note: high-variance modes (expert with pipe_random_range) have slow
    # simulation convergence. The theoretical RTP from Monte Carlo calibration
    # is accurate; production lookup table optimizer handles per-book weights.

    # Compute base/bonus RTP decomposition
    # compute_rtp returns fraction (e.g. 0.96), same units as achieved_rtp
    base_rtp = compute_rtp(weights, payouts["base"]) if sum(payouts["base"]) > 0 else 0
    bonus_rtp = compute_rtp(weights, payouts["bonus"]) if sum(payouts["bonus"]) > 0 else 0

    status = "OK" if abs(achieved_rtp - target_rtp) <= TOLERANCE else "NEEDS ADJUSTMENT"

    print(f"\nResults:")
    print(f"  Alpha: {alpha:.6f}")
    print(f"  Achieved RTP: {achieved_rtp*100:.2f}% [{status}]")
    print(f"  Base RTP:  {base_rtp*100:.2f}%")
    print(f"  Bonus RTP: {bonus_rtp*100:.2f}%")
    print(f"  Weights: {[f'{w:.4f}' for w in weights]}")

    return {
        "alpha": round(alpha, 10),
        "weights": [round(w, 12) for w in weights],
        "expected_rtp": round(achieved_rtp * 100, 2),
        "base_rtp": round(base_rtp * 100, 2),
        "bonus_rtp": round(bonus_rtp * 100, 2),
        "expected_payouts": [round(p, 2) for p in payouts["total"]],
        "samples_per_position": samples,
    }


def samples_for_mode(mode: str, base_samples: int) -> int:
    """High-variance modes (wider pipe factor range, bonus) need more samples."""
    mc = config.mode_configs[mode]
    factors = mc["pipe_factors"]
    spread = max(factors) / min(factors)
    has_random_pipes = mc.get("pipe_random_range") is not None
    # Expert has spread ~6.67x + random pipes → needs much more
    if has_random_pipes:
        return base_samples * 10
    elif spread > 2:
        return base_samples * 3
    return base_samples


def calibrate_all_modes(target_rtp: float = TARGET_RTP, samples: int = SAMPLES_PER_POSITION) -> Dict:
    """Calibrate all game modes and save to crash_weights.json."""
    print("\n" + "=" * 60)
    print("Flappy Multiplier RTP Calibrator")
    print(f"Target RTP: {target_rtp*100:.1f}% (±{TOLERANCE*100:.1f}%)")
    print(f"Base samples per position: {samples}")
    print("=" * 60)

    # Clear cached weights so calibration doesn't use stale data
    gamestate_module._crash_weights_cache = {}

    results = {}
    all_ok = True

    for mode in config.mode_configs:
        mode_samples = samples_for_mode(mode, samples)
        result = calibrate_mode(mode, target_rtp, mode_samples)
        results[mode] = result
        if abs(result["expected_rtp"] / 100 - target_rtp) > TOLERANCE:
            all_ok = False

    # Save to file
    with open(WEIGHTS_FILE, "w") as f:
        json.dump(results, f, indent=2)
    print(f"\nSaved crash weights to {WEIGHTS_FILE}")

    # Reload cache so subsequent simulations use the new weights
    gamestate_module._crash_weights_cache = results

    # Summary
    print(f"\n{'='*60}")
    print("CALIBRATION SUMMARY")
    print(f"{'='*60}")
    for mode, result in results.items():
        status = "OK" if abs(result["expected_rtp"] / 100 - target_rtp) <= TOLERANCE else "FAIL"
        print(f"  {mode:8s}: RTP={result['expected_rtp']:.2f}% "
              f"(base={result['base_rtp']:.2f}%, bonus={result['bonus_rtp']:.2f}%) "
              f"alpha={result['alpha']:.4f} [{status}]")

    overall = "ALL MODES CALIBRATED" if all_ok else "SOME MODES NEED ADJUSTMENT"
    print(f"\n  {overall}")
    print(f"{'='*60}\n")

    return results


if __name__ == "__main__":
    import sys

    samples = SAMPLES_PER_POSITION
    if "--fast" in sys.argv:
        samples = 1000
        print("Fast mode: 1000 samples per position")
    elif "--medium" in sys.argv:
        samples = 5000
        print("Medium mode: 5000 samples per position")

    calibrate_all_modes(samples=samples)
