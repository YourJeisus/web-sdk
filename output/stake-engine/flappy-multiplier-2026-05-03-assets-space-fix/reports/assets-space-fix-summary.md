# Flappy Multiplier Frontend Hotfix Summary

Generated: 2026-05-03 MSK

## Folder Upload

- Frontend folder: `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/frontend`
- Math ZIP copied for convenience: `output/stake-engine/flappy-multiplier-2026-05-03-assets-space-fix/math-flappy-multiplier-2026-05-03.zip`

## Fixes Included

- Runtime-relative asset URLs for Pixi and DOM sprites/audio.
- `Space` and the `FLAP` button start a bet only when idle.
- Single `Space` while active emits one `birdFlap`.
- Holding `Space` starts a short hold loop that emits repeated `birdFlap` events until `keyup`, blur, or tab visibility loss.
- `Space`/`FLAP` no longer fall back to `stopButtonClick`; non-flappable states are no-op/disabled.
- The game surface focuses itself after loading and when clicked, so Space has a focused target inside Stake Engine iframe/modal contexts.
- On desktop, Easy/Medium/Hard/Expert is rendered directly above the lower action buttons and raised onto the green ground line.
- On horizontal layouts, the bonus cards are shifted right and scaled to `1.3x`.
- On mobile layouts, the bonus cards are lowered close to the grass boundary.
- On mobile layouts, the Easy/Medium/Hard/Expert selector is lowered onto the striped green grass band while staying clear of the lower action buttons.
- On portrait mobile layouts, the difficulty selector was raised 60px total after visual review.
- On portrait mobile layouts, the bonus rail was raised 70px total from the grass boundary.
- On portrait mobile layouts, the Easy/Medium/Hard/Expert selector is anchored 10px above the foreground grass layer.
- On Mobile S / 320x568, the bonus cards were raised by an additional 15px after visual review.

## Verification

- `pnpm --filter flappy lint`: PASS
- `pnpm --filter flappy build`: PASS
- `pnpm --filter flappy qa:submission-rgs`: PASS against mocked RGS on `http://127.0.0.1:4189`
- `pnpm --filter flappy qa:submission-rgs`: PASS against mocked RGS on `http://127.0.0.1:4190`
- Held Space runtime check: PASS
  - Game stage focused after loading: active element `data-testid="flappy-prototype-ui"`.
  - Holding Space from idle produced exactly one play call.
  - While held, bird moved upward: `beforeY=0`, `afterY=-187.67055849369117`.
- `pnpm --filter flappy smoke:demo`: PASS
- Root asset URL grep for `/assets` in the release frontend folder: PASS, no matches.
- Desktop layout screenshot: `output/playwright/flappy-folder-hold-layout-2026-05-03/desktop-difficulty-above-buttons.png`
- Raised desktop layout screenshot: `output/playwright/flappy-folder-layout-raised-2026-05-03/desktop-difficulty-raised.png`
- `pnpm --filter flappy smoke:demo`: PASS after raised selector adjustment.
- Final desktop layout screenshot: `output/playwright/flappy-folder-layout-bonus-raised2-2026-05-03/desktop-bonus-1-3-and-difficulty-raised2.png`
- `pnpm --filter flappy qa:submission-rgs`: PASS after bonus card scale/position changes.
- `pnpm --filter flappy smoke:demo`: PASS after bonus card scale/position changes.
- Mobile UI screenshot pass: PASS at 320x568, 375x667, 425x812, 400x225, and 800x450.
- Mobile UI screenshots: `output/playwright/flappy-mobile-ui-lower-final-2026-05-03/`
- `pnpm --filter flappy smoke:demo`: PASS after mobile UI lowering.
- Portrait mobile difficulty screenshot pass: PASS at 320x568, 375x667, and 425x812.
- Portrait mobile screenshots: `output/playwright/flappy-mobile-portrait-difficulty-raised-2026-05-03/`
- Portrait mobile +10px screenshot pass: PASS at 320x568, 375x667, and 425x812.
- Portrait mobile +10px screenshots: `output/playwright/flappy-mobile-portrait-difficulty-raised-plus10-2026-05-03/`
- Portrait mobile +30 difficulty / +45 bonus screenshot pass: PASS at 320x568, 375x667, and 425x812.
- Portrait mobile +30 difficulty / +45 bonus screenshots: `output/playwright/flappy-mobile-difficulty-plus30-bonus-plus45-2026-05-03/`
- Portrait mobile +10 difficulty / +15 bonus screenshot pass: PASS at 320x568, 375x667, and 425x812.
- Portrait mobile +10 difficulty / +15 bonus screenshots: `output/playwright/flappy-mobile-difficulty-plus10-bonus-plus15-2026-05-03/`
- Portrait mobile bonus +10 screenshot pass: PASS at 320x568.
- Portrait mobile bonus +10 screenshot: `output/playwright/flappy-mobile-bonus-plus10-2026-05-03/mobile-s-320x568.png`
- Portrait mobile grass-anchor screenshot pass: PASS at 320x568, 375x667, and 425x812.
- Portrait mobile grass-anchor screenshots: `output/playwright/flappy-mobile-difficulty-grass-anchor-2026-05-03/`
- Mobile S bonus +15 screenshot pass: PASS at 320x568.
- Mobile S bonus +15 screenshot: `output/playwright/flappy-mobile-s-bonus-plus15-2026-05-03/mobile-s-320x568.png`
- `pnpm --filter flappy smoke:demo`: PASS after portrait difficulty raise.
- `pnpm --filter flappy qa:submission-rgs`: PASS after portrait difficulty raise.
- `pnpm --filter flappy smoke:demo`: PASS after additional 10px portrait difficulty raise.
- `pnpm --filter flappy smoke:demo`: PASS after +30 difficulty/+45 bonus mobile raise.
- `pnpm --filter flappy smoke:demo`: PASS after +10 difficulty/+15 bonus mobile raise.
- `pnpm --filter flappy smoke:demo`: PASS after additional 10px bonus raise.
- `pnpm --filter flappy smoke:demo`: PASS after grass-anchor selector placement.
- `pnpm --filter flappy smoke:demo`: PASS after Mobile S bonus +15 raise.

## Notes

- Vite still warns that the main bundle is larger than 500 kB after minification. This is a performance warning, not a functional failure.
- Math files were not regenerated in this hotfix; the copied math ZIP is the same calibrated package from the 2026-05-03 release set.
