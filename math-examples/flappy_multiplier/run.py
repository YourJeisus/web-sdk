#!/usr/bin/env python3
"""
Flappy Multiplier - Simulation Runner
Stake Engine Math SDK Compatible
"""

import sys
import json
import csv
import time
import math
import bisect
from pathlib import Path
from typing import Dict, List, Any, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed

try:
    import zstandard as zstd
    ZSTD_AVAILABLE = True
except ImportError:
    ZSTD_AVAILABLE = False
    print("Warning: zstandard not installed. Using uncompressed output.")
    print("Install with: pip install zstandard")

from game_config import config
from game_events import visible_payout_from_events
from gamestate import GameState

try:
    import numpy as np
    NUMPY_AVAILABLE = True
except ImportError:
    NUMPY_AVAILABLE = False


LOOKUP_TOTAL_WEIGHT = 20_000_000
MAX_WIN_MAX_ODDS = 20_000_000
STAR_COST_DECIMALS = 2
DERIVED_COST_OVERRIDES: Dict[str, float] = {}


DEV_CONFIG = {
    "num_threads": 1,
    "compression": True,
    "num_sim_args": {},
    "run_conditions": {
        "run_sims": True,
        "run_optimization": False,
        "run_analysis": False,
        "upload_data": False,
    },
}

PROD_CONFIG = {
    # GameState seeds Python's global random module per simulation. Keep
    # production generation single-threaded so published books are deterministic.
    "num_threads": 1,
    "compression": True,
    "num_sim_args": {},
    "run_conditions": {
        "run_sims": True,
        "run_optimization": True,
        "run_analysis": True,
        "upload_data": False,
    },
}

GAME_DIR = Path(__file__).parent.absolute()
LIBRARY_DIR = GAME_DIR / "library"

DIRECTORIES = [
    LIBRARY_DIR / "books",
    LIBRARY_DIR / "books_compressed",
    LIBRARY_DIR / "configs",
    LIBRARY_DIR / "forces",
    LIBRARY_DIR / "lookup_tables",
    LIBRARY_DIR / "publish_files",
]

for directory in DIRECTORIES:
    directory.mkdir(parents=True, exist_ok=True)


def _get_mode_name(mode_obj) -> str:
    if hasattr(mode_obj, "get_name"):
        return mode_obj.get_name()
    return mode_obj.name


def _get_mode_cost(mode_obj) -> float:
    if hasattr(mode_obj, "get_cost"):
        return mode_obj.get_cost()
    return getattr(mode_obj, "cost", 1.0)


def _get_mode_max_win(mode_obj) -> int:
    if hasattr(mode_obj, "get_wincap"):
        return mode_obj.get_wincap()
    return getattr(mode_obj, "max_win", config.max_win_by_mode.get(_get_mode_name(mode_obj), 0))


def _get_cost_for_mode(mode: str) -> float:
    if mode in DERIVED_COST_OVERRIDES:
        return DERIVED_COST_OVERRIDES[mode]
    for mode_obj in config.bet_modes:
        if _get_mode_name(mode_obj) == mode:
            return _get_mode_cost(mode_obj)
    return 1.0


def _apply_factor(current: int, factor: int) -> int:
    return max(0, int(round(current * factor / 100)))


def _target_rtp_for_mode(mode: str) -> float:
    return config.get_feature_target_rtp(mode)


def _exact_lookup_outcomes(mode: str) -> List[Dict[str, Any]]:
    # The supplied payout tables are volatility targets, not directly
    # publishable outcome rows. With fixed pipe/fruit factors, many table
    # entries are not exactly decomposable. Published books are therefore
    # generated as full visible-event outcomes and weighted afterward.
    return []


modes = [_get_mode_name(mode) for mode in config.bet_modes]
DEV_CONFIG["num_sim_args"] = {mode: 100 for mode in modes}
PROD_CONFIG["num_sim_args"] = {mode: 100000 for mode in modes}

if "--production" in sys.argv or "-p" in sys.argv:
    CURRENT_CONFIG = PROD_CONFIG
    print("Running in PRODUCTION mode")
else:
    CURRENT_CONFIG = DEV_CONFIG
    print("Running in DEVELOPMENT mode (use --production for full simulation)")

num_threads = CURRENT_CONFIG["num_threads"]
compression = CURRENT_CONFIG["compression"] and ZSTD_AVAILABLE
num_sim_args = CURRENT_CONFIG["num_sim_args"]
run_conditions = CURRENT_CONFIG["run_conditions"]


def run_single_simulation(
    simulation_id: int,
    mode: str,
    forced_payout_hundredths: Optional[int] = None,
    forced_star_card: Optional[int] = None,
) -> Dict[str, Any]:
    game = GameState()
    result = game.run_spin(
        simulation_id,
        forced_mode=mode,
        forced_payout_hundredths=forced_payout_hundredths,
        forced_star_card=forced_star_card,
    )

    visible_payout = visible_payout_from_events(result["events"])
    if visible_payout != result["payoutMultiplier"]:
        raise ValueError(
            f"Book {simulation_id} in {mode} has payout {result['payoutMultiplier']} "
            f"but visible events imply {visible_payout}"
        )

    book = {
        "id": simulation_id,
        "events": result["events"],
        "payoutMultiplier": result["payoutMultiplier"],
        "criteria": mode,
    }

    return book


def run_batch_simulations(start_id: int, count: int, mode: str, thread_id: int = 0) -> List[Dict[str, Any]]:
    books = []
    total_payout = 0
    bet_cost = _get_cost_for_mode(mode)

    for i in range(count):
        sim_id = start_id + i
        book = run_single_simulation(sim_id, mode)
        books.append(book)
        total_payout += book["payoutMultiplier"]

        if (i + 1) % 1000 == 0:
            rtp = (total_payout / 100) / ((i + 1) * bet_cost) * 100
            print(f"  Thread {thread_id}: {i+1}/{count} simulations, RTP so far: {rtp:.2f}%")

    batch_rtp = (total_payout / 100) / (count * bet_cost) * 100
    print(f"Thread {thread_id} finished with {batch_rtp:.2f}% RTP")

    return books


def create_books(mode: str, num_sims: int) -> List[Dict[str, Any]]:
    print()
    print(f"Generating {num_sims} simulations for mode '{mode}'...")
    start_time = time.time()

    exact_outcomes = _exact_lookup_outcomes(mode)
    if exact_outcomes:
        books = []
        for i, outcome in enumerate(exact_outcomes, start=1):
            book = run_single_simulation(
                i,
                mode,
                forced_payout_hundredths=outcome["payout"],
                forced_star_card=outcome.get("star_card"),
            )
            book["lookupWeight"] = outcome["weight"]
            books.append(book)
    elif num_threads == 1:
        books = run_batch_simulations(1, num_sims, mode, 0)
    else:
        batch_size = num_sims // num_threads
        remaining = num_sims % num_threads

        books = []
        futures = []

        with ThreadPoolExecutor(max_workers=num_threads) as executor:
            start_id = 1
            for t in range(num_threads):
                count = batch_size + (1 if t < remaining else 0)

                future = executor.submit(
                    run_batch_simulations,
                    start_id,
                    count,
                    mode,
                    t,
                )
                futures.append(future)
                start_id += count

            for future in as_completed(futures):
                books.extend(future.result())

        books.sort(key=lambda x: x["id"])
        for i, book in enumerate(books):
            book["id"] = i + 1

    elapsed = time.time() - start_time
    print(f"Generated {len(books)} simulations in {elapsed:.1f}s")

    return books


def write_books_file(books: List[Dict[str, Any]], mode: str) -> str:
    # Always write uncompressed for local use (export_demo_books.py etc.)
    uncompressed_filepath = LIBRARY_DIR / "books" / f"books_{mode}.jsonl"
    with open(uncompressed_filepath, "w") as f:
        for book in books:
            output_book = {key: value for key, value in book.items() if key != "lookupWeight"}
            f.write(json.dumps(output_book, separators=(",", ":")) + "\n")
    print(f"Wrote uncompressed books to {uncompressed_filepath}")

    # Write compressed for Stake Engine publishing
    if compression:
        filename = f"books_{mode}.jsonl.zst"
        filepath = LIBRARY_DIR / "books_compressed" / filename

        cctx = zstd.ZstdCompressor(level=3)
        with open(filepath, "wb") as f:
            with cctx.stream_writer(f) as compressor:
                for book in books:
                    output_book = {key: value for key, value in book.items() if key != "lookupWeight"}
                    line = json.dumps(output_book, separators=(",", ":")) + "\n"
                    compressor.write(line.encode("utf-8"))

        print(f"Wrote compressed books to {filepath}")
        return filename
    else:
        return f"books_{mode}.jsonl"


def _weighted_average_payout(payouts: List[int], weights: List[int]) -> float:
    total_weight = sum(weights)
    if total_weight <= 0:
        return 0.0
    return sum(payout * weight for payout, weight in zip(payouts, weights)) / total_weight


def _rtp_from_average_payout(avg_payout: float, mode: str) -> float:
    return avg_payout / (_get_cost_for_mode(mode) * 100)


def _resolve_mode_parts(mode: str) -> tuple[str, Optional[str], str]:
    return config.resolve_bet_mode(mode)


def extract_book_metadata(book: Dict[str, Any], mode: str) -> Dict[str, Any]:
    events = book["events"]
    round_start = events[0] if events else {}
    has_star = any(event.get("type") == "fruitCollected" and event.get("fruit") == "star" for event in events)
    has_shield = any(event.get("type") in ("shieldActivated", "shieldUsed") for event in events)
    star_card = next((event.get("value") for event in events if event.get("type") == "bonusEnd"), None)
    base_mode, feature, resolved_mode = _resolve_mode_parts(mode)

    return {
        "mode": mode,
        "base_mode": base_mode,
        "feature": feature,
        "resolved_mode": resolved_mode,
        "payout": book["payoutMultiplier"],
        "has_star": has_star,
        "star_card": star_card,
        "star_pipe": round_start.get("starPipe"),
        "has_shield": has_shield,
    }


def _softmax(scores: "np.ndarray") -> "np.ndarray":
    shifted = scores - float(np.max(scores))
    exp_scores = np.exp(shifted)
    return exp_scores / float(np.sum(exp_scores))


def _integerize_continuous_weights(continuous: List[float], total_weight: int, min_weight: int = 1) -> List[int]:
    floors = [max(min_weight, int(math.floor(value))) for value in continuous]
    diff = total_weight - sum(floors)

    if diff > 0:
        fractions = sorted(
            range(len(continuous)),
            key=lambda idx: continuous[idx] - math.floor(continuous[idx]),
            reverse=True,
        )
        for idx in fractions[:diff]:
            floors[idx] += 1
    elif diff < 0:
        removable = sorted(
            [idx for idx, weight in enumerate(floors) if weight > min_weight],
            key=lambda idx: continuous[idx] - math.floor(continuous[idx]),
        )
        for idx in removable[: -diff]:
            floors[idx] -= 1

    if sum(floors) != total_weight:
        raise ValueError(f"Unable to integerize weights to total {total_weight}; got {sum(floors)}")
    return floors


def _smooth_extra_weights(
    payouts: List[int],
    extra_total: int,
    target_extra_avg: float,
    star_flags: Optional[List[int]] = None,
    target_extra_star_rate: Optional[float] = None,
) -> List[float]:
    if extra_total <= 0:
        return [0.0] * len(payouts)
    if not NUMPY_AVAILABLE:
        raise RuntimeError("numpy is required for constraint-aware lookup optimization")

    payout_arr = np.asarray(payouts, dtype=float)
    payout_scale = float(np.std(payout_arr)) or 1.0
    payout_feature = (payout_arr - float(np.mean(payout_arr))) / payout_scale

    if star_flags is None or target_extra_star_rate is None:
        low, high = -80.0, 80.0
        for _ in range(90):
            mid = (low + high) / 2
            probs = _softmax(mid * payout_feature)
            avg = float(np.dot(probs, payout_arr))
            if avg < target_extra_avg:
                low = mid
            else:
                high = mid
        probs = _softmax(((low + high) / 2) * payout_feature)
        return (probs * extra_total).tolist()

    from scipy.optimize import least_squares

    star_arr = np.asarray(star_flags, dtype=float)
    target_star = min(1.0, max(0.0, target_extra_star_rate))
    payout_norm = max(1.0, abs(target_extra_avg))

    def residual(params):
        scores = params[0] * payout_feature + params[1] * star_arr
        probs = _softmax(scores)
        payout_res = (float(np.dot(probs, payout_arr)) - target_extra_avg) / payout_norm
        star_res = (float(np.dot(probs, star_arr)) - target_star) / max(0.001, target_star, 1 - target_star)
        return [payout_res, star_res]

    result = least_squares(residual, x0=np.zeros(2), max_nfev=400)
    probs = _softmax(result.x[0] * payout_feature + result.x[1] * star_arr)
    return (probs * extra_total).tolist()


def _repair_rtp_by_unit_swaps(weights: List[int], payouts: List[int], mode: str, max_iterations: int = 250000) -> None:
    target_avg = _target_rtp_for_mode(mode) * _get_cost_for_mode(mode) * 100
    target_sum = target_avg * sum(weights)
    current_sum = sum(weight * payout for weight, payout in zip(weights, payouts))
    tolerance = _get_cost_for_mode(mode) * 100 * 0.0002 * sum(weights)

    if abs(current_sum - target_sum) <= tolerance:
        return

    sorted_indices = sorted(range(len(payouts)), key=lambda idx: payouts[idx])
    sorted_payouts = [payouts[idx] for idx in sorted_indices]
    low_cursor = 0
    high_cursor = len(sorted_indices) - 1

    for _ in range(max_iterations):
        if abs(current_sum - target_sum) <= tolerance:
            return

        if current_sum < target_sum:
            while low_cursor < len(sorted_indices) and weights[sorted_indices[low_cursor]] <= 1:
                low_cursor += 1
            if low_cursor >= len(sorted_indices):
                return
            src = sorted_indices[low_cursor]
            desired = payouts[src] + (target_sum - current_sum)
            min_dst_pos = bisect.bisect_right(sorted_payouts, payouts[src])
            dst_pos = min(bisect.bisect_right(sorted_payouts, desired) - 1, len(sorted_indices) - 1)
            dst_pos = max(dst_pos, min_dst_pos)
            if dst_pos >= len(sorted_indices):
                return
            dst = sorted_indices[dst_pos]
        else:
            while high_cursor >= 0 and weights[sorted_indices[high_cursor]] <= 1:
                high_cursor -= 1
            if high_cursor < 0:
                return
            src = sorted_indices[high_cursor]
            desired = payouts[src] - (current_sum - target_sum)
            max_dst_pos = bisect.bisect_left(sorted_payouts, payouts[src]) - 1
            dst_pos = bisect.bisect_left(sorted_payouts, desired)
            dst_pos = min(max(dst_pos, 0), max_dst_pos)
            if dst_pos < 0:
                return
            dst = sorted_indices[dst_pos]

        if payouts[src] == payouts[dst]:
            return
        weights[src] -= 1
        weights[dst] += 1
        current_sum += payouts[dst] - payouts[src]


def _optimize_rtp_constrained_weights(books: List[Dict[str, Any]], mode: str) -> tuple[List[int], Dict[str, Any]]:
    payouts = [book["payoutMultiplier"] for book in books]
    metas = [extract_book_metadata(book, mode) for book in books]
    book_count = len(books)
    total_weight = max(LOOKUP_TOTAL_WEIGHT, book_count)
    extra_total = total_weight - book_count
    target_avg = _target_rtp_for_mode(mode) * _get_cost_for_mode(mode) * 100
    base_sum = sum(payouts)
    target_extra_sum = target_avg * total_weight - base_sum
    target_extra_avg = target_extra_sum / extra_total if extra_total else target_avg

    base_mode, feature, _ = _resolve_mode_parts(mode)
    star_flags = None
    target_star_rate = None
    if feature is None:
        target_star_count = config.organic_star_chances.get(base_mode, 0.0) * total_weight
        current_star_count = sum(1 for meta in metas if meta["has_star"])
        target_extra_star_count = target_star_count - current_star_count
        target_star_rate = target_extra_star_count / extra_total if extra_total else 0.0
        star_flags = [1 if meta["has_star"] else 0 for meta in metas]
        if target_extra_star_count < 0:
            raise ValueError(
                f"{mode} generated more organic Star books than the target can support: "
                f"generated={current_star_count}, target_weight={target_star_count:.0f}"
            )

    extras = _smooth_extra_weights(payouts, extra_total, target_extra_avg, star_flags, target_star_rate)
    continuous = [1.0 + extra for extra in extras]
    weights = _integerize_continuous_weights(continuous, total_weight)
    _repair_rtp_by_unit_swaps(weights, payouts, mode)

    avg = _weighted_average_payout(payouts, weights)
    max_payout = max(payouts)
    max_weight = sum(weight for payout, weight in zip(payouts, weights) if payout == max_payout)
    organic_star_weight = sum(weight for meta, weight in zip(metas, weights) if meta["has_star"])

    return weights, {
        "mode": mode,
        "applied": True,
        "optimizer": "constraint_smooth",
        "initial_rtp_percent": round(_rtp_from_average_payout(_weighted_average_payout(payouts, [1] * book_count), mode) * 100, 2),
        "optimized_rtp_percent": round(_rtp_from_average_payout(avg, mode) * 100, 4),
        "target_rtp_percent": round(_target_rtp_for_mode(mode) * 100, 2),
        "total_weight": sum(weights),
        "adjusted_books": sum(1 for weight in weights if weight != 1),
        "max_weight": max(weights),
        "max_payout": max_payout,
        "max_payout_weight": max_weight,
        "max_payout_odds": sum(weights) / max_weight if max_weight else None,
        "organic_star_percent": round(organic_star_weight / sum(weights) * 100, 4) if feature is None else 0,
    }


def _star_deck_targets(base_mode: str, total_weight: int) -> Dict[int, int]:
    targets = {
        value: int(round(weight / 100 * total_weight))
        for value, weight in config.star_decks[base_mode]
    }
    diff = total_weight - sum(targets.values())
    if diff:
        first_value = config.star_decks[base_mode][0][0]
        targets[first_value] += diff
    return targets


def _star_weights_for_cost_target(
    payouts: List[int],
    card_indices: Dict[int, List[int]],
    card_targets: Dict[int, int],
    target_avg: float,
) -> List[int]:
    if not NUMPY_AVAILABLE:
        raise RuntimeError("numpy is required for Star lookup optimization")

    payout_arr = np.asarray(payouts, dtype=float)

    def build_continuous(alpha: float) -> List[float]:
        weights = [0.0] * len(payouts)
        for card, indices in card_indices.items():
            target = card_targets[card]
            if target < len(indices):
                raise ValueError(f"Not enough target weight for card {card}: target={target}, books={len(indices)}")
            extra = target - len(indices)
            card_payouts = payout_arr[indices]
            scale = float(np.std(card_payouts)) or 1.0
            feature = (card_payouts - float(np.mean(card_payouts))) / scale
            probs = _softmax(alpha * feature)
            extras = probs * extra
            for local_idx, book_idx in enumerate(indices):
                weights[book_idx] = 1.0 + float(extras[local_idx])
        return weights

    def avg_for(alpha: float) -> float:
        weights = build_continuous(alpha)
        return sum(weight * payout for weight, payout in zip(weights, payouts)) / sum(weights)

    low, high = -80.0, 80.0
    low_avg = avg_for(low)
    high_avg = avg_for(high)
    if target_avg <= min(low_avg, high_avg):
        alpha = low if low_avg <= high_avg else high
    elif target_avg >= max(low_avg, high_avg):
        alpha = high if high_avg >= low_avg else low
    else:
        for _ in range(80):
            mid = (low + high) / 2
            mid_avg = avg_for(mid)
            if mid_avg < target_avg:
                low = mid
            else:
                high = mid
        alpha = (low + high) / 2

    final_weights = [0] * len(payouts)
    for card, indices in card_indices.items():
        target = card_targets[card]
        continuous = build_continuous(alpha)
        card_continuous = [continuous[idx] for idx in indices]
        card_weights = _integerize_continuous_weights(card_continuous, target)
        for local_idx, book_idx in enumerate(indices):
            final_weights[book_idx] = card_weights[local_idx]
    return final_weights


def _optimize_star_buy_weights(books: List[Dict[str, Any]], mode: str) -> tuple[List[int], Dict[str, Any]]:
    payouts = [book["payoutMultiplier"] for book in books]
    metas = [extract_book_metadata(book, mode) for book in books]
    base_mode, _, _ = _resolve_mode_parts(mode)
    total_weight = max(LOOKUP_TOTAL_WEIGHT, len(books))
    card_targets = _star_deck_targets(base_mode, total_weight)

    card_indices: Dict[int, List[int]] = {value: [] for value in card_targets}
    for idx, meta in enumerate(metas):
        card = meta["star_card"]
        if card in card_indices:
            card_indices[card].append(idx)

    missing = [card for card, indices in card_indices.items() if not indices]
    if missing:
        raise ValueError(f"{mode} has no generated books for Star cards: {missing}")

    uniform_weights = [0] * len(books)
    for card, indices in card_indices.items():
        target = card_targets[card]
        if target < len(indices):
            raise ValueError(f"{mode} has too many books for card {card}: books={len(indices)}, target={target}")
        per_book, remainder = divmod(target, len(indices))
        for offset, idx in enumerate(indices):
            uniform_weights[idx] = per_book + (1 if offset < remainder else 0)

    uniform_avg = _weighted_average_payout(payouts, uniform_weights)
    rounded_cost = round((uniform_avg / 100) / config.feature_rtp, STAR_COST_DECIMALS)
    target_avg = rounded_cost * config.feature_rtp * 100
    weights = _star_weights_for_cost_target(payouts, card_indices, card_targets, target_avg)

    final_avg = _weighted_average_payout(payouts, weights)
    final_cost = round((final_avg / 100) / config.feature_rtp, STAR_COST_DECIMALS)
    if final_cost != rounded_cost:
        target_avg = final_cost * config.feature_rtp * 100
        weights = _star_weights_for_cost_target(payouts, card_indices, card_targets, target_avg)
        final_avg = _weighted_average_payout(payouts, weights)
        final_cost = round((final_avg / 100) / config.feature_rtp, STAR_COST_DECIMALS)

    DERIVED_COST_OVERRIDES[mode] = final_cost
    config.buy_cost_multipliers[mode] = final_cost

    max_payout = max(payouts)
    max_weight = sum(weight for payout, weight in zip(payouts, weights) if payout == max_payout)
    card_distribution = {}
    for card, indices in card_indices.items():
        card_distribution[card] = sum(weights[idx] for idx in indices) / sum(weights) * 100

    return weights, {
        "mode": mode,
        "applied": True,
        "optimizer": "star_deck_constrained",
        "initial_rtp_percent": round(_rtp_from_average_payout(_weighted_average_payout(payouts, [1] * len(books)), mode) * 100, 2),
        "optimized_rtp_percent": round((final_avg / 100) / final_cost * 100, 4),
        "target_rtp_percent": round(config.feature_rtp * 100, 2),
        "total_weight": sum(weights),
        "adjusted_books": sum(1 for weight in weights if weight != 1),
        "max_weight": max(weights),
        "max_payout": max_payout,
        "max_payout_weight": max_weight,
        "max_payout_odds": sum(weights) / max_weight if max_weight else None,
        "derived_cost": final_cost,
        "star_card_distribution": card_distribution,
    }


def _set_derived_cost(mode: str, cost: float) -> None:
    DERIVED_COST_OVERRIDES[mode] = cost
    config.buy_cost_multipliers[mode] = cost


def _feature_rtp_for_cost(books: List[Dict[str, Any]], weights: List[int], cost: float) -> float:
    payouts = [book["payoutMultiplier"] for book in books]
    avg = _weighted_average_payout(payouts, weights)
    return (avg / 100) / cost


def _shield_cost_candidate(avg_payout: float, current_target_avg: float) -> float:
    raw_cost = (avg_payout / 100) / config.feature_rtp
    cents = raw_cost * 100
    if avg_payout > current_target_avg:
        return math.ceil(cents) / 100
    return max(0.01, math.floor(cents) / 100)


def _optimize_shield_buy_weights(books: List[Dict[str, Any]], mode: str) -> tuple[List[int], Dict[str, Any]]:
    original_cost = _get_cost_for_mode(mode)
    weights, summary = _optimize_rtp_constrained_weights(books, mode)
    achieved_rtp = _feature_rtp_for_cost(books, weights, original_cost)

    if abs(achieved_rtp - config.feature_rtp) <= 0.0005:
        summary["optimizer"] = "shield_constraint_smooth"
        return weights, summary

    payouts = [book["payoutMultiplier"] for book in books]
    avg_payout = _weighted_average_payout(payouts, weights)
    current_target_avg = original_cost * config.feature_rtp * 100
    derived_cost = _shield_cost_candidate(avg_payout, current_target_avg)
    direction = 1 if avg_payout > current_target_avg else -1

    best_weights = weights
    best_summary = summary
    best_cost = derived_cost
    best_error = abs(achieved_rtp - config.feature_rtp)

    for offset in range(0, 101):
        candidate_cost = round(derived_cost + direction * offset * 0.01, 2)
        if candidate_cost <= 0:
            continue

        _set_derived_cost(mode, candidate_cost)
        candidate_weights, candidate_summary = _optimize_rtp_constrained_weights(books, mode)
        candidate_rtp = _feature_rtp_for_cost(books, candidate_weights, candidate_cost)
        candidate_error = abs(candidate_rtp - config.feature_rtp)

        if candidate_error < best_error:
            best_weights = candidate_weights
            best_summary = candidate_summary
            best_cost = candidate_cost
            best_error = candidate_error

        if candidate_error <= 0.0005:
            break

    _set_derived_cost(mode, best_cost)
    final_avg = _weighted_average_payout(payouts, best_weights)
    best_summary.update({
        "optimizer": "shield_cost_constrained",
        "derived_cost": best_cost,
        "optimized_rtp_percent": round((final_avg / 100) / best_cost * 100, 4),
        "target_rtp_percent": round(config.feature_rtp * 100, 2),
    })
    return best_weights, best_summary


def optimize_lookup_weights(books: List[Dict[str, Any]], mode: str) -> tuple[List[int], Dict[str, Any]]:
    _, feature, _ = _resolve_mode_parts(mode)
    if run_conditions["run_optimization"]:
        if feature == "star":
            return _optimize_star_buy_weights(books, mode)
        if feature == "shield":
            return _optimize_shield_buy_weights(books, mode)
        return _optimize_rtp_constrained_weights(books, mode)

    payouts = [book["payoutMultiplier"] for book in books]
    book_count = len(payouts)
    weights = [int(book.get("lookupWeight", 1)) for book in books]
    bet_cost = _get_cost_for_mode(mode)
    target_rtp = _target_rtp_for_mode(mode)
    target_avg = target_rtp * bet_cost * 100
    initial_avg = _weighted_average_payout(payouts, weights)
    initial_rtp = _rtp_from_average_payout(initial_avg, mode)

    summary = {
        "mode": mode,
        "applied": False,
        "initial_rtp_percent": round(initial_rtp * 100, 2),
        "optimized_rtp_percent": round(initial_rtp * 100, 2),
        "target_rtp_percent": round(target_rtp * 100, 2),
        "total_weight": sum(weights),
        "adjusted_books": 0,
        "max_weight": max(weights) if weights else 0,
    }

    if any("lookupWeight" in book for book in books):
        return weights, summary

    weights = [1] * book_count
    initial_avg = _weighted_average_payout(payouts, weights)
    initial_rtp = _rtp_from_average_payout(initial_avg, mode)

    if abs(initial_rtp - target_rtp) <= 0.005:
        return weights, summary

    needs_raise = initial_avg < target_avg
    indexed = sorted(range(book_count), key=lambda idx: payouts[idx], reverse=needs_raise)
    tail_fracs = (0.25, 0.20, 0.15, 0.10, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001)
    best_weights: Optional[List[int]] = None
    best_avg = initial_avg
    best_score = float("inf")

    for frac in tail_fracs:
        tail_size = max(1, int(book_count * frac))
        tail = indexed[:tail_size]
        tail_avg = sum(payouts[idx] for idx in tail) / tail_size
        if needs_raise and tail_avg <= target_avg:
            continue
        if not needs_raise and tail_avg >= target_avg:
            continue

        extra_total = book_count * abs(target_avg - initial_avg) / abs(tail_avg - target_avg)
        extra_total = max(1, int(round(extra_total)))
        candidate = [1] * book_count
        base_extra, remainder = divmod(extra_total, tail_size)

        for idx in tail:
            candidate[idx] += base_extra
        if remainder:
            # Spread the remainder through the tail instead of assigning it to
            # only the most extreme books; that keeps the achieved RTP close to
            # the tail-average formula used above.
            step = tail_size / remainder
            for r in range(remainder):
                idx = tail[min(tail_size - 1, int((r + 0.5) * step))]
                candidate[idx] += 1

        avg = _weighted_average_payout(payouts, candidate)
        score = abs(avg - target_avg)
        # Prefer smoother tables when two candidates land similarly close.
        score += max(candidate) * 0.000001

        if score < best_score:
            best_score = score
            best_weights = candidate
            best_avg = avg

    if best_weights is None:
        # Fallback: keep all weights valid and add weight to the single best
        # opposite-side book. This should only be needed for degenerate decks.
        best_idx = indexed[0]
        best_payout = payouts[best_idx]
        if best_payout != target_avg:
            extra_total = book_count * abs(target_avg - initial_avg) / abs(best_payout - target_avg)
            best_weights = [1] * book_count
            best_weights[best_idx] += max(1, int(round(extra_total)))
            best_avg = _weighted_average_payout(payouts, best_weights)

    if best_weights is not None:
        weights = best_weights

    optimized_rtp = _rtp_from_average_payout(best_avg, mode)
    summary.update({
        "applied": True,
        "optimized_rtp_percent": round(optimized_rtp * 100, 2),
        "total_weight": sum(weights),
        "adjusted_books": sum(1 for weight in weights if weight != 1),
        "max_weight": max(weights),
    })
    return weights, summary


def write_lookup_table(books: List[Dict[str, Any]], mode: str) -> tuple[str, List[int], Dict[str, Any]]:
    filename = f"lookUpTable_{mode}.csv"
    filepath = LIBRARY_DIR / "lookup_tables" / filename

    with open(filepath, "w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        for book in books:
            writer.writerow([book["id"], int(book.get("lookupWeight", 1)), book["payoutMultiplier"]])

    print(f"Wrote lookup table to {filepath}")

    opt_filename = f"lookUpTable_{mode}_0.csv"
    opt_filepath = LIBRARY_DIR / "lookup_tables" / opt_filename
    if run_conditions["run_optimization"]:
        weights, optimization_summary = optimize_lookup_weights(books, mode)
    else:
        weights = [int(book.get("lookupWeight", 1)) for book in books]
        avg_payout = _weighted_average_payout([book["payoutMultiplier"] for book in books], weights)
        rtp = _rtp_from_average_payout(avg_payout, mode)
        target_rtp = _target_rtp_for_mode(mode)
        optimization_summary = {
            "mode": mode,
            "applied": False,
            "initial_rtp_percent": round(rtp * 100, 2),
            "optimized_rtp_percent": round(rtp * 100, 2),
            "target_rtp_percent": round(target_rtp * 100, 2),
            "total_weight": sum(weights),
            "adjusted_books": 0,
            "max_weight": max(weights) if weights else 0,
        }

    with open(opt_filepath, "w", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        for book, weight in zip(books, weights):
            writer.writerow([book["id"], weight, book["payoutMultiplier"]])

    if optimization_summary["applied"]:
        print(
            f"Optimized lookup table for {mode}: "
            f"{optimization_summary['initial_rtp_percent']:.2f}% -> "
            f"{optimization_summary['optimized_rtp_percent']:.2f}% RTP, "
            f"total weight {optimization_summary['total_weight']:,}"
        )

    return opt_filename, weights, optimization_summary


def write_index_file(modes_info: Dict[str, Dict[str, str]]) -> None:
    mode_costs = {_get_mode_name(m): _get_cost_for_mode(_get_mode_name(m)) for m in config.bet_modes}

    index = {
        "modes": [
            {
                "name": mode_name,
                "cost": mode_costs.get(mode_name, 1.0),
                "events": mode_info["events"],
                "weights": mode_info["weights"],
            }
            for mode_name, mode_info in modes_info.items()
        ]
    }

    filepath = LIBRARY_DIR / "publish_files" / "index.json"
    with open(filepath, "w") as f:
        json.dump(index, f, indent=2)

    print(f"Wrote index file to {filepath}")


def copy_to_publish(modes_info: Dict[str, Dict[str, str]]) -> None:
    import shutil

    publish_dir = LIBRARY_DIR / "publish_files"

    # Clean generated publish artifacts only; keep tracked notes such as CLAUDE.md.
    generated_patterns = ("books_*.jsonl", "books_*.jsonl.zst", "lookUpTable_*.csv", "index.json")
    for pattern in generated_patterns:
        for f in publish_dir.glob(pattern):
            if f.is_file():
                f.unlink()

    for mode_name, mode_info in modes_info.items():
        if compression:
            src = LIBRARY_DIR / "books_compressed" / mode_info["events"]
        else:
            src = LIBRARY_DIR / "books" / mode_info["events"]

        if src.exists():
            shutil.copy(src, publish_dir / mode_info["events"])

        src = LIBRARY_DIR / "lookup_tables" / mode_info["weights"]
        if src.exists():
            shutil.copy(src, publish_dir / mode_info["weights"])

    print(f"Copied files to {publish_dir}")


def calculate_bonus_contribution(book: Dict[str, Any]) -> int:
    """Return the incremental payout hundredths produced by bonusEnd events."""
    current = 100
    contribution = 0

    for event in book["events"]:
        event_type = event["type"]
        if event_type == "pipe":
            current = int(round(current * event.get("baseMult", 100) / 100))
        elif event_type in ("fruitCollected", "fruitMissed"):
            current = int(round(current * event.get("value", 100) / 100))
        elif event_type == "bonusEnd":
            before_bonus = current
            current = int(round(current * event.get("value", 100) / 100))
            contribution += current - before_bonus

    return contribution


def calculate_statistics(books: List[Dict[str, Any]], mode: str, weights: Optional[List[int]] = None,
                         optimization_summary: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    payouts = [book["payoutMultiplier"] for book in books]
    weights = weights or [1] * len(books)
    metas = [extract_book_metadata(book, mode) for book in books]
    total_weight = sum(weights)
    total_payout = sum(payout * weight for payout, weight in zip(payouts, weights))
    num_sims = len(books)
    bet_cost = _get_cost_for_mode(mode)
    total_bet = total_weight * bet_cost

    rtp = (total_payout / 100) / total_bet * 100

    hit_weight = sum(weight for payout, weight in zip(payouts, weights) if payout > 0)
    hit_rate = hit_weight / total_weight * 100

    zero_wins = sum(weight for payout, weight in zip(payouts, weights) if payout == 0)
    small_wins = sum(weight for payout, weight in zip(payouts, weights) if 0 < payout < 500)
    medium_wins = sum(weight for payout, weight in zip(payouts, weights) if 500 <= payout < 2000)
    big_wins = sum(weight for payout, weight in zip(payouts, weights) if 2000 <= payout < 10000)
    mega_wins = sum(weight for payout, weight in zip(payouts, weights) if payout >= 10000)

    max_payout = max(payouts)
    max_payout_weight = sum(weight for payout, weight in zip(payouts, weights) if payout == max_payout)
    max_payout_odds = total_weight / max_payout_weight if max_payout_weight else float("inf")
    avg_win = (
        sum(payout * weight for payout, weight in zip(payouts, weights) if payout > 0) / hit_weight / 100
        if hit_weight
        else 0
    )

    base_mode, feature, _ = config.resolve_bet_mode(mode)
    if feature == "star":
        base_rtp = 0
        bonus_rtp = rtp
    else:
        base_rtp = rtp
        bonus_rtp = 0

    star_weight = sum(weight for meta, weight in zip(metas, weights) if meta["has_star"])
    star_card_distribution = {}
    if star_weight:
        card_weights = {}
        for meta, weight in zip(metas, weights):
            card = meta["star_card"]
            if card is not None:
                card_weights[card] = card_weights.get(card, 0) + weight
        star_card_distribution = {
            f"{card / 100:.2f}x": round(weight / star_weight * 100, 4)
            for card, weight in sorted(card_weights.items())
        }

    stats = {
        "mode": mode,
        "base_mode": base_mode,
        "feature": feature,
        "num_simulations": num_sims,
        "total_weight": total_weight,
        "bet_cost_multiplier": round(bet_cost, 4),
        "rtp_percent": round(rtp, 2),
        "base_rtp_percent": round(base_rtp, 2),
        "bonus_rtp_percent": round(bonus_rtp, 2),
        "hit_rate_percent": round(hit_rate, 2),
        "max_payout_x": max_payout / 100,
        "max_payout_weight": max_payout_weight,
        "max_payout_odds": max_payout_odds,
        "max_payout_achievable": max_payout_odds <= MAX_WIN_MAX_ODDS,
        "star_rate_percent": round(star_weight / total_weight * 100, 4),
        "target_organic_star_percent": round(config.organic_star_chances.get(base_mode, 0) * 100, 4) if feature is None else 0,
        "star_card_distribution": star_card_distribution,
        "avg_win_x": round(avg_win, 2),
        "distribution": {
            "zero_wins": zero_wins,
            "small_wins": small_wins,
            "medium_wins": medium_wins,
            "big_wins": big_wins,
            "mega_wins": mega_wins,
        },
        "optimization": optimization_summary or {},
    }

    return stats


def print_statistics(stats: Dict[str, Any]) -> None:
    print()
    print("=" * 60)
    print(f"Flappy Multiplier Statistics - Mode: {stats['mode']}")
    print("=" * 60)
    print(f"Simulations: {stats['num_simulations']:,}")
    if stats["total_weight"] != stats["num_simulations"]:
        print(f"Lookup Weight: {stats['total_weight']:,}")
    print(f"Bet Cost: {stats['bet_cost_multiplier']:.2f}x")
    print(f"Total RTP: {stats['rtp_percent']:.2f}%")
    print(f"  Base RTP:  {stats['base_rtp_percent']:.2f}%")
    print(f"  Bonus RTP: {stats['bonus_rtp_percent']:.2f}%")
    print(f"Hit Rate: {stats['hit_rate_percent']:.2f}%")
    print(f"Max Payout: {stats['max_payout_x']:.2f}x")
    print(
        f"Max Win Odds: 1 in {stats['max_payout_odds']:.2f} "
        f"[{'OK' if stats['max_payout_achievable'] else 'NOT COMPLIANT'}]"
    )
    if stats["feature"] is None:
        print(
            f"Organic Star: {stats['star_rate_percent']:.4f}% "
            f"(target {stats['target_organic_star_percent']:.4f}%)"
        )
    elif stats["feature"] == "star":
        print(f"Star Cards: {stats['star_card_distribution']}")
    print(f"Average Win: {stats['avg_win_x']:.2f}x")
    print()
    print("Win Distribution:")
    dist = stats["distribution"]
    total = stats["total_weight"]
    print(f"  No Win:     {dist['zero_wins']:6d} ({dist['zero_wins']/total*100:.1f}%)")
    print(f"  Small (<5x):{dist['small_wins']:6d} ({dist['small_wins']/total*100:.1f}%)")
    print(f"  Medium:     {dist['medium_wins']:6d} ({dist['medium_wins']/total*100:.1f}%)")
    print(f"  Big:        {dist['big_wins']:6d} ({dist['big_wins']/total*100:.1f}%)")
    print(f"  Mega (100x+):{dist['mega_wins']:5d} ({dist['mega_wins']/total*100:.1f}%)")
    print("=" * 60)
    print()


def write_config_files() -> None:
    fe_config = {
        "gameId": config.game_id,
        "gameName": config.game_name,
        "rtp": config.rtp,
        "difficultyModes": [
            {
                "name": mode,
                "maxWin": config.max_win_by_mode[mode],
                "pipeRange": list(config.mode_configs[mode]["pipe_range"]),
            }
            for mode in config.mode_configs
        ],
        "buyModes": [
            {
                "name": mode_name,
                "baseMode": data["base_mode"],
                "feature": data["feature"],
                "cost": config.buy_cost_multipliers[mode_name],
                "maxWin": config.max_win_by_mode[data["base_mode"]],
            }
            for mode_name, data in config.buy_mode_configs.items()
        ],
    }

    fe_path = LIBRARY_DIR / "configs" / "config_fe.json"
    with open(fe_path, "w") as f:
        json.dump(fe_config, f, indent=2)

    be_config = {
        "gameId": config.game_id,
        "betModes": [
            {
                "name": _get_mode_name(mode),
                "cost": _get_cost_for_mode(_get_mode_name(mode)),
                "maxWin": _get_mode_max_win(mode),
                "targetRtp": _target_rtp_for_mode(_get_mode_name(mode)),
            }
            for mode in config.bet_modes
        ],
    }

    be_path = LIBRARY_DIR / "configs" / "config.json"
    with open(be_path, "w") as f:
        json.dump(be_config, f, indent=2)

    print(f"Wrote config files to {LIBRARY_DIR / 'configs'}")


def run_calibration():
    """Payout-book math does not need crash-position calibration."""
    print("\nPayout books are the source of truth; crash-weight calibration skipped.")


def main():
    print()
    print("=" * 60)
    print("Flappy Multiplier")
    print("Stake Engine Math SDK Simulation Runner")
    print("=" * 60)

    if "--calibrate" in sys.argv:
        print("\n--calibrate ignored: payout books are enumerated directly.")
    else:
        run_calibration()

    modes_info = {}
    all_stats = []
    optimization_summaries = []

    if run_conditions["run_sims"]:
        for mode_name, num_sims in num_sim_args.items():
            print()
            print(f"--- Processing mode: {mode_name} ---")

            books = create_books(mode_name, num_sims)

            events_file = write_books_file(books, mode_name)
            weights_file, lookup_weights, optimization_summary = write_lookup_table(books, mode_name)
            optimization_summaries.append(optimization_summary)

            modes_info[mode_name] = {
                "events": events_file,
                "weights": weights_file,
            }

            stats = calculate_statistics(books, mode_name, lookup_weights, optimization_summary)
            all_stats.append(stats)
            print_statistics(stats)

        copy_to_publish(modes_info)
        write_index_file(modes_info)
        write_config_files()

    if run_conditions["run_optimization"]:
        print()
        print("--- Lookup Table Optimization ---")
        adjusted = [summary for summary in optimization_summaries if summary.get("applied")]
        if adjusted:
            for summary in adjusted:
                print(
                    f"Mode {summary['mode']}: {summary['initial_rtp_percent']:.2f}% -> "
                    f"{summary['optimized_rtp_percent']:.2f}% RTP, "
                    f"adjusted_books={summary['adjusted_books']}, "
                    f"max_weight={summary['max_weight']}"
                )
        else:
            print("All lookup tables were already within target tolerance.")

    if run_conditions["run_analysis"]:
        print()
        print("--- Analysis Summary ---")
        print(f"Base RTP target: {config.rtp * 100:.1f}%, feature RTP target: {config.feature_rtp * 100:.1f}%")
        for stats in all_stats:
            target = _target_rtp_for_mode(stats["mode"]) * 100
            rtp_status = "OK" if target - 0.5 <= stats["rtp_percent"] <= target + 0.5 else "NEEDS ADJUSTMENT"
            hit_status = "OK" if stats["hit_rate_percent"] >= 5 else "NEEDS ADJUSTMENT"
            print(
                f"Mode {stats['mode']}: RTP={stats['rtp_percent']:.2f}% "
                f"(base={stats['base_rtp_percent']:.2f}%, bonus={stats['bonus_rtp_percent']:.2f}%) "
                f"[{rtp_status}], Hit Rate={stats['hit_rate_percent']:.2f}% [{hit_status}]"
            )

    print()
    print("=" * 60)
    print("Simulation complete!")
    print(f"Output files: {LIBRARY_DIR / 'publish_files'}")
    print("=" * 60)
    print()


if __name__ == "__main__":
    main()
