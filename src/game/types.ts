export type GameMode = 'A_ONE_DUCK' | 'B_TWO_DUCKS' | 'C_CLAY';

export type GamePhase =
  | 'TITLE'
  | 'INTRO'
  | 'READY'
  | 'PLAYING'
  | 'RESOLVING'
  | 'REACTION'
  | 'ROUND_RESULT'
  | 'PAUSED'
  | 'GAME_OVER';

export type TargetKind = 'DUCK' | 'CLAY';
export type DuckPalette = 'STANDARD' | 'BLUE' | 'RED';

export interface Target {
  readonly id: string;
  readonly kind: TargetKind;
  readonly x: number;
  readonly y: number;
  readonly hitRadius: number;
  readonly resolved: boolean;
  readonly vx?: number;
  readonly vy?: number;
  readonly ageMs?: number;
  readonly scoreValue?: number;
  readonly palette?: DuckPalette;
}

export interface ModeRules {
  readonly targetsPerPresentation: number;
  readonly targetsPerRound: number;
  readonly shotsPerPresentation: number;
  readonly passLineByRound: readonly { readonly fromRound: number; readonly hits: number }[];
  readonly scoreBands: readonly { readonly fromRound: number; readonly points: number }[];
  readonly perfectBonusByRound: readonly { readonly fromRound: number; readonly points: number }[];
  readonly presentationDurationMs: number;
  readonly flightDurationMs: number;
  readonly escapeDurationMs: number;
}

export interface ShotGroup {
  readonly targets: readonly Target[];
  readonly shotsRemaining: number;
  readonly hits: number;
}

export interface RunState {
  readonly mode: GameMode;
  readonly phase: GamePhase;
  readonly pausedFrom: GamePhase | null;
  readonly round: number;
  readonly score: number;
  readonly presentationsCompleted: number;
  readonly hitsThisRound: number;
  readonly missesThisRound: number;
  readonly perfectBonus: number;
  readonly currentGroup: ShotGroup | null;
}

export interface ShotResult {
  readonly run: RunState;
  readonly accepted: boolean;
  readonly hitTargetId: string | null;
  readonly reason?: 'NOT_PLAYING' | 'NO_AMMO' | 'NO_ACTIVE_GROUP';
}

export interface TargetPosition {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly hitRadius?: number;
  readonly vx?: number;
  readonly vy?: number;
  readonly ageMs?: number;
}
