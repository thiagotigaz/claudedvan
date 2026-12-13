import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { COMPARE_KEY, defaultPicks, galleryOptions, loadPicks, recentOther, recipeOn, savePicks, startWith, type Available, type Picks } from './picks';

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

  it('keeps the van of a column tried on another van', () => {
    const picks: Picks = { v: 1, cols: [{ kind: 'current', id: 'current', van: 'sprinter-144-hr' }, { kind: 'saved', id: 's1' }], differ: true };
    const s = fakeStorage();
    savePicks(s, picks);
    expect(loadPicks(s, available)).toEqual(picks);
  });

  it('does not save link columns, and drops them on load', () => {
    const out = fakeStorage();
    savePicks(out, { v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'link', id: '1' }, { kind: 'sample', id: 'couple' }], differ: true });
    expect(JSON.parse(out.data.get(COMPARE_KEY)!).cols).toEqual([{ kind: 'current', id: 'current' }, { kind: 'sample', id: 'couple' }]);

    const s = fakeStorage(JSON.stringify({ v: 1, cols: [{ kind: 'current', id: 'current' }, { kind: 'link', id: '1' }, { kind: 'sample', id: 'couple' }], differ: true }));
    expect(loadPicks(s, available).cols.some((c) => c.kind === 'link')).toBe(false);
  });
});

describe('startWith', () => {
  const saved: Picks = { v: 1, cols: [{ kind: 'sample', id: 'weekend' }, { kind: 'sample', id: 'couple' }], differ: false };

  it('shows the given columns and keeps "Only what differs" from what was saved', () => {
    const cols = [{ kind: 'current' as const, id: 'current' }, { kind: 'sample' as const, id: 'couple' }];
    expect(startWith(saved, cols, available)).toEqual({ v: 1, cols, differ: false });
  });

  it('fills to two columns with the first builds not shown yet', () => {
    const r = startWith({ ...saved, differ: true }, [{ kind: 'saved', id: 's2' }], available);
    expect(r.cols).toEqual([{ kind: 'saved', id: 's2' }, { kind: 'current', id: 'current' }]);
    expect(r.differ).toBe(true);
  });

  it('keeps a column on another van and never more than three columns', () => {
    const many = [{ kind: 'current' as const, id: 'current', van: 'sprinter-144-hr' }, { kind: 'saved' as const, id: 's1' }, { kind: 'saved' as const, id: 's2' }, { kind: 'sample' as const, id: 'family' }];
    const r = startWith(saved, many, available);
    expect(r.cols).toHaveLength(3);
    expect(r.cols[0].van).toBe('sprinter-144-hr');
  });
});

describe('recentOther', () => {
  const builds = [
    { id: 'a', updatedAt: '2026-12-01T10:00:00.000Z' },
    { id: 'b', updatedAt: '2026-12-03T10:00:00.000Z' },
    { id: 'c', updatedAt: '2026-12-02T10:00:00.000Z' },
  ];

  it('is the most recently changed build that is not the open one', () => {
    expect(recentOther(builds, 'a')).toEqual({ kind: 'saved', id: 'b' });
    expect(recentOther(builds, 'b')).toEqual({ kind: 'saved', id: 'c' });
  });

  it('is none with one build', () => {
    expect(recentOther([builds[0]], 'a')).toBeNull();
    expect(recentOther([], 'a')).toBeNull();
  });
});

describe('a column on another van', () => {
  const family: Recipe = { ...RECIPES[0], values: { ...RECIPES[0].values, 'transit-148-hr.heightBare': 60 } };

  it('composes with that van, keeps the build\'s module options and drops the other van\'s measurements', () => {
    const on = recipeOn({ kind: 'sample', id: family.id, van: 'sprinter-144-hr' }, family);
    expect(on.van).toBe('sprinter-144-hr');
    expect(on.modules).toEqual(family.modules);
    expect(on.values).toEqual(family.values);
    expect(compose(on).van.id).toBe('sprinter-144-hr');
    // the Transit height was typed for the Transit: the Sprinter keeps its own
    const { 'transit-148-hr.heightBare': _typed, ...without } = on.values;
    expect(compose(on).facts).toEqual(compose({ ...on, values: without }).facts);
  });

  it('is the recipe itself without a van, on its own van, or on a van that does not exist', () => {
    expect(recipeOn({ kind: 'sample', id: 'x' }, family)).toBe(family);
    expect(recipeOn({ kind: 'sample', id: 'x', van: family.van }, family)).toBe(family);
    expect(recipeOn({ kind: 'sample', id: 'x', van: 'no-such-van' }, family)).toBe(family);
  });
});

describe('galleryOptions', () => {
  it('is empty for an empty gallery, so the pickers show no Gallery group', () => {
    expect(galleryOptions([])).toEqual([]);
  });

  it('gives entries of kind gallery in the Gallery group', () => {
    const o = galleryOptions([{ id: 'g1', recipe: RECIPES[1] }]);
    expect(o).toEqual([{ kind: 'gallery', id: 'g1', name: RECIPES[1].name, recipe: RECIPES[1], group: 'Gallery' }]);
  });
});
