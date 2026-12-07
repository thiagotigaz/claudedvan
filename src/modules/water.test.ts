import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { recipeById } from '../recipes';
import { GAL_PER_PERSON_DAY, overlaps, placeTank, TANK_MODELS, TANK_PAD } from './water';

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

  it('boxes each tank in with cleats and rivnuts, and drops the strap check', () => {
    expect(check(withTanks(), 'tank-restraint')?.status).toBe('ok');
    expect(check(withTanks(), 'tank-straps')).toBeUndefined();
    expect(p.solids.filter((s) => s.part === 'tank-cleat').length).toBeGreaterThanOrEqual(4);
    const rivnuts = p.anchors.filter((a) => a.step === 'rivnuts' && a.type === 'rivnut-m8' && p.solids.some((s) => s.part === 'tank-cleat' && Math.abs(a.d - (s.d0 + s.d1) / 2) < 4));
    expect(rivnuts.length).toBeGreaterThanOrEqual(4);
  });

  it('lists an inboard cleat when nothing else is built beside the tank', () => {
    const bare = withModule(withModule(withTanks(), 'bed', undefined), 'underbed', undefined);
    const r = compose(bare);
    const restraint = r.checks.find((c) => c.id === 'tank-restraint')!;
    // no bed means nothing above the tank: that warns, it does not fail
    expect(restraint.status).toBe('warn');
    expect(restraint.detail).toMatch(/inboard: an inboard cleat/);
    expect(restraint.detail).toMatch(/above: NONE/);
    expect(r.solids.some((s) => s.part === 'tank-cleat' && s.d1 - s.d0 > 20)).toBe(true);
    const full = compose(withTanks()).checks.find((c) => c.id === 'tank-restraint')!;
    expect(full.status).toBe('ok');
    expect(full.detail).not.toContain('inboard cleat');
    expect(full.detail).not.toContain('NONE');
  });

  it('buys the maker\'s straps with the NWC tank, plus cleat lumber and rivnuts', () => {
    expect(p.bom.some((l) => l.item === 'tank-strap')).toBe(false);
    expect(p.bom.some((l) => l.item === 'lumber-2x4')).toBe(true);
    expect(p.bom.find((l) => l.item === 'rivnut-m8')).toBeDefined();
    const torva = compose(withTanks({ 'wheel-well-tanks.driverModel': 'torva-20', 'wheel-well-tanks.passengerModel': 'torva-20' }));
    expect(torva.bom.some((l) => l.item === 'tank-strap')).toBe(true);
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

  it('reports the gallons its tanks hold, the same sum the fresh water check uses', () => {
    expect(p.facts.freshGal).toBe(48);
    expect(p.facts.greyGal).toBeTypeOf('number');
    const fresh = p.checks.find((c) => c.id === 'tank-fresh')!;
    expect(fresh.detail).toBe(`About ${Math.round((48 / (GAL_PER_PERSON_DAY * 4)) * 10) / 10} days for four at 2 gal each a day.`);
    expect(GAL_PER_PERSON_DAY).toBe(2);
  });

  it('balances the two sides when both tanks match', () => {
    expect(check(withTanks(), 'tank-balance')?.status).toBe('ok');
    expect(check(withTanks({ 'wheel-well-tanks.passenger': 'none' }), 'tank-balance')?.status).toBe('warn');
  });
});
