import { describe, expect, it, vi } from 'vitest';
import { compose, choicesFor, sanitizeRecipe, withModule } from './compose';
import { MODULES } from '../modules';
import { BASE } from '../modules/base';
import { FINISH_GROUPS, PHASES, SLOTS, howOf } from './types';
import type { Fixture, Recipe, Solid } from './types';
import { RECIPES, recipeById } from '../recipes';
import { VANS } from '../vans';
import { placed } from './movers';
import { slideFor } from '../modules/hardware';
import { CATALOG, item } from './catalog';
import { describe as describeThing } from './describe';
import { fuseListText } from '../electrical/circuits';

const family = RECIPES[0];

describe('sample recipes', () => {
  for (const r of RECIPES) {
    it(`${r.name} composes without problems`, () => {
      const p = compose(r);
      expect(p.problems).toEqual([]);
      expect(p.steps.length).toBeGreaterThan(10);
      expect(p.totals.now).toBeGreaterThan(1000);
    });
  }

  for (const r of RECIPES) {
    it(`${r.name} passes every check`, () => {
      expect(compose(r).checks.filter((c) => c.status === 'fail')).toEqual([]);
    });
  }
});

describe('the family build battery bank (D2)', () => {
  const status = (id: string) => compose(family).checks.find((c) => c.id === id)?.status;

  it('carries two batteries', () => {
    expect(family.values['lifepo4-12v.count']).toBe(2);
  });

  it('runs the AC all night and covers the day', () => {
    expect(status('ac-battery')).toBe('ok');
    expect(status('energy-day')).toBe('ok');
    // HW-08: the 120V tank adds a load, so the days off the grid fall to a warning, never a failure
    expect(['ok', 'warn']).toContain(status('energy-days'));
  });

  it('carries the 120V water heater on a 2,000 W inverter, and its energy numbers include the heater', () => {
    const checks = compose(family).checks;
    expect(family.modules.hotwater).toBe('water-heater-120v');
    expect(family.values['lifepo4-12v.inverter']).toBe('2000');
    expect(checks.find((c) => c.id === 'inverter-size')?.status).toBe('ok');
    expect(checks.find((c) => c.id === 'inverter-size')?.value).toBe('1,440 W on 2,000 W');
    expect(checks.find((c) => c.id === 'energy-day')?.value).toBe('359 of 540 Ah');
    expect(checks.find((c) => c.id === 'energy-days')?.value).toBe('2.6 days');
    expect(checks.find((c) => c.id === 'wh-fit')?.status).toBe('ok');
    expect(checks.find((c) => c.id === 'wh-fit')?.value).toBe('under the galley sink');
  });

  it('runs the hot line from the heater to the sink', () => {
    const p = compose(family);
    const heater = p.fixtures.find((f) => f.id === 'water-heater')!;
    const sink = p.fixtures.find((f) => f.id === 'sink-hot')!;
    const hot = p.runs.find((r) => r.id === 'run-sink-hot')!;
    expect(hot.system).toBe('hot');
    expect(hot.from).toBe('Water heater');
    expect(hot.to).toBe(sink.label);
    expect(hot.pts[0]).toEqual([heater.x, heater.h + 1, heater.d]);
    expect(hot.pts[hot.pts.length - 1]).toEqual([sink.x, sink.h, sink.d]);
  });

  it('still fits the cupboard', () => {
    expect(status('bay-fit')).not.toBe('fail');
  });

  it('costs one more battery than a single-battery build', () => {
    const one = compose({ ...family, values: { ...family.values, 'lifepo4-12v.count': 1 } });
    expect(compose(family).totals.now).toBeGreaterThan(one.totals.now + 700);
  });
});

describe('every module in every van', () => {
  for (const van of VANS) {
    for (const slot of SLOTS) {
      for (const m of choicesFor(slot.id)) {
        it(`${m.id} in ${van.id}`, () => {
          const r = { ...withModule(family, slot.id, m.id), van: van.id };
          expect(compose(r).problems).toEqual([]);
          // and every moving part can be placed fully out
          const p = compose(r);
          for (const s of p.solids) expect(() => placed(s, p, 1), s.part).not.toThrow();
        });
      }
    }
  }

  it('the power cupboard composes in every van with every under-bed option, and falls back to the bay without a drawer unit', () => {
    const cupboard = { ...family, values: { ...family.values, 'lifepo4-12v.place': 'cupboard' } };
    for (const van of VANS) {
      for (const m of choicesFor('underbed')) {
        const p = compose({ ...withModule(cupboard, 'underbed', m.id), van: van.id });
        expect(p.problems, `${m.id} in ${van.id}`).toEqual([]);
        const has = p.solids.some((s) => s.part === 'power-cupboard');
        expect(p.checks.some((c) => c.id === 'power-cupboard'), `${m.id} in ${van.id}`).toBe(!has);
        expect(p.runs.some((r) => r.id === 'run-cupboard'), `${m.id} in ${van.id}`).toBe(has);
      }
    }
    const open = compose({ ...withModule(cupboard, 'underbed', 'open-garage') });
    expect(open.solids.some((s) => s.part === 'power-cupboard')).toBe(false);
    expect(open.checks.find((c) => c.id === 'power-cupboard')?.status).toBe('warn');
  });

  it('every cupboard 2/0 run carries its 150 A fuse in the shopping list and the connect step', () => {
    const cupboard = { ...family, values: { ...family.values, 'lifepo4-12v.place': 'cupboard' } };
    const bay = { ...family, values: { ...family.values, 'lifepo4-12v.place': 'bay' } };
    let seen = 0;
    for (const van of VANS) {
      for (const m of choicesFor('underbed')) {
        const p = compose({ ...withModule(cupboard, 'underbed', m.id), van: van.id });
        if (p.runs.some((r) => r.id === 'run-cupboard' && r.item === 'cable-2-0')) {
          seen++;
          expect(p.bom.some((l) => l.item === 'fuse-anl-150'), `${m.id} in ${van.id}`).toBe(true);
          const text = p.steps.find((s) => s.id === 'power-connect')!.how.map((h) => (typeof h === 'string' ? h : h.text)).join(' ');
          expect(text, `${m.id} in ${van.id}`).toMatch(/150 A/);
        }
        const b = compose({ ...withModule(bay, 'underbed', m.id), van: van.id });
        expect(b.bom.some((l) => l.item === 'fuse-anl-150'), `${m.id} in ${van.id}`).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('an empty optional slot still composes', () => {
    for (const slot of SLOTS.filter((s) => !s.required)) {
      const r = withModule(family, slot.id, undefined);
      const p = compose(r);
      // removing a slot may break what requires it, and nothing else
      for (const x of p.problems) expect(x).toMatch(/needs something in/);
    }
  });
});

describe('build order', () => {
  const p = compose(family);
  const at = (id: string) => p.stepIndex.get(id)!;

  it('keeps phases in order', () => {
    const phases = p.steps.map((s) => PHASES.findIndex((ph) => ph.id === s.phase));
    expect([...phases].sort((a, b) => a - b)).toEqual(phases);
  });

  it('runs every wire and pipe, then tests, before any wall panel goes on', () => {
    for (const r of p.runs) expect(at(r.step)).toBeLessThan(at('wall-panels'));
    expect(at('insulate')).toBeLessThan(at('wires'));
    expect(at('rough-check')).toBeLessThan(at('furring'));
  });

  it('drills the floor before it is covered, and stands the posts after the walls close', () => {
    expect(at('post-holes')).toBeLessThan(at('floor-insulate'));
    expect(at('drain-hole')).toBeLessThan(at('floor-insulate'));
    expect(at('wall-panels')).toBeLessThan(at('posts'));
    expect(at('ledgers')).toBeLessThan(at('wall-panels'));
    expect(at('fan')).toBeLessThan(at('insulate'));
  });
});

describe('geometry', () => {
  // every moving part pulled out, read through `placed`
  const shut = compose(family, { t: 1 });
  const p = { ...shut, solids: shut.solids.map((s) => placed(s, shut, 1)) };

  it('gives every box a real volume and keeps it under the roof', () => {
    for (const s of p.solids) {
      expect(s.x1, s.part).toBeGreaterThan(s.x0);
      expect(s.h1, s.part).toBeGreaterThan(s.h0);
      expect(s.d1, s.part).toBeGreaterThan(s.d0);
      if (!['fan', 'roof-ac', 'solar-panel', 'roof-rack', 'rack-foot', 'solar-gland'].includes(s.part)) expect(s.h1, s.part).toBeLessThanOrEqual(p.g.shell.roof + 1.5 + 1e-9);
    }
  });

  it('only the post plates, the drain, the heater exhaust, intake and fuel and the water heater relief line go below the steel floor', () => {
    const below = new Set(p.solids.filter((s) => s.h0 < -p.g.floor.top - 0.11).map((s) => s.part));
    // wh-relief: the 120V tank's relief line leaves down through the floor (HW-08 put the tank in the family build)
    const allowed = new Set(['drain', 'plate', 'shower-drain', 'heater-exhaust', 'heater-intake', 'heater-fuel', 'heater-tank', 'wh-relief']);
    for (const part of below) expect(allowed.has(part), part).toBe(true);
    expect(below.has('plate')).toBe(true);
  });

  it('runs water low and wires high', () => {
    const chase = 40;
    for (const r of p.runs.filter((x) => x.system === 'cold' || x.system === 'hot')) {
      // every stretch that runs along the van stays low; only the last climb to a stub goes up
      r.pts.forEach((q, i) => {
        if (i > 0 && Math.abs(q[2] - r.pts[i - 1][2]) > 0.5) expect(q[1], r.id).toBeLessThan(chase - 10);
      });
    }
  });

  it('wires every fixture that asks for power', () => {
    for (const f of p.fixtures.filter((x) => x.cable && (x.system === 'dc' || x.system === 'ac'))) {
      expect(p.runs.some((r) => r.to === f.label), f.id).toBe(true);
    }
  });

  it('prices every line from the catalog', () => {
    const ids = new Set(CATALOG.map((c) => c.id));
    for (const l of p.bom) {
      expect(ids.has(l.item), l.item).toBe(true);
      expect(l.total, l.item).toBeGreaterThan(0);
    }
  });

  it('counts lumber from the cut list', () => {
    const twoBy = p.bom.find((l) => l.item === 'lumber-2x4');
    expect(twoBy?.qty).toBeGreaterThanOrEqual(6);
  });
});

describe('what every powered fixture draws (WS-03)', () => {
  const powered = (f: Fixture) => !!f.cable && (f.system === 'dc' || f.system === 'ac' || f.system === 'main');

  it('every fixture with a cable and dc, ac or main power says what it draws', () => {
    let seen = 0;
    for (const r of RECIPES) {
      for (const van of VANS) {
        for (const slot of SLOTS) {
          for (const m of choicesFor(slot.id)) {
            const p = compose({ ...withModule(r, slot.id, m.id), van: van.id });
            for (const f of p.fixtures.filter(powered)) {
              const at = `${f.id} (${f.module}) with ${m.id} in ${van.id}, ${r.name}`;
              seen++;
              expect(f.draw, at).toBeDefined();
              const d = f.draw!;
              expect(d.amps, at).toBeGreaterThan(0);
              expect(Number.isFinite(d.amps), at).toBe(true);
              expect([3, 10], at).toContain(d.drop);
              expect(['spec', 'estimate'], at).toContain(d.source);
              if (d.source === 'spec') expect(d.ref?.trim(), at).toBeTruthy();
              if (d.fuse !== undefined) expect(d.fuse, at).toBeGreaterThan(0);
            }
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(100);
  }, 120000);

  it('gives only lights a 10% drop', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      for (const f of p.fixtures.filter(powered)) {
        expect(f.draw?.drop === 10, f.id).toBe(/^light-/.test(f.id));
      }
    }
  });

  // The draws are data on the fixtures: the shopping list, the steps and the checks do not read them.
  const hash = (s: string) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
    return h.toString(16);
  };
  const noFunctions = (x: unknown, path: string): void => {
    expect(typeof x, path).not.toBe('function');
    if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) noFunctions(v, `${path}.${k}`);
  };

  it('leaves the bom, the steps and the checks of every sample as they were', () => {
    const out: Record<string, string> = {};
    for (const r of RECIPES) {
      const p = compose(r);
      noFunctions(p.steps, `${r.name} steps`);
      out[r.name] = hash(JSON.stringify({ bom: p.bom, steps: p.steps, checks: p.checks }));
    }
    // recorded before any module set a draw; a change here means a draw leaked into the build.
    // Re-recorded when the `finish` catalog row was renamed and put in the finish-clear group (FS-05):
    // the bom carries the catalog name and group, and nothing else changed.
    // Re-recorded again by FS-06: the finish stage sizes the clear coat from the part areas and adds
    // the finish-parts and finish-touchup steps; the modules no longer buy the `finish` line themselves.
    // Re-recorded again by WS-05: the electrical checks were added and `inverter-current` moved to them; the bom and the steps did not change.
    // Re-recorded again by WS-07: the modules buy the AC panel, GFCI receptacles, fuses, transfer switch and 10/3 shore cable,
    // the connect step lists the fuses, and the AC checks pass.
    // Re-recorded again by the TV drop: the two family builds hang the 40" TV 5" lower on a long-arm metal mount,
    // so their shopping list, TV steps, tv-view and tv-head change. The other samples did not.
    // Re-recorded once more when the printed fold latch became rattle stops: the TV step text changed.
    // Re-recorded by HW-08: the family build gained the 120V hot water and the 2,000 W inverter. The other samples did not change.
    // Re-recorded by the aisle cupboards (#140): in the two family builds that hit a cabinet the aisle drawer became a
    // cupboard with a door, so their shopping list and drawers step changed. The other samples did not.
    // Re-recorded by MP-07: the two family builds, the only samples with movers, gained the open-* and aisle-* checks.
    // Re-recorded by the cargo-van bench: the two family builds with a bench bolt it through the floor, so they gained
    // the bench-holes step and the bench-hardware line. The other samples did not.
    // Re-recorded by WS-08a: the safety rules add instructions (with their sources) to the steps; the bom and the checks did not change.
    // Re-recorded for #316 (finish prices and coverage read from store pages): the paint and clear coat coverage is now the maker's,
    // so the two family builds that finish parts buy different numbers of cans. The other samples did not change.
    // Re-recorded when the catalog re-sourcing (ADR-0008) gave `bolt-3-8` a group: the bom carries the catalog group,
    // so the four samples that buy it changed. The other four did not.
    // Re-recorded when the overhead cabinets took the sliding door height from the van (`slideHeight`): the Transit 148 family
    // build's cab-slider text now says the door top is 61 7/8" (Ford's 63.0" less the 1 1/8" floor build-up), not 61 1/2".
    // The status and value of every cab-* check are the same. The other samples did not change.
    expect(out).toEqual({
      'Bare bones weekender, Transit 148': '624dfbf',
      'Couple with a wet bath, power on the passenger side': 'e87df64d',
      'Couple, ProMaster 159': 'b9f77c21',
      'Couple, Sprinter 144': '7b6c174e',
      'Couple, Transit 148': '6dcf81a9',
      'Family of four, ProMaster 159': '83239a58',
      'Family of four, Transit 148': '32c51caa',
      'Family of four, bathroom by the bench': 'a22994fb',
    });
  });
});

describe('finish groups', () => {
  const ids: string[] = FINISH_GROUPS.map((g) => g.id);
  // kinds that never take a finish: layout marks, insulation and the like, bare steel, parts not built yet, mattresses
  const EXEMPT_KINDS = ['mark', 'deadener', 'foam', 'insul', 'steel', 'future', 'vinyl', 'mattress'];
  // parts that are visible with the walls closed and sit in no finish group, each with the reason
  const ALLOWED: Record<string, string> = {
    'ac-grille': 'appliance',
    amp: 'appliance',
    'bank-drawer': 'drawer box, hardware: swap on Budget',
    battery: 'appliance',
    'battery-switch': 'appliance',
    'battery-tray': 'mounting board for an appliance',
    'bench-frame': 'structural metal; the bench is not in a group',
    bin: 'storage bin, a product',
    blocks: 'structural metal',
    busbar: 'appliance',
    'class-t': 'appliance',
    'co-alarm': 'appliance',
    combi: 'appliance',
    'combi-cowl': 'appliance',
    'combi-drain': 'appliance',
    'combi-flue': 'appliance',
    'combi-fuel': 'appliance',
    cooktop: 'appliance',
    dcdc: 'appliance',
    drain: 'plumbing',
    drawer: 'drawer box, hardware: swap on Budget',
    fan: 'appliance',
    faucet: 'appliance',
    'floor-ply': 'the floor is a product: swap on Budget',
    'fridge-tray': 'mounting board for an appliance',
    'fridge-unit': 'appliance',
    'fuse-block': 'appliance',
    'galley-cleat': 'hidden support lumber under the cupboard shelf',
    guide: 'structural metal',
    'hard-point': 'hidden plywood pad on the floor under a foot',
    heater: 'appliance',
    'heater-exhaust': 'appliance',
    'heater-fuel': 'appliance',
    'heater-intake': 'appliance',
    'heater-outlet': 'appliance',
    'heater-tank': 'appliance',
    inverter: 'appliance',
    'l-track': 'hardware',
    mppt: 'appliance',
    plate: 'structural metal',
    'post-foot': 'structural steel',
    'power-board': 'mounting board for appliances',
    'rack-foot': 'hardware',
    'roof-ac': 'appliance',
    'roof-rack': 'hardware',
    'shower-drain': 'plumbing',
    'shower-pan': 'fixture, a product',
    shunt: 'appliance',
    sink: 'appliance',
    'solar-gland': 'hardware',
    'solar-panel': 'appliance',
    station: 'appliance',
    stove: 'appliance',
    'tank-cleat': 'hidden support lumber under a tank',
    'tank-driver': 'tank',
    'tank-passenger': 'tank',
    'tank-strap': 'tank hardware',
    toilet: 'fixture, a product',
    tv: 'appliance',
    'tv-mount': 'hardware',
    'tv-pole': 'hardware',
    'water-heater-body': 'appliance',
    well: 'the floor',
    'wh-door': 'appliance',
    'wh-relief': 'appliance',
  };

  it('every part visible with the walls closed is in a finish group, or is allowed with a reason', () => {
    const untagged = new Map<string, string>();
    const bad = new Set<string>();
    for (const r of RECIPES) {
      for (const van of VANS) {
        for (const slot of SLOTS) {
          for (const m of choicesFor(slot.id)) {
            const p = compose({ ...withModule(r, slot.id, m.id), van: van.id });
            for (const s of p.solids) {
              if (s.finish !== undefined && !ids.includes(s.finish)) bad.add(`${s.part}: ${s.finish}`);
              // the last step, walls closed: nothing in a wall or ceiling layer, nothing already covered
              if (s.layer || s.until) continue;
              if (s.finish || EXEMPT_KINDS.includes(s.kind) || s.part in ALLOWED) continue;
              untagged.set(s.part, s.kind);
            }
            for (const s of p.surfaces) if (s.finish !== undefined && !ids.includes(s.finish)) bad.add(`${s.part}: ${s.finish}`);
          }
        }
      }
    }
    expect([...bad], 'finish ids that are not groups').toEqual([]);
    expect([...untagged].map(([part, kind]) => `${part} (${kind})`).sort(), 'visible parts with no finish').toEqual([]);
  }, 240000);

  it('every allowed part says why', () => {
    for (const [part, why] of Object.entries(ALLOWED)) expect(why.trim(), part).toBeTruthy();
  });

  it('wall panels are walls, ceiling panels are ceiling, the van skin is exterior', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      const of = (part: string) => p.surfaces.filter((s) => s.part === part);
      expect(of('wall-panel').length, r.name).toBeGreaterThan(0);
      for (const s of of('wall-panel')) expect(s.finish, r.name).toBe('walls');
      expect(of('ceiling-panel').length, r.name).toBeGreaterThan(0);
      for (const s of of('ceiling-panel')) expect(s.finish, r.name).toBe('ceiling');
      expect(of('skin').length, r.name).toBeGreaterThan(0);
      for (const s of of('skin')) expect(s.finish, r.name).toBe('exterior');
    }
  });

  it('the family build lists the same bom lines, steps and checks', () => {
    const p = compose(family);
    // the hash test above pins the full content; this one names what was compared
    expect(p.bom.length).toBeGreaterThan(0);
    expect(p.steps.map((s) => s.id)).toEqual([...new Set(p.steps.map((s) => s.id))]);
    expect(p.checks.filter((c) => c.status === 'fail')).toEqual([]);
  });
});

describe('the platform bed', () => {
  const couple = recipeById('couple-transit')!;
  const check = (r: typeof couple, id: string) => compose(r).checks.find((c) => c.id === id)!;

  it('the couple build passes every check, with no posts, lift or holes through the floor', () => {
    const p = compose(couple);
    expect(p.checks.filter((c) => c.status === 'fail')).toEqual([]);
    for (const part of ['post-rear', 'post-front', 'post-foot', 'plate', 'bunk-frame', 'blocks']) expect(p.solids.some((s) => s.part === part), part).toBe(false);
    expect(p.anchors.some((a) => a.type === 'post-foot')).toBe(false);
  });

  it('the open garage holds up the middle beam', () => {
    const p = compose(couple);
    const mid = p.g.lower.middle;
    const legs = p.solids.filter((s) => s.part === 'center-leg');
    expect(legs).toHaveLength(2);
    for (const l of legs) {
      expect(l.h1).toBeCloseTo(p.g.lower.beamBottom);
      expect(l.d0).toBeLessThan(mid.d1);
      expect(l.d1).toBeGreaterThan(mid.d0);
    }
  });

  it('across a Transit needs the flare to reach 72"', () => {
    expect(check(couple, 'bedlen').status).toBe('ok');
    expect(check({ ...couple, values: { 'platform-bed.flareDepth': 0 } }, 'bedlen').status).toBe('fail');
    expect(check({ ...couple, van: 'promaster-159-hr', values: { 'platform-bed.flareDepth': 0 } }, 'bedlen').status).toBe('ok');
  });

  it('front to back, the length is the bed depth and a king covers the full width', () => {
    const along = { ...couple, values: { 'platform-bed.orientation': 'along', 'platform-bed.zoneDepth': 76 } };
    expect(check(along, 'bedlen').value).toBe('76"');
    expect(check(along, 'mattress-bed').status).toBe('ok');
    expect(compose(along).bom.some((l) => l.item === 'mattress-king-4')).toBe(true);
    expect(check({ ...along, values: { ...along.values, 'platform-bed.zoneDepth': 60 } }, 'bedlen').status).toBe('fail');
  });
});

describe('swapping modules changes the price', () => {
  it('the open garage is cheaper than the slab and drawers', () => {
    const a = compose(family).totals.now;
    const b = compose(withModule(family, 'underbed', 'open-garage')).totals.now;
    expect(b).toBeLessThan(a);
  });
});

describe('clicking a thing in 3D', () => {
  const p = compose(family);
  it('finds a part, its step and its price', () => {
    const d = describeThing(p, 'ledger')!;
    expect(d.title).toMatch(/ledger/i);
    expect(d.step).toBe('ledgers');
    expect(d.lines.some((l) => l.line.item === 'lumber-2x4')).toBe(true);
  });
  it('finds a wire run with its length and share of the roll', () => {
    const d = describeThing(p, 'run-usb-lower')!;
    expect(d.kind).toBe('run');
    expect(d.lines[0].share).toMatch(/ft of a 100 ft roll/);
  });
  it('finds the plate under the van', () => {
    expect(describeThing(p, 'plate')?.step).toBe('posts');
  });
});

describe('swapping a catalog item', () => {
  it('prices the alternative instead, and ignores a swap across groups', () => {
    const base = compose(family).totals.now;
    const premium = compose({ ...family, swaps: { 'slides-26': 'slides-26-accuride' } });
    expect(premium.totals.now - base).toBeCloseTo(item('slides-26-accuride')!.price - item('slides-26')!.price);
    expect(premium.bom.find((l) => l.asked === 'slides-26')?.item).toBe('slides-26-accuride');
    const wrong = compose({ ...family, swaps: { 'slides-26': 'maxxfan' } });
    expect(wrong.totals.now).toBeCloseTo(base);
  });
});

describe('step ids', () => {
  it('every step a module needs exists in some module', () => {
    const ids = new Set<string>();
    const needs: [string, string][] = [];
    for (const van of VANS) {
      for (const slot of SLOTS) {
        for (const m of choicesFor(slot.id)) {
          const p = compose({ ...withModule(family, slot.id, m.id), van: van.id });
          for (const s of p.steps) {
            ids.add(s.id);
            for (const n of s.needs ?? []) needs.push([s.id, n]);
          }
        }
      }
    }
    for (const [s, n] of needs) expect(ids.has(n), `${s} needs ${n}`).toBe(true);
    // hundreds of composes: over the 5 s default when the suite runs in parallel
  }, 30000);

  it('every thing an instruction points at exists in some build', () => {
    const names = new Set<string>(['@fixtures', '@runs']);
    const shows: [string, string][] = [];
    for (const r of RECIPES) {
      for (const slot of SLOTS) {
        for (const m of choicesFor(slot.id)) {
          const p = compose(withModule(r, slot.id, m.id));
          for (const x of [...p.solids.map((s) => s.part), ...p.surfaces.map((s) => s.part), ...p.runs.map((x) => x.id), ...p.fixtures.map((f) => f.id)]) names.add(x);
          for (const x of p.runs) names.add(`@runs:${x.system}`);
          for (const a of p.anchors) names.add(`@anchors:${a.type}`);
          for (const s of p.steps) for (const h of s.how) if (typeof h !== 'string') for (const tok of h.show ?? []) shows.push([s.id, tok]);
        }
      }
    }
    const found = (tok: string) => (tok.endsWith('*') ? [...names].some((n) => n.startsWith(tok.slice(0, -1))) : names.has(tok));
    for (const [s, tok] of shows) expect(found(tok), `${s} shows ${tok}`).toBe(true);
  });
});

describe('a broken saved build', () => {
  it('is repaired instead of crashing', () => {
    const r = sanitizeRecipe({ van: 'transit-148-hr', modules: { floor: 'floor-foam-ply' }, values: { 'van.pillarSpacing': 0 } }, family);
    expect(r.values['transit-148-hr.pillarSpacing']).toBe(0);
    const p = compose({ ...r, modules: family.modules });
    expect(p.g.shell.pillars.length).toBeLessThan(40);
    expect(compose(sanitizeRecipe(null, family)).problems).toEqual([]);
  });
});

describe('catalog', () => {
  it('has one row per id across every catalog file', () => {
    const seen = new Set<string>();
    for (const c of CATALOG) {
      expect(seen.has(c.id), c.id).toBe(false);
      seen.add(c.id);
    }
  });
});

describe('the modules buy what the circuits need (wiring and safety)', () => {
  const withPower = (inverter: string, shore: string) => ({ ...family, values: { ...family.values, 'lifepo4-12v.inverter': inverter, 'lifepo4-12v.shore': shore } });
  const buys = (r: typeof family, id: string) => compose(r).bom.some((l) => l.item === id);

  for (const r of RECIPES) {
    it(`${r.name} has no failing electrical check`, () => {
      expect(compose(r).checks.filter((c) => c.group === 'electrical' && c.status === 'fail')).toEqual([]);
    });
  }

  it('buys a transfer switch when shore power and a separate inverter feed the panel', () => {
    for (const w of ['1000', '2000', '3000']) {
      const p = compose(withPower(w, 'no'));
      expect(p.problems).toEqual([]);
      expect(buys(withPower(w, 'no'), 'ats-30'), `${w} W, no shore inlet from the power module`).toBe(false);
    }
    const sep = compose(withPower('1000', 'yes'));
    expect(buys(withPower('1000', 'yes'), 'ats-30')).toBe(true);
    expect(sep.checks.filter((c) => c.group === 'electrical' && c.status === 'fail')).toEqual([]);
  });

  it('buys no transfer switch with an inverter-charger, which has one inside', () => {
    for (const w of ['2000', '3000']) {
      expect(buys(withPower(w, 'yes'), 'ats-30'), `${w} W`).toBe(false);
      expect(compose(withPower(w, 'yes')).checks.filter((c) => c.group === 'electrical' && c.status === 'fail')).toEqual([]);
    }
  });

  it('buys the AC panel, the GFCI receptacles, the feed fuse and the inverter fuse', () => {
    const r = withPower('1000', 'yes');
    const bay = { ...r, values: { ...r.values, 'lifepo4-12v.place': 'bay' } };
    for (const id of ['ac-panel', 'fuse-feed', 'inverter-fuse']) expect(buys(bay, id), id).toBe(true);
  });

  it('leaves the inverter\'s fuse to the cupboard\'s 150 A ANL fuse when the power is in a cupboard', () => {
    const r = withPower('1000', 'yes');
    const bay = compose({ ...r, values: { ...r.values, 'lifepo4-12v.place': 'bay' } });
    expect(bay.bom.some((l) => l.item === 'inverter-fuse')).toBe(true);
    expect(bay.bom.some((l) => l.item === 'fuse-anl-150')).toBe(false);
    const cup = compose({ ...r, values: { ...r.values, 'lifepo4-12v.place': 'cupboard' } });
    if (cup.bom.some((l) => l.item === 'fuse-anl-150')) expect(cup.bom.some((l) => l.item === 'inverter-fuse')).toBe(false);
  });

  it('lists on the power-connect step the same fuses the circuits size', () => {
    for (const r of RECIPES) {
      const p = compose(r);
      const step = p.steps.find((s) => s.id === 'power-connect');
      if (!step) continue;
      const last = step.how.map((h) => howOf(h)).filter((h) => h.show?.includes('@runs:dc')).pop()!;
      expect(last.text, r.name).not.toMatch(/14 AWG/);
      // the part after "wire: " is "15 A: a, b; 30 A: c", one segment per fuse size
      const segments = last.text.slice(last.text.indexOf('wire: ') + 'wire: '.length).replace(/\.$/, '').split('; ');
      const dc = p.circuits.dc;
      const sizes = [...new Set(dc.map((b) => b.fuse))].sort((a, b) => a - b);
      expect(segments.map((s) => Number(s.split(' A: ')[0])), r.name).toEqual(sizes);
      for (const b of dc) {
        const segment = segments.find((s) => s.startsWith(`${b.fuse} A: `))!;
        expect(segment.toLowerCase(), `${r.name}, ${b.label}`).toContain(b.label.toLowerCase());
      }
      expect(last.text, r.name).toContain(fuseListText(p.circuits));
    }
  });
});

describe('modules report numbers (CB-01)', () => {
  const r1 = (x: number) => Math.round(x * 10) / 10;

  it('the family build reports the fresh water it holds', () => {
    expect(compose(family).facts.freshGal).toBe(48);
  });

  it('the family build reports the days its energy check shows, rounded the same way', () => {
    const p = compose(family);
    const shown = p.checks.find((c) => c.id === 'energy-days')!.value;
    expect(p.facts.powerDays).toBeDefined();
    expect(Number(shown.replace(' days', ''))).toBe(r1(p.facts.powerDays!));
    expect(p.facts.usableWh).toBeGreaterThan(0);
  });

  it('a build with no water and no power module has no facts', () => {
    const bare = withModule(withModule(family, 'water', undefined), 'power', undefined);
    expect(compose(bare).facts).toEqual({});
  });

  it('a power station build reports powerDays and usableWh', () => {
    const p = compose(withModule(family, 'power', 'power-station'));
    expect(p.facts.powerDays).toBeTypeOf('number');
    expect(p.facts.usableWh).toBeGreaterThan(0);
  });

  it('every sample reports facts as an object', () => {
    for (const r of RECIPES) expect(compose(r).facts, r.name).toBeTypeOf('object');
  });

  it('no two modules set the same key in any sample', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    const note = (owner: string, facts: object | undefined) => {
      for (const key of Object.keys(facts ?? {})) {
        const was = seen.get(key);
        if (was && was !== owner) clashes.push(`${key}: ${was} and ${owner}`);
        seen.set(key, owner);
      }
    };
    const spies = [BASE, ...MODULES].map((def) => {
      const build = def.build;
      return vi.spyOn(def, 'build').mockImplementation((ctx, v) => {
        const c = build(ctx, v);
        note(def.id, c.facts);
        const settle = c.settle;
        return settle ? { ...c, settle: (all) => { const s = settle(all); note(def.id, s.facts); return s; } } : c;
      });
    });
    try {
      for (const r of RECIPES) compose(r);
    } finally {
      for (const s of spies) s.mockRestore();
    }
    expect(seen.size).toBeGreaterThan(0);
    expect(clashes).toEqual([]);
  });
});

describe('the family build under a lower roof', () => {
  const statusOf = (van: string, id: string) => compose({ ...family, van }).checks.find((c) => c.id === id)?.status;

  for (const van of ['transit-130-lr', 'transit-148-lr', 'transit-130-mr', 'transit-148-mr', 'promaster-136-lr', 'sprinter-144-sr']) {
    it(`composes on ${van}, and the checks say the posts, the top gap and the kids' bunk do not fit`, () => {
      const p = compose({ ...family, van });
      expect(p.problems).toEqual([]);
      for (const id of ['postheight', 'topgap', 'kids']) expect(statusOf(van, id), `${van} ${id}`).toBe('fail');
      const head = p.checks.find((c) => c.id === 'cab-head');
      expect(head, `${van} cab-head exists`).toBeDefined();
      expect(head?.status, `${van} cab-head`).not.toBe('ok');
    });
  }

  it('the same checks are fine under the 148 high roof', () => {
    for (const id of ['postheight', 'topgap', 'kids']) expect(statusOf('transit-148-hr', id), id).toBe('ok');
  });
});

describe('slide-out parts are movers drawn closed', () => {
  const slabRecipe = (values: Recipe['values'] = {}): Recipe => ({
    ...withModule(family, 'underbed', 'slab-drawers'),
    values: { ...family.values, 'lifepo4-12v.place': 'bay', 'slab-drawers.aisle': 'drawers', ...values },
  });
  const bankRecipe = (values: Recipe['values'] = {}): Recipe => ({ ...withModule(family, 'underbed', 'drawer-bank'), values: { ...family.values, ...values } });
  const galleyRecipe = (values: Recipe['values'] = {}): Recipe => ({
    ...withModule(family, 'galley', 'galley-build'),
    values: { ...family.values, 'galley-build.storage': 'drawers', 'galley-build.fridge': 'chest', ...values },
  });
  const GALLEY_PLY_T = 0.75; // galley.ts PLY_T: carcD = depth - 1 - PLY_T

  /** Every box with a mover has one, every mover has a box, and open is the closed boxes shifted by their travel. */
  const expectMoversConsistent = (r: Recipe) => {
    const closed = compose(r);
    const open = { ...closed, solids: closed.solids.map((s) => placed(s, closed, 1)) };
    expect(closed.problems).toEqual([]);
    const ids = new Set(closed.movers.map((m) => m.id));
    for (const s of closed.solids) if (s.mover !== undefined) expect(ids.has(s.mover), `${s.part} -> ${s.mover}`).toBe(true);
    for (const m of closed.movers) {
      expect(closed.solids.some((s) => s.mover === m.id), m.id).toBe(true);
      expect(['design', 'estimate', 'spec']).toContain(m.source);
      expect(closed.steps.some((st) => st.id === m.step), m.id).toBe(true);
    }
    expect(open.solids).toHaveLength(closed.solids.length);
    closed.solids.forEach((s, i) => {
      expect(open.solids[i]).toEqual(placed(s, closed, 1));
      if (s.mover === undefined) expect(open.solids[i]).toEqual(s);
    });
    return { closed, open };
  };
  const first = (p: ReturnType<typeof compose>, part: string, mover?: string): Solid => {
    const s = p.solids.find((q) => q.part === part && (mover === undefined || q.mover === mover));
    if (!s) throw new Error(`no ${part}`);
    return s;
  };

  for (const r of RECIPES) {
    it(`${r.name}: closed boxes shifted by their travel give the open boxes`, () => {
      expectMoversConsistent(r);
    });
  }

  it('the slab, its fascia and the stove move together, out past the rear doors by the slab travel', () => {
    const { closed, open } = expectMoversConsistent(slabRecipe());
    const m = closed.movers.find((x) => x.id === 'slab');
    expect(m?.label).toBe('Kitchen slab');
    expect(m?.step).toBe('slab');
    expect(m?.source).toBe('design');
    expect(m?.travel).toEqual({ d: -closed.g.slab.travel });
    expect(m?.note).toContain('slides-26');
    for (const part of ['slab', 'slab-fascia', 'stove']) {
      expect(first(closed, part).mover).toBe('slab');
      expect(first(open, part).d0 - first(closed, part).d0).toBeCloseTo(-closed.g.slab.travel, 9);
    }
    expect(first(closed, 'slab').finish).toBe('counters');
    expect(first(closed, 'slab-fascia').finish).toBe('cabinet-fronts');
  });

  it('each aisle drawer is its own mover and comes out 22"', () => {
    const { closed, open } = expectMoversConsistent(slabRecipe());
    const ids = closed.movers.filter((m) => m.id.startsWith('underbed-drawer-')).map((m) => m.id);
    expect(ids).toEqual(['underbed-drawer-driver', 'underbed-drawer-passenger']);
    for (const id of ids) {
      const m = closed.movers.find((x) => x.id === id);
      expect(m?.travel).toEqual({ d: 22 });
      expect(m?.step).toBe('drawers');
      expect(m?.source).toBe('design');
      expect(m?.note).toContain('slides-22');
      for (const part of ['drawer', 'drawer-front']) {
        expect(open.solids.find((s) => s.part === part && s.mover === id)?.d0).toBeCloseTo(first(closed, part, id).d0 + 22, 9);
      }
    }
    expect(closed.movers.find((m) => m.id === 'underbed-drawer-driver')?.label).toBe('Aisle drawer, driver side');
    expect(closed.movers.find((m) => m.id === 'underbed-drawer-passenger')?.label).toBe('Aisle drawer, passenger side');
  });

  it('with a power cupboard there is no driver aisle drawer mover', () => {
    const { closed } = expectMoversConsistent(slabRecipe({ 'lifepo4-12v.place': 'cupboard' }));
    expect(closed.movers.some((m) => m.id === 'underbed-drawer-driver')).toBe(false);
    expect(closed.movers.some((m) => m.id === 'underbed-drawer-passenger')).toBe(true);
    expect(closed.solids.filter((s) => s.part === 'drawer')).toHaveLength(1);
  });

  for (const rows of ['one', 'two']) {
    for (const tiers of [1, 2, 3]) {
      it(`drawer-bank, ${rows} row${rows === 'two' ? 's' : ''}, ${tiers} tier${tiers > 1 ? 's' : ''}: every drawer is a mover`, () => {
        const { closed } = expectMoversConsistent(bankRecipe({ 'drawer-bank.rows': rows, 'drawer-bank.tiers': tiers }));
        const mine = closed.movers.filter((m) => m.id.startsWith('bank-drawer-'));
        expect(mine.length).toBeGreaterThan(0);
        expect(mine).toHaveLength(closed.solids.filter((s) => s.part === 'bank-drawer').length);
        expect(mine).toHaveLength(closed.solids.filter((s) => s.part === 'bank-front').length);
        for (const m of mine) {
          expect(m.step).toBe('drawers');
          const dir = m.id.includes('-rear-') ? -1 : 1;
          expect(Math.sign(m.travel.d ?? 0)).toBe(dir);
        }
        expect(mine[0].label).toMatch(/^Drawer at the rear doors/);
        if (rows === 'two') expect(mine.some((m) => m.label.startsWith('Drawer at the aisle'))).toBe(true);
      });
    }
  }

  it('drawer-bank: a row with no stock slide is an estimate, one with a slide is design', () => {
    const { closed } = expectMoversConsistent(bankRecipe({ 'drawer-bank.rows': 'two', 'drawer-bank.rearDepth': 14 }));
    const rear = closed.movers.filter((m) => m.id.startsWith('bank-drawer-rear-'));
    const front = closed.movers.filter((m) => m.id.startsWith('bank-drawer-front-'));
    expect(rear.length).toBeGreaterThan(0);
    for (const m of rear) {
      expect(m.source).toBe('estimate');
      expect(m.note).toContain('No stock slide fits this length');
    }
    for (const m of front) {
      expect(m.source).toBe('design');
      expect(m.note).toMatch(/slides-\d+/);
    }
    const drawer = first(closed, 'bank-drawer', rear[0].id);
    expect(rear[0].travel.d).toBeCloseTo(-(drawer.d1 - drawer.d0), 9);
  });

  it('every galley drawer, in every row, is a mover that comes out across the van towards the aisle', () => {
    const r = galleyRecipe({ 'galley-build.bays': 2 });
    const { closed, open } = expectMoversConsistent(r);
    const mine = closed.movers.filter((m) => m.id.startsWith('galley-drawer-'));
    const fronts = closed.solids.filter((s) => s.part === 'galley-front');
    expect(mine.length).toBeGreaterThan(1);
    expect(mine).toHaveLength(fronts.length);
    expect(mine).toHaveLength(closed.solids.filter((s) => s.part === 'galley-drawer').length);
    const depth = Number(r.values['galley-build.depth'] ?? 22);
    const slide = slideFor(depth - 1 - GALLEY_PLY_T - 1, 'bb');
    expect(slide).toBeDefined();
    for (const m of mine) {
      const box = first(closed, 'galley-drawer', m.id);
      const openBox = first(open, 'galley-drawer', m.id);
      expect(m.step).toBe('galley-fronts');
      expect(m.source).toBe('design');
      expect(m.note).toContain(slide?.item ?? '');
      expect(Math.abs(m.travel.x ?? 0)).toBeCloseTo(slide?.len ?? 0, 9);
      expect(Math.sign(m.travel.x ?? 0)).toBe(-Math.sign(box.x0 + box.x1)); // towards the aisle
      expect(openBox.x0 - box.x0).toBeCloseTo(m.travel.x ?? 0, 9);
      expect(box.x1 - box.x0).toBeCloseTo(slide?.len ?? 0, 9);
    }
  });

  it('a chest fridge rides a mover, and an upright one stays put', () => {
    const { closed, open } = expectMoversConsistent(galleyRecipe());
    const m = closed.movers.find((x) => x.id === 'galley-fridge');
    expect(m?.label).toBe('Fridge tray');
    expect(m?.step).toBe('galley-appliances');
    expect(m?.source).toBe('design');
    expect(m?.note).toMatch(/slides-\d+/);
    expect(first(closed, 'fridge-tray').mover).toBe('galley-fridge');
    expect(first(closed, 'fridge-unit').mover).toBe('galley-fridge');
    const tray = first(closed, 'fridge-tray');
    expect(Math.sign(m?.travel.x ?? 0)).toBe(-Math.sign(tray.x0 + tray.x1));
    expect(first(open, 'fridge-tray').x0 - tray.x0).toBeCloseTo(m?.travel.x ?? 0, 9);

    const up = expectMoversConsistent(galleyRecipe({ 'galley-build.fridge': 'upright' })).closed;
    expect(up.movers.some((x) => x.id === 'galley-fridge')).toBe(false);
    expect(up.solids.filter((s) => s.part === 'fridge-unit').every((s) => s.mover === undefined)).toBe(true);
  });
});
