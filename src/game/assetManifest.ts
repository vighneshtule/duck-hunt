import { DOG_SPRITE_FRAMES } from './scenes/dogAnimationManifest';

export const SPRITE_ASSETS = {
  reticle: { key: 'aim-reticle', file: 'aim-reticle.png', source: 'User supplied crosshair' },
  dogFrames: DOG_SPRITE_FRAMES,
  duckPalettes: ['blue', 'standard', 'red'] as const,
  duckFrameCount: 11,
  duckDirectory: 'sprites',
} as const;

export function duckAssetKey(palette: string, frame: number) {
  return `duck-${palette.toLowerCase()}-${frame}`;
}

export function duckAssetPath(palette: string, frame: number) {
  return `/assets/${SPRITE_ASSETS.duckDirectory}/${duckAssetKey(palette, frame)}.png`;
}
