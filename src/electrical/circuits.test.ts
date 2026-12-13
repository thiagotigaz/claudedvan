import { describe, expect, it } from 'vitest';
import { circuits, INVERTER_EFFICIENCY, voltageDropPct, type CircuitsInput } from './circuits';
import { VOLTS } from '../engine/energy';
import { WIRES } from './wire';
import { RECIPES } from '../recipes';
import { compose } from '../engine/compose';
import { MODULES } from '../modules';
import { VANS } from '../vans';
import type { Fixture, PowerPart, Run } from '../engine/types';

const family = RECIPES[0];

const run = (id: string, system: Run['system'], item: string, ft: number): Run => ({
  id, system, label: id, from: 'a', to: 'b', step: 'wire', pts: [], item, ft,
});
const fixture = (id: string, system: Fixture['system'], amps: number): Fixture => ({
  id, label: id, system, step: 'wire', x: 0, h: 0, d: 0,
  draw: { amps, source: 'spec', drop: 3 },
});
const input = (over: Partial<CircuitsInput>): CircuitsInput => ({ runs: [], fixtures: [], power: [], van: {}, loads: [], ...over });

describe('circuits() on the family build', () => {
  const p = compose(family);
  const all = [...p.circuits.feeders, ...p.circuits.dc, ...(p.circuits.ac?.branches ?? [])];

  it('makes one branch per dc run, with the PV pair as a pv branch', () => {
    const dcRuns = p.runs.filter((r) => r.system === 'dc' && WIRES[r.item]);
    expect(dcRuns.length).toBeGreaterThan(0);
    for (const r of dcRuns) {
      const b = all.find((x) => x.id === r.id);
      expect(b, r.id).toBeDefined();
      expect(b!.system).toBe(WIRES[r.item].use === 'pv' ? 'pv' : 'dc');
    }
    for (const b of p.circuits.dc) expect(b.from).toBe('fuse-block');
  });

  it('makes one 120V branch per ac run', () => {
    const acRuns = p.runs.filter((r) => r.system === 'ac' && WIRES[r.item]);
    expect(p.circuits.ac?.branches.map((b) => b.id)).toEqual(acRuns.map((r) => r.id));
  });

  it("keeps each branch's one-way length equal to the run's ft", () => {
    for (const b of all) expect(b.oneWayFt).toBe(p.runs.find((r) => r.id === b.id)!.ft);
  });

  it('starts the charging pair at the Transit CCP2', () => {
    expect(p.circuits.charging.alternator).toMatchObject({ label: 'Ford CCP2', amps: 175, page: 'pp. 130–131' });
  });

  it('says what each feeder reaches', () => {
    expect(p.circuits.feeders.find((b) => b.id === 'run-main')?.to).toBe('dcdc');
    expect(p.circuits.feeders.find((b) => b.system === 'pv')?.to).toBe('mppt');
    const cupboard = compose({ ...family, values: { ...family.values, 'lifepo4-12v.place': 'cupboard' } });
    expect(cupboard.circuits.feeders.find((b) => b.id === 'run-cupboard')?.to).toBe('cupboard');
  });

  it('leaves `to` off the fuse block circuits and the 120 V branches', () => {
    for (const b of [...p.circuits.dc, ...(p.circuits.ac?.branches ?? [])]) expect('to' in b, b.id).toBe(false);
  });

  it('has the battery and its main fuse', () => {
    expect(p.circuits.battery).toMatchObject({ mainFuse: 300, switch: true, shunt: true });
    expect(p.circuits.battery!.ah).toBeGreaterThan(0);
  });
});

describe('voltageDropPct', () => {
  it('gives 2.0 % for 20 ft of 10 AWG tinned at 5 A on 12.8 V', () => {
    expect(voltageDropPct(WIRES['wire-10-2'], 20, 5, 12.8)).toBeCloseTo(2.0, 1);
  });

  it('is what a branch reports', () => {
    const o = circuits(input({ runs: [run('run-pump', 'dc', 'wire-10-2', 20)], fixtures: [fixture('pump', 'dc', 5)] }));
    expect(o.dc[0].dropPct).toBeCloseTo(2.0, 1);
    expect(o.dc[0].fuseFrom).toBe('sized');
    expect(o.dc[0].fuse).toBe(7.5); // 5 A × 1.25 = 6.25 A needs the 7.5 A fuse
  });
});

describe('circuits() AC side', () => {
  const shore: PowerPart = { kind: 'shore-charger', id: 'charger', label: 'Shore charger', amps: 30 };
  const inv: PowerPart = { kind: 'inverter', id: 'inverter', label: 'Inverter', watts: 1000 };

  it('reports no transfer switch for shore power and a separate inverter', () => {
    const o = circuits(input({ fixtures: [fixture('shore', 'ac', 30)], power: [shore, inv] }));
    expect(o.ac).toMatchObject({ source: 'inverter', transfer: 'none' });
  });

  it('reports the inverter-charger transfer switch as internal', () => {
    const o = circuits(input({ power: [{ ...inv, kind: 'inverter-charger' }] }));
    expect(o.ac).toMatchObject({ source: 'inverter-charger', transfer: 'internal' });
  });

  it('reports no ac side when nothing feeds or draws 120V', () => {
    expect(circuits(input({})).ac).toBeUndefined();
  });
});

describe('circuits() cupboard run', () => {
  const battery: PowerPart = { kind: 'battery', id: 'battery', label: 'Battery', ah: 600, bmsAmps: 400 };
  const mainFuse: PowerPart = { kind: 'main-fuse', id: 'class-t', label: 'Class T fuse, 300 A', amps: 300, fuse: 300 };
  const inverter: PowerPart = { kind: 'inverter', id: 'inverter', label: 'Inverter', watts: 2000 };
  const feeder: PowerPart = { kind: 'feeder', id: 'cupboard-fuse', label: 'Cupboard 2/0 fuse, 150 A', item: 'fuse-anl-150', wire: 'cable-2-0', fuse: 150 };

  it("fuses the run with its own 150 A fuse and sizes its current at the inverter's efficiency", () => {
    const o = circuits(input({ runs: [run('run-cupboard', 'main', 'cable-2-0', 5)], power: [battery, mainFuse, inverter, feeder] }));
    expect(o.feeders[0]).toMatchObject({ id: 'run-cupboard', fuse: 150, fuseFrom: 'maker', amps: Math.ceil(2000 / (12.8 * INVERTER_EFFICIENCY)) });
    expect(o.feeders[0].amps).toBe(184);
    expect(o.battery!.mainFuse).toBe(300);
  });

  it('does not borrow the main fuse when no cupboard fuse is published', () => {
    const o = circuits(input({ runs: [run('run-cupboard', 'main', 'cable-2-0', 5)], power: [battery, mainFuse, inverter] }));
    expect(o.feeders[0].fuseFrom).toBe('sized');
    expect(o.feeders[0].fuse).not.toBe(300);
  });

  it('carries the 150 A fuse on every composed cupboard run, and publishes none without a cupboard', () => {
    let seen = 0;
    for (const van of VANS) {
      for (const m of MODULES.filter((x) => x.slot === 'underbed')) {
        const cupboard = { ...family, van: van.id, modules: { ...family.modules, underbed: m.id }, values: { ...family.values, 'lifepo4-12v.place': 'cupboard' } };
        const p = compose(cupboard);
        const has = p.runs.some((r) => r.id === 'run-cupboard');
        expect(p.power.some((x) => x.id === 'cupboard-fuse'), `${m.id} in ${van.id}`).toBe(has);
        const b = p.circuits.feeders.find((x) => x.id === 'run-cupboard');
        if (has && b) {
          seen++;
          const inv = p.power.find((x) => x.kind === 'inverter');
          expect(b.fuse, `${m.id} in ${van.id}`).toBe(150);
          expect(b.fuseFrom).toBe('maker');
          if (inv?.watts) expect(b.amps).toBe(Math.ceil(inv.watts / (VOLTS * INVERTER_EFFICIENCY)));
          expect(p.circuits.battery!.mainFuse).toBe(300);
        }
        const bay = compose({ ...cupboard, values: { ...cupboard.values, 'lifepo4-12v.place': 'bay' } });
        expect(bay.power.some((x) => x.id === 'cupboard-fuse'), `bay ${m.id} in ${van.id}`).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('circuits() with no power module', () => {
  it('still has branches, and no battery', () => {
    const modules = { ...family.modules };
    delete modules.power;
    const p = compose({ ...family, modules });
    expect(p.circuits.battery).toBeUndefined();
    expect(p.circuits.dc.length + (p.circuits.ac?.branches.length ?? 0)).toBeGreaterThan(0);
    expect(p.circuits.notes).toContain('No battery picked yet: fuses are what to buy later.');
  });

  it('says so for a synthetic input too', () => {
    const o = circuits(input({ runs: [run('run-fan', 'dc', 'wire-10-2', 10)], fixtures: [fixture('fan', 'dc', 2)] }));
    expect(o.battery).toBeUndefined();
    expect(o.notes).toHaveLength(1);
  });
});

describe('circuits() on every sample', () => {
  for (const r of RECIPES) {
    it(`${r.id} gives every feeder a \`to\``, () => {
      for (const b of compose(r).circuits.feeders) expect(b.to, b.id).toBeDefined();
    });
  }
});

describe('circuits() on every van and every module', () => {
  for (const van of VANS) {
    for (const m of MODULES) {
      it(`${van.id} with ${m.id}`, () => {
        const p = compose({ ...family, van: van.id, modules: { ...family.modules, [m.slot]: m.id } });
        expect(p.circuits.notes).toBeInstanceOf(Array);
        for (const b of [...p.circuits.feeders, ...p.circuits.dc, ...(p.circuits.ac?.branches ?? [])]) {
          expect(Number.isFinite(b.dropPct), b.id).toBe(true);
          expect(b.fuse, b.id).toBeGreaterThan(0);
        }
        for (const b of p.circuits.feeders) expect(b.to, b.id).toBeDefined();
      });
    }
  }
});
