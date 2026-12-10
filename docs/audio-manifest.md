# Supplied audio event manifest

Durations are measured from the supplied WAV files. The folder contains sound effects and two loops; it does not contain a separate background music track. Volume values are initial browser mix settings and can be tuned centrally in `src/game/audio/audioManifest.ts`.

| File | Event | Duration | Playback | Volume | Starts | Stops |
|---|---|---:|---|---:|---|---|
| `zapper_gun.wav` | Accepted shot | 2.101 s | One-shot, may layer | 0.38 | Each accepted shot | Natural end or scene shutdown |
| `score.wav` | Score | 0.209 s | One-shot | 0.50 | Target hit or ordinary round clear | Natural end |
| `score_perfect.wav` | Perfect round | 1.434 s | One-shot | 0.62 | Perfect round result | Natural end |
| `pause.wav` | Pause | 0.411 s | One-shot | 0.55 | Pause transition | Natural end |
| `game_over.wav` | Game over | 5.696 s | One-shot | 0.65 | Failed pass line | Natural end or scene shutdown |
| `fall.wav` | Duck hit | 1.617 s | One-shot | 0.52 | Duck hit/fall | Natural end |
| `duck_quack.wav` | Duck call | 0.157 s | One-shot | 0.42 | Duck presentation begins | Natural end |
| `duck_flap.wav` | Duck flap accent | 0.134 s | One-shot | 0.30 | Duck presentation begins | Natural end |
| `duck_flap_loop.wav` | Duck flight | 0.798 s | Loop | 0.17 | Active duck presentation | Group resolved, expiry, pause or scene shutdown |
| `duck_drop.wav` | Duck drop | 0.242 s | One-shot | 0.45 | Duck hit/fall | Natural end |
| `dog_miss.wav` | Dog miss reaction | 1.445 s | One-shot | 0.58 | Miss reaction | Natural end |
| `dog_bark.wav` | Dog bark | 0.718 s | One-shot | 0.52 | Dog introduction and successful catch | Natural end |
| `clay_shoot.wav` | Clay launch | 0.098 s | One-shot | 0.50 | Clay pair presentation begins | Natural end |
| `clay_fly.wav` | Clay flight | 5.333 s | Loop | 0.22 | Active clay presentation | Group resolved, expiry, pause or scene shutdown |
| `clay_break.wav` | Clay break | 0.261 s | One-shot | 0.58 | Clay target hit | Natural end |

`PhaserAudioPort` implements the `AudioPort` contract. One-shots use Phaser's sound manager and can overlap; persistent loop instances are stopped at presentation boundaries and paused/resumed with the scene.
