export type DogSpriteKey =
  | 'dog-run-0' | 'dog-run-1' | 'dog-run-2' | 'dog-run-3' | 'dog-run-4'
  | 'dog-walk-0' | 'dog-sniff-0' | 'dog-jump-0'
  | 'dog-laugh-0' | 'dog-laugh-1' | 'dog-catch-0' | 'dog-catch-1';

export interface DogSpriteFrame {
  readonly key: DogSpriteKey;
  readonly file: `${DogSpriteKey}.png`;
  readonly source: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly animation: string;
  readonly frameOrder: number;
  /** Zero-indexed atlas source position and original crop size, in pixels. */
  readonly frameDurationMs: number;
  readonly origin: { readonly x: 0.5; readonly y: 0.5 };
  readonly transform: 'none';
}

/** Every image below is a direct transparent crop from this unchanged atlas. */
export const DOG_SOURCE_ATLAS = 'public/assets/sprites/source/authorized-sprite-sheet.png' as const;

export const DOG_SPRITE_FRAMES: readonly DogSpriteFrame[] = [
  { key: 'dog-run-0', file: 'dog-run-0.png', source: { x: 5, y: 3, width: 53, height: 40 }, animation: 'DOG_RUN', frameOrder: 0, frameDurationMs: 90, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-run-1', file: 'dog-run-1.png', source: { x: 66, y: 1, width: 51, height: 43 }, animation: 'DOG_RUN', frameOrder: 1, frameDurationMs: 90, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-run-2', file: 'dog-run-2.png', source: { x: 126, y: 1, width: 52, height: 43 }, animation: 'DOG_RUN', frameOrder: 2, frameDurationMs: 90, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-run-3', file: 'dog-run-3.png', source: { x: 184, y: 3, width: 55, height: 40 }, animation: 'DOG_RUN', frameOrder: 3, frameDurationMs: 90, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-run-4', file: 'dog-run-4.png', source: { x: 245, y: 3, width: 53, height: 40 }, animation: 'DOG_RUN', frameOrder: 4, frameDurationMs: 90, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-walk-0', file: 'dog-walk-0.png', source: { x: 5, y: 59, width: 53, height: 48 }, animation: 'DOG_WALK', frameOrder: 0, frameDurationMs: 460, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-jump-0', file: 'dog-jump-0.png', source: { x: 74, y: 60, width: 35, height: 46 }, animation: 'DOG_JUMP', frameOrder: 0, frameDurationMs: 620, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-sniff-0', file: 'dog-sniff-0.png', source: { x: 135, y: 67, width: 33, height: 32 }, animation: 'DOG_SNIFF', frameOrder: 0, frameDurationMs: 700, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-laugh-0', file: 'dog-laugh-0.png', source: { x: 197, y: 63, width: 29, height: 39 }, animation: 'DOG_LAUGH', frameOrder: 0, frameDurationMs: 210, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-laugh-1', file: 'dog-laugh-1.png', source: { x: 257, y: 63, width: 29, height: 39 }, animation: 'DOG_LAUGH', frameOrder: 1, frameDurationMs: 210, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-catch-0', file: 'dog-catch-0.png', source: { x: 332, y: 3, width: 43, height: 39 }, animation: 'DOG_CATCH_SINGLE', frameOrder: 0, frameDurationMs: 900, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
  { key: 'dog-catch-1', file: 'dog-catch-1.png', source: { x: 319, y: 63, width: 56, height: 39 }, animation: 'DOG_CATCH_PAIR', frameOrder: 0, frameDurationMs: 900, origin: { x: 0.5, y: 0.5 }, transform: 'none' },
] as const;

export const DOG_ANIMATIONS = {
  DOG_WALK: { frames: ['dog-walk-0'], frameDurationMs: 460 },
  DOG_RUN: { frames: ['dog-run-0', 'dog-run-1', 'dog-run-2', 'dog-run-3', 'dog-run-4'], frameDurationMs: 90 },
  DOG_SNIFF: { frames: ['dog-sniff-0'], frameDurationMs: 700 },
  DOG_JUMP: { frames: ['dog-jump-0'], frameDurationMs: 620 },
  DOG_LAUGH: { frames: ['dog-laugh-0', 'dog-laugh-1'], frameDurationMs: 210 },
  DOG_CATCH_SINGLE: { frames: ['dog-catch-0'], frameDurationMs: 900 },
  DOG_CATCH_PAIR: { frames: ['dog-catch-1'], frameDurationMs: 900 },
} as const satisfies Record<string, { readonly frames: readonly DogSpriteKey[]; readonly frameDurationMs: number }>;
