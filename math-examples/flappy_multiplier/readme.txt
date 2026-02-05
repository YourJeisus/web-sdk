Flappy Multiplier - Math SDK

This folder contains the Flappy Multiplier math implementation for Stake Engine.

Key files:
- game_config.py: RTP, modes, gate multipliers, max wins
- game_calculations.py: deterministic RNG helpers
- gamestate.py: round simulation + events
- run.py: generate books + lookup tables + index.json
- test_rtp.py: quick RTP / hit rate checks

Usage:
- Dev:  python run.py
- Prod: python run.py --production
