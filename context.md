# DUCK HUNT — BROWSER GAME
## Software Requirements, Architecture and Technical Design Specification

**Project type:** Browser-based 2D arcade game  
**Reference game:** Nintendo Duck Hunt (1984/1985 release)  
**Target platform:** Desktop and mobile browsers  
**Proposed implementation:** React + TypeScript + Phaser  
**Document status:** Development specification  
**Audio playback:** Deferred to a later development phase

---

# DOCUMENT 1 — SOFTWARE REQUIREMENTS SPECIFICATION (SRS)

## 1. Project Overview

The objective is to develop a browser-based shooting game inspired by the classic Duck Hunt experience.

The game will reproduce the core gameplay loop, game modes, scoring, target behaviour, dog reactions, round progression and nostalgic visual presentation.

The browser version will use pointer input rather than the original NES Zapper hardware.

## 2. Project Goals

1. Recreate the classic arcade gameplay experience.
2. Support three game modes.
3. Reproduce the original gameplay flow and scoring behaviour as closely as practical.
4. Support mouse, touch and keyboard controls.
5. Maintain responsive rendering.
6. Save high scores and player settings locally.
7. Keep the architecture modular for future sound and feature additions.

## 3. Game Modes

### Game A — One Duck

- One duck appears at a time.
- The dog introduces the round.
- The duck flies around the screen.
- The player has three shots.
- A successful hit is counted.
- If the player misses, the duck escapes.
- The dog reacts to the outcome.
- A round consists of ten ducks.
- A minimum hit requirement determines whether the player advances.

### Game B — Two Ducks

- Two ducks appear together.
- The player has three shots for the pair.
- Both targets must be considered when resolving the shot group.
- The round advances according to the configured pass requirement.

### Game C — Clay Shooting

- Two clay targets appear together.
- Targets move away and appear to shrink.
- The player has three shots for the pair.
- Hitting a clay target produces a break effect.
- The round advances according to the configured pass requirement.

## 4. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-001 | Display title screen | Must |
| FR-002 | Allow game-mode selection | Must |
| FR-003 | Start and restart a game | Must |
| FR-004 | Display player score | Must |
| FR-005 | Display remaining shots | Must |
| FR-006 | Spawn targets according to game mode | Must |
| FR-007 | Support mouse shooting | Must |
| FR-008 | Detect target hits | Must |
| FR-009 | Resolve missed targets | Must |
| FR-010 | Display dog reactions | Must |
| FR-011 | Support round progression | Must |
| FR-012 | Display game-over screen | Must |
| FR-013 | Save high scores locally | Should |
| FR-014 | Support pause and resume | Should |
| FR-015 | Support touch controls | Should |
| FR-016 | Add audio playback | Later phase |

## 5. Non-Functional Requirements

- Target 60 FPS on supported desktop browsers.
- Avoid unnecessary memory allocation during the game loop.
- Keep game logic independent from UI components.
- Maintain consistent logical game coordinates across screen sizes.
- Prevent multiple hits from being registered against one target.
- Preserve high scores between browser sessions.
- Provide accessible menu navigation.
- Load assets efficiently.

## 6. Acceptance Criteria

The MVP is accepted when:

1. All three game modes can be started.
2. Each mode follows its configured target rules.
3. Each shot consumes no more than one ammunition unit.
4. A target can only be resolved once.
5. Score updates correctly.
6. Misses and successful hits produce the correct reaction state.
7. Round progression works.
8. Pause and resume preserve game state.
9. The game works at supported desktop and mobile resolutions.
10. No critical errors remain in the release test suite.

---

# DOCUMENT 2 — HIGH-LEVEL DESIGN (HLD)

## 1. Recommended Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React | Menus and settings |
| Language | TypeScript | Type safety |
| Build tool | Vite | Development and bundling |
| Game engine | Phaser | Rendering and game loop |
| Styling | CSS | Menu and responsive UI |
| Unit testing | Vitest | Logic testing |
| E2E testing | Playwright | Browser testing |
| Persistence | IndexedDB / localStorage | Settings and records |
| Version control | Git + GitHub | Source management |

Pin the Phaser version used by the project and validate its compatibility and security advisories before release.

## 2. Architecture

The application has two main layers:

### Application layer
- Main menu
- Mode selection
- Settings
- Game launch
- High-score presentation

### Game layer
- Scene management
- Target spawning
- Input handling
- Collision detection
- Scoring
- Dog behaviour
- Round management
- HUD rendering

## 3. Architecture Diagram

```mermaid
flowchart TD
    A[Browser] --> B[React Application]
    B --> C[Main Menu]
    B --> D[Settings]
    B --> E[Phaser Game Runtime]
    E --> F[Scene Manager]
    F --> G[Game State Machine]
    F --> H[Input Manager]
    F --> I[Target Director]
    F --> J[Dog Director]
    F --> K[HUD Presenter]
    I --> L[Duck Entity]
    I --> M[Clay Entity]
    H --> N[Shot Resolver]
    N --> O[Score Service]
    O --> P[Round Manager]
    P --> G
    D --> Q[Local Storage]
    O --> Q
```

## 4. Scene Structure

Recommended Phaser scenes:

- BootScene
- PreloadScene
- TitleScene
- GameplayScene
- PauseScene
- ResultsScene

The gameplay scene should contain separate systems for targets, shooting, scoring, dog behaviour and HUD updates.

---

# DOCUMENT 3 — DATA FLOW DIAGRAM (DFD)

## Level 0 — Context Diagram

```mermaid
flowchart LR
    Player -->|Input and menu selection| Game[Duck Hunt Browser Game]
    Game -->|Visual feedback and score| Player
    Game <-->|Saved preferences and records| Storage[(Browser Storage)]
```

## Level 1 — Game Data Flow

```mermaid
flowchart TD
    A[Player Input] --> B[Input Manager]
    B --> C[Game State Validation]
    C --> D[Shot Resolver]
    D --> E[Target Hit Detection]
    E --> F[Score Service]
    E --> G[Miss Resolver]
    F --> H[HUD Update]
    G --> H
    F --> I[Round Manager]
    G --> I
    I --> J[Next Round or Game Over]
    J --> K[Results Display]
    K --> L[(Local Storage)]
```

## Data Stores

| Store | Contents |
|---|---|
| D1 | Player preferences |
| D2 | High-score records |
| D3 | Current game state |
| D4 | Asset metadata |

---

# DOCUMENT 4 — LOW-LEVEL DESIGN (LLD)

## 1. Core Modules

| Module | Responsibility |
|---|---|
| GameStateMachine | Controls game states |
| InputManager | Mouse, touch and keyboard input |
| TargetDirector | Spawns and manages targets |
| DuckEntity | Duck animation and movement |
| ClayEntity | Clay movement and hit behaviour |
| DogDirector | Dog animation and reactions |
| ShotResolver | Shot and hit resolution |
| ScoreService | Score calculation |
| RoundManager | Round and pass-line progression |
| HUDPresenter | Score, shots and round display |
| AssetRegistry | Asset loading and metadata |
| AudioPort | Future sound-event interface |

## 2. Game State Machine

```mermaid
stateDiagram-v2
    [*] --> BOOT
    BOOT --> TITLE
    TITLE --> INTRO
    INTRO --> READY
    READY --> PLAYING
    PLAYING --> RESOLVING
    RESOLVING --> REACTION
    REACTION --> PLAYING
    REACTION --> ROUND_RESULT
    ROUND_RESULT --> READY
    ROUND_RESULT --> GAME_OVER
    PLAYING --> PAUSED
    PAUSED --> PLAYING
    GAME_OVER --> TITLE
```

## 3. Type Definitions

```typescript
type Mode =
  | 'A_ONE_DUCK'
  | 'B_TWO_DUCKS'
  | 'C_CLAY';

type GameState =
  | 'BOOT'
  | 'TITLE'
  | 'INTRO'
  | 'READY'
  | 'PLAYING'
  | 'RESOLVING'
  | 'REACTION'
  | 'ROUND_RESULT'
  | 'PAUSED'
  | 'GAME_OVER';

interface TargetRuntime {
  id: string;
  kind: 'DUCK' | 'CLAY';
  active: boolean;
  resolved: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hitRadius: number;
  spawnedAtMs: number;
  expiresAtMs: number;
}

interface ShotGroup {
  groupId: string;
  targetIds: string[];
  shotsRemaining: number;
  resolvedTargetIds: string[];
}

interface RunState {
  mode: Mode;
  state: GameState;
  round: number;
  score: number;
  presentationsCompleted: number;
  hitsThisRound: number;
  passLine: number;
  currentShotGroup?: ShotGroup;
}
```

## 4. Important Game Logic Rules

- A shot is accepted only while the game is in PLAYING state.
- One accepted shot consumes one ammunition unit.
- A target can only be hit once.
- A resolved target cannot score again.
- Game A uses one target per presentation.
- Game B and Game C use two targets per shot group.
- Game B and Game C have three shots for the pair.
- Pausing must freeze gameplay timers.
- Resuming must restore the remaining time.
- Score tables and pass-line rules must be configurable data, not hard-coded throughout the game.

## 5. Shooting Algorithm

```text
ON FIRE INPUT:

1. Check whether the game is PLAYING.
2. Check whether ammunition remains.
3. Convert pointer coordinates into game coordinates.
4. Consume one shot.
5. Find active targets intersecting the shot point.
6. If a target is found:
      Mark it resolved.
      Award score once.
      Trigger hit reaction.
7. Otherwise:
      Register a miss.
8. Update HUD.
9. Check whether the shot group is complete.
10. Resolve group and round progression if required.
```

---

# DOCUMENT 5 — UI/UX SPECIFICATION

## 1. Title Screen

Required elements:

- Game title/logo area
- Game A selection
- Game B selection
- Game C selection
- Selection indicator
- Start instruction
- High-score area

## 2. Gameplay Screen

Required elements:

- Main field background
- Targets
- Dog character
- Shooting feedback
- Score
- Round number
- Remaining ammunition
- Hit indicators
- Pause control

## 3. Pause Screen

- Resume
- Restart
- Return to title

## 4. Round Result Screen

- Round result
- Hit count
- Miss count
- Score
- Pass/fail status
- Continue or game-over transition

## 5. Responsive Behaviour

Desktop:
- Preserve the original-style landscape composition.
- Use a stable logical resolution.
- Scale the game uniformly.

Mobile:
- Use landscape orientation where practical.
- Support touch shooting.
- Avoid controls overlapping the playfield.
- Preserve target hit accuracy after scaling.

---

# DOCUMENT 6 — CHARACTER AND ASSET SPECIFICATION

**Rights note:** The following describes the original game's character roles and behaviours. Exact Nintendo sprites, artwork, logos and extracted assets must only be used with appropriate permission. Otherwise, create original replacement artwork.

## Character 1 — Hunting Dog

Required animation states:

1. Idle / sniffing
2. Search movement
3. Bark / duck flush
4. Jump into thicket
5. Successful catch / duck reveal
6. Laughing reaction
7. Return / transition

Technical requirements:
- Separate animation states.
- Consistent sprite pivot.
- Explicit hitbox configuration.
- Animation events connected to game state transitions.

## Character 2 — Standard Duck

Required states:

1. Launch
2. Flying upward
3. Flying downward
4. Flying left
5. Flying right
6. Turning
7. Hit reaction
8. Falling
9. Escape

## Character 3 — Blue Bonus Duck

- Same broad movement states as standard duck.
- Distinct palette and bonus-score configuration.
- Separate asset identity.
- Scoring defined through configuration.

## Character 4 — Red Bonus Duck

- Same broad movement states as standard duck.
- Distinct palette and bonus-score configuration.
- Separate asset identity.
- Scoring defined through configuration.

## Character 5 — Clay Pigeon

Required states:

1. Launch
2. Receding movement
3. Scale reduction
4. Hit
5. Break effect
6. Escape

## Asset Metadata

Each asset should contain:

- Asset ID
- Display name
- File path
- Frame width and height
- Frame count
- Animation frame rate
- Pivot
- Hitbox
- License
- Source reference
- Approval status

Exact original frame dimensions and timings must be measured from authorised reference material rather than guessed.

---

# DOCUMENT 7 — BACKGROUND SPECIFICATION

## Background 1 — Title Screen

Elements:
- Logo area
- Menu options
- Selection indicator
- High-score area
- Background composition

## Background 2 — Duck Field

Elements:
- Sky
- Trees
- Shrubs / thicket
- Grass / ground
- HUD area

## Background 3 — Miss Sky State

- Alternate sky state used during the miss/escape sequence in Game A.
- Transition should be driven by the miss-resolution event.

## Background 4 — Clay Field

- Open shooting field
- Distant scenery
- Clay target launch region
- Target flight area

## Background 5 — Results State

- Round result information
- Score presentation
- Hit/miss summary
- Next-round or game-over transition

---

# DOCUMENT 8 — VISUAL EFFECTS REGISTER

| ID | Effect | Trigger |
|---|---|---|
| VFX-01 | Shooting flash | Shot |
| VFX-02 | Shot feedback | Shot input |
| VFX-03 | Hit reaction | Successful hit |
| VFX-04 | Duck fall | Duck hit |
| VFX-05 | Escape transition | Miss |
| VFX-06 | Dog laugh animation | Failed target |
| VFX-07 | Dog catch/show animation | Successful target |
| VFX-08 | Clay break | Clay hit |
| VFX-09 | HUD hit indicator | Target resolution |
| VFX-10 | Round transition | Round completion |
| VFX-11 | Score update | Score awarded |
| VFX-12 | Perfect-round presentation | Perfect round |

Each effect should have:
- Trigger event
- Duration
- Animation frames
- Layer order
- Screen position
- Completion callback

Exact original timings require reference capture analysis.

---

# DOCUMENT 9 — AUDIO EVENT REGISTER

**Audio playback is deferred.** This is an implementation event inventory, not a verified count of original Nintendo audio samples.

| ID | Sound event | Purpose |
|---|---|---|
| SFX-01 | Menu cursor | Menu navigation |
| SFX-02 | Menu confirm | Start selection |
| SFX-03 | Pause | Pause feedback |
| SFX-04 | Dog bark | Duck introduction |
| SFX-05 | Dog movement | Thicket movement |
| SFX-06 | Duck launch / wing flap | Duck movement |
| SFX-07 | Gunshot | Shooting |
| SFX-08 | Hit confirmation | Successful hit |
| SFX-09 | Miss / escape | Failed target |
| SFX-10 | Dog laugh | Miss reaction |
| SFX-11 | Dog catch / reveal | Successful reaction |
| SFX-12 | Bonus duck hit | Bonus target |
| SFX-13 | Clay launch | Clay shooting |
| SFX-14 | Clay break | Clay hit |
| SFX-15 | Target group complete | Pair resolution |
| SFX-16 | Score tally | Score presentation |
| SFX-17 | Perfect-round bonus | Perfect round |
| SFX-18 | Round advance | Next round |
| SFX-19 | Game over | End of game |
| SFX-20 | New record | High-score achievement |

The later audio implementation should use an event-based AudioPort interface so that gameplay code does not depend directly on audio playback.

---

# DOCUMENT 10 — TESTING AND QUALITY ASSURANCE

## Functional Test Cases

| ID | Test | Expected result |
|---|---|---|
| TC-001 | Open game | Title screen appears |
| TC-002 | Select Game A | Game A starts |
| TC-003 | Select Game B | Game B starts |
| TC-004 | Select Game C | Game C starts |
| TC-005 | Fire at target | One shot is consumed |
| TC-006 | Hit target | Score increases once |
| TC-007 | Shoot empty space | Miss is recorded |
| TC-008 | Exhaust ammunition | Shot group resolves |
| TC-009 | Pause game | Gameplay freezes |
| TC-010 | Resume game | Gameplay continues |
| TC-011 | Complete round | Round result appears |
| TC-012 | Fail pass line | Game-over flow occurs |
| TC-013 | Save high score | Record persists |
| TC-014 | Resize browser | Game scales correctly |
| TC-015 | Touch shooting | Correct target is tested |

## Edge Cases

- Multiple pointer events in one frame.
- Pointer outside the game canvas.
- Target already resolved.
- Shooting during pause.
- Target expiry and shot occurring in the same update.
- Browser tab becoming inactive.
- Browser resize during gameplay.
- Storage unavailable or corrupted.

## Release Gates

- All critical unit tests pass.
- All critical browser tests pass.
- No duplicate scoring.
- No negative ammunition count.
- No game-state deadlocks.
- No critical browser console errors.
- Asset licensing verified.
- Performance tested on target browsers.

---

# DOCUMENT 11 — PROJECT RISKS AND DECISIONS

| Risk | Mitigation |
|---|---|
| Copyright infringement | Use licensed or original assets |
| Incorrect gameplay timing | Measure authorised references |
| Pointer hit accuracy | Use logical-coordinate conversion |
| Mobile scaling problems | Test multiple aspect ratios |
| Duplicate hit registration | Resolve targets atomically |
| Performance drops | Pool reusable game objects |
| Browser storage failure | Handle unavailable storage |
| Audio implementation delay | Keep AudioPort as a stub |

## Important Technical Limitation

A mouse or touchscreen cannot reproduce the original NES Zapper's CRT-based optical sensing. The browser version should be described as a browser adaptation of the shooting mechanic, not a hardware-identical implementation.

## Reference Sources

1. Original Duck Hunt instruction manual:
   https://www.world-of-nintendo.com/manuals/nes/duck_hunt.shtml

2. Nintendo Intellectual Property and Piracy FAQ:
   https://en-americas-support.nintendo.com/app/answers/detail/a_id/55888/~/intellectual-property-&-piracy-faq

3. Phaser documentation:
   https://phaser.io/oss/docs/

4. MDN Pointer Events:
   https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events

5. U.S. Copyright Office — Video Games:
   https://www.copyright.gov/register/tx-games.html

---

# END OF SPECIFICATION