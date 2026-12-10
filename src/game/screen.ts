export const SCREEN = {
  logicalWidth: 256,
  logicalHeight: 240,
  referenceWidth: 640,
  referenceHeight: 500,
  displayAspectRatio: 640 / 500,
  designScaleX: 256 / 640,
  designScaleY: 240 / 500,
} as const;

/** Pointer positions arrive in logical coordinates; the scene artwork uses reference coordinates. */
export function toReferencePoint(x: number, y: number) {
  return { x: x / SCREEN.designScaleX, y: y / SCREEN.designScaleY };
}

/** Convert browser client coordinates through the live canvas box (including resize and letterbox offsets). */
export function clientToReferencePoint(clientX: number, clientY: number, rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>) {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  const u = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  const v = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  return { x: u * SCREEN.referenceWidth, y: v * SCREEN.referenceHeight };
}
