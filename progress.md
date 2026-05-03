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
