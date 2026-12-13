import { describe, expect, it } from 'vitest';
import { compose, choicesFor, withModule } from './compose';
import { CHECK_GROUPS, SLOTS, type Check } from './types';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';

const family = RECIPES[0];

/** Every check from every sample build and every module in every van. */
const all: Check[] = [];
for (const r of RECIPES) all.push(...compose(r).checks);
for (const van of VANS) {
  for (const slot of SLOTS) {
    for (const m of choicesFor(slot.id)) {
      all.push(...compose({ ...withModule(family, slot.id, m.id), van: van.id }).checks);
    }
  }
}

// Two checks that only appear in builds the samples do not make: solar without a battery, and 120V outlets without an inverter.
all.push(...compose(withModule(family, 'power', undefined)).checks);
all.push(...compose({ ...family, values: { ...family.values, 'lifepo4-12v.inverter': '0' } }).checks);

const fnv = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16);
};

describe('check groups and sources', () => {
  it('every group is one of the fixed list', () => {
    const ids: string[] = CHECK_GROUPS.map((g) => g.id);
    for (const c of all) if (c.group !== undefined) expect(ids, c.id).toContain(c.group);
  });

  it('every source has a name and an https link', () => {
    for (const c of all) {
      for (const s of c.sources ?? []) {
        expect(s.name.length, c.id).toBeGreaterThan(0);
        expect(s.url.startsWith('https://'), `${c.id}: ${s.url}`).toBe(true);
      }
    }
  });

  const grouped: Record<string, string[]> = {
    safety: [
      'belted-seats', 'bench-crash', 'propane-locker', 'lp-co-alarm', 'heater-exhaust', 'no-drill-floor', 'tank-restraint',
    ],
    electrical: [
      'heater-amps', 'bay-fit', 'inverter-outlets', 'inverter-current', 'station-solar', 'station-ac',
      'solar-controller', 'solar-battery', 'sound-source',
      // WS-05: made by electricalChecks (src/electrical/checks.ts). `shore-inlet` and `transfer-switch` need a shore
      // inlet, which no sample or module swap buys yet; src/electrical/checks.test.ts covers them.
      'fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'main-fuse', 'fuse-block-total', 'charging-feed',
      'pv-wire', 'ac-breakers', 'gfci', 'inverter-load',
    ],
  };
  for (const [group, ids] of Object.entries(grouped)) {
    for (const id of ids) {
      it(`${id} is ${group}`, () => {
        const found = all.filter((c) => c.id === id);
        expect(found.length, `${id} is never composed`).toBeGreaterThan(0);
        for (const c of found) expect(c.group, id).toBe(group);
      });
    }
  }

  it('every carbon monoxide alarm check is safety, with its sources', () => {
    const found = all.filter((c) => c.id.startsWith('co-'));
    expect(found.length).toBeGreaterThan(0);
    for (const c of found) {
      expect(c.group, c.id).toBe('safety');
      expect(c.sources?.map((s) => s.section), c.id).toEqual(['6.1.2', 'install']);
    }
  });

  it('the safety checks name the rules the spec gives them', () => {
    const names = (id: string) => {
      const c = all.find((x) => x.id === id);
      expect(c, id).toBeDefined();
      return c!.sources?.map((s) => s.name.split(' ')[1] ?? s.name) ?? [];
    };
    expect(names('belted-seats')).toEqual(['207', '208', '209', '210']);
    expect(names('bench-crash')).toEqual(['207', '209', '210', '225']);
    expect(all.find((c) => c.id === 'no-drill-floor')?.sources?.[0].section).toBe('p. 148');
    expect(all.find((c) => c.id === 'propane-locker')?.sources?.length).toBe(1);
    expect(all.find((c) => c.id === 'lp-co-alarm')?.sources?.length).toBe(2);
    expect(all.find((c) => c.id === 'heater-exhaust')?.sources?.length).toBe(2);
  });

  it('checks outside the table stay ungrouped', () => {
    for (const id of ['wh-exhaust', 'bench-fold-room', 'energy-day', 'energy-days', 'ac-battery', 'galley-gas']) {
      for (const c of all.filter((x) => x.id === id)) expect(c.group, id).toBeUndefined();
    }
  });
});

describe('check ids, values and statuses', () => {
  // Hashes of `id|value|status` for each sample build, taken before the checks were tagged.
  const baseline: Record<string, string> = {
    // The two family builds were re-hashed when their TV dropped 5" (ceiling-tv.drop): tv-view is now ok, tv-head 5" lower.
    // Re-hashed by HW-08: the family build gained the 120V hot water (wh-fit, wh-freeze and more) and the 2,000 W inverter (inverter-size).
    // Re-hashed by #140: the passenger-side aisle opening is a cupboard, so with the power cupboard on the driver side no drawer is left and `drawer-slides` is gone.
    // Re-hashed by MP-07: compose adds `open-<mover>` for every mover (and `aisle-<mover>` for the ones that open into the aisle): the slab here.
    'Family of four, Transit 148': '79 :: f3fdf4a1',
    'Bare bones weekender, Transit 148': '21 :: 9f36d3fb',
    'Family of four, ProMaster 159': '22 :: 53610df2',
    'Couple, Transit 148': '20 :: d0720c23',
    // Also MP-07: open-slab, open-underbed-drawer-passenger and aisle-underbed-drawer-passenger.
    'Family of four, bathroom by the bench': '43 :: 39fafd1',
    'Couple with a wet bath, power on the passenger side': '24 :: 14428218',
    'Couple, Sprinter 144': '18 :: 10293092',
    'Couple, ProMaster 159': '18 :: cb6943e9',
  };
  // The electrical checks WS-05 added (not `inverter-current`, which only moved), in the order each sample composes them.
  const added = new Set([
    'fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'main-fuse', 'fuse-block-total', 'charging-feed',
    'pv-wire', 'ac-breakers', 'gfci', 'inverter-load', 'shore-inlet', 'transfer-switch',
  ]);
  const base = ['fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'gfci'];
  const withCharging = ['fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'charging-feed', 'gfci'];
  const addedIds: Record<string, string[]> = {
    'Family of four, Transit 148': [
      'fuse-protects-wire', 'fuse-holds-load', 'voltage-drop', 'main-fuse', 'fuse-block-total', 'charging-feed',
      'pv-wire', 'ac-breakers', 'gfci', 'inverter-load',
    ],
    'Bare bones weekender, Transit 148': withCharging,
    'Family of four, ProMaster 159': base,
    'Couple, Transit 148': withCharging,
    'Family of four, bathroom by the bench': withCharging,
    'Couple with a wet bath, power on the passenger side': withCharging,
    'Couple, Sprinter 144': base,
    'Couple, ProMaster 159': base,
  };
  for (const r of RECIPES) {
    it(`${r.name} gets the electrical checks it should`, () => {
      const ids = compose(r).checks.filter((c) => added.has(c.id)).map((c) => c.id);
      expect(ids).toEqual(addedIds[r.name]);
    });
    it(`${r.name} keeps its checks`, () => {
      const lines = compose(r).checks.map((c) => `${c.id}|${c.value}|${c.status}`);
      expect(`${lines.length} :: ${fnv(lines.join('\n'))}`).toBe(baseline[r.name]);
    });
  }
});
