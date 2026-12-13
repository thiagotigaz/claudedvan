import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import { placed } from '../engine/movers';
import { RECIPES, recipeById } from '../recipes';
import type { Recipe, Solid } from '../engine/types';

const family = RECIPES[0];
// the slab and two aisle openings, with the batteries in a bay so the driver side is not the power cupboard
const slab = (aisle: string, values: Recipe['values'] = {}): Recipe => ({
  ...withModule(family, 'underbed', 'slab-drawers'),
  values: { ...family.values, 'lifepo4-12v.place': 'bay', 'slab-drawers.aisle': aisle, ...values },
});
const count = (r: Recipe, part: string) => compose(r).solids.filter((s) => s.part === part).length;
const qty = (r: Recipe, item: string) => compose(r).bom.filter((l) => l.item === item).reduce((n, l) => n + l.qty, 0);
/** How a shopping item moves against the same build with two aisle drawers and the same power place. */
const delta = (r: Recipe, item: string) => qty(r, item) - qty({ ...r, values: { ...r.values, 'slab-drawers.aisle': 'drawers' } }, item);
const overlaps = (a: Solid, b: Solid) => a.x0 < b.x1 && a.x1 > b.x0 && a.h0 < b.h1 && a.h1 > b.h0 && a.d0 < b.d1 && a.d1 > b.d0;

describe('slab-drawers aisle option', () => {
  it('drawers: two drawers, no cupboard door (today)', () => {
    const r = slab('drawers');
    const p = compose(r);
    expect(count(r, 'drawer')).toBe(2);
    expect(count(r, 'drawer-front')).toBe(2);
    expect(count(r, 'aisle-cupboard-door')).toBe(0);
    expect(p.parts.find((x) => x.id === 'drawer')?.qty).toBe(2);
    expect(p.parts.find((x) => x.id === 'slides' && x.name === 'Drawer slides')?.qty).toBe(2);
    expect(p.parts.some((x) => x.id === 'aisle-cupboard-door')).toBe(false);
    expect(p.info['aisle-cupboard-door']).toBeUndefined();
    expect(p.checks.some((c) => c.id === 'drawer-slides')).toBe(true);
  });

  for (const [aisle, side, x] of [['passenger-cupboard', 'passenger', 1], ['driver-cupboard', 'driver', -1]] as const) {
    it(`${aisle}: one drawer and a door on the ${side} side`, () => {
      const r = slab(aisle);
      const p = compose(r);
      const drawer = p.solids.filter((s) => s.part === 'drawer');
      const door = p.solids.filter((s) => s.part === 'aisle-cupboard-door');
      expect(drawer).toHaveLength(1);
      expect(p.solids.filter((s) => s.part === 'drawer-front')).toHaveLength(1);
      expect(door).toHaveLength(1);
      expect(Math.sign((door[0].x0 + door[0].x1) / 2)).toBe(x);
      expect(Math.sign((drawer[0].x0 + drawer[0].x1) / 2)).toBe(-x);
      expect(p.parts.find((q) => q.id === 'drawer')?.qty).toBe(1);
      expect(p.parts.find((q) => q.id === 'drawer-front')?.qty).toBe(1);
      expect(p.parts.find((q) => q.id === 'slides' && q.name === 'Drawer slides')?.qty).toBe(1);
      expect(p.parts.filter((q) => q.id === 'aisle-cupboard-door')).toHaveLength(1);
      expect(p.parts.find((q) => q.id === 'aisle-cupboard-door')?.step).toBe('drawers');
      expect(p.info['aisle-cupboard-door']?.name).toBe('Aisle cupboard door');
      expect(delta(r, 'slides-22')).toBe(-1);
      expect(delta(r, 'ply-half')).toBe(-1);
      expect(delta(r, 'hinge-concealed')).toBe(1);
      expect(delta(r, 'push-latch')).toBe(1);
    });
  }

  it('both-cupboards: no drawer, two doors, no slides', () => {
    const r = slab('both-cupboards');
    const p = compose(r);
    expect(count(r, 'drawer')).toBe(0);
    expect(count(r, 'drawer-front')).toBe(0);
    expect(count(r, 'aisle-cupboard-door')).toBe(2);
    expect(p.parts.some((x) => x.id === 'drawer' || x.id === 'drawer-front')).toBe(false);
    expect(p.parts.filter((x) => x.id === 'aisle-cupboard-door')).toHaveLength(2);
    expect(delta(r, 'slides-22')).toBe(-2);
    expect(delta(r, 'ply-half')).toBe(-1);
    expect(delta(r, 'hinge-concealed')).toBe(1); // 4 hinges, one pack of 10
    expect(delta(r, 'push-latch')).toBe(2);
    expect(p.checks.some((c) => c.id === 'drawer-slides')).toBe(false);
  });

  it('a power cupboard still takes the driver side, with its own door id', () => {
    const r = slab('drawers', { 'lifepo4-12v.place': 'cupboard' });
    expect(count(r, 'drawer')).toBe(1);
    expect(count(r, 'cupboard-door')).toBe(1);
    expect(count(r, 'aisle-cupboard-door')).toBe(0);
    expect(delta({ ...r, values: { ...r.values, 'lifepo4-12v.place': 'bay' } }, 'slides-22')).toBe(0);
    expect(qty(r, 'slides-22') - qty(slab('drawers'), 'slides-22')).toBe(-1);
    expect(qty(r, 'push-latch') - qty(slab('drawers'), 'push-latch')).toBeGreaterThanOrEqual(1);
  });

  it('a power cupboard plus a driver-side cupboard makes no second door', () => {
    const r = slab('driver-cupboard', { 'lifepo4-12v.place': 'cupboard' });
    expect(count(r, 'aisle-cupboard-door')).toBe(0);
    expect(count(r, 'cupboard-door')).toBe(1);
    expect(count(r, 'drawer')).toBe(1);
  });

  it('a power cupboard plus a passenger-side cupboard leaves no drawer', () => {
    const r = slab('passenger-cupboard', { 'lifepo4-12v.place': 'cupboard' });
    expect(count(r, 'drawer')).toBe(0);
    expect(count(r, 'cupboard-door')).toBe(1);
    expect(count(r, 'aisle-cupboard-door')).toBe(1);
  });
});

describe('family samples with the drawers open', () => {
  for (const id of ['family-four-transit', 'family-bath-front-transit']) {
    it(`${id}: no aisle drawer hits the galley or the bathroom`, () => {
      const r = recipeById(id)!;
      expect(r.values['slab-drawers.aisle']).not.toBe('drawers');
      const shut = compose(r);
      // the drawers pulled all the way out
      const p = { ...shut, solids: shut.solids.map((s) => placed(s, shut, 1)) };
      const drawers = p.solids.filter((s) => s.part === 'drawer' || s.part === 'drawer-front');
      const others = p.solids.filter((s) => /galley|bath|toilet|shower/.test(s.module ?? ''));
      expect(others.length).toBeGreaterThan(0);
      for (const d of drawers) for (const o of others) expect(overlaps(d, o), `${d.part} hits ${o.part} (${o.module})`).toBe(false);
      expect(p.checks.some((c) => c.id === 'bath-room')).toBe(true);
      // the aisle may be narrower while a drawer is open, so `galley-aisle` is left out here
      for (const c of p.checks.filter((c) => c.id === 'bath-room' || (c.id.startsWith('galley-') && c.id !== 'galley-aisle'))) {
        expect(c.status, c.id).not.toBe('fail');
      }
      // closed, every galley check passes
      for (const c of compose(r).checks.filter((c) => c.id.startsWith('galley-'))) expect(c.status, c.id).not.toBe('fail');
    });
  }
});
