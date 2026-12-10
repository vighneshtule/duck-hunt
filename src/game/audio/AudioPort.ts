export type AudioCue =
  | 'zapper'
  | 'score'
  | 'scorePerfect'
  | 'pause'
  | 'gameOver'
  | 'fall'
  | 'duckQuack'
  | 'duckFlap'
  | 'duckDrop'
  | 'dogMiss'
  | 'dogBark'
  | 'clayShoot'
  | 'clayBreak';

export type AudioLoop = 'duckFlapLoop' | 'clayFlyLoop';

export interface AudioPort {
  play(cue: AudioCue): void;
  startLoop(loop: AudioLoop): void;
  stopLoop(loop: AudioLoop): void;
  pauseAll(): void;
  resumeAll(): void;
  stopAll(): void;
}
