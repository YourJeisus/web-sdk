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

## TODO
- Re-run Playwright capture after latest layout changes; inspect screenshot and state JSON.
- Verify gates remain visible and aligned across the playfield while animating.
- Confirm bottom UI no longer overlaps FLAP/SPEED on desktop and landscape.
- Validate inputs (flap/speed + bet buttons) and mobile layout.
