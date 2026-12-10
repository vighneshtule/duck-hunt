import type { GameMode, ModeRules } from './types';

const PASS_LINE = [
  { fromRound: 1, hits: 6 },
  { fromRound: 11, hits: 7 },
  { fromRound: 13, hits: 8 },
  { fromRound: 15, hits: 9 },
  { fromRound: 20, hits: 10 },
] as const;

const PERFECT_BONUS = [
  { fromRound: 1, points: 10_000 },
  { fromRound: 11, points: 15_000 },
  { fromRound: 16, points: 20_000 },
  { fromRound: 21, points: 30_000 },
] as const;

export const MODE_RULES: Readonly<Record<GameMode, ModeRules>> = {
  A_ONE_DUCK: {
    targetsPerPresentation: 1,
    targetsPerRound: 10,
    shotsPerPresentation: 3,
    passLineByRound: PASS_LINE,
    scoreBands: [
      { fromRound: 1, points: 500 },
      { fromRound: 6, points: 800 },
      { fromRound: 11, points: 1_000 },
    ],
    perfectBonusByRound: PERFECT_BONUS,
    presentationDurationMs: 7_000,
    flightDurationMs: 5_200,
    escapeDurationMs: 1_400,
  },
  B_TWO_DUCKS: {
    targetsPerPresentation: 2,
    targetsPerRound: 10,
    shotsPerPresentation: 3,
    passLineByRound: PASS_LINE,
    scoreBands: [
      { fromRound: 1, points: 500 },
      { fromRound: 6, points: 800 },
      { fromRound: 11, points: 1_000 },
    ],
    perfectBonusByRound: PERFECT_BONUS,
    presentationDurationMs: 7_000,
    flightDurationMs: 5_200,
    escapeDurationMs: 1_400,
  },
  C_CLAY: {
    targetsPerPresentation: 2,
    targetsPerRound: 10,
    shotsPerPresentation: 3,
    passLineByRound: PASS_LINE,
    scoreBands: [
      { fromRound: 1, points: 1_000 },
      { fromRound: 6, points: 1_500 },
      { fromRound: 11, points: 2_000 },
    ],
    perfectBonusByRound: PERFECT_BONUS,
    presentationDurationMs: 7_000,
    flightDurationMs: 5_200,
    escapeDurationMs: 1_400,
  },
};

export function valueForRound<T extends { readonly fromRound: number }>(bands: readonly T[], round: number): T {
  let selected = bands[0];
  for (const band of bands) {
    if (band.fromRound > round) break;
    selected = band;
  }
  return selected;
}

export function presentationsPerRound(mode: GameMode): number {
  const rules = MODE_RULES[mode];
  return Math.ceil(rules.targetsPerRound / rules.targetsPerPresentation);
}

export function passLineForRound(mode: GameMode, round: number): number {
  return valueForRound(MODE_RULES[mode].passLineByRound, round).hits;
}

export function perfectBonusForRound(mode: GameMode, round: number): number {
  return valueForRound(MODE_RULES[mode].perfectBonusByRound, round).points;
}
