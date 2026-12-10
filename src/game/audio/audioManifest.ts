export interface AudioAssetManifestEntry {
  readonly file: string;
  readonly assetKey: string;
  readonly durationSeconds: number;
  readonly behavior: 'one-shot' | 'loop';
  readonly volume: number;
  readonly starts: string;
  readonly stops: string;
}

export const AUDIO_MANIFEST = {
  zapper: { file: 'zapper_gun.wav', assetKey: 'sfx-zapper', durationSeconds: 2.101, behavior: 'one-shot', volume: 0.38, starts: 'Each accepted shot', stops: 'Natural end; overlapping shots may layer' },
  score: { file: 'score.wav', assetKey: 'sfx-score', durationSeconds: 0.209, behavior: 'one-shot', volume: 0.5, starts: 'Each target hit or cleared non-perfect round', stops: 'Natural end' },
  scorePerfect: { file: 'score_perfect.wav', assetKey: 'sfx-score-perfect', durationSeconds: 1.434, behavior: 'one-shot', volume: 0.62, starts: 'Perfect round result', stops: 'Natural end' },
  pause: { file: 'pause.wav', assetKey: 'sfx-pause', durationSeconds: 0.411, behavior: 'one-shot', volume: 0.55, starts: 'Pause transition', stops: 'Natural end' },
  gameOver: { file: 'game_over.wav', assetKey: 'sfx-game-over', durationSeconds: 5.696, behavior: 'one-shot', volume: 0.65, starts: 'Failed pass line', stops: 'Natural end or scene shutdown' },
  fall: { file: 'fall.wav', assetKey: 'sfx-fall', durationSeconds: 1.617, behavior: 'one-shot', volume: 0.52, starts: 'Duck hit', stops: 'Natural end' },
  duckQuack: { file: 'duck_quack.wav', assetKey: 'sfx-duck-quack', durationSeconds: 0.157, behavior: 'one-shot', volume: 0.42, starts: 'Duck presentation start', stops: 'Natural end' },
  duckFlap: { file: 'duck_flap.wav', assetKey: 'sfx-duck-flap', durationSeconds: 0.134, behavior: 'one-shot', volume: 0.3, starts: 'Duck presentation start', stops: 'Natural end' },
  duckFlapLoop: { file: 'duck_flap_loop.wav', assetKey: 'sfx-duck-flap-loop', durationSeconds: 0.798, behavior: 'loop', volume: 0.17, starts: 'Active duck presentation begins', stops: 'Every duck in group hit/escaped, timer expiry, pause or scene shutdown' },
  duckDrop: { file: 'duck_drop.wav', assetKey: 'sfx-duck-drop', durationSeconds: 0.242, behavior: 'one-shot', volume: 0.45, starts: 'Duck hit/fall starts', stops: 'Natural end' },
  dogMiss: { file: 'dog_miss.wav', assetKey: 'sfx-dog-miss', durationSeconds: 1.445, behavior: 'one-shot', volume: 0.58, starts: 'Miss reaction', stops: 'Natural end' },
  dogBark: { file: 'dog_bark.wav', assetKey: 'sfx-dog-bark', durationSeconds: 0.718, behavior: 'one-shot', volume: 0.52, starts: 'Dog intro and successful catch reaction', stops: 'Natural end' },
  clayShoot: { file: 'clay_shoot.wav', assetKey: 'sfx-clay-shoot', durationSeconds: 0.098, behavior: 'one-shot', volume: 0.5, starts: 'Clay pair launch', stops: 'Natural end' },
  clayFlyLoop: { file: 'clay_fly.wav', assetKey: 'sfx-clay-fly', durationSeconds: 5.333, behavior: 'loop', volume: 0.22, starts: 'Active clay presentation begins', stops: 'Both targets hit/escaped, timer expiry, pause or scene shutdown' },
  clayBreak: { file: 'clay_break.wav', assetKey: 'sfx-clay-break', durationSeconds: 0.261, behavior: 'one-shot', volume: 0.58, starts: 'Clay target hit', stops: 'Natural end' },
} as const satisfies Record<string, AudioAssetManifestEntry>;
