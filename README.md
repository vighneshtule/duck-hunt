# Duck Hunt

A nostalgic browser-based arcade adaptation inspired by the classic Duck Hunt experience. Built with **React**, **TypeScript**, **Vite**, and **Phaser**, the project brings the shooting-gallery gameplay to the web with three game modes, pixel-art visuals, sound effects, and a subtle CRT-inspired presentation.

<p align="center">
  <a href="https://duck-hunt-gules.vercel.app/"><strong>▶ Play the live game</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/vighneshtule/duck-hunt">View source on GitHub</a>
</p>

## Overview

Choose a game mode, aim at the targets, and see how accurately you can complete each round. The game is designed as a self-contained browser experience; no account or backend service is required to play.

## Features

- **Three game modes**
  - **Game A — One Duck:** track and shoot one duck at a time.
  - **Game B — Two Ducks:** handle two independent ducks in each presentation.
  - **Game C — Clay Shooting:** aim at two receding clay targets.
- **Classic-style round structure:** ten targets per round, with three shots available per presentation.
- **Scoring and bonuses:** score bands, color multipliers, pass lines, and perfect-round bonuses are defined in the game rules.
- **Local high scores:** best scores are saved separately for each mode in browser local storage.
- **Retro presentation:** pixel-art characters, a supplied aiming reticle, and a restrained CRT-inspired visual layer.
- **Sound effects:** gameplay audio is mapped through the project's WAV asset manifest.
- **Reduced-motion awareness:** motion effects respect the device's reduced-motion preference.
- **Graceful storage fallback:** gameplay can continue with in-memory defaults if browser storage is unavailable.

## Play online

**Live deployment:** https://duck-hunt-gules.vercel.app/

## Controls

| Action | Control |
| --- | --- |
| Shoot | Click or tap the playfield |
| Pause / resume | `Escape` |
| Continue after a cleared round | `Space` |
| Return to the menu after game over | `Space` |

## Game rules at a glance

| Mode | Targets in each presentation | Presentations per round | Shots per presentation |
| --- | ---: | ---: | ---: |
| Game A | 1 duck | 10 | 3 |
| Game B | 2 ducks | 5 | 3 |
| Game C | 2 clay targets | 5 | 3 |

Each round contains ten targets in total. Detailed scoring values, pass lines, color multipliers, and perfect-round bonus rules are maintained in [`src/game/rules.ts`](src/game/rules.ts). Implementation notes and rule references are documented in [`docs/implementation-plan.md`](docs/implementation-plan.md).

## Tech stack

- **React 19** — application UI
- **TypeScript** — typed application and game code
- **Vite** — development server and production build
- **Phaser 4** — game rendering and interaction
- **Node.js test runner** — automated project tests

## Run locally

### Prerequisites

- Node.js (use a current LTS release)
- npm

### Setup

```bash
git clone https://github.com/vighneshtule/duck-hunt.git
cd duck-hunt
npm install
npm run dev
```

Vite will print the local development URL in the terminal.

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Run the TypeScript check and create the production build |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the automated test suite |

## Project notes

- The original sprite atlas is preserved at `public/assets/sprites/source/authorized-sprite-sheet.png`; extracted transparent character frames are stored alongside the source assets.
- The supplied title artwork, crosshair, and WAV audio assets are used by the application.
- Reference screenshots and the title GIF are kept under `docs/reference` for visual comparison; they are not used as gameplay screens.
- Audio asset mappings, durations, mix levels, and loop lifetimes are documented in [`docs/audio-manifest.md`](docs/audio-manifest.md).

## Acknowledgements and disclaimer

This is an independent fan-made browser project created for learning and portfolio purposes. It is not affiliated with, endorsed by, or sponsored by Nintendo. Duck Hunt and its associated original characters and intellectual property belong to their respective rights holders. Project assets are included on the basis of the authorization/provenance associated with the supplied asset collection.

## Contributing

Bug reports, suggestions, and improvements are welcome. Before opening a pull request, run:

```bash
npm test
npm run build
```

Please keep changes focused and avoid committing generated output, local environment files, credentials, or dependency directories.

## License

No open-source license has been declared for this repository. Unless a license is added, all rights are reserved by the repository owner; do not assume the source code or bundled assets may be reused or redistributed.
