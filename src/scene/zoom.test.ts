import { describe, expect, it } from 'vitest';
import { MAX_DISTANCE, MIN_DISTANCE, wheelFactor, zoomBy, type Zoomable } from './zoom';

const vec = (x: number, y: number, z: number) => {
  const v = { x, y, z, set: (a: number, b: number, c: number) => Object.assign(v, { x: a, y: b, z: c }) };
  return v;
};
const cam = (dist: number): Zoomable & { updates: number } => {
  const c = { object: { position: vec(0, 30, dist) }, target: vec(0, 30, 0), updates: 0, update: () => c.updates++ };
  return c;
};
const dist = (c: Zoomable) => Math.hypot(c.object.position.x - c.target.x, c.object.position.y - c.target.y, c.object.position.z - c.target.z);

describe('3D zoom', () => {
  it('moves the camera along its line to the target and updates the controls', () => {
    const c = cam(200);
    zoomBy(c, 0.5);
    expect(dist(c)).toBeCloseTo(100);
    expect(c.object.position.y).toBe(30);
    expect(c.updates).toBe(1);
  });
  it('stops at the closest and farthest distances', () => {
    const near = cam(200);
    zoomBy(near, 0.01);
    expect(dist(near)).toBeCloseTo(MIN_DISTANCE);
    const far = cam(200);
    zoomBy(far, 100);
    expect(dist(far)).toBeCloseTo(MAX_DISTANCE);
  });
  it('zooms a trackpad swipe by how far it moved, not per event', () => {
    const small = wheelFactor({ deltaY: 4, deltaMode: 0, ctrlKey: false });
    expect(small).toBeGreaterThan(1);
    expect(small).toBeLessThan(1.01);
    const notch = wheelFactor({ deltaY: -100, deltaMode: 0, ctrlKey: false });
    expect(notch).toBeLessThan(1);
    expect(notch).toBeGreaterThan(0.8);
    expect(wheelFactor({ deltaY: 3, deltaMode: 1, ctrlKey: false })).toBeCloseTo(wheelFactor({ deltaY: 48, deltaMode: 0, ctrlKey: false }));
  });
});
