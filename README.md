# Duck Hunt browser adaptation

A playable Duck Hunt inspired browser adaptation built with React, TypeScript, Vite, and Phaser. The app uses the supplied authorized sprites, logo, reticle, and 15 WAV effects/loops. Reference screenshots are kept under `docs/reference` and are never rendered as gameplay screens.

**[Open the GitHub repository](https://github.com/vighneshtule/duck-hunt)** · The site header displays the current public star count from the GitHub REST API (cached in the browser for 15 minutes). A subtle CRT-inspired layer remains enabled for the retro presentation.

## Run locally

```sh
npm install
npm run dev
```

Create a production bundle with `npm run build` and preview it with `npm run preview`.

## Controls

- Click or tap the playfield to shoot.
- Each accepted shot gives the full game viewport a brief camera kick. The effect respects the device's reduced-motion preference.
- Press Escape to pause/resume during play.
- Press Space to continue after a cleared round or return to the menu after game over.

## Modes and rules

- **Game A:** one duck per presentation.
- **Game B:** two independent ducks per presentation.
- **Game C:** two receding clay targets per presentation; this mode starts directly with the clay targets.

Each round contains ten targets (ten single presentations in Game A and five pairs in Games B/C), with three shots per presentation. Pass lines, score bands, color multipliers, and perfect-round bonuses are configurable in `src/game/rules.ts`. Verified rule sources and implementation timing assumptions are recorded in [the implementation review](docs/implementation-plan.md).

Best scores are stored per mode in browser local storage. If storage is blocked or malformed, the game continues with in-memory defaults.

## Audio

The WAV event map, durations, mix levels, and loop lifetimes are listed in [the audio manifest](docs/audio-manifest.md). The supplied folder contains effects and loops but no separate music track.

## Visual assets

The authorized sprite atlas is preserved at `public/assets/sprites/source/authorized-sprite-sheet.png`; transparent duck and dog frames are extracted beside it. The supplied crosshair image is used as the aiming reticle. The supplied title wordmark is used in the site header and the duck sprite is the browser tab icon. The title GIF and field screenshots remain under `docs/reference` for visual comparison only.
