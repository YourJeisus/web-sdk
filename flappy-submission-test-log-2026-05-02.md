# Flappy Submission Test Log - 2026-05-02

Workspace: `/Users/aleksandrbaranov/Documents/Work/MY_CODE_PROJECTS/STAKE/FLAPPY`
Game package: `apps/flappy`
Tester: Codex

## Status Legend

- PASS: verified successfully in this session.
- FAIL: verified issue or requirement not met.
- BLOCKED: cannot be verified locally without external Stake Engine/RGS/admin access or physical device access.
- PARTIAL: some local evidence exists, but the full approval requirement needs another environment.
- TODO: not tested yet in this session.

## Session Notes

- Worktree was already dirty before testing; existing changes were preserved.
- Local testing targets `apps/flappy` and its generated build/demo routes.
- External RGS, Stake Engine admin approval channels, and physical older Android/iOS devices are not available locally.
- Testing started on 2026-05-02 MSK and log completion continued on 2026-05-03 MSK.
- Production-like RGS checks used mocked `https://mock-rgs.local` responses in Playwright, not a real Stake Engine RGS session.
- Release-prep commands on 2026-05-03 used local Node `v22.16.0` from `/Users/aleksandrbaranov/.local/share/node-v22.16.0/bin/node`.

## Submission Gate Summary

Current recommendation: LOCAL CODE GATES ARE READY FOR REVIEW HANDOFF.

Resolved local blockers:

- Spacebar now triggers the same play request as the `FLAP` button when idle.
- Replay URLs now fetch, load, auto-play the requested event, and allow replaying the same event again.
- Replay optional params now include `currency`, `language`, and `amount`; the replay result UI shows base bet, multiplier, and real cost.
- Buy confirmation UI now clearly shows `BET x multiplier = REAL COST`.
- Dedicated thumbnail assets now exist under `apps/flappy/static/assets/thumbnail/` and are included in the static build.

Passed local gates:

- Lint, production build, demo smoke flow, viewport screenshot matrix, mocked-RGS production flow, local math simulation/config checks, buy-mode confirmation, replay support, and sampled payout field consistency.

External gates still required:

- Real RGS authentication/play session, official Stake math validator, Stake Engine admin templates/approval status, approval Slack channels, release confirmation, and physical or cloud-device testing on older Android/iOS versions.

## Stake Engine Upload Prep - 2026-05-03

- Frontend upload package prepared: `output/stake-engine/flappy-multiplier-2026-05-03/frontend-flappy-multiplier-2026-05-03.zip`.
- Math upload package prepared: `output/stake-engine/flappy-multiplier-2026-05-03/math-flappy-multiplier-2026-05-03.zip`.
- Package checksums: `output/stake-engine/flappy-multiplier-2026-05-03/SHA256SUMS.txt`.
- Release manifest and checks: `output/stake-engine/flappy-multiplier-2026-05-03/reports/stake-engine-package-manifest.json`.
- RTP report: `output/stake-engine/flappy-multiplier-2026-05-03/reports/rtp-summary.json`.
- Human-readable release summary: `output/stake-engine/flappy-multiplier-2026-05-03/reports/checks-summary.md`.
- Note: `output/flappy-deploy` was not used for this release package because it contains only the 4 base modes. The prepared math package uses the current 12-mode `math-examples/flappy_multiplier/library/publish_files` set.

Math calibration result:

- Target RTP is 96.00%.
- All 12 modes are within the local accepted band 95.50%-96.50%.
- Observed RTP range is 95.5925%-96.4300%.
- Every book and lookup table has 100000 rows.
- Observed max win is within each configured mode cap.

## Stake Engine Frontend Asset Fix - 2026-05-03

- Production console showed sprite/audio requests failing from root-level `https://diji.live.stake-engine.com/assets/...` URLs with `500 Internal Server Error`.
- Admin preview also showed scoped `/api/file/game/diji/flappymultiplier/scratch/front/assets/...` requests returning `403`.
- Root cause in the frontend bundle: game sprite/audio paths were generated or written as root-relative `/assets/...` URLs.
- Fix: Pixi asset definitions and DOM prototype image helpers now resolve assets runtime-relative to `document.baseURI`.
- New frontend-only package: `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/frontend-flappy-multiplier-2026-05-03-assets-fix.zip`.
- Math package unchanged.
- Fix summary: `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/reports/assets-fix-summary.md`.

## Fix Session - 2026-05-03

- Removed the forced `disabledSpacebar = true` override and bound native Space keypresses to the same `onPressBet` path used by `FLAP`.
- Added replay currency URL parsing and replay amount fallback from replay data.
- Added replay auto-start after the loading screen, automatic bonus pick/continue handling in replay mode, and `REPLAY EVENT` support at the result screen.
- Added explicit real-cost UI in buy cards, buy confirmation, and replay result UI.
- Added `pnpm --filter flappy qa:submission-rgs` to reproduce mocked RGS, buy, Space, replay, optional params, and replay-again checks.
- Added dedicated thumbnail assets: `background.png`, `foreground.png`, `gradient.png`, `tile-preview.png`, and `manifest.json`.

## Checklist Results

| Area | Requirement | Status | Evidence / Notes |
| --- | --- | --- | --- |
| PreChecks | Game authenticates with RGS successfully on game launch | PARTIAL | Mocked production route called `POST /wallet/authenticate` once and loaded the game. Real RGS session not available locally. |
| PreChecks | Clicking the bet button sends a successful play request to RGS | PARTIAL | Mocked production route: clicking `FLAP` called `POST /wallet/play` once with `sessionID`, `currency`, `amount`, and `mode`. Real RGS not available locally. |
| PreChecks | Game title is unique and does not contain Megaways/Xways | PARTIAL | Local title is `Flappy Multiplier`; grep found no `Megaways` or `Xways`. Marketplace uniqueness needs Stake catalog check. |
| PreChecks | Assets and imagery are not offensive/discriminatory/inappropriate | PASS | Reviewed shipped sprites/background and searched text/assets names for obvious prohibited terms; no issues found locally. |
| Game Thumbnail | Game tile is bright and does not clash with Stake background | PASS | Added bright `apps/flappy/static/assets/thumbnail/tile-preview.png`; verified 512x512 and included in `apps/flappy/build/assets/thumbnail/`. |
| Game Thumbnail | Background image is bright and appropriate | PASS | `apps/flappy/static/assets/sprites/bg.png` is bright sky/landscape art, 1536x1024. |
| Game Thumbnail | Foreground image is appropriate and key focus area correctly filled | PASS | Added `apps/flappy/static/assets/thumbnail/foreground.png` with bird, star, and pipe focus; no wording/multipliers. |
| Game Thumbnail | Gradient is similar colour to background | PASS | Added sky-colour `apps/flappy/static/assets/thumbnail/gradient.png`. |
| Game Thumbnail | Game title fits within inner guidelines | PASS | `tile-preview.png` places `Flappy Multiplier` within the safe area described in `manifest.json`. |
| Game Thumbnail | No wording or multipliers on background/foreground image | PASS | Added background/foreground layers contain no wording or multiplier text; title exists only in `tile-preview.png`. |
| Math | Math section has no validation warnings | PARTIAL | Local config/lookup validation passed for 12 modes; official Stake math validator not available locally. |
| Frontend | Space bar bound to bet button | PASS | 2026-05-03 mocked-RGS QA: pressing Space while idle sent one `/wallet/play` request with the same payload shape as clicking `FLAP`. |
| Frontend | Confirmation appears when changing to bet modes with >2x cost | PASS | `easy_star` buy flow: `BUY` opened a confirmation modal with real-cost breakdown; no play request before confirm; confirm sent one `/wallet/play`. |
| Frontend | Check 10 wins for each game mode against Game Rules and payout display | PASS | For each of 12 modes, 10 winning books checked: top-level payout, `endRound`, `setWin`, and `finalWin` match. |
| Frontend | Check 6 wins for each game mode against Game Rules and payout display | PASS | For each of 12 modes, 6 winning books checked: payout fields match. |
| Frontend | Check 3 wins for each game mode against Game Rules and payout display | PASS | For each of 12 modes, 3 winning books checked: payout fields match. |
| Replay | Supports replay URLs, loads and plays desired event | PASS | 2026-05-03 mocked-RGS QA: `/bet/replay/flappy_multiplier/0.0.1/easy_star/evt-123` loaded, started, played through bonus pick, and ended with result visible. |
| Replay | Supports optional parameters: currency, language, amount | PASS | 2026-05-03 mocked-RGS QA: replay URL used `currency=EUR`, `lang=es`, and `amount=1000000`; result UI showed EUR-formatted bet/real cost. |
| Replay | Allows replaying event at end of replay | PASS | 2026-05-03 mocked-RGS QA: `REPLAY EVENT` restarted and completed the same replay event. |
| Replay | UI clearly displays bet cost, multiplier, and real bet cost | PASS | Buy confirmation and replay result show `BET 1.00 x2.86 = 2.86 REAL COST` style breakdown. |
| Final Approval | Bet-level templates applied, Stake US uses `us_` prefix template | BLOCKED | Requires Stake Engine/admin configuration access. |
| Final Approval | Both Front and Math requests are Approved and Active | BLOCKED | Requires Stake Engine/admin access. |
| Final Approval | Game appeared in stake-engine-game-approved + stake-engine-us-game-approved channels | BLOCKED | Requires Slack/approval channel access. |
| Final Approval | Approval requests closed after rocket-ship emoji/live on Stake | BLOCKED | Requires approval tracker access. |
| Final Approval | Test older Android and iOS versions | BLOCKED | Requires target devices/simulators/browser stack. |
| Final Approval | New checklist item | BLOCKED | Item has no concrete acceptance criteria. |
| Final Approval | New checklist item | BLOCKED | Item has no concrete acceptance criteria. |
| Final Approval | Game Released | BLOCKED | Requires production release confirmation. |

## Command Log

| Time | Command | Result | Notes |
| --- | --- | --- | --- |
| 2026-05-02 MSK | `pnpm --filter flappy lint` | PASS | ESLint completed. Warning: Node `v22.12.0` does not satisfy repo engine `>=22.16.0`. |
| 2026-05-02 MSK | `pnpm --filter flappy build` | PASS | Static build completed. Warning: Vite chunk `bundle.xweSq_NS.js` is 1,183.84 kB minified, above 500 kB warning threshold. |
| 2026-05-02 MSK | Python math simulation validation, 50 simulations per 12 modes | PASS | `math_simulation_validation PASS`. |
| 2026-05-02 MSK | Node math lookup validation from publish lookup CSVs | PASS | 12 modes in target range: RTP 95.59%-96.43%, hit rate >= 24.77%, max win within caps. |
| 2026-05-02 MSK | `pnpm --filter flappy smoke:demo` | PASS | `/demo` production preview loaded, settings opened, crash round resolved, no console errors. |
| 2026-05-02 MSK | `FLAPPY_URL=http://127.0.0.1:4174/demo OUTPUT_SUBDIR=flappy-submission-2026-05-02 pnpm --filter flappy qa:viewport-matrix` | PASS | 7 viewports x 7 scenarios captured; HUD ground-line assertion passed. |
| 2026-05-02 MSK | Playwright mocked-RGS production route checks | PARTIAL | Auth/play click passed against mock; Space and replay failed. Results saved in `output/playwright/flappy-submission-rgs-2026-05-02/results.json`. |
| 2026-05-02 MSK | Node win payout field check, 10/6/3 wins per mode | PASS | Checked 228 winning books across 12 modes; `payoutMultiplier`, `endRound`, `setWin`, and `finalWin` matched. |
| 2026-05-02 MSK | Node JS-rounding recompute check over same sample | FAIL | Some books differ by 1 hundredth when recomputed with JS `Math.round`; likely Python vs JS rounding drift. Displayed payout fields still match. |
| 2026-05-02 MSK | Asset/title grep and key sprite inspection | PARTIAL | No prohibited terms found; key art appropriate. Dedicated thumbnail assets were not found. |
| 2026-05-03 MSK | `pnpm --filter flappy lint` | PASS | ESLint completed after fixes. Warning: Node `v22.12.0` does not satisfy repo engine `>=22.16.0`. |
| 2026-05-03 MSK | `pnpm --filter flappy build` | PASS | Static build completed and included thumbnail assets. Warning: Vite chunk `bundle.D-0LVY83.js` is 1,186.77 kB minified, above 500 kB warning threshold. |
| 2026-05-03 MSK | `pnpm --filter flappy smoke:demo` | PASS | `/demo` production preview loaded, settings opened, crash round resolved, no console errors. |
| 2026-05-03 MSK | `FLAPPY_URL=http://127.0.0.1:4174/demo OUTPUT_SUBDIR=flappy-submission-2026-05-03 pnpm --filter flappy qa:viewport-matrix` | PASS | 7 viewports x 7 scenarios captured; HUD ground-line assertion passed. |
| 2026-05-03 MSK | `FLAPPY_URL=http://127.0.0.1:4174 OUTPUT_SUBDIR=flappy-submission-rgs-2026-05-03-final pnpm --filter flappy qa:submission-rgs` | PASS | Auth mock, click FLAP, Space, buy confirm, replay URL, replay optional params, real-cost UI, and replay-again passed. |
| 2026-05-03 MSK | Thumbnail asset generation and build inclusion check | PASS | `apps/flappy/static/assets/thumbnail/*` generated and copied to `apps/flappy/build/assets/thumbnail/`. |
| 2026-05-03 MSK | Local Node `v22.16.0` setup under `/Users/aleksandrbaranov/.local/share/node-v22.16.0` | PASS | Release commands can run without the repo engine warning. Shell default may still be another Node unless PATH is prefixed. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy lint` | PASS | ESLint completed on Node 22.16.0. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy build` | PASS | Static build completed on Node 22.16.0. Warning: Vite chunk `bundle.DztnZEYO.js` is 1,186.76 kB minified, above 500 kB warning threshold. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy smoke:demo` | PASS | `/demo` production preview smoke passed. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4174 OUTPUT_SUBDIR=flappy-submission-rgs-node22-2026-05-03 pnpm --filter flappy qa:submission-rgs` | PASS | Auth mock, click FLAP, Space, buy confirm, replay URL, optional params, real-cost UI, and replay-again passed on Node 22.16.0 build. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4174/demo OUTPUT_SUBDIR=flappy-submission-node22-2026-05-03 VIEWPORT_FILTER=desktop-1200x675,mobile-s-320x568 pnpm --filter flappy qa:viewport-matrix` | PASS | Desktop and small-mobile sanity screenshots captured: 2 viewports x 7 scenarios. |
| 2026-05-03 MSK | Node math integrity/RTP validation over `math-examples/flappy_multiplier/library/publish_files` | PASS | 12 modes, 100000 book rows per mode, 100000 lookup rows per mode, RTP 95.5925%-96.4300%, max wins within caps. |
| 2026-05-03 MSK | Stake Engine package assembly under `output/stake-engine/flappy-multiplier-2026-05-03` | PASS | Separate frontend and math upload directories plus reports generated. |
| 2026-05-03 MSK | `zip` + `unzip -tq` for frontend/math upload packages | PASS | `frontend-flappy-multiplier-2026-05-03.zip` and `math-flappy-multiplier-2026-05-03.zip` passed archive integrity checks. |
| 2026-05-03 MSK | Stake Engine console asset failure triage | FAIL | Current uploaded frontend requests `https://diji.live.stake-engine.com/assets/...`, causing sprite/audio `500` failures and Pixi missing asset errors. |
| 2026-05-03 MSK | Runtime-relative asset path fix | PASS | Pixi and DOM sprite paths now resolve under `document.baseURI`, so Stake Engine nested game URLs should request `.../index/v8/assets/...` instead of root `/assets/...`. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy lint` after asset fix | PASS | ESLint completed. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy build` after asset fix | PASS | Static build completed. Warning: Vite chunk `bundle.BtdJLmfl.js` is 1,177.25 kB minified, above 500 kB warning threshold. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy smoke:demo` after asset fix | PASS | Demo smoke flow passed. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4174/demo OUTPUT_SUBDIR=flappy-assets-fix-smoke-2026-05-03 VIEWPORT_FILTER=desktop-1200x675 pnpm --filter flappy qa:viewport-matrix` | PASS | Desktop scenario screenshots captured after asset fix. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4174 OUTPUT_SUBDIR=flappy-assets-fix-rgs-2026-05-03 pnpm --filter flappy qa:submission-rgs` | PASS | Mocked auth/play/Space/buy/replay checks passed after asset fix. |
| 2026-05-03 MSK | `zip` + `unzip -tq` for asset-fix frontend package | PASS | `frontend-flappy-multiplier-2026-05-03-assets-fix.zip` passed archive integrity check. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy lint` after Space/flap fix | PASS | ESLint completed. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy build` after Space/flap fix | PASS | Static build completed. Warning: Vite chunk `bundle.CQgSAQcW.js` is 1,177.49 kB minified, above 500 kB warning threshold. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4189 OUTPUT_SUBDIR=flappy-assets-space-fix-rgs-2026-05-03 pnpm --filter flappy qa:submission-rgs` | PASS | Mocked auth/play/idle-Space/buy/replay checks passed after Space/flap fix. |
| 2026-05-03 MSK | Playwright active-round Space check against mocked RGS on `http://127.0.0.1:4189` | PASS | First Space produced one play call; second active Space did not send a new end-round call and moved bird up from `-47.6011` to `-306.3296`. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy smoke:demo` after Space/flap fix | PASS | Demo smoke flow passed. |
| 2026-05-03 MSK | Root asset URL grep in `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend` | PASS | No `/assets/...` root URL literals found in the release frontend. |
| 2026-05-03 MSK | `zip` + `unzip -tq` for asset+Space frontend package | PASS | `frontend-flappy-multiplier-2026-05-03-assets-space-fix.zip` passed archive integrity check. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy lint && pnpm --filter flappy build` after hold-Space/layout fix | PASS | Static build completed. Warning: Vite chunk `bundle.Dyag9q7j.js` is 1,178.79 kB minified, above 500 kB warning threshold. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4190 OUTPUT_SUBDIR=flappy-folder-hold-layout-rgs-2026-05-03 pnpm --filter flappy qa:submission-rgs` | PASS | Mocked auth/play/idle-Space/buy/replay checks passed after hold-Space/layout fix. |
| 2026-05-03 MSK | Playwright held-Space runtime check against mocked RGS on `http://127.0.0.1:4190` | PASS | Stage focused after loading; holding Space from idle produced one play call and moved bird up from `0` to `-187.6706`. |
| 2026-05-03 MSK | Desktop layout screenshot after mode selector move | PASS | Easy/Medium/Hard/Expert is directly above the bottom action buttons; screenshot saved under `output/playwright/flappy-folder-hold-layout-2026-05-03/desktop-difficulty-above-buttons.png`. |
| 2026-05-03 MSK | Folder upload refresh under `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend` | PASS | Frontend folder updated directly from `apps/flappy/build`; no ZIP required for this upload path. |
| 2026-05-03 MSK | Desktop selector raised again onto green line | PASS | Screenshot saved under `output/playwright/flappy-folder-layout-raised2-2026-05-03/desktop-difficulty-raised2.png`; selector `y=544`, action row `y=612`. |
| 2026-05-03 MSK | Horizontal bonus cards shifted/scaled | PASS | Desktop screenshot saved under `output/playwright/flappy-folder-layout-bonus-raised2-2026-05-03/desktop-bonus-1-3-and-difficulty-raised2.png`; bonus rail x=28, first card 96.2x137.8, matching 1.3x scale. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" FLAPPY_URL=http://127.0.0.1:4190 OUTPUT_SUBDIR=flappy-folder-bonus-raised-rgs-2026-05-03 pnpm --filter flappy qa:submission-rgs` | PASS | Mocked auth/play/idle-Space/buy/replay checks passed after final layout changes. |
| 2026-05-03 MSK | `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH" pnpm --filter flappy smoke:demo` after final layout changes | PASS | Demo smoke flow passed. |

## Findings

1. RESOLVED: Spacebar is now bound to the bet button.
   - Evidence: 2026-05-03 mocked production route after idle Space press produced one `/wallet/play` call.
   - Code evidence: `apps/flappy/src/components/Game.svelte` no longer forces `disabledSpacebar = true`; `apps/flappy/src/components/FlappyPrototypeOverlay.svelte` handles Space through `onPressBet()`.

2. RESOLVED: Replay URL now fetches and plays the requested event.
   - Evidence: 2026-05-03 mocked replay URL called `/bet/replay/flappy_multiplier/0.0.1/easy_star/evt-123`, auto-played through the bonus event, and ended with result visible.
   - Code evidence: replay mode now auto-starts `resumeBet` after loading, auto-handles replay bonus pick/continue, and preserves replay state for replay-again.

3. RESOLVED: Replay optional parameter support includes currency, language, and amount.
   - Evidence: 2026-05-03 mocked replay used `currency=EUR`, `lang=es`, and `amount=1000000`; result UI showed EUR-formatted values.
   - Code evidence: `packages/state-shared/src/stateUrl.svelte.ts` exposes `currency()` and `Authenticate.svelte` applies it during replay.

4. RESOLVED: Replay/buy-cost UI clearly shows base bet, multiplier, and real cost.
   - Evidence: buy confirmation and replay result screenshots show `BET $1.00 x2.86 = $2.86 REAL COST` / localized equivalent.
   - Code evidence: `BonusCards.svelte`, `ModalBuyBonusConfirm.svelte`, and `FlappyPrototypeOverlay.svelte` render explicit cost breakdowns.

5. RISK: Math/frontend rounding can drift by 1 hundredth if the frontend recomputes multipliers with JS `Math.round`.
   - Evidence: server payout fields match, but recomputing sampled events in JS found 1-hundredth mismatches in some books.
   - Current display uses server/book payout fields, so the visible final win matched the payout fields in the sampled books.

6. RESOLVED: Thumbnail checklist now has dedicated local assets.
   - Evidence: `apps/flappy/static/assets/thumbnail/` contains background, foreground, gradient, tile preview, and manifest; static build includes the same files under `apps/flappy/build/assets/thumbnail/`.

7. RESOLVED FOR RELEASE COMMANDS: Release checks now run on Node `v22.16.0`.
   - Evidence: 2026-05-03 release lint/build/smoke/RGS/viewport commands used `/Users/aleksandrbaranov/.local/share/node-v22.16.0/bin/node`.
   - Note: shell default may still be another Node unless `PATH="$HOME/.local/share/node-v22.16.0/bin:$PATH"` is prefixed or the shell profile is updated.

8. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Stake Engine production asset URLs no longer use root `/assets/...` in the new frontend build.
   - Evidence: `apps/flappy/src/game/assets.ts` now uses runtime-relative `assetUrl(...)`; `FlappyPrototypeOverlay.svelte` uses the same helper for DOM sprites; CSS sprite backgrounds are CSS variables instead of root URL literals.
   - Latest package: upload `frontend-flappy-multiplier-2026-05-03-assets-space-fix.zip`, create/select the new front version in Stake Engine, hard refresh the game modal, and confirm console no longer shows `diji.live.stake-engine.com/assets/...` sprite/audio `500` requests.

9. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Space/FLAP now flaps during an active round instead of stopping the round.
   - Evidence: 2026-05-03 active-round Playwright check started a mocked RGS round with Space, then pressed Space again while active; no new end-round request was sent and bird `y` moved upward from `-47.6011` to `-306.3296`.
   - Code evidence: `apps/flappy/src/components/FlappyPrototypeOverlay.svelte` routes idle Space/FLAP to `bet()` and active Space/FLAP to `birdFlap`.

10. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Holding Space now continuously accelerates/flaps while held.
   - Evidence: 2026-05-03 held-Space Playwright check focused the game surface, held Space from idle, produced exactly one play call, and moved bird `y` upward from `0` to `-187.6706`.
   - Code evidence: `FlappyPrototypeOverlay.svelte` now starts a Space hold interval on keydown and stops it on keyup, blur, or visibility loss.

11. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Desktop difficulty selector moved above the lower action buttons.
   - Evidence: latest screenshot `output/playwright/flappy-folder-layout-bonus-raised2-2026-05-03/desktop-bonus-1-3-and-difficulty-raised2.png`.

12. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Horizontal bonus cards are larger and shifted right.
   - Evidence: latest desktop screenshot shows bonus rail at x=28 and first card at 96.2x137.8, approximately 1.3x from the original 74x106 card.

13. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Mobile UI positions were lowered onto the grass line.
   - Evidence: 2026-05-03 mobile screenshot pass covered `sm-port`, `sm-land`, and `xs` layouts at 320x568, 375x667, 425x812, 400x225, and 800x450.
   - Result: bonus card rails now sit just above the grass boundary; the Easy/Medium/Hard/Expert selector is lowered to the striped grass band without overlapping the lower action buttons.
   - Follow-up: portrait mobile selector raised 60px total after visual review; portrait bonus rail raised 70px total from the grass boundary. Mobile S 320x568 was checked separately because it is the tightest layout.
   - RGS regression: `qa:submission-rgs` PASS after mobile UI lowering and PASS again after the portrait selector raise.
   - Updated upload target: `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend` directly, no ZIP required.

14. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Portrait mobile difficulty selector is anchored 10px above the foreground grass layer.
   - Evidence: 2026-05-03 Playwright pass measured the gap from the selector bottom edge to the computed grass surface top at `9.99px` on `320x568`, `375x667`, and `425x812`.
   - Screenshots: `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-s-320x568.png`, `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-m-375x667.png`, `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-l-425x812.png`.
   - Regression: `pnpm --filter flappy lint` PASS, `pnpm --filter flappy build` PASS, `pnpm --filter flappy smoke:demo` PASS.
   - Updated upload target: `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend` directly, no ZIP required.

15. RESOLVED LOCALLY, NEEDS RE-UPLOAD: Mobile S bonus cards raised by an additional 15px.
   - Scope: only the narrow portrait mobile layout (`320x568` class); larger portrait mobile layouts keep their previous bonus-card placement.
   - Evidence: 2026-05-03 Playwright pass measured the first bonus card top at `y=221`, up from the previous `y≈236`.
   - Screenshot: `output/playwright/flappy-mobile-s-bonus-plus15-2026-05-03/mobile-s-320x568.png`.
   - Regression: `pnpm --filter flappy lint` PASS, `pnpm --filter flappy build` PASS, `pnpm --filter flappy smoke:demo` PASS.
   - Updated upload target: `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend` directly, no ZIP required.

## Artifacts

- `output/playwright/flappy-submission-2026-05-02/report.json`
- `output/playwright/flappy-submission-2026-05-02/**`: 49 viewport/scenario screenshots.
- `output/playwright/flappy-submission-rgs-2026-05-02/results.json`
- `output/playwright/flappy-submission-rgs-2026-05-02/rgs-click-flap.png`
- `output/playwright/flappy-submission-rgs-2026-05-02/spacebar-idle-after-press.png`
- `output/playwright/flappy-submission-rgs-2026-05-02/buy-star-modal-after-1s.png`
- `output/playwright/flappy-submission-rgs-2026-05-02/buy-star-confirm-after-1s.png`
- `output/playwright/flappy-submission-rgs-2026-05-02/replay-url-after-load.png`
- `output/playwright/flappy-submission-2026-05-03/report.json`
- `output/playwright/flappy-submission-2026-05-03/**`: 49 viewport/scenario screenshots after fixes.
- `output/playwright/flappy-submission-rgs-2026-05-03-final/results.json`
- `output/playwright/flappy-submission-rgs-2026-05-03-final/rgs-click-flap.png`
- `output/playwright/flappy-submission-rgs-2026-05-03-final/spacebar-play.png`
- `output/playwright/flappy-submission-rgs-2026-05-03-final/buy-star-confirm-real-cost.png`
- `output/playwright/flappy-submission-rgs-2026-05-03-final/replay-ended-real-cost.png`
- `output/playwright/flappy-submission-rgs-2026-05-03-final/replay-again-ended.png`
- `apps/flappy/static/assets/thumbnail/background.png`
- `apps/flappy/static/assets/thumbnail/foreground.png`
- `apps/flappy/static/assets/thumbnail/gradient.png`
- `apps/flappy/static/assets/thumbnail/tile-preview.png`
- `apps/flappy/static/assets/thumbnail/manifest.json`
- `output/playwright/flappy-submission-rgs-node22-2026-05-03/results.json`
- `output/playwright/flappy-submission-node22-2026-05-03/report.json`
- `output/stake-engine/flappy-multiplier-2026-05-03/frontend-flappy-multiplier-2026-05-03.zip`
- `output/stake-engine/flappy-multiplier-2026-05-03/math-flappy-multiplier-2026-05-03.zip`
- `output/stake-engine/flappy-multiplier-2026-05-03/SHA256SUMS.txt`
- `output/stake-engine/flappy-multiplier-2026-05-03/reports/rtp-summary.json`
- `output/stake-engine/flappy-multiplier-2026-05-03/reports/checks-summary.md`
- `output/stake-engine/flappy-multiplier-2026-05-03/reports/checks-summary.json`
- `output/stake-engine/flappy-multiplier-2026-05-03/reports/stake-engine-package-manifest.json`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/frontend-flappy-multiplier-2026-05-03-assets-fix.zip`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/SHA256SUMS.txt`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/reports/assets-fix-summary.md`
- `output/playwright/flappy-assets-fix-smoke-2026-05-03/report.json`
- `output/playwright/flappy-assets-fix-rgs-2026-05-03/results.json`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend-flappy-multiplier-2026-05-03-assets-space-fix.zip`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/math-flappy-multiplier-2026-05-03.zip`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/SHA256SUMS.txt`
- `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/reports/assets-space-fix-summary.md`
- `output/playwright/flappy-assets-space-fix-rgs-2026-05-03/results.json`
- `output/playwright/flappy-folder-hold-layout-rgs-2026-05-03/results.json`
- `output/playwright/flappy-folder-hold-layout-2026-05-03/desktop-difficulty-above-buttons.png`
- `output/playwright/flappy-folder-layout-raised2-2026-05-03/desktop-difficulty-raised2.png`
- `output/playwright/flappy-folder-layout-bonus-raised2-2026-05-03/desktop-bonus-1-3-and-difficulty-raised2.png`
- `output/playwright/flappy-folder-bonus-raised-rgs-2026-05-03/results.json`
- `output/playwright/flappy-mobile-ui-lower-final-2026-05-03/mobile-ui-report.json`
- `output/playwright/flappy-mobile-ui-lower-final-2026-05-03/mobile-m-375x667.png`
- `output/playwright/flappy-mobile-ui-lower-final-2026-05-03/landscape-s-400x225.png`
- `output/playwright/flappy-mobile-ui-lower-rgs-2026-05-03/results.json`
- `output/playwright/flappy-mobile-portrait-difficulty-raised-2026-05-03/portrait-difficulty-report.json`
- `output/playwright/flappy-mobile-portrait-difficulty-raised-2026-05-03/mobile-m-375x667.png`
- `output/playwright/flappy-mobile-portrait-difficulty-raised-rgs-2026-05-03/results.json`
- `output/playwright/flappy-mobile-portrait-difficulty-raised-plus10-2026-05-03/portrait-difficulty-report.json`
- `output/playwright/flappy-mobile-portrait-difficulty-raised-plus10-2026-05-03/mobile-m-375x667.png`
- `output/playwright/flappy-mobile-difficulty-plus30-bonus-plus45-2026-05-03/portrait-ui-report.json`
- `output/playwright/flappy-mobile-difficulty-plus30-bonus-plus45-2026-05-03/mobile-s-320x568.png`
- `output/playwright/flappy-mobile-difficulty-plus10-bonus-plus15-2026-05-03/portrait-ui-report.json`
- `output/playwright/flappy-mobile-difficulty-plus10-bonus-plus15-2026-05-03/mobile-s-320x568.png`
- `output/playwright/flappy-mobile-bonus-plus10-2026-05-03/mobile-s-report.json`
- `output/playwright/flappy-mobile-bonus-plus10-2026-05-03/mobile-s-320x568.png`
- `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/report.json`
- `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-s-320x568.png`
- `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-m-375x667.png`
- `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/mobile-l-425x812.png`
- `output/playwright/flappy-mobile-s-bonus-plus15-2026-05-03/mobile-s-report.json`
- `output/playwright/flappy-mobile-s-bonus-plus15-2026-05-03/mobile-s-320x568.png`
