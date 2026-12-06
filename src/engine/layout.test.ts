import { describe, expect, it } from 'vitest';
import { compose, type Project } from './compose';
import { fixtureClear, layout } from './layout';
import { VANS } from '../vans';
import { RECIPES, recipeById } from '../recipes';
import { PEX_ROUGHIN } from '../modules/plumbing';
import type { Ctx, Fixture, Recipe, Run } from './types';

const family = RECIPES[0];
const withValues = (r: Recipe, values: Recipe['values']): Recipe => ({ ...r, values: { ...r.values, ...values } });
const check = (p: Project, id: string) => p.checks.find((c) => c.id === id)!;
const wires = (p: Project) => p.runs.filter((r) => ['dc', 'ac', 'main', 'spk'].includes(r.system));
const withClimate = (r: Recipe, climate: string): Recipe => ({ ...r, modules: { ...r.modules, climate } });
const water = (runs: Run[]) => runs.filter((r) => r.system === 'cold' || r.system === 'hot');

describe('electrical bay and wire chase', () => {
  const variants = [
    withValues(family, { 'electrical-star.side': 'passenger' }),
    withValues(family, { 'electrical-star.side': 'passenger', 'electrical-star.chaseWall': 'both' }),
    withValues(family, { 'electrical-star.chaseWall': 'other' }),
    recipeById('couple-wetbath-transit')!,
  ];

  it('puts the bay behind the passenger wheel well, and every wire starts there', () => {
    const p = compose(variants[0]);
    const bay = p.solids.find((s) => s.part === 'bay')!;
    expect(bay.x0).toBeGreaterThan(0);
    expect(bay.d1).toBeLessThan(p.g.well.d0);
    for (const r of wires(p)) expect(r.pts[0][0], r.id).toBeGreaterThan(0);
    // the subwoofer moves across from it
    expect(p.solids.find((s) => s.part === 'subwoofer')!.x1).toBeLessThan(0);
  });

  it('reaches every fixture, never under the floor, and never through the sliding door opening', () => {
    for (const r of variants) {
      const p = compose(r);
      const H = p.p.interiorHeight;
      const door = p.g.shell.slider;
      expect(p.problems).toEqual([]);
      for (const f of p.fixtures.filter((x) => x.cable)) expect(p.runs.some((x) => x.to === f.label), f.id).toBe(true);
      for (const run of wires(p)) {
        run.pts.forEach((q, i) => {
          expect(q[1], run.id).toBeGreaterThan(0);
          const last = i === run.pts.length - 1;
          const inWall = q[0] > 0 && q[0] > p.g.halfAt(Math.min(q[1], H)) - 1;
          if (!last && inWall && q[2] > door.d0 && q[2] < door.d1) expect(q[1], run.id).toBeGreaterThanOrEqual(H - 0.01);
        });
      }
    }
  });

  it('with a chase on both walls, a wire to the far wall crosses the ceiling once, at the riser', () => {
    const p = compose(variants[1]);
    const run = p.runs.find((r) => r.id === 'run-ac-galley')!;
    const high = run.pts.filter((q) => q[1] > p.p.interiorHeight);
    expect(high.length).toBeGreaterThan(0);
    for (const q of high) expect(q[2]).toBeLessThan(p.g.well.d0);
  });

  it('the shore power inlet goes on the bay side', () => {
    const p = compose(withClimate(variants[0], 'roof-ac-120v'));
    expect(p.fixtures.find((f) => f.id === 'shore')!.x).toBeGreaterThan(0);
  });
});

describe('water from a tank on either side', () => {
  // the wet bath build, with the plumbing rebuilt from moved fixtures
  const p = compose(recipeById('couple-wetbath-transit')!);
  const ctx = (fixtures: Fixture[]): Ctx => ({ p: p.p, g: p.g, t: 0, open: false, has: (slot) => p.modules.find((m) => m.slot === slot)?.def.id, fixtures, solids: [] });
  const values = { rinse: 'yes', low: 8 } as unknown as Parameters<typeof PEX_ROUGHIN.build>[1];
  const galleyIds = new Set(['tank', 'sink-cold', 'sink-hot', 'pump']);
  const mirror = (f: Fixture) => ({ ...f, x: -f.x });
  const others = p.fixtures.filter((f) => f.id !== 'fill' && f.id !== 'rinse');
  const lowAlongTheVan = (runs: Run[]) => {
    for (const r of water(runs)) {
      r.pts.forEach((q, i) => {
        // the last step from the wall to a stub may be high; everything along the van stays low
        if (i > 0 && i < r.pts.length - 1 && Math.abs(q[2] - r.pts[i - 1][2]) > 0.5) expect(q[1], r.id).toBeLessThan(30);
      });
    }
  };

  it('tank on the driver side: the shower crosses under the floor', () => {
    expect(p.runs.some((r) => r.id === 'run-shower-cold-floor')).toBe(true);
    lowAlongTheVan(p.runs);
  });

  it('tank on the passenger side: runs start in the passenger wall, the shower needs no crossing, the rinse valve does not either', () => {
    const c = PEX_ROUGHIN.build(ctx(others.map((f) => (galleyIds.has(f.id) ? mirror(f) : f))), values);
    const runs = c.runs!;
    expect(runs.find((r) => r.id === 'run-shower-cold')!.pts[1][0]).toBeGreaterThan(0);
    expect(runs.some((r) => r.step === 'floor-pex')).toBe(false);
    expect(c.fixtures!.find((f) => f.id === 'fill')!.x).toBeGreaterThan(0);
    lowAlongTheVan(runs);
  });

  it('tank on the passenger side, bathroom on the driver side: the crossing goes the other way', () => {
    const c = PEX_ROUGHIN.build(ctx(others.map((f) => (galleyIds.has(f.id) || f.id.startsWith('shower') ? mirror(f) : f))), values);
    const floor = c.runs!.find((r) => r.id === 'run-shower-cold-floor')!;
    expect(floor.pts[0][0]).toBeGreaterThan(0);
    expect(floor.pts[3][0]).toBeLessThan(0);
    expect(Math.min(...floor.pts.map((q) => q[1]))).toBeLessThan(0);
  });

  it('tanks on top of both wheel tubs: over the tubs, never into them, joined under the floor', () => {
    const { well } = p.g;
    const onTub = (s: number, id: string): Fixture => ({ id, label: id === 'tank' ? 'Fresh tank' : 'Second tank', system: 'cold', step: 'layout', x: s * (well.x0 + 3), h: well.h + 6, d: (well.d0 + well.d1) / 2 });
    const grey: Fixture = { id: 'grey-tank', label: 'Grey tank', system: 'cold', step: 'layout', x: 10, h: -6, d: 70 };
    const fixtures = [...others.filter((f) => f.id !== 'tank'), onTub(-1, 'tank'), onTub(1, 'tank-2'), grey];
    const runs = PEX_ROUGHIN.build(ctx(fixtures), values).runs!;
    lowAlongTheVan(runs);
    // no line in the wall beside the tub below its top: the tub fills the wall there
    for (const r of water(runs)) {
      for (const q of r.pts) {
        const inWall = Math.abs(q[0]) > p.g.halfAt(Math.max(0, q[1])) - 1;
        if (inWall && q[2] > well.d0 && q[2] < well.d1) expect(q[1], r.id).toBeGreaterThan(well.h);
      }
    }
    const floor = runs.find((r) => r.id === 'run-tank-crossover-floor')!;
    expect(floor.step).toBe('floor-pex');
    expect(floor.pts[1][2] < well.d0 || floor.pts[1][2] > well.d1).toBe(true);
    expect(runs.some((r) => r.id === 'run-pump-feed')).toBe(true);
    expect(runs.some((r) => r.to === 'Grey tank')).toBe(false);
  });

  it('hot lines start at the water heater when there is one, and the heater gets a cold feed', () => {
    const heater: Fixture = { id: 'water-heater', label: 'Water heater', system: 'cold', step: 'layout', x: -20, h: 10, d: 90 };
    const c = PEX_ROUGHIN.build(ctx([...others, heater]), values);
    const hot = c.runs!.find((r) => r.id === 'run-sink-hot')!;
    expect(hot.from).toBe('Water heater');
    expect(hot.pts[0]).toEqual([heater.x, heater.h + 1, heater.d]);
    expect(c.runs!.find((r) => r.id === 'run-heater-feed')!.from).toBe('Fresh tank');
    expect(c.runs!.find((r) => r.id === 'run-sink-cold')!.from).toBe('Fresh tank');
  });
});

describe('bathroom placement', () => {
  it('at the front on the driver side, behind the bench', () => {
    const p = compose(recipeById('family-bath-front-transit')!);
    const bath = p.solids.find((s) => s.part === 'toilet-cabinet')!;
    expect(bath.x1).toBeLessThan(0);
    expect(bath.d1).toBeCloseTo(p.g.shell.length - 1);
    for (const id of ['bath-slider', 'bath-aisle', 'bath-room', 'slider-clear']) expect(check(p, id).status, id).toBe('ok');
  });

  it('at the front on the passenger side, it stops behind the sliding door', () => {
    const p = compose(withValues(family, { 'toilet-cabinet.position': 'front' }));
    expect(check(p, 'bath-slider').status).toBe('ok');
    expect(check(p, 'slider-clear').status).toBe('ok');
    const bath = p.solids.find((s) => s.part === 'toilet-cabinet')!;
    expect(bath.x1).toBeGreaterThan(0);
    expect(bath.d1).toBeCloseTo(p.g.shell.slider.d0 - 0.5);
  });

  it('at the front on the passenger side, it clears the sliding door in every Transit van', () => {
    const transits = VANS.filter((v) => v.id.startsWith('transit-'));
    expect(transits.length).toBeGreaterThan(0);
    for (const van of transits) {
      const p = compose({ ...withValues(family, { 'toilet-cabinet.side': 'passenger', 'toilet-cabinet.position': 'front' }), van: van.id });
      for (const id of ['bath-slider', 'slider-clear']) expect(check(p, id).status, `${van.id} ${id}`).toBe('ok');
    }
  });

  it('the bench USB sits beside the bench, not above the toilet cabinet', () => {
    const p = compose(recipeById('family-bath-front-transit')!);
    expect(check(p, 'fixture-clear').status).toBe('ok');
    const usb = p.fixtures.find((f) => f.id === 'usb-bench')!;
    const bench = p.solids.filter((s) => s.part === 'bench');
    expect(usb.module).toBe('bench-fold');
    expect(usb.d).toBeGreaterThan(Math.min(...bench.map((s) => s.d0)));
    expect(usb.d).toBeLessThan(Math.max(...bench.map((s) => s.d1)));
    expect(usb.d).toBeGreaterThan(p.g.shell.length);
    expect(p.fixtures.filter((f) => f.id === 'usb-bench')).toHaveLength(1);
  });

  it('a socket inside a cabinet fails the fixture check', () => {
    const p = compose(recipeById('family-bath-front-transit')!);
    const cab = p.solids.find((s) => s.part === 'toilet-cabinet')!;
    const socket: Fixture = { id: 'x', label: 'Test socket', system: 'dc', cable: 'wire-14-2', fitting: 'usb-socket', step: 'layout', x: (cab.x0 + cab.x1) / 2, h: (cab.h0 + cab.h1) / 2, d: (cab.d0 + cab.d1) / 2, module: 'galley-later' };
    const c = fixtureClear([socket], p.solids);
    expect(c.status).toBe('fail');
    expect(c.detail).toMatch(/Test socket/);
    expect(fixtureClear([{ ...socket, module: cab.module }], p.solids).status).toBe('ok');
  });

  it('on the driver side ahead of the bed, it lands on the galley', () => {
    const p = compose(withValues(family, { 'toilet-cabinet.side': 'driver' }));
    expect(check(p, 'bath-room').status).toBe('fail');
    expect(check(p, 'bath-room').value).toMatch(/galley|fridge/);
  });

  it('a wet bath on the driver side puts its stubs and fan on the driver wall', () => {
    const r = recipeById('couple-wetbath-transit')!;
    const p = compose(withValues(r, { 'wet-bath.side': 'driver', 'wet-bath.position': 'front', 'galley-later.length': 20, 'galley-later.gapToSeat': 32 }));
    for (const id of ['shower-cold', 'shower-hot', 'bath-fan']) expect(p.fixtures.find((f) => f.id === id)!.x, id).toBeLessThan(0);
    // the tank is on the driver side too, so nothing crosses the floor
    expect(p.runs.some((x) => x.step === 'floor-pex')).toBe(false);
  });
});

describe('sliding door', () => {
  it('a socket on the passenger wall inside the opening fails the check', () => {
    const p = compose(withValues(family, { 'transit-148-hr.slideRear': 78 }));
    const c = check(p, 'slider-clear');
    expect(c.status).toBe('fail');
    expect(c.detail).toMatch(/Speaker, aisle, passenger side/);
  });
});

describe('layout from above', () => {
  const p = compose(family);
  const map = layout(p);
  const by = (id: string) => map.find((f) => f.id === id)!;

  it('has every area, inside the van, with real size', () => {
    for (const id of ['well-driver', 'well-passenger', 'slider', 'bench', 'bed', 'underbed', 'bay', 'storage-passenger', 'galley', 'bathroom']) expect(by(id), id).toBeDefined();
    for (const f of map) {
      expect(f.x1, f.id).toBeGreaterThan(f.x0);
      expect(f.d1, f.id).toBeGreaterThan(f.d0);
      expect(Math.abs(f.x0), f.id).toBeLessThanOrEqual(p.p.widthLow / 2 + 1e-9);
      expect(Math.abs(f.x1), f.id).toBeLessThanOrEqual(p.p.widthLow / 2 + 1e-9);
    }
    expect(new Set(map.map((f) => f.id)).size).toBe(map.length);
  });

  it('gives each area its side', () => {
    expect(by('bay').side).toBe('driver');
    expect(by('galley').side).toBe('driver');
    expect(by('bathroom').side).toBe('passenger');
    expect(by('slider').side).toBe('passenger');
    expect(by('bed').side).toBe('across');
  });

  it('the bathroom covers its taped outline, and the bed its zone', () => {
    const mark = p.solids.find((s) => s.part === 'mark-bath')!;
    const bath = by('bathroom');
    expect([bath.x1, bath.d0, bath.d1]).toEqual([mark.x1, mark.d0, mark.d1]);
    // the curtain hangs just inboard of the cabinet
    expect(mark.x0 - bath.x0).toBeLessThanOrEqual(0.5);
    expect([by('bed').d0, by('bed').d1]).toEqual([p.g.zone.d0, p.g.zone.d1]);
  });

  it('follows the options: bay and storage swap sides, the bathroom moves to the front', () => {
    const m = layout(compose(withValues(family, { 'electrical-star.side': 'passenger' })));
    expect(m.find((f) => f.id === 'bay')!.side).toBe('passenger');
    expect(m.some((f) => f.id === 'storage-driver')).toBe(true);
    const front = layout(compose(recipeById('family-bath-front-transit')!));
    const bath = front.find((f) => f.id === 'bathroom')!;
    expect(bath.side).toBe('driver');
    expect(bath.d0).toBeGreaterThan(front.find((f) => f.id === 'galley')!.d1 - 1e-9);
  });

  it('shows other things on the floor by name', () => {
    expect(by('subwoofer').kind).toBe('other');
    expect(by('subwoofer').label).toBe('Subwoofer');
  });
});
