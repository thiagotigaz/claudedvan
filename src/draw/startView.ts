import type { Box } from './Sheet';

/** Smallest text height, in screen pixels, a phone drawing opens at. */
export const READABLE_PX = 11;

/**
 * The view a drawing opens at on a phone: zoomed in until its smallest text is `targetPx` tall,
 * centred on `focus` (or the middle of `fit`). It never opens wider than `fit`.
 * `minText` is the smallest text height in inches, with the view's ScaleCtx applied.
 */
export function startView(
  fit: Box,
  size: { w: number; h: number },
  minText: number,
  focus?: { x: number; y: number },
  targetPx = READABLE_PX,
): Box {
  const targetPpi = targetPx / minText;
  const w = Math.min(fit.w, size.w / targetPpi);
  const h = (w * size.h) / size.w;
  const cx = focus?.x ?? fit.x + fit.w / 2;
  const cy = focus?.y ?? fit.y + fit.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
