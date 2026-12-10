import type { DuckPalette } from '../types';
import { duckAssetKey } from '../assetManifest';

export type DuckFlightAnimation = 'FLY_UP' | 'FLY_DOWN' | 'FLY_LEFT' | 'FLY_RIGHT' | 'FLY_DIAGONAL' | 'TURN' | 'HIT' | 'FALL' | 'ESCAPE';

/**
 * Audited against the extracted contact sheet. Atlas indices 0–2 are the side-flight
 * wing cycle, 3–5 steep/diagonal poses, 6–8 upright flight poses, and 9–10 the
 * hit/fall poses. The atlas does not contain independent up/down and left/right
 * drawings; those directions reuse the closest cycle with flips/rotation in DuckEntity.
 */
export const DUCK_ANIMATIONS: Readonly<Record<DuckFlightAnimation, readonly number[]>> = {
  FLY_UP: [6, 7, 8],
  FLY_DOWN: [6, 7, 8],
  FLY_LEFT: [0, 1, 2],
  FLY_RIGHT: [0, 1, 2],
  FLY_DIAGONAL: [3, 4, 5],
  TURN: [2, 4, 7],
  HIT: [9, 10],
  FALL: [9, 10],
  ESCAPE: [6, 7, 8],
};

export function duckAnimationFor(vx: number, vy: number): DuckFlightAnimation {
  if (Math.abs(vx) < 30 && vy < -35) return 'FLY_UP';
  if (Math.abs(vx) < 30 && vy > 35) return 'FLY_DOWN';
  if (Math.abs(vy) > 50) return 'FLY_DIAGONAL';
  return vx < 0 ? 'FLY_LEFT' : 'FLY_RIGHT';
}

export function duckTextureKey(palette: DuckPalette, atlasFrame: number): string {
  return duckAssetKey(palette, atlasFrame);
}
