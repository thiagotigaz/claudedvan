import { describe, expect, it } from 'vitest';
import { WIRES, maxFuse } from './wire';
import { FUSES, fuseFor } from './fuses';
import type { FuseFamily } from './fuses';
import { RECIPES } from '../recipes';
import { compose } from '../engine/compose';
import { item } from '../engine/catalog';
import type { NumDef } from '../engine/types';

// Systems whose runs and fixtures are not electrical wire from the WIRES table:
//  - `spk`: speaker wire (`wire-speaker`, 16 AWG CL2). Spec §5.2 does not list it, because it
//    carries signal, not power, so it has no ampacity or fuse.
//  - `cold`, `hot`, `fill`: water pipes and hoses.
const NOT_WIRE = new Set<string>(['spk', 'cold', 'hot', 'fill']);

describe('WIRES covers every wire the modules ask for', () => {
  const asked = new Set<string>();
  for (const r of RECIPES) {
    const p = compose(r);
    for (const run of p.runs) if (!NOT_WIRE.has(run.system)) asked.add(run.item);
    for (const f of p.fixtures) if (f.cable && !NOT_WIRE.has(f.system)) asked.add(f.cable);
  }

  it('finds some wire to check', () => {
    expect(asked.size).toBeGreaterThan(3);
  });

  for (const id of [...asked].sort()) {
    it(`${id} has a WIRES row`, () => {
      expect(WIRES[id], `no WIRES row for ${id}`).toBeDefined();
    });
  }

  for (const id of Object.keys(WIRES)) {
    it(`${id} is in the catalog and its row names it`, () => {
      expect(item(id), `${id} is not in the catalog`).toBeDefined();
      expect(WIRES[id].item).toBe(id);
    });
  }
});

describe('sourced values carry their source', () => {
  const nums: { where: string; n: NumDef }[] = [];
  for (const w of Object.values(WIRES)) {
    nums.push({ where: `${w.item} insulationC`, n: w.insulationC });
    nums.push({ where: `${w.item} resistancePer1000ft`, n: w.resistancePer1000ft });
    nums.push({ where: `${w.item} ampacity`, n: w.ampacity });
  }

  for (const { where, n } of nums) {
    it(`${where} is sourced`, () => {
      if (n.source === 'spec') expect(n.ref, `${where} is spec with no ref`).toMatch(/^https:\/\//);
      if (n.source === 'estimate') expect(n.note, `${where} is an estimate with no note`).toBeTruthy();
    });
  }
});

describe('maxFuse', () => {
  for (const w of Object.values(WIRES)) {
    it(`${w.item}: at most its ampacity, and more than nothing`, () => {
      expect(maxFuse(w)).toBeLessThanOrEqual(w.ampacity.value);
      expect(maxFuse(w)).toBeGreaterThan(0);
    });
  }

  it('holds small wire to the NEC 240.4(D) caps', () => {
    expect(maxFuse(WIRES['wire-14-2'])).toBe(15);
    expect(maxFuse(WIRES['wire-10-2'])).toBe(30);
    expect(maxFuse(WIRES['wire-12-3'])).toBe(20);
  });

  it('gives large wire its ampacity alone, 100%', () => {
    expect(maxFuse(WIRES['wire-2awg'])).toBe(WIRES['wire-2awg'].ampacity.value);
    expect(maxFuse(WIRES['cable-2-0'])).toBe(WIRES['cable-2-0'].ampacity.value);
  });
});

describe('resistance falls as the wire gets thicker', () => {
  const sorted = Object.values(WIRES).sort((a, b) => b.awg - a.awg); // thin to thick
  it('is strictly lower at every thicker gauge, and equal at the same gauge', () => {
    for (let i = 1; i < sorted.length; i++) {
      const thin = sorted[i - 1];
      const thick = sorted[i];
      if (thick.awg === thin.awg) {
        expect(thick.resistancePer1000ft.value).toBe(thin.resistancePer1000ft.value);
      } else {
        expect(thick.resistancePer1000ft.value).toBeLessThan(thin.resistancePer1000ft.value);
      }
    }
  });

  it('ampacity does not fall as the wire gets thicker (free-air values)', () => {
    // Jacketed cables take 70%, so compare only single conductors.
    const singles = sorted.filter((w) => w.use !== 'pv' && !['wire-14-2', 'wire-10-2', 'wire-12-3'].includes(w.item));
    for (let i = 1; i < singles.length; i++) {
      expect(singles[i].ampacity.value).toBeGreaterThan(singles[i - 1].ampacity.value);
    }
  });
});

describe('fuses', () => {
  it('rounds up to the next standard size', () => {
    expect(fuseFor(11, 'ato')).toBe(15);
    expect(fuseFor(15, 'ato')).toBe(15);
    expect(fuseFor(7.6, 'ato')).toBe(10);
  });

  it('returns undefined above the largest size', () => {
    expect(fuseFor(41, 'ato')).toBeUndefined();
    expect(fuseFor(401, 'classT')).toBeUndefined();
  });

  for (const fam of Object.keys(FUSES) as FuseFamily[]) {
    it(`${fam}: sizes ascend and the datasheet link is https`, () => {
      const { sizes, ref } = FUSES[fam];
      expect(sizes.length).toBeGreaterThan(0);
      for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]);
      expect(ref).toMatch(/^https:\/\//);
    });
  }
});
