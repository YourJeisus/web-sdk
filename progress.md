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

## 2026-03-10 (release-readiness pass)
- Added local flat ESLint config for `apps/flappy` and wired `pnpm --filter flappy lint` back to a working baseline on ESLint 9.
- Switched `apps/flappy/tsconfig.json` to extend `.svelte-kit/tsconfig.json` and removed the `baseUrl` conflict that SvelteKit warned about.
- Updated `packages/envs/src/envs.svelte.ts` to use `$env/dynamic/public`, which removed the previous public-env build warnings.
- Finished the active custom UI migration cleanup:
  - removed legacy `Buttons.svelte` and `Hud.svelte`,
  - `GameDemo.svelte` no longer passes the stale `hideUI` prop,
  - demo controls now sit far enough right to avoid covering the in-canvas menu/sound buttons.
- Fixed the new top-left menu control to open the working `settings` modal instead of toggling the removed `stateUi.menuOpen` overlay state.
- Refreshed game-rule copy in `meta.ts` so the documented controls match the custom UI that ships now.
- Added `apps/flappy/scripts/smoke-demo.mjs` and `pnpm --filter flappy smoke:demo` for a repeatable browser smoke check against `/demo`.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Remaining warning is the large client chunk size from Vite/Pixi bundling.
- `pnpm --filter flappy smoke:demo` — passes.
- Web-game Playwright client run against `http://localhost:4173/demo`:
  - screenshot: `output/web-game-flappy-release/shot-0.png`
  - text state: `output/web-game-flappy-release/state-0.json`
  - confirmed demo overlay no longer hides the menu/sound buttons.
- Smoke screenshot:
  - `output/playwright/flappy-demo-smoke.png`
  - confirmed settings modal is reachable and crash scenario resolves without console errors.

## TODO
- Consider a later performance pass for the large client bundle warning (`_app/immutable/bundle.*.js` > 500 kB after minification).
- Decide whether to relax or update the repo-wide Node engine floor (`>=22.16.0`) if 22.12.x should remain supported locally.

## 2026-05-09 (KRW bet amount clipping)
- Fixed currency formatting for zero-minor-unit currencies in shared amount helpers, so KRW/JPY/VND-style values no longer show unnecessary `.00` in Flappy bet/balance/result strings.
- Hardened the prototype DOM bet stepper against longer currency strings: the control reserves extra width from the formatted value length and uses smaller text classes instead of `text-overflow: ellipsis`.
- Added an explicit insufficient-balance error flow for idle play and result `PLAY AGAIN`/`RETRY`: the main action stays clickable when the balance is too low and opens the error modal with `Недостаточно баланса, пополните, пожалуйста, средства`.
- Raised the shared error modal above Flappy result overlays so the insufficient-balance popup is visible over `PLAY AGAIN`/`RETRY` screens.
- Refreshed the StakeEngine frontend folder and zip under `output/stake-engine/flappy-multiplier-2026-05-09-krw-bet-format` from the latest Flappy build.

### Validation runs
- `pnpm --filter flappy lint` - passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` - passes. Existing large Vite bundle warning remains.
- `pnpm --filter components-ui-html lint` - still fails before linting because this package has no ESLint 9 flat config (pre-existing repo setup issue).
- Direct Playwright KRW auth check against `http://localhost:4173`: `.bet-stepper .val` text is `₩100`, `scrollWidth == clientWidth`, `text-overflow: clip`, and no console/request errors.
- Direct Playwright currency-width check at `400x225` passed for `USD/KRW/JPY/VND/KWD/BHD/ISK/HUF`; no `.bet-stepper .val` overflow.
- Direct Playwright insufficient-balance checks at `400x225` passed for main action and result `PLAY AGAIN`; both show `Недостаточно баланса, пополните, пожалуйста, средства` with no console/request errors.
- Screenshot reviewed: `output/playwright/flappy-krw-bet-format/krw-auth-400x225.png`.
- Screenshots reviewed: `output/playwright/flappy-insufficient-balance-2026-05-09/main-action-insufficient.png`, `output/playwright/flappy-insufficient-balance-2026-05-09/play-again-insufficient-visible.png`.
- Web-game Playwright client run against preview saved `output/web-game-krw-bet-format-preview/shot-0.png` and state JSON; screenshot reviewed.
- Web-game Playwright client run against preview saved `output/web-game-insufficient-balance-smoke/shot-0.png` and state JSON; screenshot reviewed.
- `pnpm --filter flappy smoke:demo` - passes.

## 2026-05-09 (25,000x max win retune)
- Checkpointed the pre-existing dirty work before this task in commit `6a71324`.
- Started retuning Flappy math source so the global Expert cap is 25,000x instead of 50,000x.
- Replaced the old Expert 50,000x payout-book row with a 25,000x row at double probability and reduced the zero bucket by the same probability delta, preserving the 97.00% base RTP target in the source payout distribution.
- Began updating in-game rule/paytable descriptions from 50,000x to 25,000x.
- Regenerated production math books and lookup tables; Expert, Expert Star, and Expert Shield generated max payouts are now all below the 25,000x configured cap.
- Production optimization derived a new Expert Star cost of 105.12x, replacing the previous 117.25x in source config and UI copy.
- Completed the Game Rules/Values and documentation audit: rules now state that RTP targets remain 97.00% / 96.50%, Expert is capped at 25,000x, Expert Star costs 105.12x, and only the Expert cap/lookup distribution plus Expert Star cost changed.
- Updated `documentation/flappy-stake-engine-review-2026-05-07.md` with the current RTP/max-win table, feature costs, Expert-family generated maxima, and refreshed test event IDs from the current production books.

### Validation runs
- `python3.11 math-examples/flappy_multiplier/run.py --production` — passes; regenerated Expert, Expert Star, and Expert Shield books/lookup/publish files.
- `python3.11 math-examples/flappy_multiplier/test_rtp.py 1000 <mode>` for all 12 modes — passes RTP tolerance; Expert-family max payouts are `16715.22x`, `24769.55x`, and `15944.06x`, all under the 25,000x cap.
- Direct CSV/JSONL cap scan for `expert`, `expert_star`, and `expert_shield` — no payout exceeds 25,000x.
- Stale-value scan for old caps/costs (`117.25`, `50000x`, `50 000`, old Star costs) — clean outside historical changelog notes describing the retune.
- `pnpm --filter flappy lint` — passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` — passes. Existing large Vite bundle warning remains.
- `pnpm --filter flappy smoke:demo` — passes; screenshot reviewed.

## 2026-05-07 (approval guidelines, social mode, localization)
- Reviewed `docs/approval-guidelines`: key frontend gaps were social wording (`social=true`), language resilience, and fuller rules/values communication.
- Added a full Flappy i18n catalog for `ar/de/en/es/fi/fr/hi/id/ja/ko/pl/pt/ru/tr/zh/vi`, plus `po -> pl` and `br -> pt` URL aliases and unknown-language fallback to `en`.
- Made `LoadI18n` social-aware: `?social=true` overlays `sweeps_<lang>` messages on top of the base locale.
- Replaced visible social-sensitive labels in the custom Flappy UI and shared bonus/error modals:
  - social mode uses play/play amount/get bonus/values phrasing instead of bet/buy/real cost/paytable/cash-style wording,
  - result, autoplay summary, settings, rules, and values panels now go through i18n,
  - `render_game_to_text` now reports `locale` and `social`.
- Expanded in-game rules/values copy to include mode max wins, RTP targets, feature mode multipliers, feature descriptions, and UI guide coverage.

### Validation runs
- `pnpm --filter flappy lint` — passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` — passes. Existing large Vite chunk warning remains.
- `pnpm --filter flappy smoke:demo` — passes.
- `components-ui-html` standalone lint still fails due to its pre-existing missing ESLint v9 flat config; Flappy build successfully compiles the changed shared package.
- Web-game client run against `http://localhost:3003/demo?social=true&lang=es` saved screenshots/state under `output/web-game-social-es-final`; state confirms `locale="es"`, `social=true`, and main action label `JUGAR`.
- Direct Playwright checks:
  - `social=true` for `en/es/ru/po` has no console errors,
  - `po` normalizes to `pl`,
  - unknown `lang=xx` falls back to `en`,
  - social English Rules/Values text has no visible restricted terms from the guideline list.

## 2026-05-07 (Stake Engine pre-submit pass)
- Removed remaining runtime console output paths from Flappy startup/demo/shared i18n/auth flows so production preview stays clean.
- Fixed the custom DOM bonus flow: card reveal and bonus result are now separate phases, and replay auto-continues reveal/result independently.
- Added guarded active-round auto-resume after loading when authenticate returns `round.active=true`; targeted QA confirmed no new `/wallet/play` is sent during resume.
- Updated submission QA scripts for localized loading text, current Star feature selectors, and dynamic replay multiplier checks.
- Created the review artifact and email draft at `documentation/flappy-stake-engine-review-2026-05-07.md`.

### Validation runs
- `pnpm --filter flappy lint` - passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` - passes. Existing Vite large chunk warning remains.
- `pnpm --filter flappy smoke:demo` - passes.
- Full Social localization open check passed for `ar/de/en/es/fi/fr/hi/id/ja/ko/pl/po/pt/ru/tr/vi/zh`; no console messages, failed requests, 4xx/5xx responses, or missing-key text.
- Viewport matrix passed across 7 viewport sizes x 7 scenarios: `output/playwright/flappy-presubmit-viewport-2026-05-07-pass2`.
- RGS mock submission QA passed: click play, demo launch, Space, Star feature buy, replay, replay-again, language/currency/result metadata; artifact `output/playwright/flappy-presubmit-rgs-2026-05-07-final`.
- Cold-start active-round resume QA passed with `playCalls=0`: `output/playwright/flappy-presubmit-resume-2026-05-07`.
- Web-game Playwright client run passed and screenshot reviewed: `output/web-game-presubmit-social-en-after-resume`.

### Event IDs
- Review Event IDs were filled from generated math book ids (`book.id`) in `math-examples/flappy_multiplier/library/books/*.jsonl` and written into `documentation/flappy-stake-engine-review-2026-05-07.md`.

## 2026-05-06 (autoplay flow/UI pass)
- Suppressed `resultPanelShow` / update / final events while xstate is in `autoBet` or an auto-spins counter is active, so autoplay rounds continue without the HOME / RETRY / PLAY AGAIN result overlay between rounds.
- Removed the Advanced section from the auto-spins modal; autoplay now only exposes the number-of-rounds picker.
- Start Autoplay and selected round-count buttons now use bright fill + gold outline instead of black pressed/selected feedback.
- Added `autoSpinsInitialCounter` in shared bet state and surfaced an AUTO-adjacent HUD counter (`done` / `left`) during autoplay.
- Added autoplay counter data to `render_game_to_text()` through `__flappyUi.autoplay`.

### Validation runs
- `pnpm --filter flappy lint` — passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` — passes. Existing large Vite chunk warning remains.
- Web-game client run: `output/web-game-autoplay-ui-pass/shot-0.png` / `state-0.json` confirmed the custom HUD loads without console errors.
- Direct Playwright modal check: `output/playwright/flappy-autoplay-ui-2026-05-06/autoplay-menu-demo.png`; Advanced/Loss/Single Win options absent, selected option/start button have gold outlines.
- Direct Playwright mocked-RGS autoplay check: `output/playwright/flappy-autoplay-ui-2026-05-06/result.json`; 2 `/wallet/play` calls observed, counter moved `0/10` to `1/9`, and `ui.result.visible` stayed `false`.

## 2026-05-04 (terminal crash autopilot pass)
- Started replacing invisible-air terminal deaths with explicit `crashPlan` / `crashContact` state.
- Added crash diagnostics to `render_game_to_text`: terminal plan, validated contact, crash pipe geometry, bird radius, and ground Y.
- Removed final/shield crash reliance on moving or shrinking the visual crash pipe gap; book handlers now wait for a valid pipe/ground contact and request a ground fallback instead of forcing `birdCrash` in the gap.
- Added `pnpm --filter flappy qa:terminal-crash` covering CRASH/PARTIAL with no input, spam Space, held Space, and random Space bursts across desktop, popout, and small mobile.
- Validation: lint/build/smoke passed; terminal-crash QA passed 24/24 with valid pipe contacts only; web-game client capture saved under `output/web-game-terminal-crash-client-pass`.

## 2026-05-04 (payout-book math update)
- Replaced Flappy math source with payout-book-first generation:
  - base mode payout tables now enumerate the supplied 97.00% RTP distributions,
  - pipe factors/caps updated to Easy 75x, Medium 500x, Hard 5000x, Expert 50000x,
  - generated lookup CSV weights now carry exact payout-book probabilities.
- Split paid features into separate books/config:
  - shield uses `shieldActivated` + `shieldUsed` events, min pre/post pipe constraints, and 96.5% feature RTP pricing,
  - star uses server-side deck tables and feature lookup outcomes at ~96.5% RTP after total cost multipliers.
- Removed shield/star from ordinary fruit RNG; shield no longer increments fruit multiplier state as an x1.00 fruit.
- Updated frontend event types/handlers for `shieldActivated` and `shieldUsed`.
- Changed Star card UI from fake “pick affects outcome” swapping to a server-side reveal animation; copy now says open/reveal bonus.
- Regenerated math books, compressed books, lookup tables, publish files, configs, and demo books from the new generator.

### Validation runs
- `python3 math-examples/flappy_multiplier/run.py` — passes; base modes report 97.00% RTP, shield/star feature modes report ~96.3–96.9% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 medium` — exact lookup RTP 97.00%.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 expert_star` — exact lookup RTP 96.87%.
- `python3 math-examples/flappy_multiplier/game_executables.py validate 1` — passes.

## 2026-05-04 (star fall pacing)
- Removed the Star-specific `worldPaused` behavior: Star collection no longer freezes bird/pipe movement while the visual falls.
- Added a `fruitIncoming` emitter event so Star can be visually released ahead of the math `fruitCollected` event, keeping the same 650ms collected-fruit fall speed while landing on the moving bird.
- `fruitCollected` now waits for a pre-released Star to arrive before showing the bonus card overlay, preventing the overlay from cutting off the Star hit.
- Added a fallback lane guard so non-pre-released Star drops do not start while a pipe center is too close to the bird lane.
- Guarded scheduled Star releases by `roundStartTime` so a delayed visual release from a previous round cannot leak into the next round.
- Synced the updated built frontend to `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes; existing Vite large bundle warning remains.
- `pnpm --filter flappy smoke:demo` — passes (the concurrent preview restart reported a port-in-use message, but smoke completed successfully against the running preview).
- Web-game client run: `output/web-game-star-drop-window/shot-0.png` confirmed the bonus overlay appears after Star arrival and no console errors were written.

## 2026-05-07 (rules modal compact layout fix)
- Moved custom modal close buttons inside the panel bounds so the close circle is no longer clipped by modal/stage overflow.
- Converted rules/values modal content to flex scroll sizing against the stage height, with fixed tab/nav rows and explicit spacing before the detail content.
- Added short-height compaction for popout-style screens so the control-page tabs do not overlap the detail cards.
- Removed decorative/random icons from the Modes info page; mode cards now show only labels, descriptions, and metrics.

### Validation runs
- `pnpm --filter flappy lint` - passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` - passes. Existing Vite large chunk warning remains.
- Web-game client settings capture saved under `output/web-game-menu-close-fix-settings`; close button is fully visible.
- Direct Playwright checks for `popout-s` 1024x500, `short-compact` 400x225, and desktop 2048x1240 saved under `output/playwright/flappy-menu-layout-fix`; DOM metrics confirmed close button inside the modal and tabs/content/nav do not intersect.
- Direct Playwright checks for the Modes tab saved under `output/playwright/flappy-modes-no-icons`; DOM metrics confirmed four mode cards and zero images inside `.mode-info-card`.

## 2026-05-07 (rules/info modal expansion)
- Studied Crystal Mine's custom `GameInfoModal.svelte`: it replaces shared Rules/Paytable with a multi-page modal, page tabs/navigation, symbol imagery, mode RTP/max-win details, controls, autoplay, and legal copy.
- Reworked Flappy's prototype Rules/Values modal into a 6-page info window inside `FlappyPrototypeOverlay.svelte`:
  - Overview, all 4 base modes, values, Star/Shield feature modes, RTP/max-win, and controls pages.
  - Existing sprite assets are used as illustrations for bird, pipes, fruits, Star, Shield, and cards.
  - English and Russian i18n strings added for the new content.
- Direct Playwright capture: `output/playwright-star-realtime/shot-00..02.png`; observed Star falling at normal speed while pipes continue moving (`activePipeX` changed from about -3991 to -5195 before bonus overlay).

## 2026-03-10 (bottom bar composition pass)
- Rebuilt the bottom HUD into a centered composition:
  - desktop/tablet: `Turbo | - | Bet | + | Auto`,
  - mobile portrait: `Turbo | Auto` on the first row and `- | Bet | +` on the second row,
  - centered `Balance / Win / Bet` stats row above the controls.
- Moved the old right-side Turbo/Auto placement into `BottomBar.svelte` so the interaction cluster now lives in one place.
- Switched the bottom layout math from fixed Y offsets to safe-area positioning derived from the available ground/earth bar height.
- Added narrow/short-screen sizing rules so mobile portrait and low-height landscape viewports do not clip the controls.
- Typography pass:
  - stats labels use `Bungee`,
  - values use `Montserrat`,
  - sizes/gaps now scale down on narrow screens.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Web-game client desktop capture:
  - `output/web-game-bottombar-desktop/shot-0.png`
- Manual Playwright viewport captures:
  - `output/playwright/flappy-bottombar-mobile-portrait.png`
  - `output/playwright/flappy-bottombar-mobile-landscape.png`
- Note: the `$playwright` wrapper script from the local skill is broken in this environment (`playwright-cli` unresolved via `npx --package @playwright/mcp`), so mobile captures were taken via direct `playwright` API instead.

## 2026-03-10 (UI polish pass)
- Restyled `GameButton.svelte` with:
  - brighter rim stroke,
  - deeper shadow and lower bevel,
  - stronger text stroke + drop shadow for readability on bright backgrounds.
- Added dedicated HUD dock panels in `BottomBar.svelte`:
  - stats row now sits on a dark rounded panel with gold stroke,
  - action controls now sit on a separate dark rounded dock below.
- Increased the bottom lift so the `Turbo / Bet / Auto` cluster sits visibly higher above the screen edge.
- Improved stat readability:
  - labels use brighter warm text with dark stroke,
  - values use stronger stroke/drop shadow against the grass background.
- Revalidated adaptive layout after the new docks and button styling.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Web-game client captures on fresh dev server `http://localhost:3003/demo`:
  - idle: `output/web-game-ui-idle/shot-0.png`
  - play round: `output/web-game-ui-play/shot-0.png`
  - big win / bonus overlay: `output/web-game-ui-bigwin/shot-0.png`
- Mobile viewport captures:
  - `output/playwright/flappy-ui-pass-mobile-portrait.png`
  - `output/playwright/flappy-ui-pass-mobile-landscape.png`

## 2026-03-10 (layout/color tuning follow-up)
- Increased horizontal separation around the center bet cluster so `Turbo` and `Auto` breathe more around the main `Bet` button.
- Recolored the previously brown controls:
  - `Auto` → bright sky blue,
  - `+` → warm gold,
  - `-` → slate blue/gray.
- Lowered the stats panel slightly so it sits closer to the action dock, and aligned the stat columns to the panel width rather than using fixed pixel offsets.
- Moved `menu` and `sound` from the top-left corner into a lower-right utility stack above the ground line.
- Fixed a follow-up mobile portrait overlap by lifting the left-side buy buttons on narrow screens.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Fresh dev-server captures:
  - desktop idle: `output/web-game-ui-pass2-idle/shot-0.png`
  - desktop play: `output/web-game-ui-pass2-play/shot-0.png`
  - desktop final idle after portrait overlap fix: `output/web-game-ui-pass3-idle/shot-0.png`
- Mobile portrait final capture:
  - `output/playwright/flappy-ui-pass4-mobile-portrait.png`

## 2026-03-10 (stats plaque alignment)
- Replaced the approximate stats X offsets in `BottomBar.svelte` with an explicit three-column grid derived from the panel width.
- Replaced font-size-based label/value Y offsets with fixed visual rows (`statsLabelY` / `statsValueY`) so the text sits evenly inside the plaque.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- Fresh desktop capture:
  - `output/web-game-stats-align/shot-0.png`

## 2026-03-10 (dock lift + spacing pass)
- Increased the outer gap between `Turbo/Auto` and the center `- / + / Bet` cluster.
- Raised the entire lower dock group higher above the ground strip by increasing the bottom inset for desktop/mobile/narrow layouts.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- Fresh desktop capture:
  - `output/web-game-dock-lift/shot-0.png`
- Fresh mobile portrait capture:
  - `output/playwright/flappy-dock-lift-mobile-portrait.png`

## 2026-03-10 (portrait compact layout pass)
- Added a dedicated portrait-mobile layout mode for the bottom HUD:
  - smaller stats typography,
  - narrower `Turbo / Auto / Bet / +/-` controls,
  - compact dock padding.
- Repositioned the portrait stats plaque so it sits inside the lower floor zone instead of floating up into the gameplay area.
- Reworked portrait controls to stay thumb-sized while taking less vertical space:
  - `Turbo` / `Auto` compact top row,
  - `- / Bet / +` compact bottom row,
  - the entire control dock anchored lower inside the bottom area.
- Adjusted side utility controls for portrait:
  - `Star/Shield` reduced in size and lowered,
  - `menu/sound` reduced in size and lowered,
  - both stacks now consume less of the visible playfield.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Fresh portrait captures:
  - idle: `output/playwright/flappy-portrait-layout-pass.png`
  - live round: `output/playwright/flappy-portrait-layout-play.png`
- Fresh desktop idle capture:
  - `output/web-game-portrait-layout-desktop/shot-0.png`

## 2026-03-10 (portrait vertical-column pass)
- Reworked the portrait bottom controls into a single central column:
  - `Turbo` on top,
  - `Bet` in the middle,
  - `Auto` on the bottom,
  - `- / +` kept as side helpers around the bet row.
- Fixed the portrait bottom anchoring bug: previous placement used `barY + barHeight`, which sits 12px below the visible canvas bottom and caused clipping of the balance plaque.
- Tightened the portrait control sizes/padding and shrank the portrait stats row so the full group fits inside the bottom floor zone.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Fresh portrait captures:
  - idle v3: `output/playwright/flappy-portrait-column-idle-v3.png`
  - live round v3: `output/playwright/flappy-portrait-column-play-v3.png`

## 2026-03-11 (responsive QA matrix + overlay pass)
- Reduced `ResultPanel` and `BonusOverlay` for small portrait and ultra-short landscape viewports:
  - portrait win/result boards now scale down and sit higher,
  - bonus pick/result overlays now scale independently from desktop and use lower/friendlier card positions on mobile.
- Added a dedicated ultra-short landscape layout path for the bottom HUD in `BottomBar.svelte`:
  - compact one-row `Turbo / - / Bet / + / Auto`,
  - tighter stats plaque,
  - preserved bottom anchoring inside the grass/earth zone for `400x225`.
- Reduced and lowered side controls for ultra-short layouts in `GameControls.svelte`.
- Shrunk and lowered `DifficultySelector` for short viewports so it stops competing with the main play area as aggressively.
- Tightened demo-mode controls for narrow/short screens and hid fruit chips on small mobile/popout layouts to stop them from overlapping bonus/win overlays during QA.
- Added/extended debug + QA hooks:
  - `window.__flappyDebug.showResultPanel()` / `hideResultPanel()`,
  - `render_game_to_text()` now exposes `bonus.phase` and `winAmount`,
  - new repeatable viewport runner: `apps/flappy/scripts/viewport-matrix.mjs`,
  - new npm script: `pnpm --filter flappy qa:viewport-matrix`.
- Hardened the viewport runner itself:
  - switched page open from `networkidle` to `domcontentloaded + settle`,
  - added retry/reload logic around demo scenario button clicks to avoid flaky Playwright runs.

### Required viewport matrix covered
- `Desktop 1200x675`
- `Laptop 1024x576`
- `Popout L 800x450`
- `Popout S 400x225`
- `Mobile L 425x812`
- `Mobile M 375x667`
- `Mobile S 320x568`

### Scenarios exercised per viewport
- `idle`
- `play`
- `bonus-pick`
- `bonus-result`
- `win-panel`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` idle smoke after final UI changes — passes:
  - `output/web-game-final-responsive-idle/shot-0.png`
- Full viewport matrix — passes on final code:
  - report: `output/playwright/viewport-matrix/report.json`
  - representative captures:
    - desktop idle: `output/playwright/viewport-matrix/desktop-1200x675/idle.png`
    - popout small idle: `output/playwright/viewport-matrix/popout-s-400x225/idle.png`
    - popout small win panel: `output/playwright/viewport-matrix/popout-s-400x225/win-panel.png`
    - mobile M idle: `output/playwright/viewport-matrix/mobile-m-375x667/idle.png`
  - mobile M win panel: `output/playwright/viewport-matrix/mobile-m-375x667/win-panel.png`
  - mobile S bonus result: `output/playwright/viewport-matrix/mobile-s-320x568/bonus-result.png`
  - mobile S win panel: `output/playwright/viewport-matrix/mobile-s-320x568/win-panel.png`

## 2026-03-11 (horizontal HUD ground-line pass)
- Reworked the lower horizontal HUD in `BottomBar.svelte` into a scale-driven ground dock:
  - stats plaque + action dock now share a single horizontal top limit derived from the ground line,
  - horizontal HUD scale is computed from available ground-zone height,
  - the dock is always pushed down so its top edge never crosses above the ground-line limit.
- Added HUD telemetry to `window.__flappyUi.bottomHud` and forwarded it through `render_game_to_text()` for browser-side QA assertions.
- Extended `viewport-matrix.mjs` with per-horizontal-viewport assertions:
  - each captured horizontal scenario now fails if `bottomHud.top < bottomHud.limit`.

### Horizontal target viewports verified
- `Desktop 1200x675`
- `Laptop 1024x576`
- `Popout L 800x450`
- `Popout S 400x225`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` idle smoke after the horizontal HUD scaling pass — passes:
  - `output/web-game-horizontal-hud-idle/shot-0.png`
- Horizontal Playwright pass 1 with coordinate assert — passes:
  - `output/playwright/horizontal-hud-pass1/report.json`
- Horizontal Playwright pass 2 with the same coordinate assert — passes:
  - `output/playwright/horizontal-hud-pass2/report.json`

### Final horizontal screenshots
- desktop idle: `output/playwright/horizontal-hud-pass2/desktop-1200x675/idle.png`
- laptop idle: `output/playwright/horizontal-hud-pass2/laptop-1024x576/idle.png`
- popout L idle: `output/playwright/horizontal-hud-pass2/popout-l-800x450/idle.png`
- popout S idle: `output/playwright/horizontal-hud-pass2/popout-s-400x225/idle.png`

## 2026-03-11 (portrait bottom HUD widen + lower pass)
- Reworked the portrait bottom HUD in `BottomBar.svelte` from a narrow vertical column into a wide lower dock:
  - `Turbo / - / Bet / + / Auto` now sit in a single lower row,
  - stats plaque is stretched almost to the safe side margins,
  - both portrait panels are anchored a few pixels lower than before.
- Increased portrait usable width by reducing outer/padding insets and deriving button widths from the real screen width.
- Kept the horizontal ground-line logic untouched; this pass only changes portrait behavior.

### Vertical target viewports verified
- `Mobile L 425x812`
- `Mobile M 375x667`
- `Mobile S 320x568`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` final idle smoke after the portrait widening pass — passes:
  - `output/web-game-portrait-wide-final/shot-0.png`
- Portrait Playwright pass 1:
  - `output/playwright/portrait-wide-pass1/report.json`
- Portrait Playwright pass 2 after widening/lowering polish:
  - `output/playwright/portrait-wide-pass2/report.json`

### Final portrait screenshots
- mobile L idle: `output/playwright/portrait-wide-pass2/mobile-l-425x812/idle.png`
- mobile M idle: `output/playwright/portrait-wide-pass2/mobile-m-375x667/idle.png`
- mobile S idle: `output/playwright/portrait-wide-pass2/mobile-s-320x568/idle.png`

## 2026-03-12 (portrait bottom HUD swap pass)
- Swapped the two portrait bottom panels in `BottomBar.svelte`:
  - controls dock now sits above,
  - `Balance / Win / Bet` plaque now sits below, anchored to the very bottom safe area.
- Kept the horizontal HUD logic unchanged; this pass only reorders portrait/mobile layout.

### Vertical target viewports verified
- `Mobile L 425x812`
- `Mobile M 375x667`
- `Mobile S 320x568`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` final idle smoke after the portrait swap pass — passes:
  - `output/web-game-portrait-swap-final/shot-0.png`
- Portrait Playwright swap pass:
  - `output/playwright/portrait-swap-pass1/report.json`

### Final portrait screenshots
- mobile L idle: `output/playwright/portrait-swap-pass1/mobile-l-425x812/idle.png`
- mobile M idle: `output/playwright/portrait-swap-pass1/mobile-m-375x667/idle.png`
- mobile S idle: `output/playwright/portrait-swap-pass1/mobile-s-320x568/idle.png`

## 2026-03-12 (popout S 400x225 ultra-short HUD polish)
- Tightened the ultra-short horizontal HUD in `BottomBar.svelte`:
  - reduced button widths/heights,
  - reduced panel padding/gaps,
  - reduced stats plaque height and typography,
  - lowered the ultra-short horizontal HUD scale cap so the whole dock stays cleaner inside the ground strip.
- Scaled side controls in `GameControls.svelte` for ultra-short windows:
  - `menu` / `sound` buttons are smaller,
  - `star` / `shield` buttons are also reduced and sit slightly lower,
  - icon/text sizes now better match `400x225`.

### Viewport verified
- `Popout S 400x225`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` final idle smoke after the popout S polish pass — passes:
  - `output/web-game-popout-s-fix/shot-0.png`
- Popout S Playwright pass 1:
  - `output/playwright/popout-s-polish-pass1/report.json`
- Popout S Playwright pass 2:
  - `output/playwright/popout-s-polish-pass2/report.json`

### Final popout S screenshots
- idle: `output/playwright/popout-s-polish-pass2/popout-s-400x225/idle.png`
- play: `output/playwright/popout-s-polish-pass2/popout-s-400x225/play.png`
- bonus pick: `output/playwright/popout-s-polish-pass2/popout-s-400x225/bonus-pick.png`
- bonus result: `output/playwright/popout-s-polish-pass2/popout-s-400x225/bonus-result.png`
- win panel: `output/playwright/popout-s-polish-pass2/popout-s-400x225/win-panel.png`

## 2026-03-12 (popout S button-overlap fix)
- Fixed the ultra-short action-row spacing bug in `BottomBar.svelte`.
- Root cause: `Turbo` / `Auto` used a center-offset formula that was missing the full `smallW / 2` contribution relative to `- / +`, which was acceptable on wide layouts but caused overlap at `400x225`.
- Added explicit ultra-short X positions for:
  - `Turbo`
  - `-`
  - `+`
  - `Auto`
- Slightly increased the ultra-short side gap so the buttons now have a visible separation instead of touching.

### Viewport verified
- `Popout S 400x225`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` idle smoke after the overlap fix — passes:
  - `output/web-game-popout-s-overlap-fix/shot-0.png`
- Popout S Playwright overlap fix pass 1:
  - `output/playwright/popout-s-overlap-fix-pass1/report.json`
- Popout S Playwright overlap fix pass 2:
  - `output/playwright/popout-s-overlap-fix-pass2/report.json`

### Final overlap-fix screenshots
- idle: `output/playwright/popout-s-overlap-fix-pass2/popout-s-400x225/idle.png`
- play: `output/playwright/popout-s-overlap-fix-pass2/popout-s-400x225/play.png`
- win panel: `output/playwright/popout-s-overlap-fix-pass2/popout-s-400x225/win-panel.png`

## 2026-03-12 (background vertical offset pass)
- Lowered the gameplay background image in `GameField.svelte` by 30 screen pixels.
- Implemented it with extra vertical overscan instead of a raw Y shift:
  - cover scaling now reserves `2 * 30px` of extra background height,
  - the background sprite is then shifted down by `30px`,
  - this avoids exposing an empty strip at the top on portrait layouts.

### Viewports verified
- `Desktop 1200x675`
- `Laptop 1024x576`
- `Popout L 800x450`
- `Popout S 400x225`
- `Mobile L 425x812`
- `Mobile M 375x667`
- `Mobile S 320x568`

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- `node "$WEB_GAME_CLIENT" ...` idle smoke after the background offset pass — passes:
  - `output/web-game-background-offset/shot-0.png`
- Full viewport matrix after the background shift:
  - `output/playwright/background-offset-pass1/report.json`

### Representative screenshots
- desktop idle: `output/playwright/background-offset-pass1/desktop-1200x675/idle.png`
- popout S idle: `output/playwright/background-offset-pass1/popout-s-400x225/idle.png`
- mobile L idle: `output/playwright/background-offset-pass1/mobile-l-425x812/idle.png`

## 2026-04-16 (UI profile unification + Pencil reference boards)
- Added a centralized viewport profile module in `apps/flappy/src/game/uiViewportProfile.ts`.
- Side UI now scales from one source of truth instead of three unrelated formulas:
  - `DifficultySelector.svelte` uses the shared profile for difficulty / buy sizing and spacing.
  - `GameControls.svelte` uses the shared profile for menu / sound sizing and placement.
- Compact viewports (`Popout S`, `Mobile L/M/S`) now use a shorter 2x2 difficulty grid plus a 2-button buy row instead of a tall vertical stack.
- Landscape viewports keep the stacked difficulty layout, but with unified button sizes and lower ground-aligned placement.
- Settings smoke check no longer depends on stale pixel coordinates:
  - added `openSettings` / `closeSettings` debug hooks in `apps/flappy/src/game/context.ts`
  - updated `apps/flappy/scripts/smoke-demo.mjs` to use the debug hook
- `pnpm --filter flappy smoke:demo` passes again after the smoke script refresh.

### Validation runs
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy build` — passes. Existing large bundle warning remains unchanged.
- Full viewport matrix pass 1:
  - `output/playwright/ui-revision-pass1/report.json`
- Full viewport matrix pass 2:
  - `output/playwright/ui-revision-pass2/report.json`

### Representative screenshots
- desktop idle: `output/playwright/ui-revision-pass2/desktop-1200x675/idle.png`
- popout S idle: `output/playwright/ui-revision-pass2/popout-s-400x225/idle.png`
- mobile M idle: `output/playwright/ui-revision-pass2/mobile-m-375x667/idle.png`
- mobile S idle: `output/playwright/ui-revision-pass2/mobile-s-320x568/idle.png`

### Pencil transfer
- Updated `design/flappy.pen` with reference boards for:
  - `Desktop 1200x675`
  - `Laptop 1024x576`
  - `Popout L 800x450`
  - `Popout S 400x225`
  - `Mobile L 425x812`
  - `Mobile M 375x667`
  - `Mobile S 320x568`
- Each board uses the latest `ui-revision-pass2` idle screenshot as an image fill, so layout tweaks can now be done directly in Pencil against a live reference.
- Added an in-file guide banner that points back to `apps/flappy/src/game/uiViewportProfile.ts` for code-side size tuning.

## 2026-04-30 (mechanics audit + shield/turbo hardening)
- Audited current `main`, local branches, and the linked Claude worktree:
  - `codex/flappy-native-death-autopilot` is already an ancestor of `main`.
  - `claude/loving-villani` points to the same commit as `main`.
  - `.claude/worktrees/loving-villani` contains uncommitted UI experiments; not merged automatically because they overlap current local UI edits.
- Mechanics findings:
  - `flappyBetModeMeta` only defines EASY/MEDIUM/HARD/EXPERT default modes; Star/Shield buttons open the shared buy modal but no concrete buy modes exist in metadata.
  - Math target is effectively ~96% RTP from `math-examples/flappy_multiplier/crash_weights.json`, while UI rules still say 97%.
  - Shield/star are natural fruit outcomes only in HARD/EXPERT, each weighted 6% per fruit slot; shield is 1.00x and grants one extra crash segment, star is 1.00x plus bonus overlay.
- Fixed high-risk runtime issues:
  - Pipe scroll speed and crash ETA now multiply by `timeScale()` instead of dividing, so Turbo no longer desynchronizes book timing vs visuals.
  - Shield is available immediately on `fruitCollected`, while armor visuals still wait for the fruit animation; this prevents a turbo/short-delay `shieldCrash` from killing the bird before armor renders.
  - Shield armor fade branch now renders while `armorFadeAlpha > 0`.
  - Space/flap input is ignored outside active flight and during bonus/world-pause/shield recovery.
  - `render_game_to_text()` now exposes shield debug state.
  - `viewport-matrix.mjs` waits for actual shield recovery/glow state instead of fixed sleeps.

### Validation runs
- `pnpm --filter flappy lint` — passes.
 - `pnpm --filter flappy build` — Vite/SvelteKit emitted `✔ done` and wrote `build`; the pnpm process then hung and was terminated. Existing large bundle warning remains.
- `pnpm --filter flappy smoke:demo` — passes.
- Web-game client shield run:
  - `output/web-game-shield-audit/shot-*.png`
  - `output/web-game-shield-audit/state-*.json`
- Targeted shield recovery check:
  - `output/playwright/flappy-shield-targeted/shield-glow-targeted.png`
  - `output/playwright/flappy-shield-targeted/shield-recovered-targeted.png`
  - `output/playwright/flappy-shield-targeted/samples.json`
- Viewport matrix after fixing shield waits:
  - `output/playwright/flappy-audit-fixed-v2/report.json`
  - desktop shield glow/recovery and bonus pick/result screenshots under `output/playwright/flappy-audit-fixed-v2/desktop-1200x675/`
  - mobile M shield glow/recovery and bonus pick/result screenshots under `output/playwright/flappy-audit-fixed-v2/mobile-m-375x667/`
- In-app browser opened `http://localhost:3003/demo`, clicked SHIELD, sent Space, and had no console errors; its screenshot capture timed out on the canvas, so visual verification used Playwright PNGs.

### TODO
- Define the product/RGS contract for actual Star/Shield purchases. Frontend alone cannot safely implement this because current math config has no buy modes for forced shield/star.
- Align rules/paytable copy with actual multiplicative factors and ~96% RTP.
- Consider making the autopilot less visibly magnetized by adding an authored intent/noise layer, but keep collision outcomes book-driven.

## 2026-04-30 (math model + buy features + sound)
- Added explicit buy bet modes for every difficulty:
  - `easy_star`, `medium_star`, `hard_star`, `expert_star`
  - `easy_shield`, `medium_shield`, `hard_shield`, `expert_shield`
- Buy feature contract:
  - Star buy guarantees a `fruitCollected star` and bonus pick sequence.
  - Shield buy guarantees a `fruitCollected shield` and a `shieldCrash` recovery segment.
  - The round still uses the selected base difficulty for pipe count, pipe factors, max win, speed profile, and natural fruit/decor pools.
- Fixed math shield sequencing:
  - `shieldCrash` no longer applies the crash pipe multiplier itself.
  - After recovery, phase 2 starts at the restored crash pipe (`range(crash1, crash2)`), matching the frontend animation model.
- Recalibrated base crash weights after the shield sequencing fix:
  - easy 96.02%, medium 95.97%, hard 96.04%, expert 95.96% expected RTP.
- Estimated buy costs from weighted expected payout at 96% RTP:
  - easy star/shield: 2.86x / 2.29x
  - medium star/shield: 3.23x / 4.01x
  - hard star/shield: 3.84x / 5.35x
  - expert star/shield: 3.86x / 6.15x
- Updated FE/BE configs and Flappy metadata to expose the buy modes and corrected rules copy to 96% RTP.
- Flappy buy buttons now pass `buyKind` + active difficulty into the shared buy modal, so Star and Shield each show one relevant card instead of a generic/empty list.
- Flappy now handles `buyBonusConfirm` and can open the confirm dialog from the shared modal.
- Sound mute fix:
  - master volume 0 now forces Howler global mute/output off,
  - `render_game_to_text()` exposes sound state for browser assertions.

### Validation runs
- `python3 -m py_compile ...` for flappy math files — passes.
- JSON validation for `library/configs/config.json` and `config_fe.json` — passes.
- `python3 math-examples/flappy_multiplier/rtp_calibrator.py --fast` — recalibrated base weights to 96% target.
- `python3` validation loop over all 12 modes, 500 sims each — 0 invalid books; buy Star always emits bonus, buy Shield always emits shieldCrash.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 easy_star` — 96.49% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 easy_shield` — 96.33% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 50000 hard` — 96.07% RTP.
- `pnpm --filter flappy lint` — passes.
- `pnpm --filter flappy smoke:demo` — passes.
- `pnpm --filter flappy build` — emitted `✔ done` and wrote `build`; pnpm/vite process hung afterward and was terminated with SIGTERM, same local hang pattern as the previous pass.
- In-app browser reloaded `http://localhost:3003/demo`, clicked SHIELD demo, and reported 0 console errors.
- Targeted Playwright assertions for sound + buy modal:
  - `output/playwright/flappy-math-buy-sound/idle.png`
  - `output/playwright/flappy-math-buy-sound/star-buy-modal.png`
  - `output/playwright/flappy-math-buy-sound/shield-buy-modal.png`
  - `output/playwright/flappy-math-buy-sound/states.json`
- Web-game client shield regression:
  - `output/web-game-math-shield-regression/shot-*.png`
  - `output/web-game-math-shield-regression/state-*.json`

### TODO
- Production book generation/publish artifacts for the 8 buy modes still need a full production run when the RGS publishing flow is ready.
- Expert-mode RTP and buy-mode RTP need larger production-scale sims/optimizer weights; short sequential samples are noisy because late expert outcomes are extremely high variance.

## 2026-04-30 (production math + release validation)
- Fixed production generation determinism:
  - `run.py` now uses all configured bet modes, including the 8 buy modes.
  - production generation is single-threaded because `GameState` seeds Python's global `random` per simulation.
  - lookup-table optimization now writes weighted `_0.csv` files and reports weighted RTP.
- Fixed payout cap consistency in `GameState._apply_bounds()` so emitted integer multipliers reproduce the declared capped payout.
- Fixed production build hang by wrapping Vite's Node API in `apps/flappy/scripts/build.mjs`; `pnpm --filter flappy build` now exits cleanly after a successful build.
- Generated production books for all 12 modes, 100,000 base books per mode:
  - base: `easy`, `medium`, `hard`, `expert`
  - buy: `easy_star`, `easy_shield`, `medium_star`, `medium_shield`, `hard_star`, `hard_shield`, `expert_star`, `expert_shield`
- Published artifacts under `math-examples/flappy_multiplier/library/publish_files`:
  - 12 compressed `books_*.jsonl.zst`
  - 12 optimized `lookUpTable_*_0.csv`
  - refreshed `index.json`
  - preserved tracked `CLAUDE.md`

### Production RTP validation
- Weighted RTP from published lookup tables:
  - easy 96.43%, medium 96.14%, hard 95.65%, expert 95.93%
  - easy_star 95.91%, easy_shield 95.59%
  - medium_star 96.08%, medium_shield 95.75%
  - hard_star 96.00%, hard_shield 96.00%
  - expert_star 95.87%, expert_shield 96.00%
- Full validation loop passed across 1.2M books:
  - `index.json` mode order matches configured bet modes.
  - all required books, compressed books, and lookup tables exist.
  - every mode has 100,000 books.
  - every book passes `validate_simulation(book)`.
  - every `*_star` book emits `bonusStart`.
  - every `*_shield` book emits `shieldCrash`.
  - lookup rows match books/payouts, weights are positive, weighted RTP is inside target range.
  - compressed `.zst` books decompress and parse correctly for all 12 modes.

### Release validation runs
- `python3 -m py_compile ...` for flappy math files - passes.
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy smoke:demo` - passes.
- `pnpm --filter flappy build` - passes with the existing large client bundle warning.
- In-app browser on `http://localhost:3003/demo` - 0 console errors after reload.
- Targeted Playwright UI assertions:
  - sound button toggles Howler master/mute state correctly.
  - Star buy button opens the `easy_star` buy modal with `$2.86` cost.
  - Shield buy button opens the `easy_shield` buy modal with `$2.29` cost.
  - screenshots: `output/playwright/flappy-production-ui/*.png`
- Web-game shield regression:
  - shield is available before crash, is consumed on `shieldCrash`, bird recovers upward, and round continues from the restored pipe.
  - screenshots/states: `output/web-game-production-shield/shot-*.png`, `state-*.json`

### Remaining production notes
- Local Node is `v22.12.0`, while the repo engine asks for `>=22.16.0`; pnpm warns but validation commands still pass.
- Vite still warns about the large Pixi/Svelte client bundle. This is non-blocking for release correctness but should be a later performance task.
- Generated math artifacts are large: books ~726M, compressed books ~109M, publish files ~40M.

## 2026-05-01 (Flappy design handoff integration)
- Read `design/flappy/README.md` and the primary prototype `design/flappy/project/Flappy UI Design.html` plus its hifi component/screen/style imports.
- Confirmed most production sprites already match the design `project/render` assets (background, ground, pipes, fruit/card/table assets); the integration target is Pixi UI composition, not DOM prototype reuse.
- Began Pixi-based visual integration:
  - restyled `GameButton.svelte` toward the chunky rounded Flappy button treatment,
  - rebuilt `GameControls.svelte` as top balance/win chips plus top-right sound/menu controls,
  - rebuilt `BottomBar.svelte` as a centered hifi-style `AUTO | bet stepper | PLAY/STOP | TURBO` action row,
  - rebuilt `DifficultySelector.svelte` as an idle-only pill selector plus ornate Star/Shield buy cards,
  - restyled `MultiplierDisplay.svelte` as a purple/gold top-center hero plaque,
  - restyled `ResultPanel.svelte` for partial/big-win/crash overlays and emits crash result panels from zero-win `setWin`,
  - restyled `BonusOverlay.svelte` with Pixi-drawn ornate pick cards and bonus result board,
  - refreshed `LoadingScreen.svelte` toward the Flappy loading screen style,
  - themed shared settings/rules/paytable modals from the Flappy app and replaced placeholder rules/paytable content with metadata-backed cards.

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- Web-game Playwright client play capture:
  - `output/web-game-flappy-design-pass2/shot-*.png`
  - `output/web-game-flappy-design-pass2/state-*.json`
- Web-game Playwright client crash capture:
  - `output/web-game-flappy-design-crash/shot-*.png`
  - `output/web-game-flappy-design-crash/state-*.json`
- Full viewport matrix passed across desktop/laptop/popout/mobile screens:
  - `output/playwright/flappy-design-final-matrix`
- Modal screenshots checked:
  - `output/playwright/flappy-design-modals2/settings.png`
  - `output/playwright/flappy-design-modals2/paytable.png`
  - `output/playwright/flappy-design-modals3/rules.png`
- `pnpm --filter flappy smoke:demo` - passes.
- Final `pnpm --filter flappy lint` - passes.
- Final `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.

### TODO
- Later performance task remains: reduce the large Pixi/Svelte client bundle warning if needed.

## 2026-05-01 (Prototype DOM overlay integration)
- Checked the online StakeEngine frontend docs:
  - Frontend SDK is PixiJS/Svelte, but the UI package docs explicitly say `components-ui-pixi` and `components-ui-html` are examples and can be ignored in favor of a custom UI from scratch.
  - Task Breakdown docs emphasize splitting complex behavior into small emitter events/components, so the integration keeps the existing bookEvent/gameplay flow and only replaces the visual UI layer.
- Replaced the Pixi-drawn approximation with `FlappyPrototypeOverlay.svelte`, a DOM/Svelte overlay that reuses the hifi prototype structure/classes for:
  - loading screen,
  - top HUD,
  - difficulty and Star/Shield buy cards,
  - bottom action row,
  - multiplier plaque,
  - result overlay,
  - bonus pick/result screens,
  - settings/paytable/rules modals.
- Kept Pixi for the actual game scene and animation layer: `GameField`, `PipeManager`, `Bird`, `FruitManager`, and `CollisionFx` still render inside `<App>`.
- Added `flappyPrototype.css` from the prototype stylesheet with production asset URLs and integration overrides.
- Added `useCustomGameInfoModals` to shared `Modals.svelte` so Flappy can render prototype settings/paytable/rules while keeping shared bet/auto/buy/error modals.
- Made `/demo` controls transparent by default and visible on hover/focus so QA selectors still work without polluting visual screenshots.

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Full viewport matrix passed across 7 sizes and 7 scenarios:
  - `output/playwright/prototype-dom-clean-final`
- Manual modal screenshots checked:
  - `output/playwright/prototype-dom-clean-final/manual-modals/desktop-settings.png`
  - `output/playwright/prototype-dom-clean-final/manual-modals-v2/mobile-s-paytable.png`

### Remaining notes
- Local Node remains `v22.12.0`, while the repo requests `>=22.16.0`; pnpm warns but commands pass.
- Vite still warns about the large client bundle; unrelated to the UI integration.

## 2026-05-01 (Prototype responsive controls follow-up)
- Checkpoint commit created before new responsive changes:
  - `d2da736 Integrate Flappy prototype DOM overlay`
- Updated popout/mobile idle UI:
  - difficulty selector now always renders full labels (`EASY`, `MEDIUM`, `HARD`, `EXPERT`) instead of compact initials,
  - selector is floated above the lower HUD so landscape/popout variants keep it above the grass line,
  - Star/Shield buy cards are larger across desktop, popout, and portrait mobile; the smallest popout still keeps visible costs,
  - bottom action row is one centered cluster tied to `BET`/`FLAP`, with `AUTO`/`TURBO` no longer laid out from the screen edges,
  - `BET` and `FLAP` share the same computed width per viewport,
  - compact `BET` stepper internals were tightened so +/- buttons do not overflow into `FLAP` on 320px mobile.
- Increased `shield-recovery` viewport-matrix timeouts from 14/16s to 30s because portrait and popout recovery can legitimately take longer to reach the third pipe.

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted visual matrix for critical sizes:
  - `output/playwright/prototype-dom-controls-adjust4`
- Landscape/popout matrix passed:
  - `output/playwright/prototype-dom-controls-landscape-final`
- Portrait mobile matrix passed:
  - `output/playwright/prototype-dom-controls-portrait-final`

## 2026-05-03 (Standalone first pipe and start screen polish)
- Standalone/idle now renders exactly one pipe pair, keyed as the real first game pipe.
- Added a shared `firstPipeStartX()` derived position:
  - desktop/landscape keeps the previous first-pipe start,
  - portrait starts the first pipe slightly visible on the right edge,
  - `roundStart` uses the same X value, so idle -> play no longer swaps pipe positions.
- Preserved the current idle bird Y when a round starts so the bobbing bird transitions into flight without a hard snap to center.
- Synced idle `activePipeX` to the first-pipe start so the ground/pipe layer does not jump when the round begins.
- Updated the post-DJI-loader start copy from `TAP TO START` to `TAP TO PLAY`, made it white, and added a soft pulse.
- Tightened the `Multiplier` logo shadow so the shadow sits closer to the word.

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- Web-game Playwright client capture:
  - `output/web-game-flappy-idle-first-pipe-client-2`
- Manual Playwright screenshots checked:
  - `output/playwright/flappy-start-flow-2026-05-03-v2/popout-l-idle-one-pipe.png`
  - `output/playwright/flappy-start-flow-2026-05-03-v2/popout-l-after-demo-play-90ms.png`
  - `output/playwright/flappy-start-flow-2026-05-03-v2/mobile-port-idle-one-pipe.png`
  - `output/playwright/flappy-start-flow-2026-05-03-v2/mobile-port-after-demo-play-90ms.png`
- `pnpm --filter flappy smoke:demo` - passes.

## 2026-05-04 (Synchronized round start)
- Fixed the idle -> play start timing so ground and pipes start moving together:
  - `onNewGameStart` no longer marks the round active before the book `roundStart` event,
  - pipe construction now happens only from `roundStart`, not during the pending play request,
  - preloaded/pending pipe arrays are not rendered until `pipeCount > 0`,
  - the first pipe is not crash-gap-repositioned, preventing a vertical jump on immediate-crash books.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Manual Playwright start-sync screenshots checked:
  - `output/playwright/flappy-start-sync-2026-05-04/popout-l-crash-idle.png`
  - `output/playwright/flappy-start-sync-2026-05-04/popout-l-crash-after-35ms.png`
  - `output/playwright/flappy-start-sync-2026-05-04/mobile-port-crash-idle.png`
  - `output/playwright/flappy-start-sync-2026-05-04/mobile-port-crash-after-35ms.png`

## 2026-05-04 (Play Again starts next round)
- Changed the result overlay primary action:
  - `HOME` still hides the result and returns to standalone,
  - `RETRY` / `PLAY AGAIN` now hides the result, waits until the game actor is idle, and sends a fresh `BET`,
  - replay mode still uses `REPLAY EVENT`.
- Added stable test ids for the result buttons:
  - `result-home`
  - `result-play-again`
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted Playwright run with `/wallet/play` interception:
  - clicked demo crash result `RETRY`,
  - verified exactly 1 play request,
  - verified `round.isActive === true` and `totalPipes === 6`.
- Manual screenshots checked:
  - `output/playwright/flappy-play-again-2026-05-04/result-before-play-again.png`
  - `output/playwright/flappy-play-again-2026-05-04/after-play-again-active.png`

## 2026-05-04 (Portrait standalone pipe visibility)
- Moved the standalone/first-game pipe inward on portrait layouts by deriving `firstPipeStartX()` from the actual visible field edge instead of a fixed `GAME_WIDTH` offset.
- Because `roundStart` uses the same `firstPipeStartX()`, standalone -> play remains synchronized and the first pipe does not jump back to the edge when the round starts.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Manual Playwright portrait screenshots checked:
  - `output/playwright/flappy-portrait-standalone-pipe-2026-05-04/mobile-s-idle.png`
  - `output/playwright/flappy-portrait-standalone-pipe-2026-05-04/mobile-s-after-start-80ms.png`
  - `output/playwright/flappy-portrait-standalone-pipe-2026-05-04/mobile-m-idle.png`
  - `output/playwright/flappy-portrait-standalone-pipe-2026-05-04/mobile-m-after-start-80ms.png`

## 2026-05-04 (Play Again first-pipe crash pacing)
- Fixed immediate first-pipe crash pacing after `RETRY` / `PLAY AGAIN`:
  - portrait first-pipe approach now uses a slower initial scroll multiplier,
  - first-pipe terminal rounds keep the bird airborne until the pipe reaches the collision zone,
  - the round still crashes at the first pipe, but no longer dies on the ground before reaching it.
- Kept the portrait standalone pipe visible while moving it far enough right to give the first approach room.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted Playwright run with `/wallet/play` interception:
  - verified 2 play requests after initial play + `RETRY`,
  - verified `round.isActive === true` and `round.crashed === false` at 400ms and 1100ms after `RETRY`,
  - verified the crash happens at the first pipe by ~1600ms instead of instantly on the ground.
- Manual screenshots checked:
  - `output/playwright/flappy-play-again-first-crash-2026-05-04/00-standalone.png`
  - `output/playwright/flappy-play-again-first-crash-2026-05-04/02-after-retry-400ms.png`
  - `output/playwright/flappy-play-again-first-crash-2026-05-04/03-after-retry-1100ms.png`
  - `output/playwright/flappy-play-again-first-crash-2026-05-04/04-after-retry-1600ms.png`

## 2026-05-04 (Shield recovery pipe gap smoothing)
- Fixed the visible pipe-height jump during shield recovery:
  - shield crash pipe gap now restores to its normal reachable gap with a short eased interpolation,
  - the restore happens while shield recovery lift is playing, so the pipe no longer snaps vertically,
  - the round still continues after shield recovery and the next pipe event remains deterministic.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted Playwright shield-book run with `/wallet/play` and `/wallet/end-round` interception:
  - verified shield recovery starts,
  - verified the round remains active and not crashed after recovery,
  - verified no console errors.
- Manual screenshots checked:
  - `output/playwright/flappy-shield-gap-restore-2026-05-04/02-recovery-start.png`
  - `output/playwright/flappy-shield-gap-restore-2026-05-04/03-recovery-220ms.png`
  - `output/playwright/flappy-shield-gap-restore-2026-05-04/04-recovery-520ms.png`
  - `output/playwright/flappy-shield-gap-restore-2026-05-04/05-recovery-970ms.png`
  - `output/playwright/flappy-shield-gap-restore-2026-05-04/06-recovery-complete.png`

## 2026-05-04 (Bonus buy cards and confirmation UI)
- Restyled the side buy-bonus cards and shared buy-bonus popup in Flappy style:
  - purple/gold card surface instead of the old dark/gray mixed card,
  - larger title, description, price, and cost-breakdown typography,
  - cost breakdown now renders as short chips (`BET`, multiplier, `REAL COST`) for readability on portrait screens,
  - buy and confirm buttons use the same orange/gold Flappy treatment.
- Fixed portrait buy-bonus popup layout so the card and bet stepper stay inside one centered modal panel.
- Added stable selectors for targeted visual checks:
  - `bonus-buy-star`
  - `bonus-buy-shield`
  - `buy-bonus-*`
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted Playwright buy-bonus UI run:
  - checked `320x568`, `390x844`, and `1200x675`,
  - opened side buy-bonus card, buy popup, and confirm popup,
  - verified no console/page/request errors.
- Manual screenshots checked:
  - `output/playwright/flappy-bonus-buy-ui-2026-05-04/mobile-s-buy-popup.png`
  - `output/playwright/flappy-bonus-buy-ui-2026-05-04/mobile-m-buy-popup.png`
  - `output/playwright/flappy-bonus-buy-ui-2026-05-04/desktop-buy-popup.png`
  - `output/playwright/flappy-bonus-buy-ui-2026-05-04/mobile-s-confirm-popup.png`

## 2026-05-04 (Bonus pick manual continue)
- Changed the star bonus pick flow so the game does not continue automatically after a card is selected:
  - selected card reveals the prize,
  - all cards reveal after the short card animation,
  - `Tap to continue` appears only after reveal is ready,
  - the selected card gets a glow pulse while waiting,
  - book-event processing resumes only after the player taps continue.
- Kept replay support deterministic by auto-picking and auto-continuing only in replay mode.
- Added bonus continuation state to `render_game_to_text()` so tests can verify the pause:
  - `round.bonus.playerPick`
  - `round.bonus.continueRequested`
  - `ui.bonus.revealReady`
- Adjusted the pulse CSS so clickable controls do not animate their bounding boxes; Playwright and real clicks remain stable.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes.
- `pnpm --filter flappy build` - passes with the existing Node engine warning and large client bundle warning.
- `pnpm --filter flappy smoke:demo` - passes.
- Targeted Playwright bonus-pick run:
  - clicked demo `BIG WIN`,
  - verified bonus enters `picking`,
  - clicked a card with a normal browser click,
  - verified `reveal` stays active for 1.5s without auto-continuing,
  - verified visible `Tap to continue`,
  - clicked `Tap to continue` and verified bonus hides and the round resumes.
- Manual screenshots checked:
  - `output/playwright/flappy-bonus-manual-continue-2026-05-04/01-picking.png`
  - `output/playwright/flappy-bonus-manual-continue-2026-05-04/02-reveal-ready.png`
  - `output/playwright/flappy-bonus-manual-continue-2026-05-04/03-after-continue.png`

## 2026-05-04 (Star buy pacing + multiplier display)
- Math generator now reserves the first passed pipe for guaranteed `*_star` buy modes; the star/bonus sequence no longer resolves before gameplay starts, and each generated Star buy book has at least one pipe before the star.
- CSV lookup generation now uses LF line endings, avoiding `git diff --check` trailing-whitespace noise from CRLF rows.
- Regenerated production math publish files in `math-examples/flappy_multiplier/library/publish_files` and synced them to `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/math`.
- Pipe labels now show cumulative pipe-only payout after that pipe, and the pipe-passed floating label uses the same cumulative value as the HUD/WIN multiplier.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- Star buy generated-book scan found 0 bad books across `easy_star`, `medium_star`, `hard_star`, and `expert_star`.
- `python run.py --production` - all 12 modes OK at target 96% RTP ±0.5%.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes.
- Web-game Playwright capture checked:
  - `output/web-game-multiplier-labels-2026-05-04/shot-0.png`
  - `output/web-game-multiplier-labels-2026-05-04/shot-1.png`

## 2026-05-04 (One-step bonus purchase confirmation)
- Changed buy-bonus confirmation flow to a single confirmation:
  - clicking the side bonus card opens the buy-bonus card with description and final real cost,
  - the popup button now says `CONFIRM`,
  - confirming immediately selects the buy mode and starts the purchase bet,
  - the intermediate `buyBonusConfirm` modal is no longer opened by Flappy.
- Removed the bet amount plus/minus stepper from the buy-bonus popup; stake is still shown in the cost breakdown, but it is adjusted only from the main bet controls.
- Fixed the portrait buy-bonus scale calculation for single-card purchase popups so the visible card is not shrunk because of unrelated hidden mode rows.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes.
- Browser check on local production preview:
  - opened Star buy card on desktop and portrait mobile,
  - verified the buy popup has one card, description, final real cost, and no plus/minus stake buttons inside,
  - clicked `CONFIRM` and verified the second confirmation popup does not appear.
- Local preview confirmation reaches `Failed to fetch` after closing the buy popup, which is expected without a live Stake/RGS endpoint.

## 2026-05-04 (Star visual before bonus cards)
- Fixed the star collection visual sequence so the star still spawns even if the bird has already entered the crash state.
- `fruitCollected star` now waits for the actual falling-star animation before allowing `bonusStart` to show the bonus card overlay.
- Replaced the fixed star-only post-event delay with a short settle delay; the visual component now owns the animation wait.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes.
- `git diff --check` - passes.
- Web-game client capture:
  - `output/web-game-star-visual-2026-05-04/base/shot-0.png`
- Targeted Playwright star sequence:
  - selected Star in demo fruit injection,
  - started a turbo partial round,
  - verified `bonus.active=false` while the star is falling,
  - verified the bonus card overlay appears only after the star reaches the bird.
- Manual screenshots checked:
  - `output/playwright/flappy-star-fall-2026-05-04/star-falling.png`
  - `output/playwright/flappy-star-fall-2026-05-04/star-near-bird.png`
  - `output/playwright/flappy-star-fall-2026-05-04/bonus-visible.png`

## 2026-05-04 (Star before planned crash)
- Changed terminal Star buy sequencing so the bird does not enter the crash path before the star lands.
- If the next terminal boundary has `fruitCollected star`, the crash target is deferred until after the star visual and bonus card flow complete.
- Paused world scrolling and bird physics while the falling-star animation is running, keeping the current pipe section stable until the bonus overlay appears.
- After the player taps `Tap to continue`, the round resumes from the same section and the planned crash can happen at the end of that section.
- Exposed a demo-only `window.__flappyDemoPlayBook` hook for deterministic local browser validation; production game routes are unaffected.
- Synced the rebuilt frontend into:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `git diff --check` - passes.
- Web-game client capture:
  - `output/web-game-star-before-crash-2026-05-04/final-basic/shot-0.png`
- Targeted deterministic Playwright sequence:
  - verified no crash before the star event,
  - verified star appears before the bonus overlay,
  - verified world pause while the star falls,
  - verified bonus card flow waits for `Tap to continue`,
  - verified crash starts only after the bonus flow completes,
  - verified the result screen appears after the planned crash.
- Manual screenshots checked:
  - `output/playwright/flappy-star-before-crash-2026-05-04/02-star-start.png`
  - `output/playwright/flappy-star-before-crash-2026-05-04/04-bonus-picking.png`
  - `output/playwright/flappy-star-before-crash-2026-05-04/06-after-bonus-crash-approach.png`
  - `output/playwright/flappy-star-before-crash-2026-05-04/07-result-after-crash.png`

## 2026-05-04 (Star buy longer gameplay segment)
- Tuned Star buy math so purchased Star rounds no longer resolve as "star then immediate death".
- Star buy books now guarantee:
  - at least 2 passed pipes before the guaranteed Star,
  - at least 3 passed pipes after the Star before the terminal crash/end,
  - no random Shield fruit inside `*_star` buy books.
- Star buy total passed-pipe pacing:
  - `easy_star`: exactly 5 passed pipes, Star after pipe 2, then 3 pipes after Star,
  - `medium_star`, `hard_star`, `expert_star`: weighted 5/6/7 passed pipes with roughly 75% / 20% / 5% distribution.
- Repriced Star buy modes from the new expected payout:
  - `easy_star`: 5.99x,
  - `medium_star`: 13.72x,
  - `hard_star`: 34.15x,
  - `expert_star`: 83.56x.
- Updated frontend buy-bonus display costs in `apps/flappy/src/game/meta.ts`.
- Regenerated production math publish files and synced them to:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/math`
- Rebuilt frontend and synced it to:
  - `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`

### Validation runs
- 100k expected-cost estimate for Star buy modes:
  - `easy_star`: 5.99x,
  - `medium_star`: 13.72x,
  - `hard_star`: 34.15x,
  - `expert_star`: 83.56x.
- `python run.py --production` - all 12 modes OK at target 96% RTP ±0.5%:
  - `easy` 96.43%, `medium` 96.14%, `hard` 95.65%, `expert` 95.93%,
  - `easy_star` 95.98%, `medium_star` 96.01%, `hard_star` 95.99%, `expert_star` 96.00%,
  - shield modes remain OK.
- Star book structural scan across 400k Star buy books:
  - `bad_before=0`,
  - `bad_after=0`,
  - `shield_events=0`.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright capture checked:
  - `output/web-game-star-buy-pacing-2026-05-04/standalone/shot-0.png`
- Playwright Space/play request still reaches local `Failed to fetch`, expected without live RGS in local preview.

## 2026-05-04 (Product-exact payout books)
- Fixed the payout mismatch between visible pipe/fruit/star multipliers and the final result:
  - `endRound`, `setWin`, and `finalWin` now settle to `visible_payout_from_events(events)`,
  - `run.py` rejects any generated book where visible multiplier events do not reproduce `payoutMultiplier`,
  - `game_executables.py` validates product equality and cap bounds.
- Changed published math generation from exact target payout rows to event-product books with optimized lookup weights:
  - the supplied payout tables now shape volatility targets,
  - published lookup tables select pre-generated product-exact event paths,
  - no visible gold/star/path product is allowed to imply a payout above cap.
- Added future-pipe cap awareness for fruits and star cards, including a fallback to a lower star card when the requested card would cap-truncate.
- Updated pipe rendering so labels use `pipe.cumulative` from the actual book event when available, not a separate pipe-only frontend calculation.
- Updated prototype paytable copy for fruit ranges and RTP.
- Raised `easy_shield` total cost from `1.55x` to `1.56x`; at `1.55x`, the 96.5% feature target is mathematically unreachable because the minimum reproducible shield payout is `1.50x`.
- Regenerated production books, compressed books, lookup tables, publish files, configs, and demo books.

### Validation runs
- `python3 math-examples/flappy_multiplier/run.py --production` - all 12 modes OK:
  - base modes at `97.00%`,
  - star/shield feature modes at `96.50%`.
- Independent generated-book scan across all 1.2M books:
  - 0 product mismatches,
  - 0 cap violations,
  - lookup RTP matches target for every mode.
- `python3 math-examples/flappy_multiplier/game_executables.py validate 1` - passes.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 medium` - 97.00% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 expert_star` - 96.50% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 easy_shield` - 96.50% RTP.
- `python3 -m py_compile ...` for modified math files - passes.
- `pnpm --filter flappy lint` - passes with existing Node engine warning.
- `pnpm --filter flappy build` - passes with existing Node engine and large bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes when run after build; an earlier parallel run failed because preview started before build output existed.
- Web-game Playwright client checked:
  - `output/web-game-product-exact-smoke/shot-0.png`
  - `output/web-game-product-exact-smoke/shot-1.png`
- `git diff --check` - passes.

## 2026-05-04 (Next-pipe payout label)
- Updated `PipeManager.svelte` so the nearest unpassed pipe label is calculated from the current live multiplier and that pipe's base factor.
- This makes the next visible pipe label mean "payout after passing this pipe"; labels on already-passed pipes still show their historical cumulative payout and fade out.
- Synced the rebuilt frontend to `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`.
- Created `frontend-flappy-multiplier-next-pipe-payout-label-2026-05-04.zip`; math books were unchanged from the product-exact release.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright client checked:
  - `output/web-game-next-pipe-payout-label/shot-0.png`
  - `output/web-game-next-pipe-payout-label/shot-1.png`
- `git diff --check` - passes.
- SHA256:
  - frontend zip: `c2da60124a583a33a20ed1b08a459c9330da0cd338698a82c97c27beada4862e`
  - math zip: `3a778a89d5b0ee56024fe0fdee699809bb3040a6700d458fef618a04c1ee9c05`

## 2026-05-04 (Pipe checkpoint labels + currency result)
- Corrected the previous label interpretation: pipe labels now show pipe-only cumulative checkpoints, not live payout after fruits.
- Removed `displayMult` from pipe state/layout so fruit effects cannot be baked into pipe labels.
- Result panel now shows the final win as currency; the multiplier remains in the subtitle for auditability.
- Top win chips now convert book event amounts through the wagered bet instead of rendering raw book amount as currency.
- `render_game_to_text` now exposes both `winAmount` in currency and `winMultiplier`.
- Synced the rebuilt frontend to `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`.
- Created `frontend-flappy-multiplier-pipe-checkpoint-currency-result-2026-05-04.zip`; math books were unchanged.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright client checked:
  - `output/web-game-pipe-only-currency-result/shot-0.png`
  - `output/web-game-pipe-only-currency-result/shot-2.png`
- `git diff --check` - passes.
- SHA256:
  - frontend zip: `7501ee84bcf46772f2393173d7a049451bd4a5548dd7a0faaa3a2eb9ad33f9fa`
  - math zip: `3a778a89d5b0ee56024fe0fdee699809bb3040a6700d458fef618a04c1ee9c05`

## 2026-05-05 (Standalone start-flow regression fix)
- Found why the game appeared stuck on the `Flappy Multiplier / TAP TO PLAY` screen: root `/` without StakeEngine launch params still rendered the production `Authenticate` branch, which tried to fetch RGS with empty `rgs_url`, opened an error modal, and let the external DIJI loader/modal intercept clicks above `.loading-hit`.
- Restored the intended boundary:
  - production/replay launches with `sessionID`, `rgs_url`, or `replay=true` still use `Authenticate` and StakeEngine API calls,
  - local no-session standalone skips `Authenticate`, skips the external route DIJI loader, starts from the click-to-play screen, and uses local demo books for the `FLAP` button.
- Cross-checked the boundary against StakeEngine docs/code: their web SDK expects query-string values for RGS, and the request layer posts to `/wallet/authenticate`, `/wallet/play`, and `/wallet/end-round` using `sessionID`/`rgs_url`.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright start-flow checks:
  - `output/start-flow-fixed/shot-4.png` shows the game scene after `.loading-hit`; `modal=null`.
  - `output/start-flow-flap-fixed/shot-0.png` shows a standalone round started by `FLAP`; no `errors-*.json` files were produced.
- Terminal crash QA after the start-flow fix:
  - `output/playwright/terminal-crash-qa-after-start-fix/report.json`
  - 24/24 valid terminal contacts: 9 bottom pipe, 15 top pipe.
- `git diff --check -- apps/flappy/src/routes/+layout.svelte apps/flappy/src/components/FlappyPrototypeOverlay.svelte` - passes.

## 2026-05-05 (Round-start bird height reset)
- Fixed a replay/play-again launch issue where a new round could inherit the previous death Y after `onNewGameStart` cleared `stateGame.crashed`.
- `roundStart` now starts idle/result-launched rounds from `BIRD_BASE_Y`, while active resumes still keep their current bird Y.
- Production new-game start now resets the bird launch state immediately and broadcasts `birdReset`, so the bird is not left low/dead while waiting for StakeEngine book events.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning after rerunning post-build; an earlier parallel run failed because preview started before build output existed.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-crash-qa-roundstart-reset pnpm --filter flappy qa:terminal-crash` - passes, 24/24 valid pipe contacts: 9 bottom, 15 top.
- Web-game Playwright client checked:
  - `output/web-game-roundstart-reset/shot-0.png`
  - `output/web-game-roundstart-reset/shot-1.png`
  - `output/web-game-roundstart-reset/shot-2.png`
- `git diff --check` - passes.

## 2026-05-05 (Autopilot gap-death investigation)
- Investigated why terminal-pipe deaths can still look like the bird dies in the visual gap.
- Root cause found in `Bird.svelte`:
  - `initCrashTarget` initially chooses a body-side target outside the gap.
  - On the first autopilot tick, `chooseCrashMode -> setCrashPlan -> setCrashDirection` rewrites that target to a collision-radius edge target.
  - For top-edge, the rewritten target is roughly `gapTop + 22px`; for bottom-edge, roughly `gapBottom - 7..22px`, so the bird center can remain inside the visual gap.
  - `checkCrashCollision` still validates this because the collision circle overlaps the pipe edge by `BIRD_RADIUS`, but visually the large sprite can look like it is in the open hole.
- The existing terminal QA validates geometric contact, but not "center/sprite visibly outside the gap at death". One existing QA report already showed a bottom contact where the bird center was still 5.9px inside the gap.
- Implemented fix:
  - Terminal pipe targets now use body-side visual contact (`gapTop - margin` / `gapBottom + margin`) instead of collision-radius center points.
  - Pipe crash collision now only validates when the bird center is outside the visual gap on the body side of the pipe.
  - Crash snap positions now land outside the visual gap (`gapTop - pad` / `gapBottom + pad`).
  - Late pipe passes with the bird center still inside the visual gap now switch to ground crash instead of waiting for a pipe death timeout.
  - Terminal QA now rejects pipe contacts whose recorded bird center remains inside the visual gap.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-crash-qa-visual-contact-guard pnpm --filter flappy qa:terminal-crash` - passes, 24/24 pipe contacts valid under the stricter visual center-outside-gap rule; minimum pipe center margin was ~38px.
- Web-game Playwright client checked `output/web-game-visual-contact-guard/shot-0.png`, `shot-1.png`, and `shot-2.png`.
- `git diff --check` - passes.

## 2026-05-05 (Autopilot behavior restored from d2da736)
- Created safety commit `3caa08c` for the current terminal-crash visual-contact and replay reset state before changing autopilot again.
- Restored the terminal bird behavior from the `d2da736` snapshot:
  - Terminal pipe mode again uses the older body/ground decision model instead of the newer explicit `topEdge`/`bottomEdge` commit controller.
  - Pipe terminal flight again fades autopilot assistance over the approach and springs toward the visible gap, so the bird appears to keep trying rather than being pulled directly to an edge.
  - Terminal pipe flaps are full-strength again; ground-mode flaps use the older weak `0.4x` impulse.
- Kept newer production contracts:
  - `crashContact` and `crashValidContact` are still recorded for StakeEngine end-round flow.
  - Pipe crash remains invalid while the bird center is visually inside the gap.
  - Late gap passes still convert to ground crash instead of forced air death.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-crash-qa-d2-autopilot-final pnpm --filter flappy qa:terminal-crash` - passes, 24/24 valid contacts: 6 ground, 18 top pipe; minimum pipe center margin was ~249px.
- Web-game Playwright client checked `output/web-game-d2-autopilot-final/shot-0.png`, `shot-1.png`, and `shot-2.png`.

## 2026-05-05 (Retry pipe multiplier flicker fix)
- Committed the restored d2 autopilot state as `732dd3c` before starting the next bug fix.
- Fixed a retry/play-again flicker where a multiplier label from the previous passed pipe could briefly reappear:
  - `onNewGameStart` now clears the old pipe stream before the next book events arrive,
  - `PipeManager` only renders active round pipes while `stateGame.isRoundActive` is true,
  - pipe multiplier labels are gated off once the bird is crashed or the round is inactive.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright client checked `output/web-game-multiplier-retry-fix/shot-0.png`, `shot-1.png`, and `shot-2.png`.
- Direct retry capture saved to `output/playwright-multiplier-retry-fix`; after Play Again, `activePipeX` reset from the old `-4593` stream to the new round start at `1280`.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-crash-qa-multiplier-retry-fix pnpm --filter flappy qa:terminal-crash` - passes, 24/24 valid contacts: 6 ground, 18 pipe.

## 2026-05-05 (Empty pipe stream investigation)
- Investigated a report where the game could reach a clear field with no pipes while the round still behaved incorrectly.
- Math books in `math-examples/flappy_multiplier/library/books/*.jsonl` do not contain pipe-event counts greater than `roundStart.pipeCount`; the issue is more likely frontend robustness around terminal/lookahead pipes.
- Implemented a frontend guard:
  - `buildFieldPipes` now infers the minimum visual pipe stream from pipe events plus terminal boundaries (`endRound`, `shieldUsed`, `shieldCrash`), so full-pipe wins get a visual terminal pipe instead of ending the stream.
  - Runtime terminal/crash pipe creation now goes through one `ensurePipeAtIndex` helper instead of ad hoc array indexing.
  - `roundStart` normalizes `pipeCount` from book metadata, multiplier list, and pipe events before writing it to `stateGame`.
  - `PipeManager` renders from `stateGame.pipes.length` during active rounds, not from `pipeCount > 0`, so valid visual pipes are not hidden if book metadata is partial.
- Reproduced a custom full-pipe round (`pipeCount=3`, three pipe events, then `endRound`) before the fix path; screenshots saved under `output/empty-pipe-custom-full-win`.

## 2026-05-05 (Terminal autopilot pass-through fix)
- Reproduced the player-control bug with a custom controller in `output/autopilot-terminal-pass-repro-controller`: the terminal pipe could move behind the bird while the bird stayed inside the visual gap, then the round fell back to a late ground crash.
- Root cause: terminal `crashTargetY` was set outside the gap, but `tickPipeCrashMode` kept steering toward `getTargetY()` (gap center) while Space still applied a near-full flap impulse.
- Fixed `Bird.svelte` terminal pipe mode:
  - late terminal approach now blends from gap center toward the chosen pipe body/edge,
  - a small hidden correction pulls the bird out of the visual gap before pipe overlap,
  - Space remains a visible flap but its actual impulse is scaled by crash direction and approach progress.
- Strengthened `qa:terminal-crash` with a monitor that fails if the terminal crash pipe passes behind the bird before a valid contact.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Custom fixed repro saved to `output/autopilot-terminal-pass-fixed-controller`: `passedTerminalBeforeContact=false`, valid `pipe/bottom` contact.
- Web-game Playwright client checked `output/web-game-terminal-autopilot-fix/shot-2.png`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-autopilot-fix pnpm --filter flappy qa:terminal-crash` - passes, 24/24 terminal scenarios with 24 pipe contacts and no terminal-pass-before-contact failures.

## 2026-05-05 (Terminal autopilot retune and lookahead pipes)
- Created checkpoint commit `c54765f` before changing the current working version.
- Retuned terminal autopilot so it no longer pulls linearly to the lower gap edge:
  - terminal crash plan now scores top edge, bottom edge, and ground from current bird Y, vertical velocity, and recent Space pressure,
  - high pressure/upward intent can route to the top pipe/ceiling side; weak or falling input can route to bottom pipe or ground,
  - terminal Space still animates as a flap, but bottom/ground physics can no longer be held in place by rapid spam.
- Fixed another empty-field path:
  - terminal boundary pipe layout now keeps two visual lookahead pipes after the terminal pipe,
  - runtime `ensurePipeAtIndex` also creates two trailing pipes,
  - lookahead pipes are visual only and do not show fake multiplier labels beyond `pipeCount`.
- Added `terminalWorldPaused` for late ground fallback:
  - if the bird is still visually inside the terminal gap in the commit window, pipes stop scrolling while bird physics continues,
  - this prevents the fatal pipe from moving behind the bird and avoids several-pipe pass-through before ground/pipe contact.
- Hardened `terminal-crash-qa.mjs` so its pass-through monitor does not race against page shutdown and mask real assertions.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-autopilot-retune-final pnpm --filter flappy qa:terminal-crash` - passes, 24/24 terminal scenarios: 6 bottom pipe, 15 top pipe, 3 ground contacts.
- `FLAPPY_URL=http://127.0.0.1:4175/demo VIEWPORT_FILTER=desktop-1200x675,mobile-s-320x568 OUTPUT_SUBDIR=terminal-autopilot-retune-postreset pnpm --filter flappy qa:terminal-crash` - passes after reset-flag and QA monitor hardening.
- Custom hostile controller stress passed for desktop/mobile `terminal-0 gap-chase`, `terminal-1 hard-spam`, and `terminal-3 burst`; no terminal pipe passed before valid contact.
- Web-game Playwright client checked `output/web-game-autopilot-retune/shot-4.png`.

## 2026-05-06 (Space hold turbo control)
- Changed Space handling so a single press still sends one visible `birdFlap`, but keyboard auto-repeat no longer generates repeated flaps.
- Holding Space for 180ms during an active round now enables temporary turbo via `stateBetDerived.updateIsTurbo(..., { persistent: false })`; releasing Space, losing focus, ending the round, or disabling turbo turns it back off.
- Added `stateGame.spaceHoldTurboActive` and `render_game_to_text.spaceHoldTurbo` for QA visibility.
- Guarded the legacy `GameControls.svelte` Space handler against key repeat and `disabledSpacebar`.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Direct Playwright check saved to `output/playwright/space-hold-turbo`: tap kept `turbo=false/spaceHoldTurbo=false`, hold enabled both while held, release disabled both.
- Web-game Playwright client checked `output/web-game-space-hold-turbo-client/shot-0.png` and `shot-1.png`; no errors file was produced.
- `FLAPPY_URL=http://127.0.0.1:4175/demo VIEWPORT_FILTER=desktop-1200x675 OUTPUT_SUBDIR=space-hold-turbo-terminal pnpm --filter flappy qa:terminal-crash` - passes 8/8 desktop terminal scenarios with valid pipe/ground contacts.

## 2026-05-06 (No-input gap-death visual fix)
- Reproduced the no-input visual gap-death issue in `output/playwright/no-input-gap-contact-investigation`: one random demo round recorded a bottom pipe contact only ~24.5px outside the gap while the bird radius is 42px.
- Tightened pipe crash geometry:
  - `CRASH_EDGE_CONTACT_PAD` now requires the bird center to be outside the gap by `BIRD_RADIUS + 12`,
  - `CRASH_TARGET_BODY_MARGIN` now aims deeper into the pipe body (`BIRD_RADIUS + 24`) so the terminal autopilot has a safer visual target.
- Strengthened `terminal-crash-qa.mjs` so pipe contacts must be at least bird-radius outside the visual gap, instead of only 1.5px.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- No-input stress after fix saved to `output/playwright/no-input-gap-contact-final`: 14 pipe contacts, minimum margin was ~12.8px beyond bird radius.
- Web-game Playwright client checked `output/web-game-no-input-gap-final/shot-0.png` and `shot-1.png`; no errors file was produced.
- `FLAPPY_URL=http://127.0.0.1:4175/demo OUTPUT_SUBDIR=terminal-crash-radius-contact-final pnpm --filter flappy qa:terminal-crash` - passes 24/24; contacts: 13 bottom pipe, 8 top pipe, 3 ground; minimum pipe margin was ~16.1px beyond bird radius.

## 2026-05-06 (Bonus card art swap)
- Replaced Flappy bonus card back/front sprite assets with `img/card/back_trim.png` and `img/card/front_trim.png`.
- Active DOM bonus cards now render those images directly, remove the old `PRIZE`, `F/FLAPPY`, and cash amount elements, and show only the multiplier number on the front face.
- Added multiplier font sizing from card width and text length so the number stays inside the framed inner card field; the inactive Pixi `BonusOverlay` was updated to the same art/text behavior.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client checked `output/web-game-card-assets/shot-0.png` and `shot-1.png`; no errors file was produced.
- Targeted Playwright screenshots saved to `output/playwright/flappy-card-assets-targeted`; desktop and mobile reveal checks confirmed `hasPrizeText=false` and every multiplier fit inside the measured inner card field.
- Note: `qa:viewport-matrix` still times out in its `bonus-result` scenario because the script expects immediate result after card click, while the current UI pauses on reveal and requires the continue button first.

## 2026-05-06 (Console cleanup and stronger terminal steering)
- Removed Lingui "Uncompiled message detected" console spam by changing `stateI18nDerived.translate()` to read the raw message map directly while still loading/activating Lingui for locale-sensitive utilities.
- Hardened Flappy asset URLs:
  - runtime asset base now prefers the loaded SvelteKit bundle path before falling back to `document.baseURI`,
  - this keeps `assets/sprites/...` and `assets/audio/...` relative to the actual uploaded frontend folder.
- Silenced Pixi startup console noise in `pixi-svelte` by disabling `hello` and preferring WebGL over WebGPU for this 2D game.
- Retuned terminal bird steering more aggressively:
  - pipe contact now requires `BIRD_RADIUS + 24` outside the gap,
  - pipe body targets aim `BIRD_RADIUS + 56` into the pipe body,
  - terminal steering starts earlier and adds a commit-phase forced target toward the chosen top/bottom pipe side,
  - bottom-route Space input is damped much harder so held/spammed flaps cannot visually keep the bird inside the gap.
- Strengthened `terminal-crash-qa.mjs` to require pipe contacts at least `bird.radius + 18px` outside the visual gap.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-console-terminal-fix/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-console-terminal-fix/frontend-flappy-multiplier-console-terminal-fix-2026-05-06.zip`
  - SHA-256: `21b4601076c5dc8d2dcab0cb6c9904d81668ad284121666f62764578e8e570c3`
- Note: `/api/teams/diji/approvals/flappymultiplier` is not called by the game code; local search only found it in historical logs/output, so that 404 appears to be from the Stake Engine shell/approval layer.

### Validation runs
- `pnpm --filter pixi-svelte build` - passes with the existing Node engine warning.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Local Playwright console check on `http://localhost:3003/demo`: `uncompiledCount=0`, no bad responses, no request failures, no warning/error messages.
- Static production artifact check on `http://localhost:4174/`: `uncompiledCount=0`, no bad responses, no request failures, no warning/error messages.
- Web-game Playwright client checked `output/web-game-terminal-steer-console-clean/shot-0.png` and `shot-1.png`; no errors file was produced.
- `FLAPPY_URL=http://localhost:3003/demo OUTPUT_SUBDIR=terminal-steer-radical pnpm --filter flappy qa:terminal-crash` - passes 24/24; contacts: 15 bottom pipe, 6 top pipe, 3 ground; minimum pipe contact distance outside the gap was ~69.2px.
- `unzip -tq frontend-flappy-multiplier-console-terminal-fix-2026-05-06.zip` - passes.

## 2026-05-06 (Autoplay stop on main action)
- Changed the active Flappy DOM main action so `FLAP` becomes an enabled red `STOP` button while `stateBet.autoSpinsCounter` is active.
- Clicking `STOP` now clears both autoplay counters immediately, broadcasts the shared `stopButtonClick` event, stops Space-hold turbo, and returns the main action to `FLAP`.
- Added `window.__flappyUi.mainAction` and `data-action` telemetry so QA can assert the visible primary action state.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-autoplay-stop/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-autoplay-stop/frontend-flappy-multiplier-autoplay-stop-2026-05-06.zip`
  - SHA-256: `a9068773947145f4dbb3f37d1a149c679d4928e09ed0372430c6e4da3e9f39e5`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Targeted Playwright check saved to `output/playwright/autoplay-stop-button`; confirmed `STOP` is visible/enabled during autoplay and clicking it clears the autoplay counter back to 0.
- Web-game Playwright client checked `output/web-game-autoplay-stop-button/shot-0.png` and `shot-1.png`; no errors file was produced.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-autoplay-stop-2026-05-06.zip` - passes.

## 2026-05-06 (Autoplay total summary board)
- Added an autoplay session summary board that appears after autoplay fully ends, including after `STOP` once the active round has actually resolved.
- The board shows net result by balance delta:
  - `TOTAL WIN` with a positive amount when the autoplay session finished ahead,
  - `TOTAL LOSS` with a negative amount when the session finished down,
  - `BREAK EVEN` when net is zero.
- The summary also shows rounds completed, bet amount, start balance, and end balance, with `DONE` and `AUTO AGAIN` actions.
- Added `window.__flappyUi.autoSummary` telemetry for QA assertions.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-autoplay-summary/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-autoplay-summary/frontend-flappy-multiplier-autoplay-summary-2026-05-06.zip`
  - SHA-256: `b6ef5396796ed3aed6b4d73570cf5c0cbd8fa9092d05e6c0ed5bdedca312f663`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Targeted Playwright win check saved to `output/playwright/autoplay-total-summary`; mocked 10 autoplay rounds and confirmed `TOTAL WIN`, `+$0.50`, `10 ROUNDS COMPLETE`, start/end balances, no console warnings/errors.
- Targeted Playwright loss check saved to `output/playwright/autoplay-total-summary-loss`; clicked `STOP` during a losing autoplay round and confirmed the summary appears only after the round resolves with `TOTAL LOSS`, `-$1.00`, `1 ROUND COMPLETE`, no console warnings/errors.
- Web-game Playwright client checked `output/web-game-autoplay-summary-smoke/shot-0.png` and `shot-1.png`; no errors file was produced.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-autoplay-summary-2026-05-06.zip` - passes.

## 2026-05-06 (Friendly RGS error handling)
- Checked the target Crystal Mine implementation at `/Users/aleksandrbaranov/Documents/Work/MY_CODE_PROJECTS/STAKE/CRYSTAL MINE` before changing Flappy:
  - Crystal only checks whether the next spin is affordable before starting/continuing autoplay; it does not block a selected autoplay series by total cost upfront.
  - Crystal stops autoplay on the next insufficient-funds check with the shared `autoSpinMessage` modal.
- Kept the same behavior in Flappy: 25 x RUB 100 can start with RUB 1,000 balance, then stops cleanly when the next spin can no longer be funded.
- Replaced raw RGS error payload rendering with friendly player-facing messages for insufficient funds, invalid bet amount, bet limits, disabled game, network, session, and empty-round failures.
- Added RGS config bet constraints (`minBet`, `maxBet`, `stepBet`, `defaultBetLevel`, filtered `betLevels`) during authentication so the client default bet matches the operator config and avoids preventable `ERR_VAL invalid amount` starts.
- Added shared bet validation helpers for min/max/step/balance and guarded active bet mode access.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-error-handling/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-error-handling/frontend-flappy-multiplier-error-handling-2026-05-06.zip`
  - SHA-256: `6f777beaedc3bd5927f17015b8ea4ca1bbad96151c6b549beda53a0240808465`

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Targeted Playwright error-handling check saved to `output/playwright/error-handling`; confirmed `ERR_VAL` and `ERR_IPB` do not leak raw codes/messages into the player modal, authenticated default bet is RUB 100, and autoplay starts one spin before stopping on insufficient funds.
- Web-game Playwright client checked `output/web-game-error-handling-smoke/shot-0.png`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-error-handling-2026-05-06.zip` - passes.

## 2026-05-06 (Currency-specific bet defaults)
- Rechecked Crystal Mine's currency/bet setup:
  - RGS `minBet`, `maxBet`, `stepBet`, `defaultBetLevel`, and `betLevels` are scaled per authenticated currency.
  - The initial bet is always rebuilt from `defaultBetLevel`, or the first valid bet level, or `minBet`.
  - The bet menu uses all valid RGS bet levels instead of a fixed "most used" index slice.
- Matched Flappy to that behavior by keeping the per-currency RGS `betLevels` list intact for the bet menu and preserving the min/default fallback path for currencies such as RUB where the minimum is RUB 100.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-currency-bet-defaults/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-currency-bet-defaults/frontend-flappy-multiplier-currency-bet-defaults-2026-05-06.zip`
  - SHA-256: `f6039ada6064b90d8b6ec690eafe078f7e305d8fe1d37e59f44423c4d2654140`

### Validation runs
- Targeted Playwright currency check saved to `output/playwright/currency-default-bet`; confirmed USD default remains `$1.00`, RUB with invalid `defaultBetLevel=1` clamps to `RUB 100.00`, and RUB without `defaultBetLevel` uses the first valid RGS level.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client checked `output/web-game-currency-default-smoke/shot-0.png`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-currency-bet-defaults-2026-05-06.zip` - passes.

## 2026-05-06 (Bonus card multiplier x prefix)
- Bonus pick card fronts now show the multiplier with an `x` prefix, matching the rest of the game multiplier UI.
- Updated the inactive Pixi `BonusOverlay` card text helper as well, including the bitmap width estimate for `x`.
- Tightened DOM card text sizing so very long multiplier labels shrink further and stay inside the framed inner card field.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-bonus-card-x/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-bonus-card-x/frontend-flappy-multiplier-bonus-card-x-2026-05-06.zip`
  - SHA-256: `bb390ca5d6ce327cde9cc764d0364fc22029982cf7633a9adff48d79e3d49c01`

### Validation runs
- Targeted Playwright card-fit check saved to `output/playwright/bonus-card-x-fit`; desktop and mobile confirmed `x` prefix and full fit for `x1`, `x50000`, and `x12345678901.23`.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client checked `output/web-game-bonus-card-x-smoke/shot-0.png`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-bonus-card-x-2026-05-06.zip` - passes.

## 2026-05-06 (Compact currency labels)
- Small HUD currency labels now use compact K/M formatting, so values like UAH 20,000 render as `20K ₴` instead of a full `20 000,00` amount.
- Bonus buy cost badges use the same compact currency formatting, e.g. `70K ₴` and `31.2K ₴`.
- The bottom BET stepper has its own adaptive width and participates in the HUD width calculation, so the widened stake pill scales correctly on narrow screens.
- Created frontend upload artifact:
  - `output/stake-engine/flappy-multiplier-2026-05-06-compact-currency-labels/frontend`
  - `output/stake-engine/flappy-multiplier-2026-05-06-compact-currency-labels/frontend-flappy-multiplier-compact-currency-labels-2026-05-06.zip`
  - SHA-256: `d351037ab9ea283b4ad67f4c5222e604d7f34d03166335a3485243e9c22d01dc`

### Validation runs
- Targeted Playwright UAH check saved to `output/playwright/compact-currency-labels/uah-20k-hud-visible.png`; confirmed `20K ₴`, `70K ₴`, and `31.2K ₴` fit without text overflow.
- Targeted mobile viewport UAH check at 390x844 also confirmed the compact BET and bonus labels fit.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client checked `output/web-game-compact-currency-smoke/shot-0.png` and `shot-1.png`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `unzip -tq frontend-flappy-multiplier-compact-currency-labels-2026-05-06.zip` - passes.

## 2026-05-07 (Balanced Shield guarantees)
- Implemented the Balanced Shield mechanics plan:
  - `easy_shield` now uses shield-only `pipeCount=7` and guarantees 3 pipes before `shieldUsed` plus 3 pipes after recovery.
  - `medium_shield` guarantees 3+3, `hard_shield` guarantees 4+3, and `expert_shield` guarantees 5+3.
  - Negative fruit is blocked across the full guaranteed post-shield pipe window.
- Added shield debug counters to `render_game_to_text()` (`usePipeIndex`, `usedPipeIndex`, `prePipes`, `postPipes`) for QA assertions.
- Updated demo shield round to the new Hard 4+3 guarantee.
- Updated shield feature prices after regeneration:
  - Easy Shield `2.66x`, Medium Shield `2.22x`, Hard Shield `3.25x`, Expert Shield `6.00x`.
- Expanded `qa:terminal-crash` and `qa:viewport-matrix` to assert shield pre/post pipe guarantees.
- Regenerated production math books, lookup tables, configs, publish files, and compressed `.zst` books via a temporary Python venv with `zstandard`.

### Validation runs
- `/tmp/flappy-zstd-venv/bin/python math-examples/flappy_multiplier/run.py --production` - passes; all base modes at 97.00% RTP and all feature modes at 96.50% RTP.
- Generated shield book invariant check - passes for all 400k shield books; each book has one `shieldUsed`, required pre/post pipe counts, and no poison/rotten in the guaranteed post-shield window.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 easy_shield` - passes at 96.50% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 medium_shield` - passes at 96.50% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 hard_shield` - passes at 96.50% RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 expert_shield` - passes at 96.50% RTP.
- `python3 math-examples/flappy_multiplier/game_executables.py validate 1` - passes.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- `FLAPPY_URL=http://localhost:3004/demo OUTPUT_SUBDIR=shield-balanced-terminal-crash-dev pnpm --filter flappy qa:terminal-crash` - passes 36 scenarios across desktop/popout/mobile, including shield.
- `FLAPPY_URL=http://localhost:3004/demo OUTPUT_SUBDIR=shield-balanced-viewport-matrix pnpm --filter flappy qa:viewport-matrix` - passes 49 captures with shield pre/post assertions.
- Note: an initial `qa:terminal-crash` attempt against `vite preview` failed because preview served a stale `.svelte-kit/output/server` module path; QA was rerun successfully against the dev server.

## 2026-05-07 (Pipe multiplier labels)
- Changed visible pipe multiplier labels from cumulative round multiplier to the individual pipe `baseMult`, so each pipe shows the multiplier it contributes.
- Changed the pipe-pass floating label to use `baseMult` as well; HUD cumulative multiplier logic remains unchanged.
- Validation:
  - `pnpm --filter flappy lint` - passes with the existing Node engine warning.
  - `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
  - Web-game Playwright client run saved to `output/web-game-pipe-label-base-mult-smoke`; reviewed `shot-0.png` and confirmed pipe labels show per-pipe values while the HUD multiplier remains cumulative.

## 2026-05-07 (Result multiplier breakdown)
- Added a per-round multiplier breakdown journal to `stateGame`:
  - passed pipes record their individual `baseMult` and cumulative value,
  - applied fruit events record fruit type, multiplier value, and collected/missed kind,
  - card bonus end records its applied multiplier.
- The final DOM result card now shows a compact breakdown below the summary:
  - pipes count and combined pipe multiplier,
  - each applied fruit type with its combined multiplier, including negative fruits such as Poison,
  - bonus multiplier when present,
  - final displayed multiplier as the total/result line.
- Exposed the breakdown in `render_game_to_text()` for QA/debug checks.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client run saved to `output/web-game-result-breakdown-smoke`; reviewed result screenshot with `PIPES 3`, `APPLE`, and final multiplier rows.
- Direct Playwright negative-fruit check saved to `output/playwright/result-breakdown-negative/negative-fruit-result.png`; confirmed `POISON x0.5` appears in the result breakdown.
- Direct Playwright compact viewport check saved to `output/playwright/result-breakdown-compact/popout-s-negative-fruit-result.png`; 400x225 result card fits within the viewport.

## 2026-05-07 (Rules/info modal expansion follow-up)
- Expanded Flappy's in-game Rules/Values modal after comparing Crystal Mine's multi-page `GameInfoModal.svelte` implementation.
- New modal pages: Overview, Modes, Values, Features, RTP, Controls.
- Existing game sprites illustrate bird/pipe route, fruits, Star, Shield, and feature/card mechanics.
- Mode page now describes Easy/Medium/Hard/Expert with pipe count, pipe multiplier range, fruit slots, speed, volatility, and max win.
- Feature page lists all Star/Shield feature mode multipliers by difficulty.
- Added English and Russian i18n for the new info content; social English modal check found no restricted terms.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game Playwright client run saved to `output/web-game-info-modal-smoke-pass2`; screenshot reviewed.
- Direct Playwright modal screenshots saved to `output/playwright/flappy-info-modal-2026-05-07-pass2`; desktop RU pages, mobile RU controls, and social EN features were reviewed with no console errors.

## 2026-05-07 (Starfruit + max-win compliance math)
- Reworked Flappy math generation around weighted lookup books:
  - base modes now include organic Star candidates and final lookup weights target Easy 0.20%, Medium 0.40%, Hard 0.70%, Expert 1.00%;
  - paid Star books now preserve the configured deck distributions exactly;
  - lookup total weight is 20,000,000 so every max payout is achievable at least at `1 in 20M`;
  - integer repair now picks closest payout deltas instead of jumping only to the largest tail outcome.
- Recalculated feature costs from production EV:
  - Star: Easy `6.52x`, Medium `19.27x`, Hard `52.18x`, Expert `117.25x`;
  - Shield: Easy `2.66x`, Medium `2.23x`, Hard `3.25x`, Expert `6.00x`.
- Updated frontend metadata, rules copy, info modal feature cost rows, and demo books.
- Published artifacts:
  - math folder: `output/flappy-starfruit-compliance-2026-05-07/math`
  - frontend folder: `output/flappy-starfruit-compliance-2026-05-07/frontend`
  - math zip: `output/flappy-starfruit-compliance-2026-05-07-math.zip`
  - frontend zip: `output/flappy-starfruit-compliance-2026-05-07-frontend.zip`

### Validation runs
- `python3 math-examples/flappy_multiplier/run.py --production` - passes; all 12 lookup tables regenerated.
- Independent publish-file audit - passes; event payout equals lookup payout, caps are respected, max odds are `<= 1 in 20M`, organic Star and paid Star deck distributions match targets, and shield pre/post constraints hold.
- `python3 math-examples/flappy_multiplier/game_executables.py validate 1` - passes.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 medium_shield` - passes at `96.52%` RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 easy` - passes at `96.98%` RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 hard` - passes at `97.00%` RTP.
- `python3 math-examples/flappy_multiplier/test_rtp.py 1000 expert_star` - passes at `96.50%` RTP.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Playwright viewport screenshot saved to `flappy-demo-costs-2026-05-07.png`; reviewed and confirmed visible feature prices show `6.52` and `2.66` on the Easy controls.

## 2026-05-07 (Shield recovery pipe labels)
- Fixed shield recovery desync where `shieldUsed` could advance subsequent pipe events while the bird was still in the recovery animation, especially under turbo.
- Kept pipe multiplier labels visible during shield absorb/recovery while still hiding them for real terminal crashes.
- Anchored pipe-pass floating labels to the actual pipe gap and skipped them if the event is not physically near the bird, preventing detached labels from appearing low on the field and flying upward after recovery.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game Playwright client run saved to `output/web-game-shield-recovery-fix-pass2`; no console errors.
- Direct turbo shield Playwright run saved to `output/playwright/shield-turbo-recovery-fix`; reviewed shots around crash/recovery/resume and confirmed pipe multipliers remain in pipe gaps.

## 2026-05-07 (Shield pipe-contact regression)
- Investigated the reported "air death" during Shield and found the first Shield crash could miss the pipe-contact path, letting the fallback ground crash run after the pipe had already scrolled away.
- Made Shield crash planning explicit (`topEdge`/`bottomEdge`) when a shield boundary is the next event, and made Bird respect an externally requested crash plan before picking a random/local one.
- Replaced index-based event slicing with an object-first `eventsAfter` helper so scheduling uses the actual current book event; the fallback now ignores missing indexes instead of matching `undefined`.
- Added an on-mount autopilot bootstrap for cases where Bird mounts after `roundStart`, so active demo/book rounds cannot sit at stale Y while pipe events advance.
- Kept the Shield recovery wait tied to the explicit recovery/world-pause flags, so later pipe events do not advance while the bird is still recovering.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.
- Web-game client run saved to `output/web-game-shield-recovery-fix-pass-final`; reviewed gameplay screenshot around shield collision/recovery.
- Direct Playwright state trace for normal and turbo Shield rounds confirmed the first contact is `type: "pipe"` with `overlapX: true`; final ground contact occurs only after Shield recovery and later round end.
- Turbo screenshots saved to `output/playwright/shield-turbo-final`; reviewed `contact.png`, `recovery.png`, and `after-recovery.png` for pipe-bound multiplier labels.

## 2026-05-07 (Loader progress sync)
- Investigated loading desync: `apps/flappy/src/components/LoaderDiji.svelte` used a 2s CSS progress animation, while `packages/pixi-svelte/src/lib/components/AssetsLoader.svelte` only updated `loadingProgress` for post-load assets and skipped Flappy's `preload: true` asset phase.
- Replaced the CSS-timed DIJI loader with `progress`/`complete` props wired to `stateApp.loadingProgress` and `stateApp.loaded`.
- Reworked `pixi-svelte` asset loading progress to track unique source URLs across preload/postload phases; source fetch completion drives visible progress and Pixi decode/cache completion is required before `loaded=true`.
- Replaced stale Flappy `stateApp.progress` reads/writes with `stateApp.loadingProgress`.
- Important local note: `pixi-svelte` package consumers use generated `packages/pixi-svelte/dist`, so `pnpm --filter pixi-svelte build` is needed locally after source edits before building Flappy.

### Validation runs
- `pnpm --filter pixi-svelte build` - passes with the existing Node engine warning.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Production-loader Playwright trace with mock RGS and delayed asset responses passed: progress showed many intermediate values from `0` to `92`, never reached `100` before `Tap to play`, and the loader did not disappear early. Screenshot: `output/playwright/loader-sync/production-loader-ready.png`.
- Re-ran the same delayed-loader trace against the existing dev server at `http://localhost:3003`; it now uses the rebuilt `pixi-svelte/dist` and passes with the same progressive values.
- Web-game client run against preview saved under `output/web-game-loader-sync-preview`; screenshots reviewed and no error files were produced.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.

## 2026-05-07 (Shield terminal death + label fade)
- Removed the extra post-Shield recovery pipe-interval wait from `handleShieldUse`; book events now resume immediately after recovery instead of letting the world scroll freely while event processing is blocked.
- Locked crash targeting to a concrete `crashPipeIndex` and made Bird/debug geometry use that locked pipe instead of whatever `pipesPassed` happens to be later.
- For terminal death after Shield, preselect `topEdge`/`bottomEdge` and block the late gap-to-ground fallback so the final death cannot briefly route through `ground`.
- Changed persistent pipe multiplier label fade to start from the pipe's physical right edge passing the bird and shortened fade distance to `120px`.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- Direct Playwright Shield traces for normal and turbo - pass; first contact and terminal contact are both `type: "pipe"` with `overlapX: true`, and `sawGroundPlanAfterShield` is false.
- Web-game client run saved to `output/web-game-shield-terminal-fix`; states confirm terminal contact on pipe index 7, not ground.
- Turbo visual screenshots saved to `output/playwright/shield-terminal-fix`; reviewed recovery/terminal contact and pipe multiplier placement.
- Buy Shield UI in `/demo` opens the `buyBonus` modal for `buyKind="shield"`; local demo confirm does not start a real buy round, so full buy-mode round remains covered through the shared book event path.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.

## 2026-05-07 (Background music + two-channel sound settings)
- Added `music/bg_music_loop.mp3` as the Flappy background music source and copied it into `apps/flappy/static/assets/audio/bg_music_loop.mp3`.
- Added a separate `music.json` Howler sprite with `bg_music_loop` looping over the full track.
- Added a Flappy `music` sound player alongside the existing effect sprite; background music starts after the first pointer/key gesture so browser autoplay policy is respected.
- Reworked Flappy mute controls to toggle `music` and `effects` together instead of using the hidden master channel.
- Removed the custom Flappy settings modal's `MASTER` row; settings now expose only `MUSIC` and `EFFECTS`.
- Kept the hidden shared `volumeValueMaster` normalized to `100` for Flappy so `music/effects` are not attenuated by an invisible master value.
- Updated `utils-sound` load initialization to apply current AudioContext/visibility state and initial channel volumes immediately after creating Howler players.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter utils-sound lint` - blocked by the existing package-level ESLint v9 config issue: no `eslint.config.(js|mjs|cjs)` file is present for that package.
- `pnpm --filter flappy build` - passes with the existing Node engine and large client bundle warnings.
- Web-game client run against preview saved under `output/web-game-audio-settings-preview`; screenshot reviewed and confirms the settings modal shows only `Music` and `Effects`.
- Direct Playwright settings trace against preview passed: top sound button mutes/restores both channels, settings rows are exactly `MUSIC`/`EFFECTS`, no `MASTER` row is present, independent toggles update `render_game_to_text().sound`, and no console errors were produced. Screenshot: `output/playwright/audio-settings/settings-two-channel.png`.
- Direct Playwright music request trace confirms `http://127.0.0.1:4175/assets/audio/bg_music_loop.mp3` is requested after the first start gesture, with no request failures.
- `pnpm --filter flappy smoke:demo` initially failed because the smoke script still expected a `MASTER` settings row; updated the smoke assertion to require `MUSIC`/`EFFECTS` and reject `MASTER`.
- `pnpm --filter flappy smoke:demo` - passes with the existing Node engine warning.

## 2026-05-07 (console-clean Stake Engine asset/audio pass)
- Fixed Stake Engine preview asset failures by resolving Flappy sprite/audio/UI assets through Vite-bundled URLs instead of `document.baseURI`, which could point at `/api/file/game/.../scratch/front/` and return 403.
- Kept Flappy audio as external `build/assets/audio/*` files and direct Howler manifests; bundling audio into `loadedAssets` left Howler with no active `Howl` instances in the normal game route.
- Added explicit AudioContext resume on the first captured pointer/key gesture before music/effects playback, while keeping background music gated by user activation.
- Removed redundant copied `build/assets/sprites/*` and `build/assets/placeholder.png` after build, because sprites are now embedded in the JS bundle and the copied PNGs made the Stake Engine Files page request `/api/file/.../scratch/front/assets/sprites/*` previews that returned 403.
- Made `AssetsLoader` treat object audio manifests as already-loaded audio assets and stopped logging helper-preload fetch failures to the browser console.
- Removed `rgs-fetcher` non-200 `console.error` output so handled RGS errors surface through UI state rather than production console noise.

### Validation runs
- `pnpm --filter flappy lint` - passes. Existing Node engine warning remains (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` - passes. Bundle-size warning is expected after embedding image assets for Stake Engine console cleanliness.
- `pnpm --filter flappy smoke:demo` - passes with no browser console errors or failed requests.
- Direct Playwright warning/error scan against `http://127.0.0.1:4174/demo` completed a crash round with zero console warnings/errors, page errors, request failures, or 4xx/5xx responses.
- Web-game Playwright client captured active/crash states with no `errors-*.json`: `output/web-game-console-clean-2026-05-07`.
- Follow-up root-route audio scan against `http://127.0.0.1:4174/` showed zero browser warnings/errors, `sounds.ogg` and `bg_music_loop.mp3` returning 200, two loaded Howler instances, and background music playing (`paused:false`).
- Root-route web-game client run with `.loading-hit` saved to `output/web-game-console-clean-root-started-2026-05-07`; no `errors-*.json` was produced and the result screenshot was reviewed.
- Final `apps/flappy/build/assets` contains only `audio/*` and `thumbnail/*`; no copied `assets/sprites/*` or `assets/placeholder.png` remain for the Stake Engine Files page to preview.

## 2026-05-07 (Stake Engine Files page residual 403 cleanup)
- User still saw Stake Engine Files-page 403s for `assets/thumbnail/*`, `favicon.svg`, `loader.gif`, and `stake-engine-loader.gif` through `/api/file/game/.../scratch/front/...`.
- Confirmed those requests are emitted by the Stake Engine host file UI, not by Flappy runtime code; they cannot be suppressed from the game bundle once the host page makes the network request.
- Made the upload build minimal by removing copied `assets/thumbnail`, `ui`, `favicon.svg`, `loader.gif`, and `stake-engine-loader.gif` after Vite/SvelteKit build.
- Replaced the app favicon link with an inline empty SVG data URI so the game page does not request `/favicon.svg`.
- Remaining `GET /api/teams/diji/approvals/flappymultiplier 404` is Stake Engine platform UI behavior and is outside the game frontend bundle.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning.
- `pnpm --filter flappy build` - passes with the existing Node engine and bundle-size warnings.
- Final `apps/flappy/build` contains only `_app`, `index.html`, `demo.html`, `fonts/*`, and `assets/audio/*` files.
- `pnpm --filter flappy smoke:demo` - passes.
- Direct root-route Playwright scan against `http://127.0.0.1:4174/` produced zero browser console warnings/errors, page errors, request failures, or 4xx/5xx responses; audio files returned 200 and Howler reported loaded instances.
- Web-game client run saved to `output/web-game-console-clean-minimal-build-2026-05-07`; no `errors-*.json`, gameplay screenshot reviewed.

## 2026-05-09 (Insufficient balance modal localization)
- Added explicit insufficient-balance error title/message translations for every supported Flappy locale: `ar`, `de`, `en`, `es`, `fi`, `fr`, `hi`, `id`, `ja`, `ko`, `pl`, `pt`, `ru`, `tr`, `vi`, and `zh`.
- Added social-mode variants for the same keys so `social=true` uses coin-oriented wording instead of real-money deposit wording.
- Verified the locale aliases `po -> pl` and `br -> pt` still show localized insufficient-balance modal copy.

### Validation runs
- Static coverage script passed: all 16 base locales and all 16 social locales include `INSUFFICIENT_FUNDS_TITLE` and `INSUFFICIENT_BALANCE_DEPOSIT_MESSAGE`.
- `pnpm --filter flappy lint` - passes with the existing Node engine warning (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter flappy build` - passes with the existing Node engine and large bundle warnings.
- Refreshed the StakeEngine upload folder from the new build: `output/stake-engine/flappy-multiplier-2026-05-09-krw-bet-format/frontend`.
- Production-preview Playwright modal sweep passed against `http://localhost:4173`: 35 insufficient-balance modal cases covered all base/social locales, `po/br` aliases, close button, Escape, backdrop close, and retry-over-result behavior. Results: `output/playwright/flappy-insufficient-balance-locales-2026-05-09/results.json`.
- Screenshots reviewed: `output/playwright/flappy-insufficient-balance-locales-2026-05-09/ru-idle-error.png` and `output/playwright/flappy-insufficient-balance-locales-2026-05-09/ru-retry-error.png`.
- Web-game client run saved to `output/web-game/flappy-insufficient-balance-locales-2026-05-09`; screenshot reviewed and `render_game_to_text` reported active gameplay state without modal errors.

## 2026-05-09 (Popup close button placement)
- Moved the shared `Popup` close button into the popup content shell so the close control is attached to the modal instead of floating in the screen corner.
- Centered the close glyph using grid alignment, zero padding, and a smaller font size so the `×` sits correctly inside the circular Flappy close button.
- Refreshed the StakeEngine upload folder from the new build: `output/stake-engine/flappy-multiplier-2026-05-09-krw-bet-format/frontend`.

### Validation runs
- `pnpm --filter flappy lint` - passes with the existing Node engine warning (`>=22.16.0` wanted, local `v22.12.0`).
- `pnpm --filter components-shared lint` - blocked by the existing package-level ESLint v9 config issue: no `eslint.config.(js|mjs|cjs)` file is present for that package.
- `pnpm --filter flappy build` - passes with the existing Node engine and large bundle warnings.
- Production-preview Playwright close-placement check passed against `http://localhost:4173`: the close button center is within the modal bounds and clicking it closes the insufficient-balance modal. Screenshot: `output/playwright/flappy-close-on-modal-2026-05-09/insufficient-balance-close-on-modal.png`.
- Web-game client run saved to `output/web-game/flappy-close-on-modal-2026-05-09`; screenshot reviewed and `render_game_to_text` reported active gameplay state.
