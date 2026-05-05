# Flappy Multiplier — Project Memory

## 1) High-level overview
Flappy Multiplier is a Stake Engine original built on a **predetermined outcome** model. The server (RGS) returns a fixed `events` list per round, and the client only **plays back** those events. Player input (Flap) is **decorative** and cannot change the event sequence or payout. The game uses a pipe/fruit/bonus schema with multiplicative factor application.

Key goals:
- Predetermined outcomes from books/lookup (provably fair).
- Visual illusion of control: realistic flight with decorative Flap.
- Pipes/fruits move as a continuous side‑scrolling field.
- Fruits show their multipliers; decorative fruits are visible but do not affect payout.
 - Custom in-canvas UI replaces the old shared HUD/button layer.

## 2) Current status (what is implemented)
### Math / books (local example)
- **Schema switched** from gate/collision to pipe/fruit/bonus/endRound.
- **Event types:** roundStart, pipe, fruitCollected, fruitMissed, fruitDecor, bonusStart, bonusEnd, endRound, setWin, finalWin.
- **Fruit values:**
  - Apple +0.10
  - Banana +0.20
  - Strawberry +1.00
  - Golden Apple +2–5 (random per event)
  - Rotten −0.10 (Hard/Expert)
  - Poison −50% of current (Expert)
- **Decor fruit events** generated (0–2 between pipes) and excluded from payout sums.
- **Books generated** locally in `math-examples/flappy_multiplier/library/publish_files` (uncompressed).
- RTP tuned to ~97% per mode with pipe multiplier scaling; expert RTP still noisier due to ultra‑rare outcomes.

### Frontend
- **Pipe + fruit + bonus managers** implemented and driven by book events.
- **Pipes/fruits scroll together** based on a shared `activePipeX` and `PIPE_SPACING`.
- **Fruits are pre-rendered** at round start (from full book events) and remain visible; event playback triggers animations/float effects.
- **Decor fruits** are displayed and do not change multiplier.
- **Custom UI layer** is active:
  - `MultiplierDisplay.svelte` shows the active cumulative multiplier.
  - `GameControls.svelte` owns top-left/top-side action buttons (settings, sound, buy bonus, turbo, autoplay).
  - `BottomBar.svelte` owns balance/win/bet text plus decrement / bet / increment controls.
- **Difficulty selector** and controls are pinned to safe layout; demo overlay no longer covers top-left controls.
- **Settings button** now opens the working HTML modal stack (`settings`) instead of the removed `menuOpen` overlay path.
- **Flap button/input** exists visually and is hooked to **Space**; Space no longer triggers `/wallet/play`.
- **Physics** uses a real velocity/gravity model + a soft magnet to target trajectory; added mild chaos/wobble and smoothing.
- **Pipe spacing** is one full screen width; scroll speed slowed 1.5×.
- **Legacy UI components** `Buttons.svelte` and `Hud.svelte` were removed during the custom UI migration cleanup.

### Controls / hotkeys
- **Space** triggers Flap only (no bet/spin). The global Space hotkey (bet/space-hold) is disabled for Flappy.
- Flap works even if RGS is down (for demo/testing).

### Known issues already fixed
- Bird color/flap state reset between rounds.
- Pipes/fruits now move together; fruit visibility at start fixed.
- UI overlap and board sizing issues resolved.
- `flappy` linting works again on ESLint 9 via local flat config.
- SvelteKit tsconfig/env warnings were cleaned up for `apps/flappy`.

## 3) Gameplay logic (authoritative)
- The round is fully defined by `events` from `/wallet/play`.
- The client must **not** alter events or choose alternatives based on input.
- `payoutMultiplier` is the final **cumulative multiplier** after sequential factor application (`current * factor / 100`), with decor fruit excluded from payout.
- Flap is **visual only**; it applies impulse to flight animation but does not change outcomes.

## 4) Event schema (BookEvent)
```json
roundStart: { index, type, mode, pipeCount, speedProfile }
pipe: { index, type, baseMult }
fruitCollected: { index, type, fruit, value }
fruitMissed: { index, type, fruit, value }
fruitDecor: { index, type, fruit }
bonusStart: { index, type, bonusId, prizes, pickedIndex }
bonusEnd: { index, type, bonusId, value }
endRound: { index, type, payoutMultiplier }
setWin / finalWin: { index, type, amount, winLevel? }
```

## 5) Physics / movement model (current)
- Bird uses velocity + gravity with a **soft magnet** toward a target trajectory.
- Target trajectory is computed from **pipe gap interpolation** (smooth step between current and next pipe).
- Added **sinusoidal wave** when next gap is below current to avoid “flat linear descent”.
- **Chaos/wobble** added, scaled down near pipes.
- **Near-pipe clamp** keeps bird within gap window; impulse is scaled down near pipes to avoid sharp snap-backs.

Key constants in `apps/flappy/src/game/constants.ts`:
- `PIPE_SPACING = GAME_WIDTH` (one screen per pipe)
- `PIPE_INTERVAL_MS = 3600`, `PIPE_INTERVAL_MS_FAST = 2550`
- `BIRD_GRAVITY`, `BIRD_FLAP_IMPULSE`, `BIRD_MAGNET_*`, `BIRD_CHAOS_*`

## 6) File structure (important)
```
apps/flappy/
  src/
    components/
      Bird.svelte           # physics + flap
      PipeManager.svelte    # renders pipes, scrolls with activePipeX
      FruitManager.svelte   # renders fruits, float/collect effects
      GameControls.svelte   # top-left/top-side in-canvas actions
      BottomBar.svelte      # bottom bet bar
      MultiplierDisplay.svelte
      DifficultySelector.svelte
      BonusOverlay.svelte
      Game.svelte
    game/
      constants.ts          # all key tuning constants
      bookEventHandlerMap.ts
      pipeLayout.ts
      fruitLayout.ts
      stateGame.svelte.ts
      typesBookEvent.ts
      typesEmitterEvent.ts
      eventEmitter.ts
      context.ts
    routes/
      +layout.svelte
      (demo)/demo/+page@.svelte
    i18n/

math-examples/
  flappy_multiplier/
    game_events.py
    game_calculations.py
    game_config.py
    gamestate.py
    run.py
    library/publish_files/   # generated books/lookup

packages/
  components-ui-pixi/        # core UI, bet buttons (Space hotkey disabled)
  components-shared/         # hotkey system, space hold
  state-shared/              # stateConfig, bet state
```

## 7) RGS integration
- Flow: `/wallet/authenticate` → `/wallet/play` → `/wallet/end-round`.
- Events from `/play` are used verbatim.
- Demo route (`/demo`) bypasses authentication for testing.

## 8) Testing & tooling
- Playwright loop uses `$WEB_GAME_CLIENT` from `~/.codex/skills/develop-web-game`.
- Local release baseline for `flappy`:
  - `pnpm --filter flappy lint`
  - `pnpm --filter flappy build`
  - `pnpm --filter flappy smoke:demo`
- Typical command:
```
node "$WEB_GAME_CLIENT" --url http://localhost:3003/demo \
  --actions-json '{"steps":[{"buttons":[],"frames":20},{"buttons":["space"],"frames":2},{"buttons":[],"frames":20}]}' \
  --click-selector "[data-testid='demo-play']" --iterations 2 --pause-ms 800
```
- Recent validation artifacts:
  - `output/web-game-flappy-release/shot-0.png`
  - `output/web-game-flappy-release/state-0.json`
  - `output/playwright/flappy-demo-smoke.png`

## 9) Outstanding tasks / next steps
1) **Bundle/performance pass**
   - Vite still warns that the client bundle is large after minification.
   - Consider code-splitting or manual chunks if startup weight becomes a release concern.

2) **RGS live test**
   - Verify `/wallet/play` returns correct `events` and playback order.
   - Confirm `/wallet/end-round` fired at correct time.

3) **Mobile layouts**
   - Re-run Playwright for portrait + landscape to ensure no UI overlap.

4) **Runtime/toolchain policy**
   - Repo still declares Node `>=22.16.0`; local work here also ran on `22.12.x` with only engine warnings.
   - Decide whether to raise local environment or relax the engine floor.

## 10) Notes / assumptions
- Decorative fruits are generated on server (books) and never affect payout.
- Flap must never influence outcomes; only visuals.
- Spacebar is reserved for Flap in Flappy and must not trigger bet.
