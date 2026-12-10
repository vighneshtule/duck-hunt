import type { GameMode } from './types';

const STORAGE_KEY = 'field-test.high-scores.v1';
export type HighScores = Record<GameMode, number>;

const EMPTY_SCORES: HighScores = {
  A_ONE_DUCK: 0,
  B_TWO_DUCKS: 0,
  C_CLAY: 0,
};

export function loadHighScores(): HighScores {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_SCORES };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_SCORES };

    return Object.fromEntries(
      Object.keys(EMPTY_SCORES).map((mode) => {
        const value = (parsed as Record<string, unknown>)[mode];
        return [mode, typeof value === 'number' && Number.isFinite(value) ? value : 0];
      }),
    ) as HighScores;
  } catch {
    return { ...EMPTY_SCORES };
  }
}

export function saveHighScore(mode: GameMode, score: number): HighScores {
  const scores = loadHighScores();
  if (score <= scores[mode]) return scores;
  const next = { ...scores, [mode]: Math.max(scores[mode], score) };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The current run remains playable when browser storage is disabled.
  }
  return next;
}
