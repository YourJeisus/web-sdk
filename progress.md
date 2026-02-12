Original prompt: Нужна отладка Flappy Multiplier в вебе: стабилизировать анимации ворот/птицы, привести HUD/кнопки и инпуты к адекватному расположению, исправить наложения UI и привести игровое поле к корректному, адаптивному размеру.

## 2026-02-04
- Adjusted board layout sizing to reserve top/bottom space and reduce UI overlap.
- Anchored right-column controls to main layout (difficulty + flap/speed).
- Updated GameField to draw using main layout dimensions.
- Added render_game_to_text payload with board/bird/gate state and safe advanceTime stub.
- Synced Bird animation state into stateGame.birdY for text output.
- Gate events now initialize from book handlers to match RGS flow; timing between gates is paced.
- Gate column draws without pivot, bird X moved closer to center, and gates offset per index to avoid constant overlap.
- Demo play buttons allow restarting mid-round for testing; speed label shortened.
- Added viewport-aware Playwright runs (landscape + mobile + portrait) and iterated layout.
- Adjusted portrait/top spacing and demo control scaling for small screens.
- Added safe right margin for gates vs. right UI on landscape/mobile.
- Fixed bird reset on new rounds (bird color + flap animation recovery).

## 2026-02-05
- Switched Flappy to pipe/fruit/bonus event schema; removed gate/collision events.
- Added PipeManager, FruitManager, BonusOverlay and updated HUD (pipes + fruits + multiplier).
- Added bird autopilot target driven by pipe gaps; flap remains decorative.
- Updated mock data + storybook events for new schema.
- Math examples updated with pipe/fruit/bonus generation and validation for payout sum.
- Tuned RTP (200 sims per mode): easy ~96.5%, medium ~97.4%, hard ~97.1%, expert ~96.7%.
- Added fruitDecor events (math + frontend) and golden_apple randomized 2–5x value.
- Tuned pipe multipliers to hit RTP 97% ±0.5% with 100k sims (all modes OK).
- Playwright demo capture run (http://localhost:3005/demo) shows fruit/pipe HUD and no payout errors.

## TODO
- Re-run Playwright captures for mobile landscape + portrait with new pipe/fruit/bonus UI.
- Validate bonus overlay timing and fruit animations during real RGS rounds.

## 2026-02-05 (later)
- Field fruits now pre-render at round start based on full book events; hide on collected/missed/decor events.
- Added shared fruit layout builder (`apps/flappy/src/game/fruitLayout.ts`) used for pre-pass in `playBet` and roundStart.
- FruitManager renders static fruits from `stateGame.fruits` (decor uses neutral styling).
- Playwright capture: `output/web-game-fruits-visible/shot-0.png` shows fruits visible at round start.

## 2026-02-05 (movement + math books)
- Pipes/fruits now scroll continuously together; pipes are prebuilt from book events and rendered as a stream.
- Fruit positions now relative to pipe index; static fruits show multiplier labels inside.
- Added pipe layout builder (`apps/flappy/src/game/pipeLayout.ts`) and prepass in `playBet`.
- Updated mockRound to 8 pipes for demo.
- Generated production math books (100k sims per mode) in `math-examples/flappy_multiplier/library/publish_files`.

## 2026-02-05 (fruit visibility + crash RTP tuning)
- Removed per-fruit visibility gating; field fruits now always render while in view (decor no longer hidden on event).
- Added 1-pipe pre-roll: activePipeX starts one spacing right and roundStart awaits one pipe interval before first pipe event.
- Unified activePipeX initialization in book event handler; PipeManager no longer overrides it.
- Math: introduced win_chance per mode to model crash (payout 0 on loss); losses now produce events for a shortened pipe run.
- Validation updated to allow payout=0 without product equality.
- Production books regenerated (uncompressed): RTP ~96.9% easy/medium, ~97.3% hard; expert RTP still noisy due to ultra-rare wins.
- Playwright run failed: /demo returns Vite error "Cannot find module $app/environment"; click selector timed out.
- Increased PIPE_SPACING to 520, PIPE_GAP to 280, GAME_WIDTH to 1400; slowed scroll intervals (900/650ms).
- Decor fruits now positioned between pipe columns with random x offset and independent y across field.
- Increased PIPE_SPACING to full screen width (GAME_WIDTH); slowed pipe intervals to 2400/1700ms to keep scroll speed reasonable.
- Increased fruit visuals: larger circles and label fonts for field and float fruit.

## 2026-02-05 (physics tuning)
- Slowed pipe scroll intervals 1.5x (PIPE_INTERVAL_MS 3600, FAST 2550).
- Stabilized autopilot index by using floor-based pipe index from X for target interpolation.
- Increased magnet strengths and reduced gravity when magnet engaged; added damping term to avoid late jumps.
- Flap impulse adjusted to -560, magnet delay/ramp shortened for smoother early pull.
- Added mild chaos/wobble to bird target (sine-based) scaled down near pipes; new constants BIRD_CHAOS_AMPLITUDE/FREQ.

## 2026-02-12 (predetermined death realism + predictive autopilot)
- Working branch created: `codex/flappy-native-death-autopilot`.
- Removed hard X-stop in `PipeManager` that previously caused “invisible wall” feel when pipe reached bird.
- Reworked death trigger in `Bird.svelte` to use real pipe geometry overlap:
  - collision now requires X overlap with crash pipe and Y outside gap (`top` or `bottom` body contact),
  - fallback if crash pipe fully passed bird still forces deterministic crash completion.
- Added predictive crash behavior based on current velocity + time-to-pipe + recent flap pressure:
  - tracks recent flap burst history (`flapHistory`) and derives `pressure` scalar,
  - chooses `ground/body/edge` mode at crash phase start, keeping outcome deterministic (bird always dies in terminal segment),
  - high flap pressure biases toward upper-pipe overshoot; low activity allows ground-path candidate when physically plausible.
- Added commit-phase assist near final approach to ensure natural-looking impact on chosen pipe side without teleport snapping.
- Updated `endRound` handler to wait for natural crash resolution first (`waitForCrashOrTimeout`) and only then apply deterministic fallback.
- Improved fallback: if timeout fallback is needed, bird is placed at crash-pipe edge before `birdCrash` so it does not appear to die in empty air.
- Updated external `birdCrash` handler in `Bird.svelte` to trigger post-crash fall animation when crash is emitted externally.

### Validation runs (Playwright client)
- CRASH + spam space scenario:
  - command used with `output/web-game-death-spam-retest`
  - final state: `round.isActive=false`, `crashed=true`, bird settles on ground, no invisible-air death.
- CRASH + AFK scenario:
  - command used with `output/web-game-death-afk`
  - final state: `crashed=true`, bird reaches ground naturally.
- PARTIAL + spam scenario:
  - command used with `output/web-game-death-partial-spam`
  - final state: `pipeIndex=2`, `multiplier=1.75`, deterministic crash preserved on terminal segment.
- PARTIAL + AFK long scenario:
  - command used with `output/web-game-death-partial-afk-long`
  - final state: `round.isActive=false`, `crashed=true`, `pipeIndex=2`, deterministic crash preserved.

### Known environment notes
- `pnpm --filter flappy lint` currently fails due to missing ESLint v9 flat config in repo (pre-existing setup issue).
- Build command emits existing non-blocking warnings about tsconfig/env exports; gameplay validation done via live dev server + Playwright.
