#!/usr/bin/env python3
"""
Flappy Multiplier - Simulation Runner
Stake Engine Math SDK Compatible
"""

import sys
import json
import csv
import time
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


def optimize_lookup_weights(books: List[Dict[str, Any]], mode: str) -> tuple[List[int], Dict[str, Any]]:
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
    mode_costs = {_get_mode_name(m): _get_mode_cost(m) for m in config.bet_modes}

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
    avg_win = (
        sum(payout * weight for payout, weight in zip(payouts, weights) if payout > 0) / hit_weight / 100
        if hit_weight
        else 0
    )

    _, feature, _ = config.resolve_bet_mode(mode)
    if feature == "star":
        base_rtp = 0
        bonus_rtp = rtp
    else:
        base_rtp = rtp
        bonus_rtp = 0

    stats = {
        "mode": mode,
        "num_simulations": num_sims,
        "total_weight": total_weight,
        "bet_cost_multiplier": round(bet_cost, 4),
        "rtp_percent": round(rtp, 2),
        "base_rtp_percent": round(base_rtp, 2),
        "bonus_rtp_percent": round(bonus_rtp, 2),
        "hit_rate_percent": round(hit_rate, 2),
        "max_payout_x": max_payout / 100,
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
                "cost": _get_mode_cost(mode),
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
