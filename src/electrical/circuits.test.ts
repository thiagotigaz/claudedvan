import { describe, expect, it } from 'vitest';
import { circuits, voltageDropPct, type CircuitsInput } from './circuits';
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
      });
    }
  }
});
