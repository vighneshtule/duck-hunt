import type { GameMode } from './types';
import { PALETTE } from './palette';

/** Game A alone receives the missed-duck sky flash seen in the supplied reference. */
export function escapeSkyColor(mode: GameMode, outcome: 'escape' | 'hit' = 'escape'): number | null {
  return mode === 'A_ONE_DUCK' && outcome === 'escape' ? PALETTE.skyEscape : null;
}
