import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { purchaseRecordedParams } from '../analytics';
import { undoWindow, UNDO_MS } from '../builds/undo';
import { alternatives } from '../engine/catalog';
import { compose, type PricedLine } from '../engine/compose';
import { swapItem } from '../engine/types';
import { RECIPES } from '../recipes';
import type { Purchase } from '../purchases/store';
import { summarize } from '../purchases/summary';
import { store as storeOf } from './Buy';
import {
  applyEdit,
  draftFrom,
  editedFrom,
  extraDefaults,
  formDefaults,
  formError,
  formFrom,
  isPartial,
  kindOf,
  repriced,
  statusText,
  storeChips,
  swapFor,
  today,
  type Snapshot,
} from './Purchase';

const recipe = RECIPES[0];
const project = compose(recipe);
const DAY = '2026-12-03';

// a line with a few to buy, a price, and a store link
const line = project.bom.find((l) => !l.later && l.qty >= 3 && l.price > 0 && l.catalog?.link && storeOf(l.catalog.link)) as PricedLine;
// a line whose group has another option to pick
const optioned = project.bom.find((l) => !l.later && l.price > 0 && alternatives(l.asked).length > 1) as PricedLine;
const summaryOf = (l: PricedLine, list: Purchase[] = []) => summarize(compose(recipe), list).lines.get(l.item)!;
const cents = (x: number) => Math.round(x * 100) / 100;

function added(list: Purchase[], draft: Omit<Purchase, 'id'>): Purchase[] {
  const r = applyEdit(list, { kind: 'add', draft });
  if (!r.ok) throw new Error(r.message);
  return r.list;
}

describe('the Bought form defaults', () => {
  it('has the fixtures it needs', () => {
    expect(line).toBeTruthy();
    expect(optioned).toBeTruthy();
  });

  it('starts with the whole quantity, qty × price, today, and no store picked', () => {
    const f = formDefaults(summaryOf(line), DAY);
    expect(Number(f.qty)).toBe(line.qty);
    expect(Number(f.paid)).toBe(cents(line.qty * line.price));
    expect(f.date).toBe(DAY);
    expect(f.item).toBe(line.item);
    expect(f.store).toBe('');
  });

  it('starts with what is left after an earlier purchase', () => {
    const first = added([], draftFrom({ ...formDefaults(summaryOf(line), DAY), qty: '1' }, line));
    const f = formDefaults(summaryOf(line, first), DAY);
    expect(Number(f.qty)).toBe(line.qty - 1);
    expect(Number(f.paid)).toBe(cents((line.qty - 1) * line.price));
  });

  it('starts at one more when the line is fully bought', () => {
    const all = added([], draftFrom(formDefaults(summaryOf(line), DAY), line));
    expect(formDefaults(summaryOf(line, all), DAY).qty).toBe('1');
  });

  it('puts the store of the item link first, then the stores used last', () => {
    const link = storeOf(line.catalog!.link!)!.name;
    expect(storeChips(line.catalog!.link, [])[0]).toBe(link);
    const used = ['A', 'B', 'C', 'D', link].map((s, i) => ({ id: `p000000${i}`, line: 'x', phase: 'prep', qty: 1, paid: 1, store: s, date: DAY })) as Purchase[];
    expect(storeChips(line.catalog!.link, used)).toEqual([link, 'D', 'C', 'B']);
    expect(storeChips(undefined, used)).toEqual([link, 'D', 'C']);
  });

  it('keeps Paid following qty × price until Paid is typed', () => {
    const f = formDefaults(summaryOf(line), DAY);
    expect(repriced({ ...f, qty: '1' }, line.price).paid).toBe(cents(line.price).toFixed(2));
    expect(repriced({ ...f, qty: '1', paidEdited: true, paid: '9.00' }, line.price).paid).toBe('9.00');
  });

  it('knows today in the local calendar', () => {
    expect(today(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
    expect(today(new Date(2027, 0, 1, 0, 0))).toBe('2027-01-01');
  });
});

describe('saving the form', () => {
  it('refuses a missing name, quantity, price or date in plain words', () => {
    const f = extraDefaults('prep', DAY);
    expect(formError(f, true)).toMatch(/name/i);
    expect(formError({ ...f, name: 'Gloves' }, true)).toMatch(/paid/i);
    expect(formError({ ...f, name: 'Gloves', paid: '12,50' }, true)).toBeNull();
    expect(formError({ ...f, name: 'Gloves', paid: '12', qty: '0' }, true)).toMatch(/quantity/i);
    expect(formError({ ...f, name: 'Gloves', paid: '12', date: '' }, true)).toMatch(/date/i);
  });

  it('keeps the plan line and the chosen item, or the name of an extra', () => {
    const f = { ...formDefaults(summaryOf(line), DAY), store: ' Home Depot ', note: ' ' };
    expect(draftFrom(f, line)).toMatchObject({ line: line.asked, item: line.item, store: 'Home Depot', qty: line.qty });
    expect(draftFrom(f, line)).not.toHaveProperty('note');
    const e = draftFrom({ ...extraDefaults('rough', DAY), name: ' Gloves ', paid: '12,5' }, null);
    expect(e).toEqual({ name: 'Gloves', phase: 'rough', qty: 1, paid: 12.5, date: DAY });
  });

  it('edits a purchase and keeps its id and line', () => {
    const list = added([], draftFrom(formDefaults(summaryOf(line), DAY), line));
    const p = list[0];
    const next = editedFrom(p, { ...formFrom(p), qty: '1', paid: '5' }, true);
    expect(next).toMatchObject({ id: p.id, line: p.line, item: p.item, qty: 1, paid: 5 });
    const r = applyEdit(list, { kind: 'update', purchase: next });
    expect(r.ok && r.list[0].qty).toBe(1);
  });

  it('says what the store refuses', () => {
    const r = applyEdit([], { kind: 'add', draft: { ...draftFrom({ ...extraDefaults('prep', DAY), name: 'x', paid: '1' }, null), qty: -1 } });
    expect(r.ok).toBe(false);
  });
});

describe('another option', () => {
  const other = alternatives(optioned.asked).find((a) => a.id !== optioned.item)!;

  it('records the option as item and keeps the line', () => {
    const f = { ...formDefaults(summaryOf(optioned), DAY), item: other.id };
    const d = draftFrom(f, optioned);
    expect(d.item).toBe(other.id);
    expect(d.line).toBe(optioned.asked);
    expect(kindOf(d)).toBe('other');
  });

  it('applies swapItem to the recipe, as the dropdown does, and only when the item changed', () => {
    expect(swapFor(recipe, optioned, other.id)).toEqual(swapItem(recipe, optioned.asked, other.id));
    expect(swapFor(recipe, optioned, other.id)).not.toEqual(recipe);
    expect(swapFor(recipe, optioned, optioned.item)).toBeNull();
  });

  it('still counts against the same line once the recipe is swapped', () => {
    const list = added([], draftFrom({ ...formDefaults(summaryOf(optioned), DAY), item: other.id }, optioned));
    const swapped = compose(swapFor(recipe, optioned, other.id)!);
    const s = summarize(swapped, list).lines.get(other.id)!;
    expect(s.bought).toBe(optioned.qty);
    expect(s.status).toBe('bought');
    expect(summarize(swapped, list).gone).toEqual([]);
  });
});

describe('status text', () => {
  it('is empty to buy, "2 of 5" when partial, "Bought" when done, and "6 of 5" for more than needed', () => {
    const f = formDefaults(summaryOf(line), DAY);
    expect(statusText(summaryOf(line))).toBe('');
    const part = added([], draftFrom({ ...f, qty: '2', paid: '10' }, line));
    expect(statusText(summaryOf(line, part))).toMatch(new RegExp(`^2 of ${line.qty} .* · \\$10`));
    const all = added([], draftFrom({ ...f, paid: '10' }, line));
    expect(statusText(summaryOf(line, all))).toMatch(/^Bought · \$10/);
    const more = added([], draftFrom({ ...f, qty: String(line.qty + 1), paid: '10' }, line));
    expect(statusText(summaryOf(line, more))).toMatch(new RegExp(`^${line.qty + 1} of ${line.qty} `));
  });
});

describe('Undo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('brings the list back after a save', () => {
    const before: Purchase[] = [];
    const after = added(before, draftFrom(formDefaults(summaryOf(line), DAY), line));
    const w = undoWindow<Snapshot>(() => {});
    w.start({ label: 'Saved', list: before });
    expect(after).toHaveLength(1);
    expect(w.undo()?.list).toEqual(before);
  });

  it('brings the purchase back after a delete', () => {
    const before = added([], draftFrom(formDefaults(summaryOf(line), DAY), line));
    const r = applyEdit(before, { kind: 'remove', id: before[0].id });
    expect(r.ok && r.list).toEqual([]);
    const w = undoWindow<Snapshot>(() => {});
    w.start({ label: 'Deleted', list: before });
    expect(w.undo()).toEqual({ label: 'Deleted', list: before });
  });

  it('puts the recipe back too when the save swapped an option', () => {
    const w = undoWindow<Snapshot>(() => {});
    w.start({ label: 'Saved', list: [], recipe });
    expect(w.undo()?.recipe).toBe(recipe);
  });

  it('is open for 10 s and then gone', () => {
    const w = undoWindow<Snapshot>(() => {});
    w.start({ label: 'Saved', list: [] });
    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(w.pending()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(w.undo()).toBeNull();
    expect(UNDO_MS).toBe(10_000);
  });
});

describe('the purchase_recorded event', () => {
  it('has the kind and partial, and no money, name or note', () => {
    const f = { ...formDefaults(summaryOf(line), DAY), qty: '1', store: 'Home Depot', note: 'secret' };
    const d = draftFrom(f, line);
    const params = purchaseRecordedParams(kindOf(d), isPartial(d.qty, line.qty, 0));
    expect(params).toEqual({ kind: 'plan', partial: 'yes' });
    expect(Object.keys(params).sort()).toEqual(['kind', 'partial']);
    expect(JSON.stringify(params)).not.toMatch(/Home Depot|secret|paid|qty/);
  });

  it('calls a full buy "no" and an extra "extra"', () => {
    expect(isPartial(line.qty, line.qty, 0)).toBe(false);
    expect(isPartial(1, line.qty, line.qty - 1)).toBe(false);
    expect(kindOf({})).toBe('extra');
    expect(kindOf({ line: 'a', item: 'a' })).toBe('plan');
  });
});
