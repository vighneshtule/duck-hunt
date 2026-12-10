import type { DuckPalette, Target, TargetPosition } from './types';

export interface FlightBounds { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number; }
export interface FlightPattern { readonly vx: number; readonly vy: number; }
export interface EscapeMotion { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly elapsedMs: number; }
export interface EscapeStep extends EscapeMotion { readonly complete: boolean; }
export interface FallStep { readonly y: number; readonly progress: number; readonly complete: boolean; }

export const DUCK_FLIGHT_PATTERNS: readonly FlightPattern[] = [
  { vx: 148, vy: -36 },
  { vx: -172, vy: -116 },
  { vx: 68, vy: -142 },
  { vx: -126, vy: -54 },
  { vx: 186, vy: -92 },
];

/** Palette speed is intentionally modest so all target colors remain hittable. */
export const DUCK_PALETTE_SPEED: Readonly<Record<DuckPalette, number>> = {
  STANDARD: 1,
  BLUE: 1.1,
  RED: 1.2,
};
export const ROUND_SPEED_STEP = 0.07;
export const MAX_ROUND_SPEED_BONUS = 0.35;
export const CLAY_LAUNCH_MS = 230;
export const CLAY_LAUNCH_SCALE = 0.22;
export const CLAY_INITIAL_SCALE = 0.84;

export function roundSpeedMultiplier(round: number): number {
  return 1 + Math.min(MAX_ROUND_SPEED_BONUS, Math.floor(Math.max(0, round - 1) / 5) * ROUND_SPEED_STEP);
}

export function flightPattern(index: number, round: number, palette: DuckPalette = 'STANDARD'): FlightPattern {
  const pattern = DUCK_FLIGHT_PATTERNS[index % DUCK_FLIGHT_PATTERNS.length];
  const speed = roundSpeedMultiplier(round) * DUCK_PALETTE_SPEED[palette];
  return { vx: pattern.vx * speed, vy: pattern.vy * speed };
}

export const CLAY_FLIGHT_PATTERNS: readonly FlightPattern[] = [
  { vx: 118, vy: -164 },
  { vx: -142, vy: -188 },
];

export function clayFlightPattern(index: number, round: number): FlightPattern {
  const pattern = CLAY_FLIGHT_PATTERNS[index % CLAY_FLIGHT_PATTERNS.length];
  const speed = roundSpeedMultiplier(round);
  return { vx: pattern.vx * speed, vy: pattern.vy * speed };
}

export function clayScaleAtAge(ageMs: number, flightDurationMs: number): number {
  if (ageMs < CLAY_LAUNCH_MS) {
    const launchT = Math.min(1, Math.max(0, ageMs / CLAY_LAUNCH_MS));
    const easeOut = 1 - Math.pow(1 - launchT, 3);
    return CLAY_LAUNCH_SCALE + (CLAY_INITIAL_SCALE - CLAY_LAUNCH_SCALE) * easeOut;
  }
  const travelT = Math.min(1, Math.max(0, (ageMs - CLAY_LAUNCH_MS) / (flightDurationMs - CLAY_LAUNCH_MS)));
  return 0.48 + (CLAY_INITIAL_SCALE - 0.48) * Math.pow(1 - travelT, 1.15);
}

export function clayCollisionRadiusAtScale(scale: number): number {
  return Math.max(12, 24 * scale);
}

export function duckFallStep(startY: number, elapsedMs: number, groundY: number, durationMs: number): FallStep {
  const progress = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return { y: startY + (groundY - startY) * progress * progress, progress, complete: progress >= 1 };
}

/** Deterministic bounded flight with a gentle vertical turn and a configured escape deadline. */
export function advanceFlight(target: Target, deltaMs: number, bounds: FlightBounds, escapeAfterMs: number): TargetPosition & { readonly escaped: boolean } {
  const dt = Math.min(Math.max(deltaMs, 0), 50) / 1_000;
  const ageMs = (target.ageMs ?? 0) + deltaMs;
  const vx = target.vx ?? 100;
  let vy = target.vy ?? -80;
  const weave = Math.sin(ageMs * 0.003 + hashId(target.id)) * 22;
  const exitBlend = Math.min(1, Math.max(0, (ageMs - (escapeAfterMs - 900)) / 900));
  const exitDirection = target.x < (bounds.minX + bounds.maxX) / 2 ? -1 : 1;
  const flightVx = vx * (1 - exitBlend) + exitDirection * 200 * exitBlend;
  vy = vy * (1 - exitBlend) + (-180) * exitBlend;
  let x = target.x + flightVx * dt;
  let y = target.y + (vy + weave) * dt;
  let nextVx = flightVx;
  if (x < bounds.minX) { x = bounds.minX + (bounds.minX - x); nextVx = Math.abs(vx); }
  else if (x > bounds.maxX) { x = bounds.maxX - (x - bounds.maxX); nextVx = -Math.abs(vx); }
  if (y < bounds.minY) { y = bounds.minY + (bounds.minY - y); vy = Math.abs(vy); }
  else if (y > bounds.maxY) { y = bounds.maxY - (y - bounds.maxY); vy = -Math.abs(vy); }
  return { id: target.id, x, y, vx: nextVx, vy, ageMs, hitRadius: target.hitRadius, escaped: ageMs >= escapeAfterMs };
}

export function beginEscapeMotion(position: Pick<Target, 'x' | 'y' | 'vx' | 'vy'>): EscapeStep {
  return { x: position.x, y: position.y, vx: position.vx ?? 0, vy: position.vy ?? -80, elapsedMs: 0, complete: false };
}

/** Smoothly accelerates from the live vector and carries the target beyond the playfield. */
export function advanceEscapeMotion(motion: EscapeMotion, deltaMs: number, bounds: FlightBounds, durationMs: number): EscapeStep {
  const dtMs = Math.min(Math.max(deltaMs, 0), 50);
  const t = Math.min(1, (motion.elapsedMs + dtMs) / durationMs);
  const eased = t * t * (3 - 2 * t);
  const direction = motion.x < (bounds.minX + bounds.maxX) / 2 ? -1 : 1;
  const targetVx = direction * 310;
  const targetVy = -310;
  const vx = motion.vx + (targetVx - motion.vx) * eased;
  const vy = motion.vy + (targetVy - motion.vy) * eased;
  const dt = dtMs / 1_000;
  const next = {
    x: motion.x + (motion.vx + vx) * 0.5 * dt,
    y: motion.y + (motion.vy + vy) * 0.5 * dt,
    vx,
    vy,
    elapsedMs: motion.elapsedMs + dtMs,
  };
  const outside = next.x < bounds.minX - 24 || next.x > bounds.maxX + 24 || next.y < bounds.minY - 24;
  return { ...next, complete: outside || next.elapsedMs >= durationMs };
}

function hashId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(hash) % 628) / 100;
}
