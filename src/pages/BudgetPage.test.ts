import { describe, expect, it } from 'vitest';
import { compose, type PricedLine } from '../engine/compose';
import { PHASES } from '../engine/types';
import type { Purchase } from '../purchases/store';
import { summarize } from '../purchases/summary';
import { RECIPES } from '../recipes';
import { overUnder, phaseRows } from './BudgetPage';

const project = compose(RECIPES[0]);
const cents = (x: number) => Math.round(x * 100) / 100;
const sumOf = (rows: ReturnType<typeof phaseRows>, k: 'planned' | 'spent' | 'left') => cents(rows.reduce((t, r) => t + r[k], 0));

let n = 0;
function buy(l: PricedLine, qty: number, paid: number): Purchase {
  return { id: `p${String(++n).padStart(7, '0')}`, line: l.asked, item: l.item, phase: 'rough', qty, paid, date: '2026-12-03' };
}
function extra(name: string, paid: number): Purchase {
  return { id: `x${String(++n).padStart(7, '0')}`, name, phase: 'finish', qty: 1, paid, date: '2026-12-03' };
}

const lines = project.bom.filter((l) => l.price > 0 && !l.later && l.qty > 3);
const [full, part, over] = lines;
const purchases = [buy(full, full.qty, cents(full.qty * full.price)), buy(part, 2, 30), extra('Zip ties', 12.5), buy(over, over.qty, cents(over.qty * over.price + 50))];

describe('phaseRows', () => {
  const s = summarize(project, purchases);

  it('has one row per phase, in build order, with short names', () => {
    const rows = phaseRows(s, false);
    expect(rows.map((r) => r.id)).toEqual(PHASES.map((p) => p.id));
    expect(rows.map((r) => r.name)).toEqual(['Prep', 'Floor', 'Rough-in', 'Close', 'Furniture', 'Finish']);
  });

  it('adds up to the totals of the build', () => {
    const rows = phaseRows(s, false);
    expect(Math.abs(sumOf(rows, 'planned') - s.whole.build.planned)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(sumOf(rows, 'spent') - s.whole.build.spent)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(sumOf(rows, 'left') - s.whole.build.left)).toBeLessThanOrEqual(0.01);
  });

  it('adds up to the totals of what is bought later', () => {
    const rows = phaseRows(s, true);
    expect(Math.abs(sumOf(rows, 'planned') - s.whole.later.planned)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(sumOf(rows, 'left') - s.whole.later.left)).toBeLessThanOrEqual(0.01);
  });

  it('counts the paid money, including the extra', () => {
    expect(s.whole.build.spent).toBeGreaterThan(12.5);
  });
});

describe('overUnder', () => {
  it('reads over, under, and right on plan', () => {
    expect(overUnder(420)).toBe('$420 over');
    expect(overUnder(-130)).toBe('$130 under');
    expect(overUnder(0)).toBe('right on plan');
  });

  it('says over for a line paid more than planned', () => {
    const s = summarize(project, [buy(over, over.qty, cents(over.qty * over.price + 50))]);
    expect(s.whole.build.diff).toBeGreaterThan(0);
    expect(overUnder(s.whole.build.diff)).toMatch(/ over$/);
  });
});
