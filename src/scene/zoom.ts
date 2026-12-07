/** Zoom for the Build page's 3D view: the wheel, a trackpad pinch and the floating + / − buttons.
 *  No three.js import, so the Build page can use it without pulling three into its own chunk (PF-04). */

/** Closest and farthest the camera gets to what it turns around, in inches. The preset views sit 120–300 away. */
export const MIN_DISTANCE = 24;
export const MAX_DISTANCE = 900;
/** OrbitControls' own pinch and pan run at 1 by default, which moved the model faster than the fingers. */
export const PINCH_SPEED = 0.7;
export const PAN_SPEED = 0.6;
/** One tap of + or −. */
export const BUTTON_STEP = 1.3;

interface Vec {
  x: number;
  y: number;
  z: number;
  set: (x: number, y: number, z: number) => unknown;
}
export interface Zoomable {
  object: { position: Vec };
  target: Vec;
  update: () => unknown;
}

/** Moves the camera along its line to the target: factor < 1 goes closer, > 1 further away. */
export function zoomBy(c: Zoomable, factor: number) {
  const p = c.object.position;
  const t = c.target;
  const dx = p.x - t.x;
  const dy = p.y - t.y;
  const dz = p.z - t.z;
  const d = Math.hypot(dx, dy, dz);
  if (!d || !Number.isFinite(factor) || factor <= 0) return;
  const k = Math.min(MAX_DISTANCE, Math.max(MIN_DISTANCE, d * factor)) / d;
  p.set(t.x + dx * k, t.y + dy * k, t.z + dz * k);
  c.update();
}

/** The zoom factor for one wheel event. OrbitControls zooms a fixed 5% per event, and a trackpad sends
 *  dozens of small events per swipe, so it flew. This follows how far the wheel actually moved. */
export function wheelFactor(e: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>) {
  const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
  // a trackpad pinch arrives as ctrl + wheel with small deltas
  const rate = e.ctrlKey ? 0.01 : 0.0015;
  return Math.exp(Math.max(-200, Math.min(200, px)) * rate);
}
