# Duck Hunt fidelity rebuild

## Current result

The app keeps its React, TypeScript, Vite, Phaser, domain, storage, and audio-port foundation. The field is rendered from game objects and extracted sprites; reference screenshots remain documentation only.

- The game starts with Game A selected. Game A uses the dog-search intro and one duck; Game B uses the same duck flow with two independent targets; Game C launches directly into two receding clay targets.
- A fixed 256 × 240 logical Phaser canvas is used. The supplied title image and gameplay captures use different capture dimensions, so the game keeps the reference playfield's 640 × 500 design layout inside the logical canvas. The design root maps the reference coordinates to the logical coordinates, and Phaser FIT scales the canvas without cropping. Pixel art uses nearest-neighbour rendering and rounded positions. Pointer input is converted from logical to design coordinates before hit testing.
- The source atlas is preserved and extracted to individual transparent assets. Duck frames have an explicit animation map and palette variants. The dog has a state-driven intro and success/miss reactions. Clay targets shrink as they move and break into animated pixel shards.
- The domain owns target resolution, ammunition, scoring, misses, and progression. Phaser only submits current positions and accepted hit/escape events. Presentation clocks, tweens, and active audio pause together; the Phaser timer remains paused with its remaining delay.
- Round scoring, pass lines, and perfect bonuses are centralized in `src/game/rules.ts`. Verified rules and configurable visual timing assumptions are listed below.
- All 15 supplied WAV files are loaded from the event manifest in `src/game/audio/audioManifest.ts`; durations and start/stop behavior are documented in `docs/audio-manifest.md`. The supplied folder has effects and loops, no separate music track.

## Checkpoint status

| Checkpoint | Result |
|---|---|
| A — domain logic | Complete: single authoritative target state, one-hit resolution, escape handling, pause phase, progression, scoring, palette/round difficulty tests |
| B — composition | Complete: fixed logical canvas, measured scene landmarks, layered scenery, HUD from run state, nearest-neighbour sprites |
| C — character and target movement | Complete: atlas-backed dog states, audited duck frame map, deterministic movement, fall/escape reactions, receding clay and fragments |
| D — modes | Reviewed in the browser: title, Game A, Game B and Game C; Game B showed two moving ducks and pair-round progression; Game C showed receding clay targets |
| E — audio and release | Supplied cue wiring and pause/resume reviewed; final 27-test suite and production build pass, and the browser console showed no errors or warnings |

## Verified rules and tuning assumptions

The instruction booklet and gameplay references support ten targets per round, three shots per target or pair, one duck for Game A, two for Game B, and two clay pigeons for Game C. Pair modes present five pairs to make ten targets per round. The pass line rises from six hits in rounds 1–10, to seven in 11–12, eight in 13–14, nine in 15–19, and ten from round 20. Duck base scores are 500, 800, and 1,000 across round bands 1–5, 6–10, and 11 onward; blue ducks score double and red ducks triple. Clay scores are 1,000, 1,500, and 2,000 across the same bands. A perfect round bonus is 10,000, 15,000, 20,000, or 30,000 across rounds 1–10, 11–15, 16–20, and 21 onward.

The manual and secondary table references are linked here for audit: [instruction booklet](https://www.world-of-nintendo.com/manuals/nes/duck_hunt.shtml), [Game B tables](https://nindb.net/guides/duck-hunt/game-b.html), [Game C tables](https://nindb.net/guides/duck-hunt/game-c.html). Flight durations, flight paths, palette rotation, and some score timing are implementation tuning; they are configurable and are not claimed as ROM-verified frame timing.

## Architecture

```text
React shell: title, mode selection, navigation
                 │
Phaser adapter: sprites, field, HUD, input, effects, clock
                 │
Game domain: targets, shots, scoring, misses, progression
                 │
Storage/audio ports: local records and supplied WAV playback
```

## Remaining fidelity work

- The supplied atlas is a compact sprite sheet. Direction/frame mapping and its flips/rotations are documented in `docs/duck-animation-audit.md`; frame-by-frame NES ROM timing has not been measured against gameplay capture.
- Field and HUD landmarks were measured from the supplied native-size captures and converted to the 640 × 500 design layout in `docs/duck-hunt-reference-measurements.md`.
- Landscape and clay fragment art are reconstructed pixel art, not original NES background tiles. They can be refined if a higher-resolution authorized background or tile set is supplied.
- Dog sprites are exact transparent crops from the authorized atlas. Walk, jump, and sniff use the corresponding supplied poses; jump and sniff animate position when the atlas has only a single drawing. Laugh cycles the two source reaction poses. The crop map and limitations are documented in `docs/dog-animation-audit.md` and shown in `docs/reference/dog-atlas-audit.png`.
- The app is a browser adaptation and does not reproduce the original Zapper hardware or CRT response.
- Production Phaser chunk remains above Vite's 500 kB warning threshold (about 1.4 MB minified); the main application is code-split from it.

## Verification

- `npm test`: 25 game-domain, movement, palette, escape, fall, clay hit/escape, pause, and pointer-to-shot tests pass.
- `npm run build`: TypeScript check and Vite production build pass. Vite reports the known Phaser bundle size warning: about 1.4 MB minified (368 kB gzip).
- Browser review: title, Game A intro/flight/miss sky transition and restoration, Game B pair flight, pause/resume, and Game C clay launch/scale were opened in the live browser. The corrected clay target art displays in Game C. The browser console showed no errors or warnings.
- Visual captures were inspected in the browser during the review but were not saved as image files: the available browser capture tool returns viewable screenshots and has no local save operation. The source reference screenshots and atlas contact sheet remain under `docs/reference/`.

