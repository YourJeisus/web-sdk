# Flappy Multiplier Stake Engine Release Prep

Generated: 2026-05-03T16:49:23.525Z
Node: v22.16.0
Release directory: output/stake-engine/flappy-multiplier-2026-05-03

## Frontend
- Source: apps/flappy/build
- Output: output/stake-engine/flappy-multiplier-2026-05-03/frontend
- Files: 62
- index.html: yes
- demo.html: yes
- thumbnail assets: yes

## Math
- Source: math-examples/flappy_multiplier/library/publish_files
- Output: output/stake-engine/flappy-multiplier-2026-05-03/math
- Modes: 12
- Target RTP: 96.00%
- Local RTP band: 95.50%-96.50%
- All modes present: yes
- All books have 100000 rows: yes
- All lookups have 100000 rows: yes
- All modes within RTP band: yes
- All modes within max win cap: yes

| Mode | Cost | RTP | Hit | Max observed | Cap | Book rows | Lookup rows |
|---|---:|---:|---:|---:|---:|---:|---:|
| easy | 1 | 96.4300% | 59.4430% | 4.16x | 50x | 100000 | 100000 |
| medium | 1 | 96.1374% | 40.9960% | 32.06x | 250x | 100000 | 100000 |
| hard | 1 | 95.6522% | 28.7210% | 229.5x | 2500x | 100000 | 100000 |
| expert | 1 | 95.9335% | 24.7711% | 2757.28x | 50000x | 100000 | 100000 |
| easy_star | 2.86 | 95.9089% | 100.0000% | 10.45x | 50x | 100000 | 100000 |
| easy_shield | 2.29 | 95.5925% | 100.0000% | 7.03x | 50x | 100000 | 100000 |
| medium_star | 3.23 | 96.0777% | 100.0000% | 80.14x | 250x | 100000 | 100000 |
| medium_shield | 4.01 | 95.7512% | 100.0000% | 85.51x | 250x | 100000 | 100000 |
| hard_star | 3.84 | 95.9964% | 100.0000% | 1003.17x | 2500x | 100000 | 100000 |
| hard_shield | 5.35 | 96.0002% | 100.0000% | 2497.79x | 2500x | 100000 | 100000 |
| expert_star | 3.86 | 95.8692% | 100.0000% | 4984.88x | 50000x | 100000 | 100000 |
| expert_shield | 6.15 | 96.0000% | 100.0000% | 49922.96x | 50000x | 100000 | 100000 |

## Automated Checks
- RGS/auth/play/replay smoke: pass
- Viewport smoke screenshots: pass (14)

## Upload Packages
- output/stake-engine/flappy-multiplier-2026-05-03/frontend-flappy-multiplier-2026-05-03.zip (19.9 MB, sha256 087cdb308b8c...)
- output/stake-engine/flappy-multiplier-2026-05-03/math-flappy-multiplier-2026-05-03.zip (29.2 MB, sha256 dc375b350835...)
- output/stake-engine/flappy-multiplier-2026-05-03/SHA256SUMS.txt

## External Items Still Required
- Validate the math package in Stake Engine's official math validator.
- Run against a real RGS environment/session, not only local mocked RGS responses.
- Confirm Stake Engine bet-level templates, approval statuses, and channel/live workflow.
- Complete physical/remote-device checks on older Android and iOS versions.
