import { describe, expect, it } from 'vitest';
import { compose, withModule, type PricedLine } from '../engine/compose';
import { alternatives } from '../engine/catalog';
import { PHASES, SLOTS } from '../engine/types';
import { RECIPES } from '../recipes';
import type { Purchase } from './store';
import { summarize } from './summary';

const family = RECIPES[0];
const project = compose(family);
const cents = (x: number) => Math.round(x * 100) / 100;

let n = 0;
/** A purchase of a plan line, bought as the line asked for it. */
function buy(l: PricedLine, qty: number, paid: number, more: Partial<Purchase> = {}): Purchase {
  return { id: `p${String(++n).padStart(7, '0')}`, line: l.asked, item: l.item, phase: 'rough', qty, paid, date: '2026-12-03', ...more };
}
function extra(name: string, phase: Purchase['phase'], paid: number): Purchase {
  return { id: `x${String(++n).padStart(7, '0')}`, name, phase, qty: 1, paid, date: '2026-12-03' };
}

const priced = project.bom.filter((l) => l.price > 0 && !l.later);
const phaseOf = (p: typeof project, l: PricedLine) => p.steps[p.stepIndex.get(l.step) ?? 0].phase;

describe('summarize: nothing bought', () => {
  const s = summarize(project, []);
  it('has every line to buy, nothing spent, and left equal to planned', () => {
    expect(s.lines.size).toBe(project.bom.length);
    for (const row of s.lines.values()) {
      expect(row.status).toBe('to-buy');
      expect(row.bought).toBe(0);
      expect(row.spent).toBe(0);
      expect(row.left).toBeCloseTo(row.planned, 2);
    }
    expect(s.whole.build.spent).toBe(0);
    expect(s.whole.build.left).toBe(s.whole.build.planned);
    expect(s.whole.later.left).toBe(s.whole.later.planned);
    expect(s.whole.build.diff).toBe(0);
    expect(s.extras).toEqual([]);
    expect(s.gone).toEqual([]);
  });

  it('plans what the lines cost, as qty × price', () => {
    const want = project.bom.filter((l) => !l.later).reduce((t, l) => t + l.qty * l.price, 0);
    expect(Math.abs(s.whole.build.planned - want)).toBeLessThanOrEqual(0.01);
    const later = project.bom.filter((l) => l.later).reduce((t, l) => t + l.qty * l.price, 0);
    expect(Math.abs(s.whole.later.planned - later)).toBeLessThanOrEqual(0.01);
  });

  it('has all six phases', () => {
    expect(Object.keys(s.phases)).toEqual(PHASES.map((p) => p.id));
  });
});

describe('summarize: one line', () => {
  const l = priced.find((x) => x.qty > 3)!;

  it('marks a line bought by a full purchase', () => {
    const s = summarize(project, [buy(l, l.qty, 99.5)]);
    const row = s.lines.get(l.item)!;
    expect(row.status).toBe('bought');
    expect(row.bought).toBe(l.qty);
    expect(row.spent).toBe(99.5);
    expect(row.left).toBe(0);
    expect(row.purchases).toHaveLength(1);
  });

  it('marks 2 of the line part bought, with the rest left to buy', () => {
    const s = summarize(project, [buy(l, 2, 40)]);
    const row = s.lines.get(l.item)!;
    expect(row.status).toBe('part');
    expect(row.bought).toBe(2);
    expect(row.left).toBe(cents((l.qty - 2) * l.price));
  });

  it('adds up two purchases of one line', () => {
    const s = summarize(project, [buy(l, 1, 10), buy(l, l.qty - 1, 20)]);
    const row = s.lines.get(l.item)!;
    expect(row.status).toBe('bought');
    expect(row.spent).toBe(30);
    expect(row.purchases).toHaveLength(2);
  });

  it('gives left 0 and status bought when more than planned was bought', () => {
    const s = summarize(project, [buy(l, l.qty + 3, 500)]);
    const row = s.lines.get(l.item)!;
    expect(row.left).toBe(0);
    expect(row.status).toBe('bought');
    expect(s.whole.build.left).toBe(cents(s.whole.build.planned - cents(l.qty * l.price)));
  });

  it('counts expected and over/under from spent and left', () => {
    const s = summarize(project, [buy(l, l.qty, cents(l.qty * l.price + 100))]);
    expect(s.whole.build.diff).toBeCloseTo(100, 2);
    expect(s.whole.build.expected).toBeCloseTo(s.whole.build.planned + 100, 2);
  });
});

describe('summarize: another option, and swaps', () => {
  const inBom = new Set(project.bom.map((l) => l.item));
  const l = project.bom.find((x) => x.qty > 0 && alternatives(x.item).some((c) => c.id !== x.item && !inBom.has(c.id)))!;
  const alt = alternatives(l.item).find((c) => c.id !== l.item && !inBom.has(c.id))!;

  it('finds a line with an option to swap to', () => {
    expect(l).toBeDefined();
    expect(alt.group).toBe(l.catalog?.group);
  });

  it('matches a purchase of another option of the group to its line', () => {
    const s = summarize(project, [buy(l, l.qty, 10, { item: alt.id })]);
    expect(s.lines.get(l.item)!.purchases).toHaveLength(1);
    expect(s.gone).toEqual([]);
  });

  it('still matches by the asked id after a swap, and keys the line by the new item', () => {
    const swapped = compose({ ...family, swaps: { [l.asked]: alt.id } });
    const now = swapped.bom.find((x) => x.asked === l.asked)!;
    expect(now.item).toBe(alt.id);
    const s = summarize(swapped, [buy(l, 1, 10)]);
    expect(s.lines.has(l.item)).toBe(false);
    expect(s.lines.get(alt.id)!.purchases).toHaveLength(1);
    expect(s.gone).toEqual([]);
  });

  it('matches by the current item when the asked id is not a line', () => {
    const swapped = compose({ ...family, swaps: { [l.asked]: alt.id } });
    const p = buy(l, 1, 10, { line: 'not-in-the-plan', item: alt.id });
    const s = summarize(swapped, [p]);
    expect(s.lines.get(alt.id)!.purchases).toEqual([p]);
    expect(s.gone).toEqual([]);
  });
});

describe('summarize: no longer in the plan', () => {
  // change a module until some line goes away
  const changed = SLOTS.flatMap((slot) => (family.modules[slot.id] ? [compose(withModule(family, slot.id, undefined))] : []));
  const other = changed.find((c) => project.bom.some((l) => !c.bom.some((m) => m.asked === l.asked || m.item === l.item)))!;
  const removed = project.bom.find((l) => !other.bom.some((m) => m.asked === l.asked || m.item === l.item))!;

  it('finds a line that a changed module removes', () => {
    expect(removed).toBeDefined();
  });

  it('puts its purchase under "no longer in the plan" and in its phase\'s spent', () => {
    const p = buy(removed, 1, 77.25, { phase: 'floor' });
    const before = summarize(other, []);
    const s = summarize(other, [p]);
    expect(s.gone).toEqual([p]);
    expect(s.extras).toEqual([]);
    expect(s.phases.floor.build.spent).toBe(77.25);
    expect(s.whole.build.spent).toBe(77.25);
    expect(s.whole.build.left).toBe(before.whole.build.left);
    expect(s.lines.has(removed.item)).toBe(false);
  });
});

describe('summarize: extras', () => {
  it('counts an extra in its phase and in the whole build, not in any line', () => {
    const e = extra('Cargo straps', 'furniture', 31.4);
    const s = summarize(project, [e]);
    expect(s.extras).toEqual([e]);
    expect(s.phases.furniture.build.spent).toBe(31.4);
    expect(s.phases.prep.build.spent).toBe(0);
    expect(s.whole.build.spent).toBe(31.4);
    for (const row of s.lines.values()) expect(row.purchases).toEqual([]);
  });

  it('does not match an extra by item', () => {
    const l = priced[0];
    const e = { ...extra('Odd one', 'prep', 5), item: l.item };
    const s = summarize(project, [e]);
    expect(s.extras).toEqual([e]);
    expect(s.lines.get(l.item)!.purchases).toEqual([]);
  });
});

describe('summarize: phase totals add up', () => {
  // the family sample may have no bought-later line with a price; take the first sample that has one
  const proj = project.bom.some((l) => l.later && l.price > 0) ? project : (RECIPES.map((r) => compose(r)).find((c) => c.bom.some((l) => l.later && l.price > 0)) ?? project);
  const pricedNow = proj.bom.filter((l) => l.price > 0 && !l.later);
  const l1 = pricedNow.find((l) => l.qty > 3)!;
  const l2 = pricedNow.find((l) => l !== l1 && phaseOf(proj, l) !== phaseOf(proj, l1))!;
  const later = proj.bom.find((l) => l.later && l.price > 0)!;
  const purchases = [
    buy(l1, 2, 41.17, { phase: phaseOf(proj, l1) }),
    buy(l2, l2.qty + 1, l2.price * (l2.qty + 1) + 0.333, { phase: 'finish' }),
    buy(later, later.qty, later.price * later.qty, { phase: phaseOf(proj, later) }),
    extra('Stickers', 'prep', 9.99),
    buy(l1, 1, 3.333, { line: 'gone-line', item: 'gone-item', phase: 'close' }),
  ];
  const s = summarize(proj, purchases);

  it('has a bought-later line to test with', () => {
    expect(later).toBeDefined();
  });

  it('sums phases to the whole build, this build and bought later alike', () => {
    for (const k of ['build', 'later'] as const) {
      for (const f of ['planned', 'spent', 'left'] as const) {
        const sum = PHASES.reduce((t, ph) => t + s.phases[ph.id][k][f], 0);
        // a cent of rounding, plus float noise (HW-08: the family build now has bought-later lines, so this sample hit 0.010000000000005)
        expect(Math.abs(sum - s.whole[k][f])).toBeLessThanOrEqual(0.01 + 1e-9);
      }
    }
  });

  it('counts spent in each purchase\'s own phase, with a bought-later line in its own bucket', () => {
    expect(s.gone).toHaveLength(1);
    expect(s.extras).toHaveLength(1);
    const paid = purchases.reduce((t, p) => t + p.paid, 0);
    const laterPaid = later.price * later.qty;
    expect(s.whole.build.spent).toBeCloseTo(paid - laterPaid, 2);
    expect(s.whole.later.spent).toBeCloseTo(laterPaid, 2);
    expect(s.phases.finish.build.spent).toBeCloseTo(l2.price * (l2.qty + 1) + 0.333, 2);
  });

  it('has expected = spent + left and diff = expected − planned', () => {
    for (const t of [s.whole.build, s.whole.later, ...PHASES.map((ph) => s.phases[ph.id].build)]) {
      expect(Math.abs(t.expected - (t.spent + t.left))).toBeLessThanOrEqual(0.01);
      expect(Math.abs(t.diff - (t.expected - t.planned))).toBeLessThanOrEqual(0.01);
    }
  });
});
