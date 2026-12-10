# Duck Hunt reference measurements

## Measurement source and method

Measurements below were read from the supplied native-size gameplay captures in `docs/reference/screens/` (not from a rendered reference image in the game). They are approximate object bounds measured against the image pixels; irregular foliage and pixel edges can vary by about 3–5 px. The `fly.png` capture is 633 × 479. Scene design coordinates use 640 × 500, so the conversion is `x × 640/633` and `y × 500/479`. Phaser retains its 256 × 240 logical surface and maps scene design coordinates into it through `SCREEN.designScaleX/Y`.

## Fly scene landmarks

| Landmark | Measured in `fly.png` (x, y, w, h) | 640 × 500 design estimate | Notes |
|---|---:|---:|---|
| Main tree canopy bounds | (18, 52, 143, 174) | (18, 54, 145, 182) | Four rounded leaf masses; dark outline and light upper leaves |
| Main trunk / branches | (25, 89, 113, 226) | (25, 93, 114, 236) | Main trunk centered near x=90; branches spread toward both sides |
| Distant bush | (480, 247, 77, 70) | (485, 258, 78, 73) | Right edge around x=557; grass masks its base |
| Grass horizon | y=300–309 | y=313–323 | Irregular top, approximately y=315 design |
| Ground boundary | y=375–378 | y=391–395 | Reference composition's soil starts at y≈393 |
| HUD round label | (61, 394, 59, 20) | (62, 411, 60, 21) | Left-aligned above ammo box |
| HUD panel tops | y=422 | y=440 | Ammo x≈54, HIT x≈153, score x≈466 |
| HUD panel bottom | y=467 | y=488 | Keep a narrow lower margin |
| Flying duck examples | about 42 × 43 | about 42 × 45 | Sprite appearance includes transparent frame margins |

The current scene uses `HUD.groundTop = 393`, `panelTop = 440`, and screenshot-derived round and panel content offsets in `DuckHuntScene.ts`. Tree canopy masses are placed across the measured x≈18–161, y≈52–265 region; trunk terminates just above the grass horizon. The bush, grass horizon, soil boundary, and HUD use the same measured composition.

## Dog resting / introduction capture

`entry.png` is 636 × 495. The resting dog silhouette spans approximately x=152–305 and y=307–386 (about 153 × 79 px, including its pose). Normalized to the 640 × 500 design this is x=153–307, y=310–390. The scene uses the existing dog atlas poses at a 2.35 scale, walks the dog into the lower center, and layers it below the foreground grass. The custom sniff frames are original matching pixel art because the supplied atlas has no distinct sniff pose.

## Title capture

`menu.png` is 652 × 499. The title artwork is kept as a rebuilt menu using its supplied logo and text assets rather than a complete screenshot. Its display canvas uses 640 × 500; menu elements are positioned as percentages to preserve alignment at smaller viewports.

## Comparison caveat

Gameplay background tiles are reconstructed from the reference colors and measured silhouettes. They are not recovered NES background tiles. Measurements describe the supplied captures and do not establish original ROM camera or animation timing.
