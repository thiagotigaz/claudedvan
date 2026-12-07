import { describe, expect, it } from 'vitest';
import { compose, withModule } from './compose';
import { ahPerDay, budget, energyChecks, inverterLoads, solarAhPerDay, VOLTS } from './energy';
import type { Load, Recipe } from './types';
import { RECIPES } from '../recipes';
import { packBay, type BayBox } from '../modules/power';
import { CLEAR, layoutPanels, roofKeepOut, stringsFor } from '../modules/solar';

const family = RECIPES[0];
const powered = (values: Recipe['values'] = {}, modules: Recipe['modules'] = {}): Recipe => ({
  ...family,
  modules: { ...family.modules, power: 'lifepo4-12v', solar: 'solar-rigid', ...modules },
  values: { ...family.values, ...values },
});
const check = (r: Recipe, id: string) => compose(r).checks.find((c) => c.id === id)!;
const load = (watts: number, hoursPerDay: number, id = 'x'): Load => ({ id, label: id, watts, hoursPerDay });

describe('energy math', () => {
  it('turns watts and hours into amp-hours at 12.8 V', () => {
    expect(ahPerDay(load(128, 10))).toBeCloseTo(100);
    expect(ahPerDay(load(45, 10))).toBeCloseTo(450 / VOLTS);
  });

  it('counts solar at 75% of the panel rating over the sun hours', () => {
    expect(solarAhPerDay(400, 4.5)).toBeCloseTo((400 * 4.5 * 0.75) / 12.8);
  });

  it('days off the grid: usable battery over what charging does not put back', () => {
    const b = budget({ loads: [load(128, 10)], charges: [{ id: 's', label: 's', kind: 'solar', watts: 200 }], usableAh: 180, sunHours: 4.5, driveHours: 1.5, alternatorAmps: 20 });
    expect(b.useAh).toBeCloseTo(100);
    expect(b.solarAh).toBeCloseTo(52.73, 1);
    expect(b.driveAh).toBeCloseTo(30);
    expect(b.days).toBeCloseTo(180 / (100 - 52.734 - 30), 2);
  });

  it('has no limit when charging keeps up', () => {
    const b = budget({ loads: [load(12.8, 10)], charges: [], usableAh: 90, sunHours: 4.5, driveHours: 1, alternatorAmps: 20 });
    expect(b.days).toBe(Infinity);
    const [day, days] = energyChecks(b, [load(12.8, 10)], { battery: 'x', sunHours: 4.5, driveHours: 1, alternator: '20 A' });
    expect(day.status).toBe('ok');
    expect(days.value).toBe('no limit');
  });

  it('gives the hours of air conditioning left after the other loads', () => {
    const loads = [load(30 * VOLTS, 8, 'ac'), load(12.8, 20, 'fridge')];
    const b = budget({ loads, charges: [], usableAh: 252, sunHours: 4.5, driveHours: 0, alternatorAmps: 0 });
    const ac = energyChecks(b, loads, { battery: 'x', sunHours: 4.5, driveHours: 0, alternator: '' }).find((c) => c.id === 'ac-battery')!;
    // 252 usable, 20 Ah for the fridge, 232 Ah at 30 A
    expect(ac.value).toBe('7.7 of 8 h');
    expect(ac.status).toBe('warn');
  });
});

describe('the battery bank in a build', () => {
  it('uses 90% of the rated amp-hours', () => {
    expect(check(powered({ 'lifepo4-12v.size': '100', 'lifepo4-12v.count': 2 }), 'energy-day').value).toMatch(/of 180 Ah$/);
  });

  it('replaces the air conditioner\'s own battery warning with the real budget', () => {
    const without = compose(withModule(family, 'power', undefined)).checks.filter((c) => c.id === 'ac-battery');
    expect(without).toHaveLength(1);
    expect(without[0].detail).toMatch(/Plan a lithium bank/);
    const withPower = compose(powered()).checks.filter((c) => c.id === 'ac-battery');
    expect(withPower).toHaveLength(1);
    expect(withPower[0].detail).toMatch(/after the other loads/);
  });

  it('collects the loads of every module, including the ones after it in slot order', () => {
    const p = compose(powered());
    for (const id of ['fan', 'ac', 'fridge', 'tv', 'audio', 'usb-lower', 'light-upper']) expect(p.loads.some((l) => l.id === id), id).toBe(true);
  });

  it('solar and alternator charging add days', () => {
    const none = check(powered({ 'lifepo4-12v.dcdc': '0' }, { solar: undefined, climate: undefined }), 'energy-days');
    const both = check(powered({ 'lifepo4-12v.dcdc': '50', 'solar-rigid.count': 3 }, { climate: undefined }), 'energy-days');
    const days = (v: string) => (v === 'no limit' ? Infinity : parseFloat(v));
    expect(days(both.value)).toBeGreaterThan(days(none.value));
  });

  it('bought later: priced later, drawn as reserved space, wires still pulled', () => {
    const now = compose(powered());
    const later = compose(powered({ 'lifepo4-12v.buy': 'later' }));
    expect(later.bom.find((l) => l.item === 'lifepo4-300')?.later).toBe(true);
    expect(later.totals.later).toBeGreaterThan(now.totals.later);
    expect(later.totals.now).toBeLessThan(now.totals.now);
    expect(later.solids.filter((s) => s.part === 'battery').every((s) => s.kind === 'future')).toBe(true);
    expect(later.runs.some((r) => r.id === 'run-main')).toBe(true);
    expect(later.steps.find((s) => s.id === 'power-connect')?.title).toMatch(/later/);
  });

  it('an inverter-charger replaces a separate inverter and shore charger', () => {
    const p = compose(powered({ 'lifepo4-12v.inverter': '2000', 'lifepo4-12v.shore': 'yes' }));
    expect(p.bom.some((l) => l.item === 'invcharger-2000')).toBe(true);
    expect(p.bom.some((l) => l.item === 'charger-30' || l.item === 'inverter-2000')).toBe(false);
    expect(p.fixtures.filter((f) => f.id === 'shore')).toHaveLength(1);
  });
});

describe('loads that go through the inverter', () => {
  const heater: Load = { id: 'wh-heat', label: 'Water heater', watts: 1440 / 0.9, hoursPerDay: 0.3, acW: 1440 };
  const dc = load(30, 5, 'fan');
  const sizes = [{ label: 'a 3,000 W inverter', ratedW: 3000 }, { label: 'a 1,000 W inverter', ratedW: 1000 }, { label: 'a 2,000 W inverter', ratedW: 2000 }];

  it('says nothing when no load needs the inverter', () => {
    const r = inverterLoads([dc], 1000, sizes);
    expect(r.runs).toEqual([dc]);
    expect(r.checks).toEqual([]);
  });

  it('leaves out a load the inverter cannot carry and names the smallest choice that can', () => {
    const r = inverterLoads([dc, heater], 1000, sizes);
    expect(r.runs).toEqual([dc]);
    expect(r.checks).toHaveLength(1);
    expect(r.checks[0]).toMatchObject({ id: 'inverter-size', label: 'Inverter for the 120V loads', status: 'warn' });
    expect(r.checks[0].group).toBeUndefined();
    expect(r.checks[0].detail).toMatch(/water heater.*1,440 W.*a 2,000 W inverter/);
  });

  it('keeps a load the inverter can carry', () => {
    const r = inverterLoads([dc, heater], 2000, sizes);
    expect(r.runs).toEqual([dc, heater]);
    expect(r.checks[0].status).toBe('ok');
  });

  it('leaves the load out with no inverter', () => {
    const r = inverterLoads([heater], undefined, sizes);
    expect(r.runs).toEqual([]);
    expect(r.checks[0]).toMatchObject({ status: 'warn', value: 'no inverter' });
  });

  it('says so when no choice is big enough', () => {
    const r = inverterLoads([{ ...heater, acW: 3500 }], 1000, sizes);
    expect(r.checks[0].detail).toMatch(/more than any choice/);
  });
});

describe('the 120V water heater on the battery bank', () => {
  const heated = (inverter: string, extra: Recipe['values'] = {}) => powered({ 'lifepo4-12v.inverter': inverter, ...extra }, { hotwater: 'water-heater-120v' });
  const ah = (r: Recipe) => parseFloat(check(r, 'energy-day').value);
  // the day with no heater at all: HW-08 put the 120V tank in the family build itself
  const base = ah(withModule(powered({ 'lifepo4-12v.inverter': '2000' }), 'hotwater', undefined));

  it('leaves the heater out of the day on a 1,000 W inverter', () => {
    const r = heated('1000');
    expect(check(r, 'energy-day').value).toBe(check(powered({ 'lifepo4-12v.inverter': '1000' }), 'energy-day').value);
    expect(compose(r).loads.some((l) => l.id === 'wh-heat')).toBe(true);
    const c = check(r, 'inverter-size');
    expect(c.status).toBe('warn');
    expect(c.detail).toMatch(/2,000 W/);
  });

  it('counts the heater on a 2,000 W inverter, about 37 Ah for a tank', () => {
    const r = heated('2000');
    expect(Math.abs(ah(r) - base - 37.5)).toBeLessThanOrEqual(1);
    expect(check(r, 'inverter-size').status).toBe('ok');
  });

  it('counts more for more tanks', () => {
    expect(Math.abs(ah(heated('2000', { 'water-heater-120v.tanks': 2 })) - base - 75)).toBeLessThanOrEqual(1);
  });

  it('warns with no inverter', () => {
    expect(check(heated('0'), 'inverter-size').status).toBe('warn');
  });

  it('a shared inverter-charger of 2,000 W (1,600 W) still carries the 1,440 W heater', () => {
    expect(check(heated('2000', { 'lifepo4-12v.shore': 'yes' }), 'inverter-size').status).toBe('ok');
  });

  it('no longer carries the fixed wh-power warning', () => {
    expect(compose(heated('2000')).checks.some((c) => c.id === 'wh-power')).toBe(false);
  });

  it('a power station carries it on its own AC outlet', () => {
    const r = powered({ 'power-station.size': '2' }, { power: 'power-station', hotwater: 'water-heater-120v' });
    expect(check(r, 'inverter-size').status).toBe('ok');
  });
});

describe('the electrical bay', () => {
  const bay: BayBox = { x0: -35, x1: -25, d0: 5, d1: 35, top: 20 };
  const batt = (n: number, size: [number, number, number] = [12.9, 6.8, 8.5]) => Array.from({ length: n }, () => ({ part: 'battery', label: 'b', step: 's', size }));
  const item = (size: [number, number, number]) => ({ part: 'box', label: 'box', step: 's', size });
  const overlap = (a: { x0: number; x1: number; h0: number; h1: number; d0: number; d1: number }, b: typeof a) =>
    a.x0 < b.x1 - 1e-9 && b.x0 < a.x1 - 1e-9 && a.h0 < b.h1 - 1e-9 && b.h0 < a.h1 - 1e-9 && a.d0 < b.d1 - 1e-9 && b.d0 < a.d1 - 1e-9;

  it('packs batteries on the floor and the rest on the wall, inside the bay, without overlaps', () => {
    const pack = packBay(bay, batt(2), [item([7.3, 5.1, 2.8]), item([4.7, 1.8, 2.1]), item([7.1, 4.7, 1.7])]);
    expect(pack.short).toEqual({ length: 0, width: 0, height: 0 });
    expect(pack.placed).toHaveLength(5);
    for (const p of pack.placed) {
      expect(p.x0).toBeGreaterThanOrEqual(bay.x0);
      expect(p.x1).toBeLessThanOrEqual(bay.x1 + 1e-9);
      expect(p.d1).toBeLessThanOrEqual(bay.d1 + 1e-9);
      expect(p.h1).toBeLessThanOrEqual(bay.top + 1e-9);
    }
    pack.placed.forEach((a, i) => pack.placed.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  it('says how much length is missing', () => {
    const pack = packBay(bay, batt(3), []);
    // three 12.9" batteries with two 1/2" gaps need 39.7" in a 30" bay
    expect(pack.short.length).toBeCloseTo(10, 0);
    expect(pack.short.width).toBe(0);
  });

  it('says how much width and height are missing', () => {
    const pack = packBay({ ...bay, x1: -26.75, top: 9 }, batt(1, [20.5, 9.4, 8.6]), []);
    // 8 1/4" bay less the 1/2" board leaves 7 3/4" for a 9.4" wide battery
    expect(pack.short.width).toBeCloseTo(9.4 - 7.75);
    expect(pack.short.height).toBeCloseTo(0.75 + 8.6 - 9);
  });

  it('warns in the build when the bank does not fit, and passes when it does', () => {
    const big = check(powered({ 'lifepo4-12v.count': 4 }), 'bay-fit');
    expect(big.status).toBe('warn');
    expect(big.detail).toMatch(/more length/);
    const small = check(powered({ 'lifepo4-12v.size': '100', 'lifepo4-12v.count': 1, 'lifepo4-12v.dcdc': '0', 'lifepo4-12v.inverter': '0' }, { solar: undefined, audio: undefined }), 'bay-fit');
    expect(small.status).toBe('ok');
  });

  it('fits one or two 300 Ah batteries and the inverter in the power cupboard under the bed', () => {
    for (const count of [1, 2]) {
      const r = powered({ 'lifepo4-12v.place': 'cupboard', 'lifepo4-12v.size': '300', 'lifepo4-12v.count': count, 'lifepo4-12v.inverter': '1000' });
      const out = compose(r);
      const fit = out.checks.find((c) => c.id === 'bay-fit')!;
      expect(fit.status, fit.detail).toBe('ok');
      expect(fit.detail).toMatch(/cupboard under the bed/);
      expect(out.checks.some((c) => c.id === 'power-cupboard')).toBe(false);
      // the batteries and the inverter stand inside the cupboard, the fuse block stays on the wall bay
      const cup = out.solids.find((s) => s.part === 'power-cupboard')!;
      const inside = (s: { x0: number; x1: number; d0: number; d1: number }) => s.x0 >= cup.x0 - 1e-6 && s.x1 <= cup.x1 + 1e-6 && s.d0 >= cup.d0 - 1e-6 && s.d1 <= cup.d1 + 1e-6;
      expect(out.solids.filter((s) => s.part === 'battery')).toHaveLength(count);
      for (const s of out.solids.filter((x) => ['battery', 'inverter', 'class-t'].includes(x.part))) expect(inside(s), s.part).toBe(true);
      expect(inside(out.solids.find((s) => s.part === 'fuse-block')!)).toBe(false);
      expect(out.runs.some((x) => x.id === 'run-cupboard' && x.pts.every((q) => q[1] > 0))).toBe(true);
      expect(out.bom.some((l) => l.item === 'fuse-anl-150')).toBe(true);
      // 1000 W at 12.8 V and 85% inverter efficiency is 92 A; E-DC6 adds the fuse block's draws to it
      const cur = out.checks.find((c) => c.id === 'inverter-current')!;
      expect(cur.value).toMatch(/^[\d.]+ of /);
      expect(cur.detail).toMatch(/inverter pulls about 92 A/);
    }
  });

  it('keeps the batteries in the bay by default, with the same warning as before', () => {
    const big = compose(powered({ 'lifepo4-12v.place': 'bay', 'lifepo4-12v.count': 4 }));
    const fit = big.checks.find((c) => c.id === 'bay-fit')!;
    expect(fit.status).toBe('warn');
    expect(fit.detail).toMatch(/more length/);
    const small = check(powered({ 'lifepo4-12v.place': 'bay', 'lifepo4-12v.size': '100', 'lifepo4-12v.count': 1, 'lifepo4-12v.dcdc': '0', 'lifepo4-12v.inverter': '0' }, { solar: undefined, audio: undefined }), 'bay-fit');
    expect(small.status).toBe('ok');
    expect(small.detail).toMatch(/behind the driver-side wheel well/);
    expect(big.solids.some((s) => s.part === 'power-cupboard')).toBe(false);
    expect(big.runs.some((x) => x.id === 'run-cupboard')).toBe(false);
    expect(big.bom.some((l) => l.item === 'fuse-anl-150')).toBe(false);
  });

  it('packs the solar charge controller with the battery bank', () => {
    const p = compose(powered());
    expect(p.solids.filter((s) => s.part === 'mppt')).toHaveLength(1);
    const alone = compose(powered({}, { power: undefined }));
    expect(alone.solids.filter((s) => s.part === 'mppt')).toHaveLength(1);
    expect(alone.checks.find((c) => c.id === 'solar-battery')?.status).toBe('warn');
  });
});

describe('solar on the roof', () => {
  it('lays panels around a keep-out box', () => {
    const area = { x0: -28, x1: 28, d0: 0, d1: 100 };
    const fan = { x0: -11, x1: 11, d0: 30, d1: 50 };
    const panels = layoutPanels(area, [fan], 41.8, 20.9, 10);
    expect(panels.length).toBeGreaterThan(0);
    for (const q of panels) {
      expect(q.x0).toBeGreaterThanOrEqual(area.x0);
      expect(q.x1).toBeLessThanOrEqual(area.x1);
      expect(q.d1).toBeLessThanOrEqual(area.d1);
      expect(q.x0 < fan.x1 && fan.x0 < q.x1 && q.d0 < fan.d1 && fan.d0 < q.d1).toBe(false);
    }
  });

  it('keeps every panel 2" clear of the fan and the air conditioner in the family build', () => {
    const p = compose(powered({ 'solar-rigid.count': 10 }));
    const roof = p.solids.filter((s) => s.part === 'fan' || s.part === 'roof-ac');
    const keep = roofKeepOut({ g: p.g, solids: roof });
    expect(CLEAR).toBe(2);
    const panels = p.solids.filter((s) => s.part === 'solar-panel');
    expect(panels.length).toBeGreaterThan(0);
    for (const q of panels) for (const k of keep) expect(q.x0 < k.x1 && k.x0 < q.x1 && q.d0 < k.d1 && k.d0 < q.d1).toBe(false);
  });

  it('warns when the panels asked for do not all fit', () => {
    const c = check(powered({ 'solar-rigid.count': 10, 'solar-rigid.panel': '400' }), 'solar-fit');
    expect(c.status).toBe('warn');
    expect(c.value).toMatch(/of 10$/);
  });

  it('puts panels in series once parallel current gets too high for 10 AWG', () => {
    expect(stringsFor(3, 5.5)).toEqual({ series: 1, strings: 3 });
    expect(stringsFor(4, 10.5)).toEqual({ series: 2, strings: 2 });
  });

  it('a bigger array gets a bigger controller', () => {
    const small = compose(powered({ 'solar-rigid.count': 2 }));
    expect(small.bom.some((l) => l.item === 'mppt-30')).toBe(true);
    const big = compose(withModule(powered({ 'solar-rigid.count': 3, 'solar-rigid.panel': '200', 'solar-rigid.ahead': 60, 'solar-rigid.width': 60 }), 'climate', undefined));
    expect(big.bom.some((l) => l.item === 'mppt-50')).toBe(true);
  });
});
