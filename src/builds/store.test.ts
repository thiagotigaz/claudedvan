import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sanitizeRecipe } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import {
  BUILDS_KEY,
  MAX_BUILDS,
  MAX_BUILD_BYTES,
  RECIPE_KEY,
  activeBuild,
  addBuild,
  loadBuilds,
  removeBuild,
  saveBuilds,
  setActive,
  updateBuild,
  type BuildsResult,
  type BuildsStore,
  type StoreDeps,
} from './store';

/** An in-memory `localStorage`. */
function fakeStorage(data: Record<string, string> = {}) {
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = String(v);
    },
  };
}

/** Ids b1, b2, … and a clock that moves one minute per call, from 2026-12-01 00:00 UTC. */
function makeDeps(): StoreDeps {
  let n = 0;
  let t = Date.UTC(2026, 11, 1);
  return {
    newId: () => `b${++n}`,
    clock: () => new Date((t += 60_000)),
  };
}

const ok = (r: BuildsResult): BuildsStore => {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code}: ${r.error.message}`);
  return r.store;
};

const [family, bare, promaster] = RECIPES;
/** The store as a load gives it back: samples gain the empty `swaps` and `done` that `sanitizeRecipe` fills in. */
const sanitized = (s: BuildsStore): BuildsStore => ({ ...s, builds: s.builds.map((b) => ({ ...b, recipe: sanitizeRecipe(b.recipe, family) })) });
const ids = (s: BuildsStore) => s.builds.map((b) => b.id);
const names = (s: BuildsStore) => s.builds.map((b) => b.recipe.name);

let deps: StoreDeps;
beforeEach(() => {
  deps = makeDeps();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

/** A store of three builds: family (b1), bare (b2), promaster (b3), newest first, promaster active. */
function three(): BuildsStore {
  let s = loadBuilds(fakeStorage(), family, deps);
  s = ok(addBuild(s, bare, { kind: 'sample', id: bare.id }, deps));
  s = ok(addBuild(s, promaster, { kind: 'sample', id: promaster.id }, deps));
  return s;
}

describe('migration from the old single build', () => {
  const mine: Recipe = {
    ...structuredClone(family),
    id: 'custom',
    name: 'Our van, take 2',
    values: { ...family.values, 'galley-build.length': 40, 'transit-148-hr.interiorHeight': 80.5 },
    swaps: { 'ply-1/2': 'ply-1/2-hd' },
    done: ['prep-clean', 'floor-foam'],
    contingency: 15,
  };

  it('turns the old key into one active build, named as it was, with nothing lost', () => {
    const storage = fakeStorage({ [RECIPE_KEY]: JSON.stringify(mine) });
    const s = loadBuilds(storage, family, deps);
    expect(s.builds).toHaveLength(1);
    expect(s.active).toBe(s.builds[0].id);
    expect(activeBuild(s).recipe).toEqual(mine);
    expect(activeBuild(s).recipe.name).toBe('Our van, take 2');
    expect(activeBuild(s).from).toBeUndefined();
  });

  it('writes nothing until saved, then keeps the old key as a mirror of the active build', () => {
    const storage = fakeStorage({ [RECIPE_KEY]: JSON.stringify(mine) });
    const s = loadBuilds(storage, family, deps);
    expect(storage.data[BUILDS_KEY]).toBeUndefined();
    expect(saveBuilds(storage, s)).toBe(true);
    expect(JSON.parse(storage.data[RECIPE_KEY])).toEqual(mine);
    // a second load reads the new key, the same build
    expect(loadBuilds(storage, family, makeDeps())).toEqual(s);
  });

  it('renames older van measurements the way the single-build loader did', () => {
    const old = { ...mine, values: { 'van.interiorHeight': 80.5 } };
    const s = loadBuilds(fakeStorage({ [RECIPE_KEY]: JSON.stringify(old) }), family, deps);
    expect(activeBuild(s).recipe.values).toEqual({ 'transit-148-hr.interiorHeight': 80.5 });
  });

  it('starts from the fallback sample when the old key is not JSON', () => {
    const s = loadBuilds(fakeStorage({ [RECIPE_KEY]: '{oops' }), family, deps);
    expect(activeBuild(s).recipe).toEqual(family);
    expect(activeBuild(s).from).toEqual({ kind: 'sample', id: family.id });
  });

  it('starts from the fallback sample on a first visit', () => {
    const s = loadBuilds(fakeStorage(), family, deps);
    expect(s).toEqual({
      v: 1,
      active: 'b1',
      builds: [{ id: 'b1', recipe: family, createdAt: '2026-12-01T00:01:00.000Z', updatedAt: '2026-12-01T00:01:00.000Z', from: { kind: 'sample', id: family.id } }],
    });
    // a copy, so editing the build never touches the sample
    expect(activeBuild(s).recipe).not.toBe(family);
  });

  it('starts from the fallback sample when storage is blocked', () => {
    const blocked = { getItem: () => { throw new Error('SecurityError'); } };
    expect(activeBuild(loadBuilds(blocked, family, deps)).recipe).toEqual(family);
  });
});

describe('save and load', () => {
  it('round-trips a store through storage', () => {
    let s = three();
    s = ok(updateBuild(s, 'b1', { ...family, name: 'Edited' }, deps));
    s = ok(setActive(s, 'b2'));
    const storage = fakeStorage();
    expect(saveBuilds(storage, s)).toBe(true);
    expect(loadBuilds(storage, family, makeDeps())).toEqual(sanitized(s));
    expect(JSON.parse(storage.data[RECIPE_KEY])).toEqual(bare);
  });

  it('returns false instead of throwing when setItem throws', () => {
    const full = {
      setItem: () => {
        throw new DOMException('quota', 'QuotaExceededError');
      },
    };
    expect(() => saveBuilds(full, three())).not.toThrow();
    expect(saveBuilds(full, three())).toBe(false);
  });

  it('returns false when only the mirror write fails', () => {
    const data: Record<string, string> = {};
    const storage = {
      setItem: (k: string, v: string) => {
        if (k === RECIPE_KEY) throw new Error('full');
        data[k] = v;
      },
    };
    expect(saveBuilds(storage, three())).toBe(false);
  });

  it('sanitizes each recipe on load', () => {
    const s = three();
    const raw = JSON.parse(JSON.stringify(s));
    raw.builds[1].recipe.contingency = -5;
    raw.builds[1].recipe.values.junk = { nested: true };
    raw.builds[1].recipe.name = '   ';
    const loaded = loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps);
    expect(loaded.builds[1].recipe).toEqual(sanitizeRecipe(raw.builds[1].recipe, family));
    expect(loaded.builds[1].recipe.contingency).toBe(12);
    expect(loaded.builds[1].recipe.name).toBe('My build');
    expect(loaded.builds[1].recipe.values).not.toHaveProperty('junk');
  });

  it('keeps a build\'s calendar through save and load', () => {
    const calendar = { start: '2027-01-02', hours: 7.5, onlineDays: 21, target: '2027-10-02', weekends: { '2027-01-09': 0, '2027-01-16': 4 } };
    const s = ok(updateBuild(three(), 'b1', { ...family, calendar }, deps));
    const storage = fakeStorage();
    expect(saveBuilds(storage, s)).toBe(true);
    const loaded = loadBuilds(storage, family, makeDeps());
    expect(loaded.builds.find((b) => b.id === 'b1')!.recipe.calendar).toEqual(calendar);
    expect(loaded.builds.find((b) => b.id === 'b2')!.recipe).not.toHaveProperty('calendar');
  });

  it('loads a stored build with a bad calendar with the bad fields gone', () => {
    const raw = JSON.parse(JSON.stringify(three()));
    raw.builds[1].recipe.calendar = { hours: 99, onlineDays: 21, weekends: { '2027-01-03': 8, '2027-01-09': 6 } };
    const loaded = loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps);
    expect(loaded.builds).toHaveLength(3);
    expect(loaded.builds[1].recipe.calendar).toEqual({ onlineDays: 21, weekends: { '2027-01-09': 6 } });
    raw.builds[1].recipe.calendar = { hours: 99 };
    const bare = loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps);
    expect(bare.builds[1].recipe).not.toHaveProperty('calendar');
  });

  it('loads the other builds when one entry is corrupt, and warns about it', () => {
    const s = three();
    const raw = JSON.parse(JSON.stringify(s));
    raw.builds.splice(1, 0, 'not a build', { id: 'b9', recipe: 'nope' }, { recipe: family }, { ...raw.builds[0] });
    const loaded = loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps);
    expect(ids(loaded)).toEqual(ids(s));
    expect(loaded).toEqual(sanitized(s));
    expect(console.warn).toHaveBeenCalledTimes(4);
  });

  it('repairs bad timestamps and sources instead of dropping the build', () => {
    const raw = JSON.parse(JSON.stringify(three()));
    raw.builds[0].createdAt = 'yesterday';
    raw.builds[0].updatedAt = 42;
    raw.builds[0].from = { kind: 'telepathy' };
    raw.builds[1].from = { kind: 'share', id: 'should-go' };
    const loaded = loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps);
    expect(loaded.builds).toHaveLength(3);
    expect(Number.isNaN(Date.parse(loaded.builds[0].createdAt))).toBe(false);
    expect(loaded.builds[0].updatedAt).toBe(loaded.builds[0].createdAt);
    expect(loaded.builds[0].from).toBeUndefined();
    expect(loaded.builds[1].from).toEqual({ kind: 'share' });
  });

  it('makes the newest build active when the saved active id is missing', () => {
    const raw = JSON.parse(JSON.stringify(three()));
    raw.active = 'gone';
    expect(loadBuilds(fakeStorage({ [BUILDS_KEY]: JSON.stringify(raw) }), family, deps).active).toBe(raw.builds[0].id);
  });

  it('falls back to the old key, then the first sample, when the store is broken', () => {
    const mine = { ...family, name: 'Rolled back' };
    for (const broken of ['{oops', '[]', '{"v":2,"active":"x","builds":[]}', '{"v":1,"active":"x","builds":[1,2]}']) {
      const withOld = loadBuilds(fakeStorage({ [BUILDS_KEY]: broken, [RECIPE_KEY]: JSON.stringify(mine) }), family, deps);
      expect(names(withOld)).toEqual(['Rolled back']);
      const alone = loadBuilds(fakeStorage({ [BUILDS_KEY]: broken }), promaster, deps);
      expect(names(alone)).toEqual([promaster.name]);
    }
  });
});

describe('add, update, remove and setActive', () => {
  it('add puts the new build first, makes it active and keeps the rest in order', () => {
    const s = three();
    expect(ids(s)).toEqual(['b3', 'b2', 'b1']);
    expect(s.active).toBe('b3');
    expect(s.builds[0].from).toEqual({ kind: 'sample', id: promaster.id });
    expect(s.builds[0].createdAt).toBe(s.builds[0].updatedAt);
  });

  it('add copies the recipe, so the sample it came from is never changed', () => {
    const s = ok(addBuild(loadBuilds(fakeStorage(), family, deps), bare, { kind: 'sample', id: bare.id }, deps));
    expect(s.builds[0].recipe).toEqual(bare);
    expect(s.builds[0].recipe).not.toBe(bare);
  });

  it('add keeps an id only for samples and gallery builds', () => {
    const s = ok(addBuild(three(), bare, { kind: 'share', id: 'x' }, deps));
    expect(s.builds[0].from).toEqual({ kind: 'share' });
  });

  it('add never reuses an id', () => {
    const s = three();
    let n = 0;
    const repeat: StoreDeps = { newId: () => (n++ < 2 ? 'b1' : 'fresh'), clock: deps.clock };
    expect(ok(addBuild(s, bare, undefined, repeat)).active).toBe('fresh');
  });

  it('update moves the build to the top, stamps it and keeps the active id', () => {
    const s = three();
    const before = s.builds.find((b) => b.id === 'b1')!;
    const u = ok(updateBuild(s, 'b1', { ...family, contingency: 20 }, deps));
    expect(ids(u)).toEqual(['b1', 'b3', 'b2']);
    expect(u.active).toBe('b3');
    expect(u.builds[0].recipe.contingency).toBe(20);
    expect(u.builds[0].createdAt).toBe(before.createdAt);
    expect(u.builds[0].updatedAt > before.updatedAt).toBe(true);
    // the store it was given is unchanged
    expect(ids(s)).toEqual(['b3', 'b2', 'b1']);
    expect(s.builds.find((b) => b.id === 'b1')!.recipe.contingency).toBe(12);
  });

  it('update of an unknown id is refused', () => {
    const r = updateBuild(three(), 'nope', family, deps);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('not-found');
  });

  it('remove of another build keeps the order and the active id', () => {
    const r = ok(removeBuild(three(), 'b2'));
    expect(ids(r)).toEqual(['b3', 'b1']);
    expect(r.active).toBe('b3');
  });

  it('removing the active build makes the newest remaining build active', () => {
    let s = ok(setActive(three(), 'b2'));
    s = ok(updateBuild(s, 'b1', family, deps)); // b1 is now the newest change
    expect(ids(s)).toEqual(['b1', 'b3', 'b2']);
    const r = ok(removeBuild(s, 'b2'));
    expect(r.active).toBe('b1');
    expect(ok(removeBuild(ok(setActive(s, 'b1')), 'b1')).active).toBe('b3');
  });

  it("the last build can't be removed", () => {
    const one = loadBuilds(fakeStorage(), family, deps);
    const r = removeBuild(one, one.active);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('last-build');
      expect(r.error.message).toBe("The last build can't be deleted.");
    }
    deps = makeDeps();
    const two = ok(removeBuild(three(), 'b1'));
    const last = ok(removeBuild(two, 'b2'));
    expect(ids(last)).toEqual(['b3']);
    expect(removeBuild(last, 'b3').ok).toBe(false);
  });

  it('setActive switches without reordering, and refuses an unknown id', () => {
    const s = three();
    const a = ok(setActive(s, 'b1'));
    expect(a.active).toBe('b1');
    expect(a.builds).toBe(s.builds);
    const r = setActive(s, 'nope');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('not-found');
  });
});

describe('finishes', () => {
  it('survive saveBuilds and loadBuilds, and the store stays v1', () => {
    const finishes = { walls: 'paint/sage', exterior: 'factory/YZ' };
    const storage = fakeStorage();
    const s = ok(addBuild(loadBuilds(storage, family, deps), { ...bare, finishes }, { kind: 'new' }, deps));
    expect(saveBuilds(storage, s)).toBe(true);
    const back = loadBuilds(storage, family, makeDeps());
    expect(back.v).toBe(1);
    expect(back.builds.find((b) => b.recipe.finishes)?.recipe.finishes).toEqual(finishes);
  });
});

describe('limits', () => {
  it(`refuses the ${MAX_BUILDS + 1}st build with "Delete a build first"`, () => {
    let s = loadBuilds(fakeStorage(), family, deps);
    for (let i = 1; i < MAX_BUILDS; i++) s = ok(addBuild(s, { ...bare, name: `Build ${i}` }, { kind: 'new' }, deps));
    expect(s.builds).toHaveLength(MAX_BUILDS);
    const r = addBuild(s, bare, { kind: 'new' }, deps);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('too-many');
      expect(r.error.message).toMatch(/^Delete a build first/);
    }
    // deleting one makes room again
    expect(addBuild(ok(removeBuild(s, 'b1')), bare, { kind: 'new' }, deps).ok).toBe(true);
  });

  const huge = (): Recipe => ({ ...family, blurb: 'x'.repeat(MAX_BUILD_BYTES) });

  it('refuses a recipe over 64 KB when it is added', () => {
    const r = addBuild(three(), huge(), { kind: 'file' }, deps);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('too-big');
      if (r.error.code === 'too-big') expect(r.error.bytes).toBeGreaterThan(MAX_BUILD_BYTES);
      expect(r.error.message).toMatch(/at most 64 KB/);
    }
  });

  it('refuses an update that makes a build over 64 KB, and keeps the old one', () => {
    const s = three();
    const r = updateBuild(s, 'b1', huge(), deps);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('too-big');
  });

  it('counts bytes, not characters', () => {
    // 3 bytes each in UTF-8: well under 64 K characters, over 64 KB
    const r = addBuild(three(), { ...family, blurb: '€'.repeat(30_000) }, undefined, deps);
    expect(r.ok).toBe(false);
  });
});
