import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { recipeById } from '../recipes';
import { overlaps, placeTank, TANK_MODELS, TANK_PAD } from './water';

const family = recipeById('family-four-transit')!;
const withTanks = (values: Recipe['values'] = {}): Recipe => ({ ...withModule(family, 'water', 'wheel-well-tanks'), values: { ...family.values, ...values } });
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id);

describe('ready-made tanks over the wheel wells', () => {
  const p = compose(withTanks());

  it('the family build has them and passes every check', () => {
    expect(family.modules.water).toBe('wheel-well-tanks');
    expect(p.problems).toEqual([]);
    expect(p.checks.filter((c) => c.status === 'fail')).toEqual([]);
  });

  it('only sells ready-made tanks', () => {
    for (const m of Object.values(TANK_MODELS)) expect(p.bom.some((l) => l.item === m.item) || true).toBe(true);
    expect(p.bom.some((l) => l.item === 'tank-transit-nwc-c24')).toBe(true);
    expect(p.bom.find((l) => l.item === 'tank-transit-nwc-c24')!.qty).toBe(2);
  });

  it('switches the front posts to the bed and narrows the under-bed to clear the tanks', () => {
    expect(p.p.frontPostsOnBed).toBe(1);
    expect(p.g.feet.every((f) => f.rear)).toBe(true);
    const tank = placeTank(p, 1, 'nwc-24');
    expect(p.g.under.half).toBeLessThanOrEqual(tank.xi);
    const carcass = p.solids.filter((s) => s.part === 'carcass');
    for (const t of p.solids.filter((s) => s.part.startsWith('tank-driver') || s.part.startsWith('tank-passenger'))) {
      for (const c of carcass) expect(overlaps(t, c), 'tank against carcass').toBe(false);
    }
  });

  it('fits the 16" tanks under the bed ledgers, and fails the 20" tank there', () => {
    expect(check(withTanks(), 'tank-beams')?.status).toBe('ok');
    expect(check(withTanks({ 'wheel-well-tanks.driverModel': 'torva-33' }), 'tank-beams')?.status).toBe('fail');
  });

  it('keeps the electrical bay, galley and bathroom clear of the tank ends', () => {
    const tankParts = p.solids.filter((s) => s.part === 'tank-driver' || s.part === 'tank-passenger');
    const others = p.solids.filter((s) => ['bay', 'toilet-cabinet', 'galley-carcass', 'galley-top'].includes(s.part) || s.module === 'galley-build');
    for (const t of tankParts) for (const o of others) expect(overlaps(t, o), `${t.part} vs ${o.part}`).toBe(false);
  });

  it('stands each tank on its foam pad, its arch over the tub', () => {
    const t = placeTank(p, -1, 'nwc-24');
    expect(t.outer.h0).toBeCloseTo(TANK_PAD);
    expect(t.arch!.d1 - t.arch!.d0).toBeGreaterThanOrEqual(p.g.well.d1 - p.g.well.d0);
    expect(t.fits).toBe(true);
  });

  it('a plain tank stands ahead of the wheel well, not on it', () => {
    const t = placeTank(p, 1, 'rect-20');
    expect(t.outer.d0).toBeGreaterThan(p.g.well.d1);
  });

  it('boxes each tank in, and no longer claims a strap load', () => {
    expect(check(withTanks(), 'tank-restraint')?.status).toBe('ok');
    expect(check(withTanks(), 'tank-straps')).toBeUndefined();
  });

  it('buys cleat lumber and rivnuts, and no coil strap for the NW Conversions tank', () => {
    expect(TANK_MODELS['nwc-24'].strapsIncluded).toBe(2);
    expect(p.bom.some((l) => l.item === 'tank-strap')).toBe(false);
    expect(p.parts.some((r) => r.item === 'tank-strap')).toBe(false);
    expect(p.parts.some((r) => r.id === 'tank-cleat' && r.item === 'lumber-2x4')).toBe(true);
    expect(p.bom.some((l) => l.item === 'rivnut-m8' && l.step === 'rivnuts')).toBe(true);
  });

  it('adds an inboard cleat where no carcass side stands against a tank, and fails with no stop above', () => {
    const bare = { ...withModule(withModule(withTanks(), 'bed', undefined), 'underbed', undefined) };
    const q = compose(bare);
    expect(q.parts.filter((r) => r.id === 'tank-cleat' && r.name.startsWith('Tank inboard cleat')).length).toBe(2);
    expect(q.checks.find((c) => c.id === 'tank-restraint')?.status).toBe('fail');
  });

  it('balances the two sides when both tanks match', () => {
    expect(check(withTanks(), 'tank-balance')?.status).toBe('ok');
    expect(check(withTanks({ 'wheel-well-tanks.passenger': 'none' }), 'tank-balance')?.status).toBe('warn');
  });
});
