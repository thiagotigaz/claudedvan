import { describe, expect, it } from 'vitest';
import { compose, withModule } from './compose';
import { RECIPES } from '../recipes';
import { GALLEY_BUILD } from '../modules/galley';
import type { Ctx, Recipe, Solid } from './types';
import { fmtIn } from '../model/format';

const family = RECIPES[0];
// without wheel-well tanks, so the galley is the one that holds the fresh tank
// and without the water heater (HW-08 put it in the family build): these tests are about the galley's own fit, and hotwater.test.ts covers where the heater goes
const galley = (id: string, values: Recipe['values'] = {}): Recipe => ({ ...withModule(withModule(withModule(family, 'water', undefined), 'hotwater', undefined), 'galley', id), values: { ...family.values, 'galley-build.start': 'after', 'galley-build.length': 42, 'galley-build.stove': 'none', ...values } });
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id);
const GALLEY_FIXTURES = ['fridge', 'pump', 'sink-cold', 'sink-hot', 'tank', 'usb-galley', 'ac-galley'];

describe('galley side', () => {
  for (const id of ['galley-build', 'galley-later']) {
    it(`${id} puts every galley fixture on the side it stands on`, () => {
      for (const [side, sign] of [['driver', -1], ['passenger', 1]] as const) {
        const p = compose(galley(id, { [`${id}.side`]: side }));
        const fx = p.fixtures.filter((f) => GALLEY_FIXTURES.includes(f.id));
        expect(fx.map((f) => f.id).sort()).toEqual([...GALLEY_FIXTURES].sort());
        for (const f of fx) expect(Math.sign(f.x), `${id} ${side} ${f.id}`).toBe(sign);
      }
    });

    it(`${id} on the passenger side fails across the sliding door and passes ahead of it`, () => {
      const across = galley(id, { [`${id}.side`]: 'passenger' });
      expect(check(across, 'galley-slider')?.status).toBe('fail');
      const p = compose(across);
      const ahead = galley(id, { [`${id}.side`]: 'passenger', [`${id}.length`]: 30, [`${id}.gapToSeat`]: p.g.shell.length - p.g.shell.slider.d0 + 1 });
      expect(check(ahead, 'galley-slider')?.status).toBe('ok');
      expect(check(galley(id), 'galley-slider')?.status).toBe('ok');
    });
  }

  it('the built galley stands clear of the bed, and fails when it runs into it', () => {
    expect(check(galley('galley-build'), 'galley-clear')?.status).toBe('ok');
    const long = check(galley('galley-build', { 'galley-build.length': 70 }), 'galley-clear');
    expect(long?.status).toBe('fail');
    expect(long?.detail).toMatch(/post|bed|ledger/);
  });

  it('the built galley composes with every choice and passes its checks by default', () => {
    expect(compose(galley('galley-build')).checks.filter((c) => c.status === 'fail')).toEqual([]);
    for (const [k, vals] of Object.entries({ sink: ['front', 'middle', 'rear', 'none'], fridge: ['chest', 'upright', 'none'], stove: ['portable', 'built-in', 'none'], storage: ['drawers', 'doors', 'mix'] })) {
      for (const x of vals) expect(compose(galley('galley-build', { [`galley-build.${k}`]: x })).problems, `${k}=${x}`).toEqual([]);
    }
  });

  it('draws the carcass, top, drawers, sink and fridge as separate parts, inside the counter footprint', () => {
    const p = compose(galley('galley-build', { 'galley-build.storage': 'drawers', 'galley-build.sink': 'none', 'galley-build.stove': 'built-in', 'galley-build.fridge': 'chest' }));
    const parts = new Set(p.solids.map((s) => s.part));
    for (const part of ['galley-carcass', 'countertop', 'galley-drawer', 'galley-front', 'fridge-unit', 'fridge-tray', 'cooktop']) expect(parts.has(part), part).toBe(true);
    const withSink = new Set(compose(galley('galley-build')).solids.map((s) => s.part));
    for (const part of ['sink', 'faucet', 'galley-door']) expect(withSink.has(part), part).toBe(true);
    const top = p.solids.find((s) => s.part === 'countertop')!;
    for (const s of p.solids.filter((x) => x.part.startsWith('galley-') || x.part.startsWith('fridge'))) {
      expect(s.d0, s.part).toBeGreaterThanOrEqual(top.d0 - 1e-9);
      expect(s.d1, s.part).toBeLessThanOrEqual(top.d1 + 1e-9);
      expect(s.h1, s.part).toBeLessThanOrEqual(top.h0 + 1e-9);
    }
    expect(p.bom.some((l) => l.item.startsWith('slides-bb-'))).toBe(true);
  });

  describe('over the driver tank', () => {
    const over = (values: Recipe['values'] = {}): Recipe => ({ ...family, values: { ...family.values, 'galley-build.start': 'over', ...values } });

    it('the family build starts the counter over the tank and passes the galley checks', () => {
      expect(family.values['galley-build.start']).toBe('over');
      const p = compose(family);
      expect(p.problems).toEqual([]);
      for (const id of ['galley-clear', 'galley-aisle', 'galley-tank-cupboard', 'galley-slider']) expect(check(family, id)?.status, `${id}: ${check(family, id)?.detail}`).toBe('ok');
      if (family.values['galley-build.stove'] !== 'none') expect(check(family, 'galley-stove')?.status).toBe('ok');
      expect(p.checks.filter((c) => c.status === 'fail')).toEqual([]);
      // the counter reaches the bed (within a few inches of the wall ledgers' front end) and the tank is inside the cupboard
      const top = p.solids.find((s) => s.part === 'countertop')!;
      const ledger = p.solids.filter((s) => s.part === 'ledger' && s.x0 < 0);
      expect(ledger.length).toBeGreaterThan(0);
      const bedEnd = Math.max(...ledger.map((s) => s.d1));
      expect(top.d0).toBeGreaterThanOrEqual(bedEnd - 1e-9);
      expect(top.d0 - bedEnd).toBeLessThan(2);
      const tank = p.solids.filter((s) => s.part === 'tank-driver' && s.d1 > top.d0 && s.h1 > 0.05);
      const shelf = p.solids.find((s) => s.part === 'galley-shelf' && s.d0 === top.d0)!;
      expect(tank.length).toBeGreaterThan(0);
      for (const t of tank) expect(shelf.h0).toBeGreaterThanOrEqual(t.h1 + 0.5 - 1e-9);
    });

    it('draws no galley panel through the tank', () => {
      const p = compose(family);
      const tank = p.solids.filter((s) => s.part === 'tank-driver');
      const mine = p.solids.filter((s) => s.part.startsWith('galley-') && s.kind !== 'mark');
      const hit = (a: Solid, b: Solid) => a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.h0 < b.h1 - 1e-6 && a.h1 > b.h0 + 1e-6 && a.d0 < b.d1 - 1e-6 && a.d1 > b.d0 + 1e-6;
      for (const m of mine) for (const t of tank) expect(hit(m, t), `${m.part} hits the tank`).toBe(false);
    });

    it('lists the cupboard door, cleat and shelf in the cut list', () => {
      const p = compose(family);
      expect(p.parts.some((r) => r.name.startsWith('Tank cupboard: wall cleat'))).toBe(true);
      expect(p.parts.some((r) => r.name.startsWith('Tank cupboard: door'))).toBe(true);
    });

    it('composes in every van, with or without a tank under the counter', () => {
      for (const water of ['wheel-well-tanks', undefined]) {
        const r = withModule(over(), 'water', water);
        const p = compose(r);
        expect(p.problems, String(water)).toEqual([]);
        const c = check(r, 'galley-tank-cupboard');
        expect(c?.status, String(water)).toBe(water ? 'ok' : 'warn');
      }
    });

    it('still fails for anything else in the footprint', () => {
      const long = check(over({ 'galley-build.length': 70 }), 'galley-clear');
      expect(long?.status).toBe('fail');
      expect(long?.detail).toMatch(/post|bed|ledger/);
      expect(long?.detail).not.toMatch(/tank-driver/);
    });

    it('fails when the tank is taller than the shelf allows', () => {
      const tall = over({ 'wheel-well-tanks.driverModel': 'torva-33' });
      const c = check(tall, 'galley-clear');
      expect(c?.status).toBe('fail');
      expect(c?.detail).toMatch(/tank-driver/);
      expect(c?.detail).toMatch(/tall/);
      expect(check(tall, 'galley-tank-cupboard')?.status).toBe('fail');
    });

    it('does not ignore the tank when the counter starts after it', () => {
      const r = over({ 'galley-build.start': 'after' });
      expect(check(r, 'galley-clear')?.status).toBe('fail');
    });
  });

  it('leaves the tank to a water module that already placed one', () => {
    const p = compose(galley('galley-build'));
    const tank = { id: 'tank', label: 'Fresh water tank', system: 'cold' as const, step: 'layout', x: -30, h: 20, d: 45 };
    const ctx: Ctx = { p: p.p, g: p.g, t: 0, has: (slot) => p.recipe.modules[slot], fixtures: [tank], solids: [] };
    const values = Object.fromEntries(Object.entries(GALLEY_BUILD.params).map(([k, d]) => [k, d.value]));
    const c = GALLEY_BUILD.build(ctx, values as never);
    expect(c.fixtures?.some((f) => f.id === 'tank')).toBe(false);
    expect(c.fixtures?.some((f) => f.id === 'pump')).toBe(true);
    expect(c.solids?.some((s) => s.part === 'fresh-tank')).toBe(false);
    expect(c.bom?.some((l) => l.item === 'fresh-tank')).toBe(false);
  });
});

describe('overhead cabinets', () => {
  const cab = (values: Recipe['values'] = {}): Recipe => ({ ...withModule(family, 'storage', 'overhead-cabinets'), values: { ...family.values, ...values } });
  const boxesOf = (r: Recipe) => compose(r).solids.filter((s) => s.part === 'cabinet');
  const overlaps = (a: Solid, b: Solid) => a.x0 < b.x1 && a.x1 > b.x0 && a.h0 < b.h1 && a.h1 > b.h0 && a.d0 < b.d1 && a.d1 > b.d0;

  it('passes every check in the family build, and hangs on both walls ahead of the bed', () => {
    const p = compose(cab());
    expect(p.problems).toEqual([]);
    expect(p.checks.filter((c) => c.status === 'fail')).toEqual([]);
    const box = boxesOf(cab());
    expect(box.some((s) => s.x0 < 0) && box.some((s) => s.x1 > 0)).toBe(true);
    for (const s of box) expect(s.d0).toBeGreaterThanOrEqual(p.g.zone.d1);
  });

  it('reports the headroom at the aisle edge from the height', () => {
    const p = compose(cab({ 'overhead-cabinets.height': 20 }));
    const c = p.checks.find((x) => x.id === 'cab-head')!;
    expect(c.value).toBe(fmtIn(p.p.interiorHeight - 20));
    expect(c.status).toBe('warn');
  });

  it('stays inside the wall curve and under the ceiling', () => {
    const p = compose(cab());
    for (const s of boxesOf(cab())) {
      expect(Math.max(Math.abs(s.x0), Math.abs(s.x1))).toBeLessThanOrEqual(p.g.halfAt(s.h1) + 1e-9);
      expect(s.h1).toBeLessThanOrEqual(p.p.interiorHeight + 1e-9);
    }
  });

  it('stops at the sliding door when it would hang in the opening, and runs over it when it is above', () => {
    const p = compose(cab());
    const { slider } = p.g.shell;
    const pass = (r: Recipe) => boxesOf(r).filter((s) => s.x0 > 0);
    for (const s of pass(cab({ 'overhead-cabinets.doorTop': 70 }))) expect(s.d1 <= slider.d0 || s.d0 >= slider.d1).toBe(true);
    expect(pass(cab({ 'overhead-cabinets.doorTop': 50 })).some((s) => s.d1 > slider.d0)).toBe(true);
  });

  describe('with the door top left at 0, the sliding door height comes from the van', () => {
    const slideText = (van: string) => {
      const p = compose({ ...cab(), van });
      return { p, detail: p.checks.find((c) => c.id === 'cab-slider')?.detail ?? '' };
    };

    it('on the Transit 148 high roof it is the Ford 63.0" less the floor build-up', () => {
      const { p, detail } = slideText('transit-148-hr');
      expect(p.p.slideHeight).toBeLessThan(63.0);
      expect(p.p.slideHeight).toBeGreaterThan(60);
      expect(detail).toContain(`door opening top, ${fmtIn(p.p.slideHeight)}`);
    });

    it('on the Transit 148 low roof it is the Ford 49.6" less the floor build-up', () => {
      const { p, detail } = slideText('transit-148-lr');
      expect(p.p.slideHeight).toBeLessThan(49.6);
      expect(p.p.slideHeight).toBeGreaterThan(46);
      expect(detail).toContain(`door opening top, ${fmtIn(p.p.slideHeight)}`);
    });

    it('on the low roof the passenger side cabinets stop at the slider', () => {
      const r = { ...cab(), van: 'transit-148-lr' };
      const { slider } = compose(r).g.shell;
      const pass = boxesOf(r).filter((s) => s.x0 > 0);
      for (const s of pass) expect(s.d1 <= slider.d0 || s.d0 >= slider.d1).toBe(true);
    });
  });

  it('never hits the fan, the air conditioner, the TV or anything else hanging from the ceiling', () => {
    // a deep cabinet and a big TV, so the TV is in the way
    const r = cab({ 'overhead-cabinets.depth': 20, 'ceiling-tv.size': 40 });
    const p = compose(r);
    const mine = new Set(['cabinet', 'cabinet-door', 'cabinet-lip']);
    const others = p.solids.filter((s) => !mine.has(s.part) && !s.layer && !s.move && s.kind !== 'mark' && s.part !== 'cabinet-rail');
    for (const c of p.solids.filter((s) => mine.has(s.part))) for (const o of others) expect(overlaps(c, o), `${c.part} hits ${o.part}`).toBe(false);
    expect(p.checks.find((c) => c.id === 'cab-stops')?.value).toMatch(/tv/);
  });

  it('fails when it reaches over the raised bunk, and is fine over a bed without one', () => {
    expect(check(cab({ 'overhead-cabinets.start': 2 }), 'cab-bunk')?.status).toBe('fail');
    expect(check(cab(), 'cab-bunk')?.status).toBe('ok');
    const couple = { ...withModule(RECIPES.find((r) => r.id === 'couple-transit')!, 'storage', 'overhead-cabinets'), values: { 'overhead-cabinets.start': 2 } };
    expect(compose(couple).checks.find((c) => c.id === 'cab-bunk')).toBeUndefined();
  });

  it('adds a rail and its rivnuts before the walls close, and steps after the panels', () => {
    const p = compose(cab());
    const at = (id: string) => p.stepIndex.get(id)!;
    expect(p.solids.some((s) => s.part === 'cabinet-rail' && s.step === 'furring')).toBe(true);
    expect(p.anchors.some((a) => a.type === 'cabinet-rivnut' && a.step === 'rivnuts')).toBe(true);
    expect(at('cabinets')).toBeGreaterThan(at('wall-panels'));
    expect(at('cabinets')).toBeGreaterThan(at('ceiling-panels'));
  });
});

describe('drawer bank under the bed', () => {
  const bank = (values: Recipe['values'] = {}): Recipe => ({ ...withModule(family, 'underbed', 'drawer-bank'), values: { ...family.values, ...values } });

  it('holds up the middle beam with the partition, or the dividers in one row', () => {
    for (const r of [bank(), bank({ 'drawer-bank.rows': 'one' })]) {
      const p = compose(r);
      const mid = p.g.lower.middle;
      const holds = p.solids.filter((s) => ['partition', 'bank-divider'].includes(s.part) && Math.abs(s.h1 - p.g.lower.beamBottom) < 1e-9 && s.d0 < mid.d1 && s.d1 > mid.d0);
      expect(holds.length).toBeGreaterThan(0);
      expect(p.checks.find((c) => c.id === 'bank-beam')?.status).toBe('ok');
    }
    expect(check(bank({ 'drawer-bank.rows': 'one', 'drawer-bank.across': 1 }), 'bank-beam')?.status).toBe('warn');
  });

  it('sizes the slides from the row depth', () => {
    const two = compose(bank());
    expect(two.bom.some((l) => l.item === 'slides-22')).toBe(true);
    const one = compose(bank({ 'drawer-bank.rows': 'one' }));
    expect(one.bom.some((l) => l.item === 'slides-48')).toBe(true);
    expect(one.bom.some((l) => l.item === 'slides-26')).toBe(false);
  });

  it('counts the drawers across, in rows and tiers', () => {
    const p = compose(bank({ 'drawer-bank.across': 3, 'drawer-bank.tiers': 2, 'lifepo4-12v.place': 'bay' }));
    expect(p.solids.filter((s) => s.part === 'bank-drawer')).toHaveLength(12);
    expect(p.problems).toEqual([]);
  });

  it('gives the driver-side column of the front row to the power cupboard, one column of tiers fewer', () => {
    const p = compose(bank({ 'drawer-bank.across': 3, 'drawer-bank.tiers': 2, 'lifepo4-12v.place': 'cupboard' }));
    expect(p.solids.filter((s) => s.part === 'bank-drawer')).toHaveLength(10);
    expect(p.solids.filter((s) => s.part === 'power-cupboard')).toHaveLength(1);
    expect(p.solids.filter((s) => s.part === 'cupboard-door')).toHaveLength(1);
    expect(p.problems).toEqual([]);
  });
});
