#!/usr/bin/env python3
"""
RIPPLE Game - Simulation Runner
Stake Engine Math SDK Compatible

This file orchestrates simulation generation for the RIPPLE game.
It produces the required output files for the Stake Engine RGS:
- books_*.jsonl.zst (compressed game logic)
- lookUpTable_*.csv (payout weights)
- index.json (mode configuration)

Usage:
    Development: python run.py
    Production:  python run.py --production
"""

import os
import sys
import json
import csv
import time
import random
from pathlib import Path
from typing import Dict, List, Any, Optional
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass

# Try to import zstandard for compression
try:
    import zstandard as zstd
    ZSTD_AVAILABLE = True
except ImportError:
    ZSTD_AVAILABLE = False
    print("Warning: zstandard not installed. Using uncompressed output.")
    print("Install with: pip install zstandard")

# Import game modules
from game_config import config
from gamestate import GameState


# ============================================================================
# Configuration Parameters
# ============================================================================

# Development settings (quick testing)
DEV_CONFIG = {
    "num_threads": 1,
    "compression": False,
    "num_sim_args": {
        "base": 100,
    },
    "run_conditions": {
        "run_sims": True,
        "run_optimization": False,
        "run_analysis": False,
        "upload_data": False,
    },
}

# Production settings (full simulation)
PROD_CONFIG = {
    "num_threads": 10,
    "compression": True,
    "num_sim_args": {
        "base": 100000,  # 100k simulations minimum
    },
    "run_conditions": {
        "run_sims": True,
        "run_optimization": True,
        "run_analysis": True,
        "upload_data": False,
    },
}

# Select configuration based on command line argument
if "--production" in sys.argv or "-p" in sys.argv:
    CURRENT_CONFIG = PROD_CONFIG
    print("Running in PRODUCTION mode")
else:
    CURRENT_CONFIG = DEV_CONFIG
    print("Running in DEVELOPMENT mode (use --production for full simulation)")

# Extract configuration
num_threads = CURRENT_CONFIG["num_threads"]
compression = CURRENT_CONFIG["compression"] and ZSTD_AVAILABLE
num_sim_args = CURRENT_CONFIG["num_sim_args"]
run_conditions = CURRENT_CONFIG["run_conditions"]


# ============================================================================
# Directory Setup
# ============================================================================

# Get the directory where this script is located
GAME_DIR = Path(__file__).parent.absolute()
LIBRARY_DIR = GAME_DIR / "library"

# Create required directories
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


# ============================================================================
# Simulation Functions
# ============================================================================

def run_single_simulation(simulation_id: int, mode: str = "base") -> Dict[str, Any]:
    """
    Run a single simulation and return the result.

    Args:
        simulation_id: Unique ID for deterministic randomness
        mode: Game mode (default: "base")

    Returns:
        Book dictionary with id, events, payoutMultiplier
    """
    game = GameState()
    result = game.run_spin(simulation_id)

    # Format as book entry
    book = {
        "id": simulation_id,
        "events": result["events"],
        "payoutMultiplier": result["payoutMultiplier"],
        "criteria": mode,
    }

    return book


def run_batch_simulations(
    start_id: int,
    count: int,
    mode: str = "base",
    thread_id: int = 0
) -> List[Dict[str, Any]]:
    """
    Run a batch of simulations.

    Args:
        start_id: Starting simulation ID
        count: Number of simulations
        mode: Game mode
        thread_id: Thread identifier for logging

    Returns:
        List of book dictionaries
    """
    books = []
    total_payout = 0

    for i in range(count):
        sim_id = start_id + i
        book = run_single_simulation(sim_id, mode)
        books.append(book)
        total_payout += book["payoutMultiplier"]

        # Progress indicator every 1000 simulations
        if (i + 1) % 1000 == 0:
            rtp = (total_payout / 100) / (i + 1) * 100
            print(f"  Thread {thread_id}: {i+1}/{count} simulations, RTP so far: {rtp:.2f}%")

    # Calculate final RTP for this batch
    batch_rtp = (total_payout / 100) / count * 100
    print(f"Thread {thread_id} finished with {batch_rtp:.2f}% RTP")

    return books


def create_books(mode: str, num_sims: int) -> List[Dict[str, Any]]:
    """
    Create all simulation books for a game mode.

    Uses multithreading if num_threads > 1.

    Args:
        mode: Game mode name
        num_sims: Total number of simulations

    Returns:
        List of all book dictionaries
    """
    print(f"\nGenerating {num_sims} simulations for mode '{mode}'...")
    start_time = time.time()

    if num_threads == 1:
        # Single-threaded execution
        books = run_batch_simulations(1, num_sims, mode, 0)
    else:
        # Multi-threaded execution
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
                    t
                )
                futures.append(future)

            # Collect results
            for future in as_completed(futures):
                books.extend(future.result())

        # Sort by simulation ID
        books.sort(key=lambda x: x["id"])

        # Renumber IDs sequentially
        for i, book in enumerate(books):
            book["id"] = i + 1

    elapsed = time.time() - start_time
    print(f"Generated {len(books)} simulations in {elapsed:.1f}s")

    return books


# ============================================================================
# File Output Functions
# ============================================================================

def write_books_file(books: List[Dict[str, Any]], mode: str) -> str:
    """
    Write books to JSONL file (optionally compressed).

    Args:
        books: List of book dictionaries
        mode: Game mode name

    Returns:
        Filename of created file
    """
    if compression:
        filename = f"books_{mode}.jsonl.zst"
        filepath = LIBRARY_DIR / "books_compressed" / filename

        # Compress with zstandard
        cctx = zstd.ZstdCompressor(level=3)
        with open(filepath, 'wb') as f:
            with cctx.stream_writer(f) as compressor:
                for book in books:
                    line = json.dumps(book, separators=(',', ':')) + '\n'
                    compressor.write(line.encode('utf-8'))

        print(f"Wrote compressed books to {filepath}")
    else:
        filename = f"books_{mode}.jsonl"
        filepath = LIBRARY_DIR / "books" / filename

        with open(filepath, 'w') as f:
            for book in books:
                f.write(json.dumps(book, separators=(',', ':')) + '\n')

        print(f"Wrote uncompressed books to {filepath}")

    return filename


def write_lookup_table(books: List[Dict[str, Any]], mode: str) -> str:
    """
    Write lookup table CSV file.

    Format: simulation_number, weight, payout_multiplier

    Args:
        books: List of book dictionaries
        mode: Game mode name

    Returns:
        Filename of created file
    """
    # Initial lookup table (all weights = 1)
    filename = f"lookUpTable_{mode}.csv"
    filepath = LIBRARY_DIR / "lookup_tables" / filename

    with open(filepath, 'w', newline='') as f:
        writer = csv.writer(f)
        for book in books:
            writer.writerow([
                book["id"],
                1,  # Initial weight
                book["payoutMultiplier"]
            ])

    print(f"Wrote lookup table to {filepath}")

    # Also create the "optimized" version (same as initial for now)
    opt_filename = f"lookUpTable_{mode}_0.csv"
    opt_filepath = LIBRARY_DIR / "lookup_tables" / opt_filename

    with open(opt_filepath, 'w', newline='') as f:
        writer = csv.writer(f)
        for book in books:
            writer.writerow([
                book["id"],
                1,  # Weight (would be modified by optimization)
                book["payoutMultiplier"]
            ])

    return opt_filename


def write_index_file(modes: Dict[str, Dict[str, str]]) -> None:
    """
    Write index.json file for RGS.

    Args:
        modes: Dict mapping mode names to file info
    """
    index = {
        "modes": [
            {
                "name": mode_name,
                "cost": config.bet_modes[0].get_cost(),  # All modes use same cost
                "events": mode_info["events"],
                "weights": mode_info["weights"],
            }
            for mode_name, mode_info in modes.items()
        ]
    }

    filepath = LIBRARY_DIR / "publish_files" / "index.json"
    with open(filepath, 'w') as f:
        json.dump(index, f, indent=2)

    print(f"Wrote index file to {filepath}")


def copy_to_publish(modes: Dict[str, Dict[str, str]]) -> None:
    """
    Copy final files to publish_files directory.

    Args:
        modes: Dict mapping mode names to file info
    """
    import shutil

    publish_dir = LIBRARY_DIR / "publish_files"

    for mode_name, mode_info in modes.items():
        # Copy events file
        if compression:
            src = LIBRARY_DIR / "books_compressed" / mode_info["events"]
        else:
            src = LIBRARY_DIR / "books" / mode_info["events"]

        if src.exists():
            shutil.copy(src, publish_dir / mode_info["events"])

        # Copy weights file
        src = LIBRARY_DIR / "lookup_tables" / mode_info["weights"]
        if src.exists():
            shutil.copy(src, publish_dir / mode_info["weights"])

    print(f"Copied files to {publish_dir}")


# ============================================================================
# Analysis Functions
# ============================================================================

def calculate_statistics(books: List[Dict[str, Any]], mode: str) -> Dict[str, Any]:
    """
    Calculate game statistics from simulation results.

    Args:
        books: List of book dictionaries
        mode: Game mode name

    Returns:
        Dict with statistics
    """
    payouts = [book["payoutMultiplier"] for book in books]
    total_payout = sum(payouts)
    num_sims = len(books)

    # RTP calculation (payout is in hundredths)
    rtp = (total_payout / 100) / num_sims * 100

    # Win statistics
    wins = [p for p in payouts if p > 0]
    hit_rate = len(wins) / num_sims * 100

    # Win distribution
    zero_wins = len([p for p in payouts if p == 0])
    small_wins = len([p for p in payouts if 0 < p < 500])      # < 5x
    medium_wins = len([p for p in payouts if 500 <= p < 2000]) # 5x - 20x
    big_wins = len([p for p in payouts if 2000 <= p < 10000])  # 20x - 100x
    mega_wins = len([p for p in payouts if p >= 10000])        # 100x+

    max_payout = max(payouts)
    avg_win = sum(wins) / len(wins) / 100 if wins else 0

    stats = {
        "mode": mode,
        "num_simulations": num_sims,
        "rtp_percent": round(rtp, 2),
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
    """
    Print formatted statistics report.

    Args:
        stats: Statistics dictionary
    """
    print(f"\n{'='*60}")
    print(f"RIPPLE Statistics Report - Mode: {stats['mode']}")
    print(f"{'='*60}")
    print(f"Simulations: {stats['num_simulations']:,}")
    print(f"RTP: {stats['rtp_percent']:.2f}%")
    print(f"Hit Rate: {stats['hit_rate_percent']:.2f}%")
    print(f"Max Payout: {stats['max_payout_x']:.2f}x")
    print(f"Average Win: {stats['avg_win_x']:.2f}x")
    print(f"\nWin Distribution:")
    dist = stats["distribution"]
    total = stats["num_simulations"]
    print(f"  No Win:     {dist['zero_wins']:6d} ({dist['zero_wins']/total*100:.1f}%)")
    print(f"  Small (<5x):{dist['small_wins']:6d} ({dist['small_wins']/total*100:.1f}%)")
    print(f"  Medium:     {dist['medium_wins']:6d} ({dist['medium_wins']/total*100:.1f}%)")
    print(f"  Big:        {dist['big_wins']:6d} ({dist['big_wins']/total*100:.1f}%)")
    print(f"  Mega (100x+):{dist['mega_wins']:5d} ({dist['mega_wins']/total*100:.1f}%)")
    print(f"{'='*60}\n")


def write_config_files() -> None:
    """
    Write configuration files for frontend/backend.
    """
    # Frontend config
    fe_config = {
        "gameId": config.game_id,
        "gameName": config.game_name,
        "symbols": config.symbols,
        "grid": {
            "width": config.grid_width,
            "height": config.grid_height,
        },
        "islandTypes": {
            symbol: {
                "weight": config.island_weights[symbol],
                "valueRange": config.island_value_ranges[symbol],
            }
            for symbol in config.symbols
        },
        "difficultyModes": list(config.mode_configs.keys()),
    }

    fe_path = LIBRARY_DIR / "configs" / "config_fe.json"
    with open(fe_path, 'w') as f:
        json.dump(fe_config, f, indent=2)

    # Backend config
    be_config = {
        "gameId": config.game_id,
        "betModes": [
            {
                "name": mode.get_name(),
                "cost": mode.get_cost(),
                "maxWin": mode.get_wincap(),
                "targetRtp": mode.get_rtp(),
            }
            for mode in config.bet_modes
        ],
    }

    be_path = LIBRARY_DIR / "configs" / "config.json"
    with open(be_path, 'w') as f:
        json.dump(be_config, f, indent=2)

    print(f"Wrote config files to {LIBRARY_DIR / 'configs'}")


# ============================================================================
# Main Execution
# ============================================================================

def main():
    """
    Main execution function.
    """
    print("\n" + "="*60)
    print("RIPPLE - Wave Physics Casino Game")
    print("Stake Engine Math SDK Simulation Runner")
    print("="*60)

    modes_info = {}
    all_stats = []

    # Run simulations for each mode
    if run_conditions["run_sims"]:
        for mode_name, num_sims in num_sim_args.items():
            print(f"\n--- Processing mode: {mode_name} ---")

            # Generate simulations
            books = create_books(mode_name, num_sims)

            # Write output files
            events_file = write_books_file(books, mode_name)
            weights_file = write_lookup_table(books, mode_name)

            modes_info[mode_name] = {
                "events": events_file,
                "weights": weights_file,
            }

            # Calculate and display statistics
            stats = calculate_statistics(books, mode_name)
            all_stats.append(stats)
            print_statistics(stats)

        # Write index file
        write_index_file(modes_info)

        # Copy to publish directory
        copy_to_publish(modes_info)

        # Write config files
        write_config_files()

    # Run optimization (placeholder)
    if run_conditions["run_optimization"]:
        print("\n--- Running Optimization ---")
        print("Note: Full optimization requires Rust/Cargo integration.")
        print("Lookup table weights remain at 1 (pre-optimization).")
        # TODO: Integrate with Rust optimization algorithm

    # Run analysis
    if run_conditions["run_analysis"]:
        print("\n--- Analysis Summary ---")
        for stats in all_stats:
            rtp_status = "OK" if 95.5 <= stats['rtp_percent'] <= 96.5 else "NEEDS ADJUSTMENT"
            hit_status = "OK" if 40 <= stats['hit_rate_percent'] <= 50 else "NEEDS ADJUSTMENT"
            print(f"Mode {stats['mode']}: RTP={stats['rtp_percent']:.2f}% [{rtp_status}], "
                  f"Hit Rate={stats['hit_rate_percent']:.2f}% [{hit_status}]")

    print("\n" + "="*60)
    print("Simulation complete!")
    print(f"Output files: {LIBRARY_DIR / 'publish_files'}")
    print("="*60 + "\n")


if __name__ == "__main__":
    main()
