# Dog sprite atlas audit

All production dog drawings are direct, transparent PNG crops from `public/assets/sprites/source/authorized-sprite-sheet.png` (native 375 × 267). The crop table and runtime state mapping live in `src/game/scenes/dogAnimationManifest.ts`. `docs/reference/dog-atlas-audit.png` shows the unchanged source sheet and each extracted frame at nearest-neighbour scale. The crop test decodes both source and output PNGs and verifies every output pixel against its source coordinate.

| State / frame | Source x,y | Size | Production file | Duration / use |
|---|---:|---:|---|---|
| Run 0 | 5,3 | 53 × 40 | `dog-run-0.png` | 90 ms |
| Run 1 | 66,1 | 51 × 43 | `dog-run-1.png` | 90 ms |
| Run 2 | 126,1 | 52 × 43 | `dog-run-2.png` | 90 ms |
| Run 3 | 184,3 | 55 × 40 | `dog-run-3.png` | 90 ms |
| Run 4 | 245,3 | 53 × 40 | `dog-run-4.png` | 90 ms |
| Walk | 5,59 | 53 × 48 | `dog-walk-0.png` | 460 ms state; single pose with positional movement |
| Jump | 74,60 | 35 × 46 | `dog-jump-0.png` | 620 ms state; single atlas pose with animated trajectory |
| Sniff | 135,67 | 33 × 32 | `dog-sniff-0.png` | 700 ms state; single crouch pose with subtle positional bob |
| Laugh 0 | 197,63 | 29 × 39 | `dog-laugh-0.png` | 210 ms per pose |
| Laugh 1 | 257,63 | 29 × 39 | `dog-laugh-1.png` | 210 ms per pose |
| Catch single | 332,3 | 43 × 39 | `dog-catch-0.png` | 900 ms hold, one duck |
| Catch pair | 319,63 | 56 × 39 | `dog-catch-1.png` | 900 ms hold, two ducks |

All crops use center origin `(0.5, 0.5)`, no flips, rotations, or other image transforms. The supplied atlas only has one walk, jump, and crouch pose, so those states animate position rather than inventing sprite drawings. Laugh uses the two supplied reaction poses. Successful catch presentation chooses the one- or two-duck source pose according to target count. Durations are browser-game tuning values, not claims about original ROM frame timing.

Automated source-crop and manifest coverage is in `test/game/dog-assets.test.cjs`.
