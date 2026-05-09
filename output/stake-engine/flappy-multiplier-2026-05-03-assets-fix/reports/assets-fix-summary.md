# Flappy Multiplier Frontend Assets Fix - 2026-05-03

## Issue

Stake Engine production preview requested game assets from root-level URLs such as
`https://diji.live.stake-engine.com/assets/sprites/bg.png`, and those requests returned
`500 Internal Server Error`. Admin scratch preview also showed `403` responses for scoped
`/api/file/game/.../scratch/front/assets/...` asset URLs.

The game then failed Pixi loading with missing sprite keys such as `bg`, `ground`,
`birdAnim0`, `pipe`, and `font*`.

## Fix

- Changed Pixi asset definitions from Vite/static generated root URLs to runtime-relative URLs.
- Changed prototype DOM sprite helper from `/assets/sprites/...` to runtime-relative URLs.
- Replaced CSS root image URLs with CSS variables populated by runtime-relative asset URLs.

Runtime asset URLs now resolve against `document.baseURI`, so a Stake Engine game URL like:

`https://diji.live.stake-engine.com/teams/diji/games/flappymultiplier/index/v8/?...`

will request assets from:

`https://diji.live.stake-engine.com/teams/diji/games/flappymultiplier/index/v8/assets/...`

instead of:

`https://diji.live.stake-engine.com/assets/...`

## Package

- Frontend zip: `output/stake-engine/flappy-multiplier-2026-05-03-assets-fix/frontend-flappy-multiplier-2026-05-03-assets-fix.zip`
- SHA256: `b69362fc97a81ebd7401ef0aba37eb343de7f4731573d34db855948dce66b828`
- Math package unchanged.

## Verification

- `pnpm --filter flappy lint`: PASS
- `pnpm --filter flappy build`: PASS
- `pnpm --filter flappy smoke:demo`: PASS
- `FLAPPY_URL=http://127.0.0.1:4174/demo OUTPUT_SUBDIR=flappy-assets-fix-smoke-2026-05-03 VIEWPORT_FILTER=desktop-1200x675 pnpm --filter flappy qa:viewport-matrix`: PASS
- `FLAPPY_URL=http://127.0.0.1:4174 OUTPUT_SUBDIR=flappy-assets-fix-rgs-2026-05-03 pnpm --filter flappy qa:submission-rgs`: PASS
- Zip integrity: PASS
