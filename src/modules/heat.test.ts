import { describe, expect, it } from 'vitest';
import { compose, withModule } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { RECIPES, recipeById } from '../recipes';
import { placeZones } from '../engine/manual';
import { heaterSpot, overlaps } from './heat';

const family = RECIPES[0];
const couple = recipeById('couple-transit')!;
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id)!;
const heater = (values: Recipe['values'] = {}) => ({ ...withModule(family, 'heat', 'diesel-heater'), values });

describe('the diesel heater', () => {
  it('keeps its exhaust clear of the sliding door', () => {
    expect(check(heater(), 'heater-exhaust').status).toBe('ok');
    // on the floor by the sliding door, exhaust out the side: right where everyone steps
    const bySlider = { 'diesel-heater.where': 'floor', 'diesel-heater.side': 'passenger', 'diesel-heater.at': 100, 'diesel-heater.exit': 'side' };
    expect(check(heater(bySlider), 'heater-exhaust').status).toBe('fail');
    // the same heater with the tail turned down under the middle of the van is fine
    expect(check(heater({ ...bySlider, 'diesel-heater.exit': 'inboard' }), 'heater-exhaust').status).toBe('ok');
    // so is the driver side at the same spot
    expect(check(heater({ ...bySlider, 'diesel-heater.side': 'driver' }), 'heater-exhaust').status).toBe('ok');
  });

  it('always buys a CO alarm, wherever it goes and whatever it burns', () => {
    for (const where of ['bench', 'seat', 'floor']) {
      for (const fuel of ['separate', 'tank']) {
        const p = compose(heater({ 'diesel-heater.where': where, 'diesel-heater.fuel': fuel }));
        expect(p.bom.find((l) => l.item === 'co-alarm')?.qty, `${where} ${fuel}`).toBe(1);
        expect(p.solids.some((s) => s.part === 'co-alarm')).toBe(true);
      }
    }
  });

  it('wires its 12V tail from the bay', () => {
    const p = compose(heater());
    expect(p.fixtures.find((f) => f.id === 'heater-power')?.system).toBe('dc');
    expect(p.runs.some((r) => r.id === 'run-heater-power')).toBe(true);
  });

  it('says a gasoline van tank needs a gasoline heater', () => {
    expect(check(heater({ 'diesel-heater.fuel': 'tank', 'diesel-heater.engine': 'gasoline' }), 'heater-fuel').status).toBe('warn');
    expect(check(heater({ 'diesel-heater.fuel': 'tank', 'diesel-heater.engine': 'diesel' }), 'heater-fuel').status).toBe('ok');
    const gas = compose(heater({ 'diesel-heater.fuel': 'tank' }));
    expect(gas.bom.some((l) => l.item === 'transit-fuel-tap-gas')).toBe(true);
  });

  it('flags a floor spot that lands on furniture', () => {
    // the toilet cabinet stands against the passenger wall just ahead of the bed
    expect(check(heater({ 'diesel-heater.where': 'floor', 'diesel-heater.side': 'passenger', 'diesel-heater.at': 60 }), 'heater-room').status).toBe('fail');
  });

  it('lies along the van under the bench, its holes clear of the fuel tank zone and the bench legs', () => {
    const p = compose(family);
    expect(check(family, 'heater-room').status).toBe('ok');
    expect(check(family, 'heater-exhaust').status).toBe('ok');
    expect(check(family, 'no-drill-floor').status).toBe('ok');

    const body = p.solids.find((s) => s.part === 'heater')!;
    expect(body.d1 - body.d0).toBeGreaterThan(body.x1 - body.x0);
    for (const leg of p.solids.filter((s) => s.part === 'bench-frame')) expect(overlaps(leg, body)).toBe(false);

    // the three holes stand on one line along the van, more than 1" outside every zone
    const holes = p.holes.filter((h) => h.id.startsWith('heater-hole-'));
    expect(holes).toHaveLength(3);
    expect(new Set(holes.map((h) => h.x)).size).toBe(1);
    const [tank] = placeZones(p.van.manual, p.p);
    expect(holes[0].x).toBeLessThan(tank.at.x0 - 1);
    // the exhaust still leaves on the driver side
    expect(holes[0].x).toBeLessThan(0);
  });

  describe('heaterSpot', () => {
    const bench = { x0: -33.75, x1: 8.25, d0: 113, d1: 131 };
    const legs = [{ x0: -31.75, x1: -30.75, d0: 114, d1: 130 }, { x0: 5.25, x1: 6.25, d0: 114, d1: 130 }];

    it('takes the driver end, clear of the leg, when nothing is in the way', () => {
      const s = heaterSpot(bench, legs, [])!;
      expect(s.cd).toBe(122);
      // the 5.5" body keeps at least 1" from the leg at 30.75" driver
      expect(s.cx - 2.75).toBeGreaterThanOrEqual(-30.75 + 1);
      expect(s.cx).toBeLessThan(0);
    });

    it('moves in until the holes are 1" clear of a zone', () => {
      const zone = { x0: -40, x1: -25, d0: 100, d1: 140 };
      const s = heaterSpot(bench, legs, [zone])!;
      expect(s.cx).toBeGreaterThan(zone.x1 + 1);
    });

    it('gives up when a zone covers the whole bench, so the heater stays put and warns', () => {
      expect(heaterSpot(bench, legs, [{ x0: -50, x1: 20, d0: 90, d1: 150 }])).toBeUndefined();
    });
  });
});

describe('the water heater', () => {
  // the propane heater needs 16" of depth at a side wall; the open garage's bins and tracks leave less
  for (const [id, r] of [['water-heater-120v', couple], ['water-heater-propane', withModule(couple, 'underbed', undefined)]] as const) {
    it(`${id} fits in the couple's van, clear of everything, with a hot outlet and a cold inlet`, () => {
      const p = compose(withModule(r, 'hotwater', id));
      expect(p.checks.find((c) => c.id === 'wh-fit')?.status).toBe('ok');
      const body = p.solids.find((s) => s.part === 'water-heater-body')!;
      // the galley that is not drawn yet is one block, which a heater inside the galley base stands in by design
      const inGalley = p.checks.find((c) => c.id === 'wh-fit')?.value === 'inside the galley base';
      const others = p.solids.filter((s) => s.part !== 'water-heater-body' && !(inGalley && s.part === 'galley') && s.kind !== 'mark' && !s.layer && s.h1 > 0.01);
      for (const s of others) expect(overlaps(s, body), s.part).toBe(false);
      expect(p.fixtures.find((f) => f.id === 'water-heater')?.system).toBe('hot');
      expect(p.fixtures.find((f) => f.id === 'water-heater-cold')?.system).toBe('cold');
      expect(p.runs.some((r) => r.id === 'run-water-heater-power')).toBe(true);
    });
  }

  it('does not assume the family build is full: it lands in a place that is free, or says exactly why not', () => {
    // the sink's P-trap is now its real size, so the 36" galley may leave the heater room under the sink;
    // hotwater.test.ts pins where it lands. Either way: a spot clear of everything, or the reason.
    const p = compose(withModule(family, 'hotwater', 'water-heater-120v'));
    const fit = p.checks.find((c) => c.id === 'wh-fit')!;
    if (fit.status === 'ok') {
      const body = p.solids.find((s) => s.part === 'water-heater-body')!;
      for (const s of p.solids.filter((s) => s.part !== 'water-heater-body' && s.kind !== 'mark' && !s.layer && s.h1 > 0.01)) expect(overlaps(s, body), s.part).toBe(false);
    } else {
      expect(fit.status).toBe('fail');
      expect(fit.detail).toContain('No room:');
    }
  });

  it('the propane heater buys a propane and CO alarm', () => {
    const p = compose(withModule(withModule(couple, 'underbed', undefined), 'hotwater', 'water-heater-propane'));
    expect(p.bom.some((l) => l.item === 'lp-co-alarm')).toBe(true);
    expect(p.checks.find((c) => c.id === 'wh-exhaust')?.status).not.toBe('fail');
  });

  it('only one thing heats water: a combi plus a water heater is flagged, not doubled', () => {
    const r = withModule(withModule(couple, 'heat', 'diesel-combi'), 'hotwater', 'water-heater-120v');
    const p = compose(r);
    expect(p.problems).toEqual([]);
    expect(p.fixtures.filter((f) => f.id === 'water-heater')).toHaveLength(1);
    expect(p.checks.find((c) => c.id === 'wh-fit')?.status).toBe('fail');
    expect(p.bom.some((l) => l.item === 'bosch-es25')).toBe(false);
  });

  it('a heater and a propane water heater share one CO alarm', () => {
    const r = withModule(withModule(couple, 'heat', 'diesel-heater'), 'hotwater', 'water-heater-propane');
    const p = compose(r);
    expect(p.bom.find((l) => l.item === 'co-alarm')?.qty).toBe(1);
    expect(p.bom.some((l) => l.item === 'lp-co-alarm')).toBe(true);
  });
});
