# Flappy Multiplier - Stake Engine Review Pre-Submit

Generated: 2026-05-07

## Build Package

- Game: Flappy Multiplier
- Front/UI Version: 0.0.1
- Package Version: 0.0.0
- Build version file: 1778162316545
- Math Version: 0.0.1
- Latest local build: 2026-05-07 16:58:42 MSK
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

## RTP / Max Win

| Mode | Cost | RTP | Declared Max Win | Highest Local Book |
| --- | ---: | ---: | ---: | ---: |
| Easy | 1.00x | 97.00% | 75x | 16.76x |
| Medium | 1.00x | 97.00% | 500x | 422.53x |
| Hard | 1.00x | 97.00% | 5000x | 4657.78x |
| Expert | 1.00x | 97.00% | 50000x | 30518.62x |
| Easy Star | 3.50x | 96.50% | 75x | 74.10x |
| Easy Shield | 2.66x | 96.50% | 75x | 26.02x |
| Medium Star | 6.25x | 96.50% | 500x | 499.42x |
| Medium Shield | 2.22x | 96.50% | 500x | 427.97x |
| Hard Star | 13.00x | 96.50% | 5000x | 4997.43x |
| Hard Shield | 3.25x | 96.50% | 5000x | 4846.70x |
| Expert Star | 23.50x | 96.50% | 50000x | 48663.50x |
| Expert Shield | 6.00x | 96.50% | 50000x | 30518.62x |

## Feature Rules

- Star opens the server-side card reveal feature for the selected base difficulty.
- Shield absorbs one pipe crash and resumes the round.
- Feature payouts are calculated from the base play amount.
- Feature RTP is calculated against the full feature cost.
- Pipe and fruit multipliers are multiplicative in the visible round path.
- Star card value is applied as an additional multiplier to the visible round path.
- Shield itself is a recovery feature and does not add a payout multiplier.

## QA Proof

- pnpm --filter flappy lint: passed
- pnpm --filter flappy build: passed
- pnpm --filter flappy smoke:demo: passed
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

Base game has no scatter/free-spins bonus trigger in this game. Star and Shield are the feature modes.

| Base Mode | Zero | Low | Average | High | Max / Highest Generated Book |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 2 | 40604 | 1 | 9569 | 38942 |
| Medium | 1 | 37457 | 3 | 18851 | 30974 |
| Hard | 1 | 75070 | 11 | 56937 | 5006 |
| Expert | 1 | 56255 | 759 | 64563 | 13811 |

| Feature Mode | Low | Average | High | Max / Highest Generated Book |
| --- | ---: | ---: | ---: | ---: |
| Easy Star | 58584 | 189 | 26732 | 15068 |
| Medium Star | 56955 | 2 | 7444 | 4380 |
| Hard Star | 18070 | 8 | 32643 | 7517 |
| Expert Star | 47541 | 2136 | 45547 | 47276 |
| Easy Shield | 52425 | 5 | 52535 | 83594 |
| Medium Shield | 48071 | 3 | 58113 | 58501 |
| Hard Shield | 3550 | 4331 | 47617 | 5006 |
| Expert Shield | 36374 | 4709 | 83349 | 13811 |

## Reviewer Email Draft

Hi Stake Engine Team,

We have submitted a new game for review.

Game: Flappy Multiplier
Front Version: 0.0.1
Math Version: 0.0.1
Build publication date: 2026-05-07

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
- Expert Base Game: RTP 97.00%, Max Win 50000x
- Easy Star: RTP 96.50%, Max Win 75x
- Easy Shield: RTP 96.50%, Max Win 75x
- Medium Star: RTP 96.50%, Max Win 500x
- Medium Shield: RTP 96.50%, Max Win 500x
- Hard Star: RTP 96.50%, Max Win 5000x
- Hard Shield: RTP 96.50%, Max Win 5000x
- Expert Star: RTP 96.50%, Max Win 50000x
- Expert Shield: RTP 96.50%, Max Win 50000x

Feature rules:
- Star opens the server-side card reveal feature for the selected difficulty.
- Shield absorbs one pipe crash and lets the round continue.
- Star feature costs: Easy 3.50x, Medium 6.25x, Hard 13.00x, Expert 23.50x.
- Shield feature costs: Easy 2.66x, Medium 2.22x, Hard 3.25x, Expert 6.00x.
- Payouts are calculated from the base play amount, while feature RTP is calculated against the full feature cost.

Replay Mode:
Replay mode is implemented and supports the language parameter. It displays Play Cost, Final Multiplier / Worth, and Final Win at the start/end of the sequence.

Event IDs for testing:
The IDs below are generated math book ids (`book.id`). "Max" refers to the highest generated book in the submitted math books.

Base Game:
- Easy: Zero 2, Low 40604, Average 1, High 9569, Max 38942
- Medium: Zero 1, Low 37457, Average 3, High 18851, Max 30974
- Hard: Zero 1, Low 75070, Average 11, High 56937, Max 5006
- Expert: Zero 1, Low 56255, Average 759, High 64563, Max 13811
- Bonus Trigger: N/A; base game has no scatter/free-spins trigger.

Star Feature:
- Easy Star: Low 58584, Average 189, High 26732, Max 15068
- Medium Star: Low 56955, Average 2, High 7444, Max 4380
- Hard Star: Low 18070, Average 8, High 32643, Max 7517
- Expert Star: Low 47541, Average 2136, High 45547, Max 47276

Shield Feature:
- Easy Shield: Low 52425, Average 5, High 52535, Max 83594
- Medium Shield: Low 48071, Average 3, High 58113, Max 58501
- Hard Shield: Low 3550, Average 4331, High 47617, Max 5006
- Expert Shield: Low 36374, Average 4709, High 83349, Max 13811

Notes:
- Default language is English.
- Event IDs are generated math book ids (`book.id`) from the production math books.
- Stake US Social wording is implemented via social=true and sweeps_<lang> localization overlays.
- Social mode replaces restricted wording such as Bet / Buy / Paytable / Real Cost with Play / Get Bonus / Values / Play Amount wording.
- Bet levels were verified against the mocked RGS settings used in QA; final staging RGS settings should be confirmed before publication.
- Paytable/Values and Game Rules describe pipe multipliers, fruit multipliers, Star, Shield, RTP, Max Win, and UI controls.

Please review the latest build.

Best regards,
Aleksandr
