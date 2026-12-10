# Duck frame atlas audit

The supplied duck atlas was extracted into individual transparent frames and reviewed in `docs/reference/duck-frame-contact.png`. All palettes (standard, blue, red) have corresponding frame indices 0–10. The `duckAnimationManifest.ts` table selects these atlas indices; timing currently advances a frame every 85 ms, while direction changes blend body rotation over 180 ms.

| Animation | Frame sequence | Direction / use | Audit note |
|---|---|---|---|
| `FLY_UP` | 6 → 7 → 8 | Steep, upward flight | Closest upright flight cycle in the atlas |
| `FLY_DOWN` | 6 → 7 → 8 | Descending flight | Same cycle, vertically flipped only for near-vertical descent |
| `FLY_LEFT` | 0 → 1 → 2 | Horizontal left | Side-flight cycle, horizontally flipped |
| `FLY_RIGHT` | 0 → 1 → 2 | Horizontal right | Side-flight cycle in source orientation |
| `FLY_DIAGONAL` | 3 → 4 → 5 | Steep diagonal | Closest diagonal / turning poses |
| `TURN` | 2 → 4 → 7 | Direction transition | Blend rotation while displaying nearby poses; no dedicated turn sequence exists |
| `HIT` | 9 → 10 | Hit reaction | Short available reaction cycle before the falling presentation |
| `FALL` | 9 → 10 | Falling | Reuses the hit poses and rotates the duck through the landing sequence |
| `ESCAPE` | 6 → 7 → 8 | Climbing escape | Keeps wings cycling during a continuous outward flight |

## Approximation and asymmetry

The atlas has eleven poses for each palette, not independent drawings for every direction. Horizontal flipping reuses the side cycle, and a vertical flip reuses the upright cycle for a straight descent. These operations also flip small asymmetric details (head/beak marks), so they are approximations. Diagonal and turning motion combine the closest available drawings with a smoothed rotation; there are no distinct landing or multi-frame fall poses. Palette index alignment was checked in the generated contact sheet. The scene assigns a separate `DuckEntity` to every target, so each duck owns its own frame clock.

No original-ROM frame timing is claimed. Frame duration and turn blend are game tuning values.
