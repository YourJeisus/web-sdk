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
from typing import Dict, List, Any
from concurrent.futures import ThreadPoolExecutor, as_completed

try:
    import zstandard as zstd
    ZSTD_AVAILABLE = True
except ImportError:
    ZSTD_AVAILABLE = False
    print("Warning: zstandard not installed. Using uncompressed output.")
    print("Install with: pip install zstandard")

from game_config import config
from gamestate import GameState, WEIGHTS_FILE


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
    "num_threads": 10,
    "compression": True,
    "num_sim_args": {},
    "run_conditions": {
        "run_sims": True,
        "run_optimization": True,
        "run_analysis": True,
        "upload_data": False,
    },
}

modes = list(config.mode_configs.keys())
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


def run_single_simulation(simulation_id: int, mode: str) -> Dict[str, Any]:
    game = GameState()
    result = game.run_spin(simulation_id, forced_mode=mode)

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

    for i in range(count):
        sim_id = start_id + i
        book = run_single_simulation(sim_id, mode)
        books.append(book)
        total_payout += book["payoutMultiplier"]

        if (i + 1) % 1000 == 0:
            rtp = (total_payout / 100) / (i + 1) * 100
            print(f"  Thread {thread_id}: {i+1}/{count} simulations, RTP so far: {rtp:.2f}%")

    batch_rtp = (total_payout / 100) / count * 100
    print(f"Thread {thread_id} finished with {batch_rtp:.2f}% RTP")

    return books


def create_books(mode: str, num_sims: int) -> List[Dict[str, Any]]:
    print()
    print(f"Generating {num_sims} simulations for mode '{mode}'...")
    start_time = time.time()

    if num_threads == 1:
        books = run_batch_simulations(1, num_sims, mode, 0)
    else:
        batch_size = num_sims // num_threads
        remaining = num_sims % num_threads

        books = []
        futures = []

        with ThreadPoolExecutor(max_workers=num_threads) as executor:
            for t in range(num_threads):
                start_id = t * batch_size + 1
                count = batch_size + (1 if t < remaining else 0)

                future = executor.submit(
                    run_batch_simulations,
                    start_id,
                    count,
                    mode,
                    t,
                )
                futures.append(future)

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
            f.write(json.dumps(book, separators=(",", ":")) + "\n")
    print(f"Wrote uncompressed books to {uncompressed_filepath}")

    # Write compressed for Stake Engine publishing
    if compression:
        filename = f"books_{mode}.jsonl.zst"
        filepath = LIBRARY_DIR / "books_compressed" / filename

        cctx = zstd.ZstdCompressor(level=3)
        with open(filepath, "wb") as f:
            with cctx.stream_writer(f) as compressor:
                for book in books:
                    line = json.dumps(book, separators=(",", ":")) + "\n"
                    compressor.write(line.encode("utf-8"))

        print(f"Wrote compressed books to {filepath}")
        return filename
    else:
        return f"books_{mode}.jsonl"


def write_lookup_table(books: List[Dict[str, Any]], mode: str) -> str:
    filename = f"lookUpTable_{mode}.csv"
    filepath = LIBRARY_DIR / "lookup_tables" / filename

    with open(filepath, "w", newline="") as f:
        writer = csv.writer(f)
        for book in books:
            writer.writerow([book["id"], 1, book["payoutMultiplier"]])

    print(f"Wrote lookup table to {filepath}")

    opt_filename = f"lookUpTable_{mode}_0.csv"
    opt_filepath = LIBRARY_DIR / "lookup_tables" / opt_filename

    with open(opt_filepath, "w", newline="") as f:
        writer = csv.writer(f)
        for book in books:
            writer.writerow([book["id"], 1, book["payoutMultiplier"]])

    return opt_filename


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

    # Clean old files (keep directory)
    for f in publish_dir.iterdir():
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


def calculate_statistics(books: List[Dict[str, Any]], mode: str) -> Dict[str, Any]:
    payouts = [book["payoutMultiplier"] for book in books]
    total_payout = sum(payouts)
    num_sims = len(books)

    rtp = (total_payout / 100) / num_sims * 100

    wins = [p for p in payouts if p > 0]
    hit_rate = len(wins) / num_sims * 100

    zero_wins = len([p for p in payouts if p == 0])
    small_wins = len([p for p in payouts if 0 < p < 500])
    medium_wins = len([p for p in payouts if 500 <= p < 2000])
    big_wins = len([p for p in payouts if 2000 <= p < 10000])
    mega_wins = len([p for p in payouts if p >= 10000])

    max_payout = max(payouts)
    avg_win = sum(wins) / len(wins) / 100 if wins else 0

    # Base/Bonus RTP decomposition
    total_bonus_payout = 0
    for book in books:
        for event in book["events"]:
            if event["type"] == "bonusEnd":
                total_bonus_payout += event["value"]
    bonus_rtp = (total_bonus_payout / 100) / num_sims * 100
    base_rtp = rtp - bonus_rtp

    stats = {
        "mode": mode,
        "num_simulations": num_sims,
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
    }

    return stats


def print_statistics(stats: Dict[str, Any]) -> None:
    print()
    print("=" * 60)
    print(f"Flappy Multiplier Statistics - Mode: {stats['mode']}")
    print("=" * 60)
    print(f"Simulations: {stats['num_simulations']:,}")
    print(f"Total RTP: {stats['rtp_percent']:.2f}%")
    print(f"  Base RTP:  {stats['base_rtp_percent']:.2f}%")
    print(f"  Bonus RTP: {stats['bonus_rtp_percent']:.2f}%")
    print(f"Hit Rate: {stats['hit_rate_percent']:.2f}%")
    print(f"Max Payout: {stats['max_payout_x']:.2f}x")
    print(f"Average Win: {stats['avg_win_x']:.2f}x")
    print()
    print("Win Distribution:")
    dist = stats["distribution"]
    total = stats["num_simulations"]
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
        "modes": [
            {
                "name": mode,
                "maxWin": config.max_win_by_mode[mode],
                "pipeRange": list(config.mode_configs[mode]["pipe_range"]),
            }
            for mode in modes
        ],
    }

    fe_path = LIBRARY_DIR / "configs" / "config_fe.json"
    with open(fe_path, "w") as f:
        json.dump(fe_config, f, indent=2)

    be_config = {
        "gameId": config.game_id,
        "betModes": [
            {
                "name": mode,
                "cost": 1.0,
                "maxWin": config.max_win_by_mode[mode],
                "targetRtp": config.rtp,
            }
            for mode in modes
        ],
    }

    be_path = LIBRARY_DIR / "configs" / "config.json"
    with open(be_path, "w") as f:
        json.dump(be_config, f, indent=2)

    print(f"Wrote config files to {LIBRARY_DIR / 'configs'}")


def run_calibration():
    """Run RTP calibration to generate crash_weights.json if missing or forced."""
    from rtp_calibrator import calibrate_all_modes
    if not WEIGHTS_FILE.exists():
        print("\n--- Running RTP Calibration (crash_weights.json not found) ---")
        calibrate_all_modes(samples=5000)
    else:
        print(f"\nUsing existing crash weights from {WEIGHTS_FILE}")
        print("  (Delete crash_weights.json to force re-calibration)")


def main():
    print()
    print("=" * 60)
    print("Flappy Multiplier")
    print("Stake Engine Math SDK Simulation Runner")
    print("=" * 60)

    # Calibration phase: ensure crash_weights.json exists
    if "--calibrate" in sys.argv:
        from rtp_calibrator import calibrate_all_modes
        samples = 10000 if "--production" in sys.argv or "-p" in sys.argv else 5000
        print(f"\n--- Forced RTP Calibration ({samples} samples) ---")
        calibrate_all_modes(samples=samples)
    else:
        run_calibration()

    modes_info = {}
    all_stats = []

    if run_conditions["run_sims"]:
        for mode_name, num_sims in num_sim_args.items():
            print()
            print(f"--- Processing mode: {mode_name} ---")

            books = create_books(mode_name, num_sims)

            events_file = write_books_file(books, mode_name)
            weights_file = write_lookup_table(books, mode_name)

            modes_info[mode_name] = {
                "events": events_file,
                "weights": weights_file,
            }

            stats = calculate_statistics(books, mode_name)
            all_stats.append(stats)
            print_statistics(stats)

        copy_to_publish(modes_info)
        write_index_file(modes_info)
        write_config_files()

    if run_conditions["run_optimization"]:
        print()
        print("--- Running Optimization ---")
        print("Note: Full optimization requires Rust/Cargo integration.")
        print("Lookup table weights remain at 1 (pre-optimization).")

    if run_conditions["run_analysis"]:
        target = config.rtp * 100
        print()
        print("--- Analysis Summary ---")
        print(f"Target RTP: {target:.1f}% (±0.5%)")
        for stats in all_stats:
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
