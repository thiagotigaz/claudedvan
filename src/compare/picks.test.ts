import { describe, expect, it } from 'vitest';
import { COMPARE_KEY, defaultPicks, loadPicks, savePicks, type Available, type Picks } from './picks';

/** A Storage-like object kept in memory. */
function fakeStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(COMPARE_KEY, initial);
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

const available: Available[] = [
  { kind: 'current', id: 'current', recipeId: 'family' },
  { kind: 'saved', id: 's1', recipeId: 'family' },
  { kind: 'saved', id: 's2', recipeId: 'couple' },
  { kind: 'sample', id: 'family', recipeId: 'family' },
  { kind: 'sample', id: 'couple', recipeId: 'couple' },
  { kind: 'sample', id: 'weekend', recipeId: 'weekend' },
];

describe('defaultPicks', () => {
  it('starts with your build and the first build whose recipe differs, with "Only what differs" on', () => {
    expect(defaultPicks(available)).toEqual({ v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'saved', id: 's2' }], differ: true });
  });

  it('still gives two columns when every build has the same recipe', () => {
    const one: Available[] = [{ kind: 'current', id: 'current', recipeId: 'x' }, { kind: 'sample', id: 'x', recipeId: 'x' }];
    expect(defaultPicks(one).cols).toHaveLength(2);
  });
});

describe('loadPicks and savePicks', () => {
  it('round trips the columns and the switch', () => {
    const picks: Picks = { v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'sample', id: 'couple' }, { kind: 'saved', id: 's1' }], differ: false };
    const s = fakeStorage();
    expect(savePicks(s, picks)).toBe(true);
    expect(loadPicks(s, available)).toEqual(picks);
  });

  it('keeps ids only', () => {
    const s = fakeStorage();
    savePicks(s, defaultPicks(available));
    expect(Object.keys(JSON.parse(s.data.get(COMPARE_KEY)!)).sort()).toEqual(['cols', 'differ', 'v']);
    expect(s.data.get(COMPARE_KEY)).not.toMatch(/recipe|modules/);
  });

  it('starts fresh with nothing stored', () => {
    expect(loadPicks(fakeStorage(), available)).toEqual(defaultPicks(available));
  });

  it('a saved build that is gone falls back to the next build not shown', () => {
    const s = fakeStorage(JSON.stringify({ v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'saved', id: 'gone' }, { kind: 'saved', id: 's1' }], differ: true }));
    // s1 is already shown, so the next one not shown is s2
    expect(loadPicks(s, available).cols).toEqual([{ kind: 'current', id: 'current' }, { kind: 'saved', id: 's2' }, { kind: 'saved', id: 's1' }]);
  });

  it('starts fresh from a bad stored value', () => {
    const fresh = defaultPicks(available);
    for (const bad of [
      'not json',
      'null',
      '[]',
      '5',
      JSON.stringify({ v: 2, cols: [{ kind: 'current', id: 'current' }], differ: false }),
      JSON.stringify({ v: 1, cols: 'current', differ: false }),
      JSON.stringify({ v: 1, cols: [{ kind: 'nope', id: 'x' }], differ: false }),
      JSON.stringify({ v: 1, cols: [{ kind: 'sample' }], differ: false }),
      JSON.stringify({ v: 1, cols: [{ kind: 'current', id: 'current' }], differ: 'yes' }),
    ]) {
      expect(loadPicks(fakeStorage(bad), available), bad).toEqual(fresh);
    }
  });

  it('starts fresh when storage throws', () => {
    const broken = { getItem: () => { throw new Error('blocked'); } };
    expect(loadPicks(broken, available)).toEqual(defaultPicks(available));
    expect(savePicks({ setItem: () => { throw new Error('full'); } }, defaultPicks(available))).toBe(false);
  });

  it('never has more than three columns', () => {
    const many = [0, 1, 2, 3, 4].map((i) => ({ kind: 'sample', id: ['family', 'couple', 'weekend', 'family', 'couple'][i] }));
    const s = fakeStorage(JSON.stringify({ v: 1, cols: many, differ: true }));
    expect(loadPicks(s, available).cols).toHaveLength(3);
    const out = fakeStorage();
    savePicks(out, { v: 1, cols: [...loadPicks(s, available).cols, { kind: 'saved', id: 's1' }], differ: true });
    expect(JSON.parse(out.data.get(COMPARE_KEY)!).cols).toHaveLength(3);
  });

  it('keeps at least two columns', () => {
    const s = fakeStorage(JSON.stringify({ v: 1, cols: [{ kind: 'current', id: 'current' }], differ: true }));
    expect(loadPicks(s, available).cols).toHaveLength(2);
  });

  it('does not save link columns, and drops them on load', () => {
    const out = fakeStorage();
    savePicks(out, { v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'link', id: '1' }, { kind: 'sample', id: 'couple' }], differ: true });
    expect(JSON.parse(out.data.get(COMPARE_KEY)!).cols).toEqual([{ kind: 'current', id: 'current' }, { kind: 'sample', id: 'couple' }]);

    const s = fakeStorage(JSON.stringify({ v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'link', id: '1' }, { kind: 'sample', id: 'couple' }], differ: true }));
    expect(loadPicks(s, available).cols.some((c) => c.kind === 'link')).toBe(false);
  });
});
