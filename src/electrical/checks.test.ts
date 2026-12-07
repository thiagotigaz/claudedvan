import { describe, expect, it } from 'vitest';
import { electricalChecks } from './checks';
import { INVERTER_EFFICIENCY, type Branch, type OneLine } from './circuits';
import { maxFuse, WIRES } from './wire';
import { VOLTS } from '../engine/energy';
import { compose } from '../engine/compose';
import { RECIPES } from '../recipes';
import type { Check, Fixture, PowerPart } from '../engine/types';

const branch = (over: Partial<Branch> = {}): Branch => ({
  id: 'run-pump', label: 'Water pump', system: 'dc', from: 'fuse-block', wire: 'wire-14-2', gauge: '14 AWG', oneWayFt: 5,
  amps: 5, ampsSource: 'spec', fuse: 7.5, fuseFrom: 'sized', maxFuse: 15, dropPct: 1, dropLimit: 10, step: 'wire', ...over,
});
const line = (over: Partial<OneLine> = {}): OneLine => ({ charging: {}, feeders: [], dc: [], notes: [], ...over });
const ac = (over: Partial<NonNullable<OneLine['ac']>> = {}): NonNullable<OneLine['ac']> => ({
  source: 'inverter', transfer: 'none', panel: true, branches: [], ...over,
});
const shoreBranch = (over: Partial<Branch> = {}): Branch =>
  branch({ id: 'run-shore', label: 'Shore power inlet', system: 'ac', from: 'ac-panel', wire: 'wire-12-3', gauge: '12 AWG', amps: 30, ampsSource: 'estimate', fuse: 40, maxFuse: 20, dropLimit: 10, ...over });
const outlet = (over: Partial<Branch> = {}): Branch =>
  branch({ id: 'run-ac-galley', label: '120V outlet, galley', system: 'ac', from: 'ac-panel', wire: 'wire-12-3', gauge: '12 AWG', amps: 10, fuse: 15, maxFuse: 20, ...over });
const inverter: PowerPart = { kind: 'inverter', id: 'inverter', label: 'Inverter', watts: 1000 };
const fixture = (over: Partial<Fixture> = {}): Fixture => ({ id: 'shore', label: 'Shore power inlet', system: 'ac', step: 'wire', x: -20, h: 10, d: 60, ...over });

const run = (o: OneLine, power: PowerPart[] = [], fixtures: Fixture[] = [], opts?: { strict?: boolean }): Check[] =>
  electricalChecks(o, { power, fixtures }, opts);
const get = (cs: Check[], id: string) => cs.find((c) => c.id === id);

describe('electricalChecks: every check is in group electrical and returns nothing when its feature is absent', () => {
  it('returns no rows for an empty diagram', () => {
    expect(run(line())).toEqual([]);
  });

  it('puts every row in group electrical, one per rule', () => {
    const cs = run(
      line({ battery: { label: 'b', ah: 300, bmsAmps: 200, mainFuse: 300, switch: true, shunt: true }, dc: [branch()], ac: ac({ branches: [outlet()] }) }),
      [inverter, { kind: 'fuse-block', id: 'fuse-block', label: 'Fuse block' }],
    );
    const ids = cs.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of cs) expect(c.group, c.id).toBe('electrical');
  });
});

describe('E-DC1 fuse-protects-wire', () => {
  it('fails a 14 AWG branch with a 20 A fuse and names it', () => {
    const c = get(run(line({ dc: [branch({ fuse: 20, amps: 14 })] })), 'fuse-protects-wire')!;
    expect(c.status).toBe('fail');
    expect(c.value).toBe('20 A fuse on 14 AWG');
    expect(c.detail).toMatch(/Water pump/);
  });
  it('is ok when the fuse is at or under what the wire takes', () => {
    expect(get(run(line({ dc: [branch({ fuse: 15 })] })), 'fuse-protects-wire')!.status).toBe('ok');
  });
  it('leaves the PV breaker to E-PV1', () => {
    const pv = branch({ id: 'run-solar-in', system: 'pv', from: 'pv', wire: 'wire-pv-10', gauge: '10 AWG', fuse: 60, maxFuse: 30 });
    expect(get(run(line({ feeders: [pv] })), 'fuse-protects-wire')).toBeUndefined();
  });
});

describe('E-DC2 fuse-holds-load', () => {
  it('warns when a fuse is under 125% of the draw', () => {
    const c = get(run(line({ dc: [branch({ amps: 10, fuse: 10 })] })), 'fuse-holds-load')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe('10 A fuse for 10 A');
  });
  it('is ok at 125%', () => {
    expect(get(run(line({ dc: [branch({ amps: 8, fuse: 10 })] })), 'fuse-holds-load')!.status).toBe('ok');
  });
});

describe('E-DC3 voltage-drop', () => {
  it('warns over the limit and names a wire that fits', () => {
    const c = get(run(line({ dc: [branch({ wire: 'wire-14-2', gauge: '14 AWG', oneWayFt: 30, amps: 10, fuse: 15, dropPct: 6, dropLimit: 3 })] })), 'voltage-drop')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe('6% on 14 AWG, limit 3%');
    expect(c.detail).toMatch(/would fit/);
  });
  it('is ok within the limit, and skips the PV pair', () => {
    expect(get(run(line({ dc: [branch()] })), 'voltage-drop')!.status).toBe('ok');
    const pv = branch({ system: 'pv', from: 'pv', wire: 'wire-pv-10', dropPct: 9, dropLimit: 3 });
    expect(get(run(line({ feeders: [pv] })), 'voltage-drop')).toBeUndefined();
  });
});

describe('E-DC4 main-fuse', () => {
  const battery = (mainFuse: number) => ({ label: 'b', ah: 300, bmsAmps: 400, mainFuse, switch: true, shunt: true });
  const cap = maxFuse(WIRES['cable-2-0']);
  it('fails a fuse over the cable', () => {
    expect(get(run(line({ battery: battery(cap + 50) })), 'main-fuse')!.status).toBe('fail');
  });
  it('warns a fuse under the inverter plus the fuse block', () => {
    const c = get(run(line({ battery: battery(100), dc: [branch({ amps: 40 })] }), [inverter]), 'main-fuse')!;
    expect(c.status).toBe('warn');
  });
  it('is ok when it carries the load and protects the cable', () => {
    expect(get(run(line({ battery: battery(150), dc: [branch({ amps: 10 })] }), [inverter]), 'main-fuse')!.status).toBe('ok');
  });
  it('is absent with no battery', () => {
    expect(get(run(line()), 'main-fuse')).toBeUndefined();
  });
});

describe('E-DC5 fuse-block-total', () => {
  const block: PowerPart = { kind: 'fuse-block', id: 'fuse-block', label: 'Fuse block' };
  it('warns over 100 A', () => {
    const c = get(run(line({ dc: [branch({ amps: 60 }), branch({ id: 'b', amps: 50 })] }), [block]), 'fuse-block-total')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe('110 of 100 A');
  });
  it('warns a feed fuse over the rating, if the part states one', () => {
    expect(get(run(line({ dc: [branch()] }), [{ ...block, fuse: 150 }]), 'fuse-block-total')!.status).toBe('warn');
  });
  it('is ok within 100 A', () => {
    expect(get(run(line({ dc: [branch({ amps: 40 })] }), [block]), 'fuse-block-total')!.status).toBe('ok');
  });
});

describe('E-DC6 inverter-current', () => {
  const battery = (bmsAmps: number) => ({ label: 'b', ah: 100, bmsAmps, mainFuse: 300, switch: true, shunt: true });
  const invAmps = Math.ceil(1000 / (VOLTS * INVERTER_EFFICIENCY));
  it('warns when the BMS is under the inverter plus the DC draws', () => {
    const c = get(run(line({ battery: battery(100), dc: [branch({ amps: 20 })] }), [inverter]), 'inverter-current')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe(`${invAmps + 20} of 100 A`);
    expect(c.label).toBe('Battery current for the inverter');
  });
  it('is ok when the BMS covers both, and counts no inverter as 0 A', () => {
    expect(get(run(line({ battery: battery(200), dc: [branch({ amps: 20 })] }), [inverter]), 'inverter-current')!.status).toBe('ok');
    expect(get(run(line({ battery: battery(100), dc: [branch({ amps: 20 })] })), 'inverter-current')!.value).toBe('20 of 100 A');
  });
});

describe('E-DC7 charging-feed', () => {
  const feed = (over: Partial<Branch> = {}) =>
    branch({ id: 'run-main', label: 'DC-DC charger feed', system: 'main', from: 'ccp', wire: 'cable-2-0', gauge: '2/0 AWG', amps: 60, fuse: 100, maxFuse: 300, dropPct: 1, dropLimit: 3, ...over });
  const charging = { alternator: { label: 'Ford CCP2', amps: 175 } };
  it('warns on a big drop, or a fuse at the current', () => {
    expect(get(run(line({ charging, feeders: [feed({ dropPct: 4 })] })), 'charging-feed')!.status).toBe('warn');
    expect(get(run(line({ charging, feeders: [feed({ fuse: 60 })] })), 'charging-feed')!.status).toBe('warn');
    expect(get(run(line({ charging, feeders: [feed({ amps: 200, fuse: 250 })] })), 'charging-feed')!.status).toBe('warn');
  });
  it('is ok when all four hold, and absent without an alternator feed', () => {
    expect(get(run(line({ charging, feeders: [feed()] })), 'charging-feed')!.status).toBe('ok');
    expect(get(run(line({ feeders: [feed()] })), 'charging-feed')).toBeUndefined();
  });
});

describe('E-PV1 pv-wire', () => {
  const pv = (amps: number) => branch({ id: 'run-solar-in', label: 'Solar panels', system: 'pv', from: 'pv', wire: 'wire-pv-10', gauge: '10 AWG', amps, fuse: 60, maxFuse: 60 });
  it('warns when 156% of the short-circuit current is over the wire', () => {
    const c = get(run(line({ feeders: [pv(45)] })), 'pv-wire')!;
    expect(c.status).toBe('warn');
    expect(c.detail).toMatch(/Solar panels/);
  });
  it('is ok when the wire carries it, and says a bigger breaker is a disconnect', () => {
    expect(get(run(line({ feeders: [pv(10)] })), 'pv-wire')!.status).toBe('ok');
    const breaker: PowerPart = { kind: 'pv-breaker', id: 'pv-breaker', label: 'PV breaker', fuse: 100 };
    expect(get(run(line({ feeders: [pv(10)] }), [breaker]), 'pv-wire')!.detail).toMatch(/disconnect/);
  });
});

describe('E-AC1 ac-breakers', () => {
  it('warns with no panel, and fails with strict', () => {
    const o = line({ ac: ac({ panel: false, branches: [outlet()] }) });
    const warn = get(run(o), 'ac-breakers')!;
    expect(warn.status).toBe('warn');
    expect(warn.detail).toMatch(/no 120V breaker panel/);
    expect(warn.detail).toMatch(/WS-07/);
    expect(get(run(o, [], [], { strict: true }), 'ac-breakers')!.status).toBe('fail');
  });
  it('says the sized breakers are over the wire when there is no panel, and still only warns', () => {
    const c = get(run(line({ ac: ac({ panel: false, branches: [outlet({ fuse: 30 })] }) })), 'ac-breakers')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe('no panel');
    expect(c.detail).toMatch(/would need are over/);
  });
  it('fails a breaker over its wire once there is a panel, even without strict', () => {
    const c = get(run(line({ ac: ac({ branches: [outlet({ fuse: 30 })] }) })), 'ac-breakers')!;
    expect(c.status).toBe('fail');
    expect(c.value).toBe('30 A on 12 AWG');
  });
  it('is ok with a panel and breakers within the wire, and leaves the shore run to E-AC4', () => {
    expect(get(run(line({ ac: ac({ branches: [outlet()] }) })), 'ac-breakers')!.status).toBe('ok');
    const c = get(run(line({ ac: ac({ panel: true, branches: [outlet(), shoreBranch()] }) })), 'ac-breakers')!;
    expect(c.status).toBe('ok');
  });
});

describe('E-AC2 gfci', () => {
  it('warns on a plain outlet and says WS-07 adds GFCI', () => {
    const c = get(run(line({ ac: ac() }), [], [fixture({ id: 'ac-galley', label: '120V outlet, galley', fitting: 'ac-outlet' })]), 'gfci')!;
    expect(c.status).toBe('warn');
    expect(c.detail).toMatch(/WS-07/);
  });
  it('is ok when every outlet is GFCI', () => {
    expect(get(run(line({ ac: ac() }), [], [fixture({ id: 'a', fitting: 'gfci' })]), 'gfci')!.status).toBe('ok');
  });
  it('is absent with no outlets', () => {
    expect(get(run(line({ ac: ac() })), 'gfci')).toBeUndefined();
  });
});

describe('E-AC3 transfer-switch', () => {
  it('fails shore power with a separate inverter and no switch', () => {
    const c = get(run(line({ charging: { shore: { label: 'Shore' } }, ac: ac({ source: 'inverter', transfer: 'none' }) })), 'transfer-switch')!;
    expect(c.status).toBe('fail');
  });
  it('is ok with an inverter-charger, or a separate switch', () => {
    const shore = { shore: { label: 'Shore' } };
    expect(get(run(line({ charging: shore, ac: ac({ source: 'inverter-charger', transfer: 'internal' }) })), 'transfer-switch')!.status).toBe('ok');
    expect(get(run(line({ charging: shore, ac: ac({ source: 'inverter', transfer: 'separate' }) })), 'transfer-switch')!.status).toBe('ok');
  });
  it('is absent without shore power', () => {
    expect(get(run(line({ ac: ac({ source: 'inverter', transfer: 'none' }) })), 'transfer-switch')).toBeUndefined();
  });
});

describe('E-AC4 shore-inlet', () => {
  const o = (b: Branch) => line({ ac: ac({ branches: [b] }) });
  it('warns a 30 A inlet on 12 AWG, and fails with strict', () => {
    const warn = get(run(o(shoreBranch()), [], [fixture()]), 'shore-inlet')!;
    expect(warn.status).toBe('warn');
    expect(warn.value).toBe('30 A on 12 AWG');
    expect(warn.detail).toMatch(/wire-10-3/);
    expect(warn.detail).toMatch(/WS-07/);
    expect(warn.detail).toMatch(/estimated draw/);
    expect(get(run(o(shoreBranch()), [], [fixture()], { strict: true }), 'shore-inlet')!.status).toBe('fail');
  });
  it('is ok on wire that takes a 30 A breaker, on the driver side near the rear', () => {
    const c = get(run(o(shoreBranch({ wire: 'wire-10-3', gauge: '10 AWG', maxFuse: 30 })), [], [fixture()], { strict: true }), 'shore-inlet')!;
    expect(c.status).toBe('ok');
  });
  it('warns on the place: the passenger side, or far from the rear', () => {
    const thick = shoreBranch({ maxFuse: 30 });
    expect(get(run(o(thick), [], [fixture({ x: 20 })]), 'shore-inlet')!.status).toBe('warn');
    expect(get(run(o(thick), [], [fixture({ d: 200 })]), 'shore-inlet')!.status).toBe('warn');
  });
});

describe('E-AC5 inverter-load', () => {
  it('warns when the 120V draws are over the inverter', () => {
    const c = get(run(line({ ac: ac({ branches: [outlet({ amps: 10 })] }) }), [inverter]), 'inverter-load')!;
    expect(c.status).toBe('warn');
    expect(c.value).toBe('1200 of 1000 W');
  });
  it('is ok within the inverter, and absent without one', () => {
    expect(get(run(line({ ac: ac({ branches: [outlet({ amps: 5 })] }) }), [inverter]), 'inverter-load')!.status).toBe('ok');
    expect(get(run(line({ ac: ac({ branches: [outlet()] }) })), 'inverter-load')).toBeUndefined();
  });
});

describe('estimates and sources', () => {
  it('says "estimated draw" in the detail of a circuit with an estimate', () => {
    const c = get(run(line({ dc: [branch({ fuse: 20, ampsSource: 'estimate' })] })), 'fuse-protects-wire')!;
    expect(c.detail).toMatch(/estimate/);
    expect(get(run(line({ dc: [branch({ fuse: 20 })] })), 'fuse-protects-wire')!.detail).not.toMatch(/estimate/);
  });

  it('gives every source a name and an https link', () => {
    const cs = RECIPES.flatMap((r) => compose(r).checks.filter((c) => c.group === 'electrical' && c.sources));
    const broken = run(
      line({ dc: [branch({ fuse: 20 })], ac: ac({ panel: false, branches: [outlet()] }), charging: { shore: { label: 's' } } }),
      [inverter],
      [fixture({ fitting: 'ac-outlet' })],
    );
    for (const c of [...cs, ...broken]) {
      for (const s of c.sources ?? []) {
        expect(s.name.length, c.id).toBeGreaterThan(0);
        expect(s.url.startsWith('https://'), `${c.id}: ${s.url}`).toBe(true);
      }
    }
  });
});

describe('the sample builds', () => {
  const rows = RECIPES.map((r) => ({ name: r.name, electrical: compose(r).checks.filter((c) => c.group === 'electrical') }));

  it('has no failing electrical check on any sample', () => {
    for (const r of rows) for (const c of r.electrical) expect(c.status, `${r.name}: ${c.id}: ${c.detail}`).not.toBe('fail');
  });

  it('shows the new checks on the family build', () => {
    const ids = rows[0].electrical.map((c) => c.id);
    for (const id of ['fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'main-fuse', 'fuse-block-total', 'inverter-current', 'charging-feed', 'pv-wire', 'ac-breakers', 'gfci', 'inverter-load']) {
      expect(ids, id).toContain(id);
    }
  });

  it('lists every non-ok electrical check on every sample', () => {
    const lines = rows.flatMap((r) => [`${r.name}`, ...r.electrical.filter((c) => c.status !== 'ok').map((c) => `  ${c.status.toUpperCase()} ${c.id}: ${c.value}`)]);
    console.log(lines.join('\n'));
    expect(lines.length).toBeGreaterThan(0);
  });
});
