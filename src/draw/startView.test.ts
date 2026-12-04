import { describe, expect, it } from 'vitest';
import { startView, READABLE_PX } from './startView';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import { sideBounds, sideFocus, SIDE_MIN_TEXT } from '../views/SideView';
import { rearBounds, rearFocus, REAR_MIN_TEXT } from '../views/RearView';
import { planBounds, planFocus, PLAN_MIN_TEXT } from '../views/PlanView';
import { cornerBounds, cornerFocus, CORNER_MIN_TEXT } from '../views/CornerView';
import { floorBounds, floorFocus, FLOOR_MIN_TEXT } from '../views/FloorView';
import type { Box } from './Sheet';

const PHONE = { w: 390, h: 844 * 0.6 };

/** The fit view for a container, as Sheet computes it. */
function fitTo(b: Box, size: { w: number; h: number }): Box {
  const aspect = size.w / size.h;
  if (b.w / b.h > aspect) {
    const h = b.w / aspect;
    return { x: b.x, y: b.y - (h - b.h) / 2, w: b.w, h };
  }
  const w = b.h * aspect;
  return { x: b.x - (w - b.w) / 2, y: b.y, w, h: b.h };
}

describe('startView', () => {
  it('opens the side view with text at least 11 px tall at 390 px', () => {
    const fit = fitTo({ x: -40, y: -90, w: 190, h: 112 }, PHONE);
    const v = startView(fit, PHONE, 1.3, { x: 50, y: -40 });
    expect(1.3 * (PHONE.w / v.w)).toBeGreaterThanOrEqual(READABLE_PX - 1e-9);
    expect(v.w).toBeLessThan(fit.w);
  });

  it('centres on the focus and keeps the container aspect', () => {
    const fit = fitTo({ x: 0, y: 0, w: 200, h: 100 }, PHONE);
    const v = startView(fit, PHONE, 1.5, { x: 60, y: -20 });
    expect(v.x + v.w / 2).toBeCloseTo(60);
    expect(v.y + v.h / 2).toBeCloseTo(-20);
    expect(v.h / v.w).toBeCloseTo(PHONE.h / PHONE.w);
  });

  it('falls back to the centre of the fit view', () => {
    const fit = fitTo({ x: 10, y: 20, w: 200, h: 100 }, PHONE);
    const v = startView(fit, PHONE, 1.5);
    expect(v.x + v.w / 2).toBeCloseTo(fit.x + fit.w / 2);
    expect(v.y + v.h / 2).toBeCloseTo(fit.y + fit.h / 2);
  });

  it('never opens wider than Fit', () => {
    const fit = fitTo({ x: 0, y: 0, w: 20, h: 30 }, PHONE);
    const v = startView(fit, PHONE, 5, { x: 10, y: 15 }); // text already big enough at Fit
    expect(v.w).toBeCloseTo(fit.w);
    expect(5 * (PHONE.w / v.w)).toBeGreaterThanOrEqual(READABLE_PX);
  });
});

describe('every view of every build opens readable on a phone', () => {
  const views = [
    ['side', sideBounds, sideFocus, SIDE_MIN_TEXT],
    ['rear', rearBounds, rearFocus, REAR_MIN_TEXT],
    ['plan', planBounds, planFocus, PLAN_MIN_TEXT],
    ['corner', cornerBounds, cornerFocus, CORNER_MIN_TEXT],
    ['floor', floorBounds, floorFocus, FLOOR_MIN_TEXT],
  ] as const;

  for (const r of RECIPES) {
    if (r.modules.bed !== 'bunk-over-bed') continue; // the drawings exist for the lifting bunk only
    const { g } = compose(r);
    for (const [name, bounds, focus, minText] of views) {
      it(`${r.name}: ${name}`, () => {
        const fit = fitTo(bounds(g), PHONE);
        const v = startView(fit, PHONE, minText, focus(g));
        expect(minText * (PHONE.w / v.w)).toBeGreaterThanOrEqual(READABLE_PX - 1e-9);
        expect(v.w).toBeLessThanOrEqual(fit.w + 1e-9);
        // the focus is inside the drawing's bounds
        const b = bounds(g);
        const f = focus(g);
        expect(f.x).toBeGreaterThanOrEqual(b.x);
        expect(f.x).toBeLessThanOrEqual(b.x + b.w);
        expect(f.y).toBeGreaterThanOrEqual(b.y);
        expect(f.y).toBeLessThanOrEqual(b.y + b.h);
      });
    }
  }
});
