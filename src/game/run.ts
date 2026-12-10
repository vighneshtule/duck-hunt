import { MODE_RULES, passLineForRound, perfectBonusForRound, presentationsPerRound, valueForRound } from './rules';
import type { GameMode, RunState, ShotResult, Target, TargetPosition } from './types';

export function createRun(mode: GameMode): RunState {
  return {
    mode,
    phase: 'READY',
    pausedFrom: null,
    round: 1,
    score: 0,
    presentationsCompleted: 0,
    hitsThisRound: 0,
    missesThisRound: 0,
    perfectBonus: 0,
    currentGroup: null,
  };
}

export function beginPresentation(run: RunState, targets: readonly Target[]): RunState {
  const rules = MODE_RULES[run.mode];
  if (run.phase !== 'READY' || targets.length !== rules.targetsPerPresentation) return run;
  if (targets.some((target) => target.resolved) || new Set(targets.map((target) => target.id)).size !== targets.length) return run;
  return {
    ...run,
    phase: 'PLAYING',
    currentGroup: { targets, shotsRemaining: rules.shotsPerPresentation, hits: 0 },
  };
}

export function beginIntroduction(run: RunState): RunState {
  return run.phase === 'READY' ? { ...run, phase: 'INTRO' } : run;
}

export function finishIntroduction(run: RunState): RunState {
  return run.phase === 'INTRO' ? { ...run, phase: 'READY' } : run;
}

/** Copy only live position data into the run; never accept presentation-side resolution flags. */
export function updateTargetPositions(run: RunState, positions: readonly TargetPosition[]): RunState {
  const group = run.currentGroup;
  if (run.phase !== 'PLAYING' || !group || positions.length === 0) return run;
  const byId = new Map(positions.map((position) => [position.id, position]));
  let changed = false;
  const targets = group.targets.map((target) => {
    const position = byId.get(target.id);
    if (!position || target.resolved) return target;
    changed = changed || target.x !== position.x || target.y !== position.y || target.hitRadius !== (position.hitRadius ?? target.hitRadius);
    return {
      ...target,
      x: position.x,
      y: position.y,
      hitRadius: position.hitRadius ?? target.hitRadius,
      vx: position.vx ?? target.vx,
      vy: position.vy ?? target.vy,
      ageMs: position.ageMs ?? target.ageMs,
    };
  });
  if (!changed) return run;
  return { ...run, currentGroup: { ...group, targets } };
}

export function escapeTarget(run: RunState, targetId: string): RunState {
  const group = run.currentGroup;
  if ((run.phase !== 'PLAYING' && run.phase !== 'RESOLVING') || !group) return run;
  const target = group.targets.find((candidate) => candidate.id === targetId);
  if (!target || target.resolved) return run;
  const targets = group.targets.map((candidate) => candidate.id === targetId ? { ...candidate, resolved: true } : candidate);
  const complete = targets.every((candidate) => candidate.resolved);
  return {
    ...run,
    phase: complete ? 'RESOLVING' : run.phase,
    currentGroup: {
      ...group,
      targets,
    },
  };
}

export function fireShot(run: RunState, x: number, y: number): ShotResult {
  const group = run.currentGroup;
  if (run.phase !== 'PLAYING') return { run, accepted: false, hitTargetId: null, reason: 'NOT_PLAYING' };
  if (!group) return { run, accepted: false, hitTargetId: null, reason: 'NO_ACTIVE_GROUP' };
  if (group.shotsRemaining <= 0) return { run, accepted: false, hitTargetId: null, reason: 'NO_AMMO' };

  const target = group.targets.find((candidate) => {
    if (candidate.resolved) return false;
    const dx = x - candidate.x;
    const dy = y - candidate.y;
    return dx * dx + dy * dy <= candidate.hitRadius * candidate.hitRadius;
  });

  const targets = target
    ? group.targets.map((candidate) => candidate.id === target.id ? { ...candidate, resolved: true } : candidate)
    : group.targets;
  const hits = group.hits + Number(Boolean(target));
  const basePoints = valueForRound(MODE_RULES[run.mode].scoreBands, run.round).points;
  const colorBonus = run.mode !== 'C_CLAY' && target?.palette === 'BLUE' ? 2 : run.mode !== 'C_CLAY' && target?.palette === 'RED' ? 3 : 1;
  const targetPoints = target?.scoreValue ?? basePoints * colorBonus;
  const shotsRemaining = group.shotsRemaining - 1;
  const complete = shotsRemaining === 0 || targets.every((candidate) => candidate.resolved);
  return {
    run: {
      ...run,
      phase: complete ? 'RESOLVING' : run.phase,
      score: run.score + (target ? targetPoints : 0),
      hitsThisRound: run.hitsThisRound + Number(Boolean(target)),
      currentGroup: { ...group, targets, shotsRemaining, hits },
    },
    accepted: true,
    hitTargetId: target?.id ?? null,
  };
}

export function pauseRun(run: RunState): RunState {
  if (run.phase !== 'PLAYING' && run.phase !== 'RESOLVING' && run.phase !== 'REACTION') return run;
  return { ...run, phase: 'PAUSED', pausedFrom: run.phase };
}

export function resumeRun(run: RunState): RunState {
  if (run.phase !== 'PAUSED' || !run.pausedFrom) return run;
  return { ...run, phase: run.pausedFrom, pausedFrom: null };
}

export function resolvePresentation(run: RunState): RunState {
  if ((run.phase !== 'PLAYING' && run.phase !== 'RESOLVING') || !run.currentGroup) return run;
  const misses = run.currentGroup.targets.length - run.currentGroup.hits;
  return {
    ...run,
    phase: 'REACTION',
    presentationsCompleted: run.presentationsCompleted + 1,
    missesThisRound: run.missesThisRound + misses,
    currentGroup: null,
  };
}

export interface ReactionAdvance {
  readonly run: RunState;
  readonly roundComplete: boolean;
  readonly passed: boolean;
  readonly perfect: boolean;
  readonly bonusAwarded: number;
}

export function advanceAfterReaction(run: RunState): ReactionAdvance {
  if (run.phase !== 'REACTION') return { run, roundComplete: false, passed: false, perfect: false, bonusAwarded: 0 };
  const roundComplete = run.presentationsCompleted >= presentationsPerRound(run.mode);
  if (!roundComplete) return { run: { ...run, phase: 'READY' }, roundComplete: false, passed: false, perfect: false, bonusAwarded: 0 };

  const rules = MODE_RULES[run.mode];
  const perfect = run.missesThisRound === 0 && run.hitsThisRound === rules.targetsPerRound;
  const bonusAwarded = perfect ? perfectBonusForRound(run.mode, run.round) : 0;
  const passed = run.hitsThisRound >= passLineForRound(run.mode, run.round);
  return {
    run: {
      ...run,
      phase: passed ? 'ROUND_RESULT' : 'GAME_OVER',
      score: run.score + bonusAwarded,
      perfectBonus: run.perfectBonus + bonusAwarded,
    },
    roundComplete: true,
    passed,
    perfect,
    bonusAwarded,
  };
}

export function beginNextRound(run: RunState): RunState {
  if (run.phase !== 'ROUND_RESULT') return run;
  return {
    ...run,
    phase: 'READY',
    round: run.round + 1,
    presentationsCompleted: 0,
    hitsThisRound: 0,
    missesThisRound: 0,
    currentGroup: null,
  };
}
