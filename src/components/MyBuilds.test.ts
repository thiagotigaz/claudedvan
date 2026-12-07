import { describe, expect, it } from 'vitest';
import type { Purchase, PurchasesStore } from '../purchases/store';
import { boughtTag } from './Buy';
import { spentOf } from './MyBuilds';

const buy = (id: string, paid: number): Purchase => ({ id, line: 'a', item: 'a', phase: 'rough', qty: 1, paid, date: '2026-12-03' });
const store: PurchasesStore = { v: 1, builds: { seeded: [buy('p0000001', 100.1), buy('p0000002', 20.2)], free: [buy('p0000003', 0)] } };

describe('spentOf', () => {
  it('shows nothing for a build with no purchases', () => {
    expect(spentOf(store, 'untouched')).toBeUndefined();
    expect(spentOf({ v: 1, builds: {} }, 'seeded')).toBeUndefined();
  });

  it('shows nothing when everything was free', () => {
    expect(spentOf(store, 'free')).toBeUndefined();
  });

  it('is the plain sum of what was paid', () => {
    expect(spentOf(store, 'seeded')).toBe(120.3);
  });
});

describe('boughtTag', () => {
  const line = { qty: 5 } as never;
  it('says bought, 2 of 5, or nothing', () => {
    expect(boughtTag({ status: 'bought', bought: 5, line })).toBe('bought');
    expect(boughtTag({ status: 'part', bought: 2, line })).toBe('2 of 5');
    expect(boughtTag({ status: 'to-buy', bought: 0, line })).toBe('');
    expect(boughtTag(undefined)).toBe('');
  });
});
