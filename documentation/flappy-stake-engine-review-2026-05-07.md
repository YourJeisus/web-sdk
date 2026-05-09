# Flappy Multiplier - Stake Engine Review Pre-Submit

Generated: 2026-05-07
Updated: 2026-05-09 (25,000x Expert cap retune)

## Build Package

- Game: Flappy Multiplier
- Front/UI Version: 0.0.1
- Package Version: 0.0.0
- Build version file: 1778162316545
- Math Version: 0.0.1
- Latest local build: 2026-05-09 18:10:16 MSK
- Markets: Stake, Stake US
- Modes: Easy, Medium, Hard, Expert; Star feature; Shield feature
- Not applicable: Ante / Double Chance, Super Buy, Free Spins, Scatter
- Languages: ar, de, en, es, fi, fr, hi, id, ja, ko, pl, pt, ru, tr, vi, zh
- Alias: po -> pl
- Default language: en

## Changelog

- Added full Flappy localization catalog for all required languages.
- Added Stake US Social mode overlays through social=true and sweeps_<lang>.
- Replaced Social-mode restricted wording in game UI, result panels, rules, values, buy dialogs, and errors.
- Added robust language normalization and English fallback for unknown languages.
- Expanded Game Rules and Values communication.
- Fixed feature bonus flow so card reveal and bonus result are separate states.
- Added auto-resume for active unfinished rounds returned by authenticate.
- Removed runtime console output paths from Flappy app/shared startup paths.
- Updated submission QA scripts for localized loading text and current UI selectors.
- Retuned Expert declared max win from 50,000x to 25,000x while preserving the RTP targets: 97.00% for base modes and 96.50% for Star/Shield feature modes.
- Redistributed the top Expert payout-book row from 50,000x at 0.000238% to 25,000x at 0.000476%, with the zero bucket adjusted to keep total probability at 100%.
- Updated Expert Star feature cost to 105.12x from the regenerated production lookup table; pipe/fruit ranges, controls, animations, Star behavior, Shield behavior, and game flow are unchanged by this retune.

## RTP / Max Win

| Mode | Cost | RTP | Declared Max Win | Highest Local Book |
| --- | ---: | ---: | ---: | ---: |
| Easy | 1.00x | 97.00% | 75x | 51.15x |
| Medium | 1.00x | 97.00% | 500x | 491.79x |
| Hard | 1.00x | 97.00% | 5000x | 4931.09x |
| Expert | 1.00x | 97.00% | 25000x | 16715.22x |
| Easy Star | 6.52x | 96.50% | 75x | 74.10x |
| Easy Shield | 2.66x | 96.50% | 75x | 26.02x |
| Medium Star | 19.27x | 96.50% | 500x | 499.42x |
| Medium Shield | 2.23x | 96.50% | 500x | 427.97x |
| Hard Star | 52.18x | 96.50% | 5000x | 4997.43x |
| Hard Shield | 3.25x | 96.50% | 5000x | 4846.70x |
| Expert Star | 105.12x | 96.50% | 25000x | 24769.55x |
| Expert Shield | 6.00x | 96.50% | 25000x | 15944.06x |

## Feature Rules

- Star opens the server-side card reveal feature for the selected base difficulty.
- Shield absorbs one pipe crash and resumes the round.
- Star feature costs: Easy 6.52x, Medium 19.27x, Hard 52.18x, Expert 105.12x.
- Shield feature costs: Easy 2.66x, Medium 2.23x, Hard 3.25x, Expert 6.00x.
- Feature payouts are calculated from the base play amount.
- Feature RTP is calculated against the full feature cost.
- Pipe and fruit multipliers are multiplicative in the visible round path.
- Star card value is applied as an additional multiplier to the visible round path.
- Shield itself is a recovery feature and does not add a payout multiplier.
- The 25,000x Expert retune changed only the Expert cap/lookup distribution and Expert Star cost. Base pipe/fruit ranges, controls, animations, Star behavior, Shield behavior, and game flow remain unchanged.

## QA Proof

- pnpm --filter flappy lint: passed
- pnpm --filter flappy build: passed
- pnpm --filter flappy smoke:demo: passed
- python3.11 math-examples/flappy_multiplier/test_rtp.py 1000 expert: passed, RTP 97.00%, max observed book 16715.22x
- python3.11 math-examples/flappy_multiplier/test_rtp.py 1000 expert_star: passed, RTP 96.50%, cost 105.12x, max observed book 24769.55x
- python3.11 math-examples/flappy_multiplier/test_rtp.py 1000 expert_shield: passed, RTP 96.51%, max observed book 15944.06x
- Production preview Social/localization scan: passed for ar, de, en, es, fi, fr, hi, id, ja, ko, pl, po, pt, ru, tr, vi, zh
- Production preview console/network scan: clean; no console messages, failed requests, or 4xx/5xx responses
- Social restricted wording scan: clean for checked Social rules/values surfaces
- Viewport matrix: passed, 49 screenshots
  - output/playwright/flappy-presubmit-viewport-2026-05-07-pass2
- RGS mock submission QA: passed
  - output/playwright/flappy-presubmit-rgs-2026-05-07-final
- Cold-start active-round resume QA: passed
  - output/playwright/flappy-presubmit-resume-2026-05-07
- Web-game Playwright client gameplay run: passed
  - output/web-game-presubmit-social-en-after-resume

Environment notes:
- Local Node is v22.12.0; repo engine requests >=22.16.0.
- Vite reports the existing large client bundle warning.

## Event IDs

Event IDs below are generated math book ids (`book.id`) from `math-examples/flappy_multiplier/library/books/*.jsonl`.
Low, Average, and High are representative positive books from the current local books; Max is the highest generated payout book for that mode.

Base game has no scatter/free-spins bonus trigger in this game. Star and Shield are the feature modes.

| Base Mode | Zero | Low | Average | High | Max / Highest Generated Book |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 1 | 34 | 1009 | 63877 | 63877 |
| Medium | 1 | 575 | 34344 | 83189 | 95252 |
| Hard | 1 | 5198 | 3343 | 16369 | 95252 |
| Expert | 1 | 13895 | 27778 | 63543 | 9488 |

| Feature Mode | Low | Average | High | Max / Highest Generated Book |
| --- | ---: | ---: | ---: | ---: |
| Easy Star | 2 | 4162 | 97109 | 15068 |
| Medium Star | 2 | 2483 | 171 | 4380 |
| Hard Star | 77 | 359 | 93193 | 7517 |
| Expert Star | 678 | 56 | 16289 | 47276 |
| Easy Shield | 5 | 475 | 83594 | 83594 |
| Medium Shield | 3 | 429 | 17275 | 58501 |
| Hard Shield | 143 | 3129 | 83870 | 5006 |
| Expert Shield | 1318 | 25077 | 15448 | 22079 |

## Reviewer Email Draft

Hi Stake Engine Team,

We have submitted a new game for review.

Game: Flappy Multiplier
Front Version: 0.0.1
Math Version: 0.0.1
Build publication date: 2026-05-07
Math retune verification date: 2026-05-09

The build has been tested on cold launch, normal gameplay, feature gameplay, active-round resume, replay mode, Social mode, localization, and supported layouts. The production preview console is clean: no logs, warnings, errors, failed asset requests, or request/response logs.

Supported markets:
- Stake
- Stake US

Supported languages:
- ar, de, en, es, fi, fr, hi, id, ja, ko, pl, pt, ru, tr, vi, zh
- The po language parameter is supported as an alias for pl.
- Default language is English.

Game modes:
- Base Game: Easy, Medium, Hard, Expert
- Feature Buy: Star and Shield for each base difficulty
- Ante / Double Chance: N/A
- Super Buy: N/A
- Free Spins / Scatter: N/A

RTP / Max Win:
- Easy Base Game: RTP 97.00%, Max Win 75x
- Medium Base Game: RTP 97.00%, Max Win 500x
- Hard Base Game: RTP 97.00%, Max Win 5000x
- Expert Base Game: RTP 97.00%, Max Win 25000x
- Easy Star: RTP 96.50%, Max Win 75x
- Easy Shield: RTP 96.50%, Max Win 75x
- Medium Star: RTP 96.50%, Max Win 500x
- Medium Shield: RTP 96.50%, Max Win 500x
- Hard Star: RTP 96.50%, Max Win 5000x
- Hard Shield: RTP 96.50%, Max Win 5000x
- Expert Star: RTP 96.50%, Max Win 25000x
- Expert Shield: RTP 96.50%, Max Win 25000x

Feature rules:
- Star opens the server-side card reveal feature for the selected difficulty.
- Shield absorbs one pipe crash and lets the round continue.
- Star feature costs: Easy 6.52x, Medium 19.27x, Hard 52.18x, Expert 105.12x.
- Shield feature costs: Easy 2.66x, Medium 2.23x, Hard 3.25x, Expert 6.00x.
- Payouts are calculated from the base play amount, while feature RTP is calculated against the full feature cost.
- The 25,000x Expert retune changed only the Expert cap/lookup distribution and Expert Star cost. Base pipe/fruit ranges, controls, animations, Star behavior, Shield behavior, and game flow remain unchanged.

Replay Mode:
Replay mode is implemented and supports the language parameter. It displays Play Cost, Final Multiplier / Worth, and Final Win at the start/end of the sequence.

Event IDs for testing:
The IDs below are generated math book ids (`book.id`). "Max" refers to the highest generated book in the submitted math books.

Base Game:
- Easy: Zero 1, Low 34, Average 1009, High 63877, Max 63877
- Medium: Zero 1, Low 575, Average 34344, High 83189, Max 95252
- Hard: Zero 1, Low 5198, Average 3343, High 16369, Max 95252
- Expert: Zero 1, Low 13895, Average 27778, High 63543, Max 9488
- Bonus Trigger: N/A; base game has no scatter/free-spins trigger.

Star Feature:
- Easy Star: Low 2, Average 4162, High 97109, Max 15068
- Medium Star: Low 2, Average 2483, High 171, Max 4380
- Hard Star: Low 77, Average 359, High 93193, Max 7517
- Expert Star: Low 678, Average 56, High 16289, Max 47276

Shield Feature:
- Easy Shield: Low 5, Average 475, High 83594, Max 83594
- Medium Shield: Low 3, Average 429, High 17275, Max 58501
- Hard Shield: Low 143, Average 3129, High 83870, Max 5006
- Expert Shield: Low 1318, Average 25077, High 15448, Max 22079

Notes:
- Default language is English.
- Event IDs are generated math book ids (`book.id`) from the production math books. Max refers to the highest generated payout book for each mode.
- Stake US Social wording is implemented via social=true and sweeps_<lang> localization overlays.
- Social mode replaces restricted wording such as Bet / Buy / Paytable / Real Cost with Play / Get Bonus / Values / Play Amount wording.
- Bet levels were verified against the mocked RGS settings used in QA; final staging RGS settings should be confirmed before publication.
- Paytable/Values and Game Rules describe pipe multipliers, fruit multipliers, Star, Shield, RTP, Max Win, feature costs, and UI controls.

Please review the latest build.

Best regards,
Aleksandr
