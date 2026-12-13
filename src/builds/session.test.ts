import { describe, expect, it } from 'vitest';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { vanById } from '../vans';
import {
  TAB_ACTIVE_KEY, addCompared, addCopy, addGallery, addNew, addSample, addShared, editActive, isBuildsChange, isFirstVisit, readTabActive, removeForUndo, restoreRemoved,
  saveUnlessIntro, withTabActive, writeTabActive,
} from './session';
import { BUILDS_KEY, MAX_BUILDS, RECIPE_KEY, activeBuild, addBuild, loadBuilds, type BuildsStore, type StoreDeps } from './store';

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

/** Ids b1, b2, … and a clock that moves one minute per call. */
function makeDeps(): StoreDeps {
  let n = 0;
  let t = Date.UTC(2026, 11, 1);
  return { newId: () => `b${++n}`, clock: () => new Date((t += 60_000)) };
}

const [first, second, third] = RECIPES;
const ok = (r: ReturnType<typeof addBuild>): BuildsStore => {
  if (!r.ok) throw new Error(r.error.message);
  return r.store;
};

describe('first visit', () => {
  it('is a first visit only with nothing saved under either key and no hash', () => {
    expect(isFirstVisit('', fakeStorage())).toBe(true);
    expect(isFirstVisit('', fakeStorage({ [RECIPE_KEY]: '{}' }))).toBe(false);
    expect(isFirstVisit('', fakeStorage({ [BUILDS_KEY]: '{}' }))).toBe(false);
    expect(isFirstVisit('#build', fakeStorage())).toBe(false);
    expect(isFirstVisit('#share/eyJ2IjoxfQ', fakeStorage())).toBe(false);
  });

  it('is not a first visit when storage is blocked, so the intro does not show on every load', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(isFirstVisit('', blocked)).toBe(false);
  });

  it('the intro saves nothing, so a reload is still a first visit', () => {
    const storage = fakeStorage();
    const deps = makeDeps();
    const store = loadBuilds(storage, first, deps);
    expect(saveUnlessIntro(storage, store, true)).toBe('skipped');
    expect(storage.data).toEqual({});
    expect(isFirstVisit('', storage)).toBe(true);
    // once the visitor picks a van, continues or edits, the build is saved and the next load is a return visit
    expect(saveUnlessIntro(storage, store, false)).toBe('saved');
    expect(isFirstVisit('', storage)).toBe(false);
  });

  it('says when storage is full instead of throwing', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(saveUnlessIntro(full, loadBuilds(fakeStorage(), first, makeDeps()), false)).toBe('failed');
  });
});

describe('a returning visitor with one old build', () => {
  it('opens the same build, named as it was, and edits it in place', () => {
    const mine: Recipe = { ...structuredClone(first), name: 'Our van' };
    const storage = fakeStorage({ [RECIPE_KEY]: JSON.stringify(mine) });
    const deps = makeDeps();
    const store = loadBuilds(storage, first, deps);
    expect(store.builds).toHaveLength(1);
    expect(activeBuild(store).recipe.name).toBe('Our van');

    const edited = ok(editActive(store, { ...activeBuild(store).recipe, contingency: 20 }, deps));
    expect(edited.builds).toHaveLength(1);
    expect(edited.active).toBe(store.active);
    expect(activeBuild(edited).recipe.contingency).toBe(20);
    saveUnlessIntro(storage, edited, false);
    // the old key keeps the active build, so rolling back still finds it
    expect(JSON.parse(storage.data[RECIPE_KEY]).contingency).toBe(20);
    expect(activeBuild(loadBuilds(storage, first, deps)).recipe.contingency).toBe(20);
  });
});

describe('picking a sample', () => {
  it('adds a build and switches to it; another sample adds a second', () => {
    const deps = makeDeps();
    const mine: Recipe = { ...structuredClone(first), name: 'Our van', done: ['strip'] };
    const store = loadBuilds(fakeStorage({ [RECIPE_KEY]: JSON.stringify(mine) }), first, deps);
    const own = store.active;

    const one = ok(addSample(store, second, deps));
    expect(one.builds).toHaveLength(2);
    expect(activeBuild(one).recipe.name).toBe(second.name);
    expect(activeBuild(one).from).toEqual({ kind: 'sample', id: second.id });

    const two = ok(addSample(one, third, deps));
    expect(two.builds).toHaveLength(3);
    expect(activeBuild(two).from).toEqual({ kind: 'sample', id: (third).id });
    // your own build is still there, unchanged
    const kept = two.builds.find((b) => b.id === own)!;
    expect(kept.recipe.name).toBe('Our van');
    expect(kept.recipe.done).toEqual(['strip']);
  });

  it('copies the sample, so editing the new build leaves the sample alone', () => {
    const deps = makeDeps();
    const store = ok(addSample(loadBuilds(fakeStorage(), first, deps), second, deps));
    const edited = ok(editActive(store, { ...activeBuild(store).recipe, name: 'Changed' }, deps));
    expect(activeBuild(edited).recipe.name).toBe('Changed');
    expect(second.name).not.toBe('Changed');
    expect(activeBuild(store).recipe).not.toBe(second);
  });

  it('refuses the build past the limit, and the store stays as it was', () => {
    const deps = makeDeps();
    let store = loadBuilds(fakeStorage(), first, deps);
    while (store.builds.length < MAX_BUILDS) store = ok(addSample(store, second, deps));
    const r = addSample(store, third, deps);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/Delete a build first/);
    expect(store.builds).toHaveLength(MAX_BUILDS);
  });
});

describe('"Use this build" on a shared build', () => {
  it('adds it and switches to it, and keeps yours', () => {
    const deps = makeDeps();
    const storage = fakeStorage({ [RECIPE_KEY]: JSON.stringify({ ...first, name: 'Our van' }) });
    const store = loadBuilds(storage, first, deps);
    const shared: Recipe = { ...structuredClone(second), name: 'A friend’s van' };

    const next = ok(addShared(store, shared, deps));
    expect(next.builds).toHaveLength(2);
    expect(activeBuild(next).recipe.name).toBe('A friend’s van');
    expect(activeBuild(next).from).toEqual({ kind: 'share' });
    expect(next.builds.some((b) => b.recipe.name === 'Our van')).toBe(true);

    saveUnlessIntro(storage, next, false);
    const reloaded = loadBuilds(storage, first, deps);
    expect(reloaded.builds.map((b) => b.recipe.name)).toEqual(['A friend’s van', 'Our van']);
    expect(activeBuild(reloaded).recipe.name).toBe('A friend’s van');
  });
});

describe('"Start from this build" on a gallery build', () => {
  it('adds a copy, made active, marked as from the gallery with its id; yours stays', () => {
    const deps = makeDeps();
    const store = loadBuilds(fakeStorage({ [RECIPE_KEY]: JSON.stringify({ ...first, name: 'Our van' }) }), first, deps);
    const picked: Recipe = { ...structuredClone(second), name: 'From the gallery' };

    const next = ok(addGallery(store, picked, 'a-gallery-build', deps));
    expect(next.builds).toHaveLength(2);
    expect(activeBuild(next).recipe.name).toBe('From the gallery');
    expect(activeBuild(next).recipe).not.toBe(picked);
    expect(activeBuild(next).from).toEqual({ kind: 'gallery', id: 'a-gallery-build' });
    expect(next.builds.some((b) => b.recipe.name === 'Our van')).toBe(true);
  });
});

describe('"Save as a new build" in Compare', () => {
  it('adds one build named "<name> on <van>", from a copy, and keeps the open build open', () => {
    const deps = makeDeps();
    const store = loadBuilds(fakeStorage({ [RECIPE_KEY]: JSON.stringify({ ...first, name: 'Our van' }) }), first, deps);
    const onOther: Recipe = { ...structuredClone(second), name: 'Our van', van: 'sprinter-144-hr' };

    const r = addCompared(store, onOther, deps);
    if (!r.ok) throw new Error(r.error.message);
    expect(r.store.builds).toHaveLength(2);
    expect(r.store.active).toBe(store.active);
    expect(r.store.builds[0].id).toBe(r.id);
    expect(r.store.builds[0].from).toEqual({ kind: 'copy' });
    expect(r.store.builds[0].recipe.van).toBe('sprinter-144-hr');
    expect(r.store.builds[0].recipe.name).toBe(`Our van on ${vanById('sprinter-144-hr').name}`);
    expect(r.store.builds[0].recipe).not.toBe(onOther);
  });
});

describe('another tab', () => {
  it('reloads only for the builds key in the same storage', () => {
    const local = {} as Storage;
    expect(isBuildsChange({ key: BUILDS_KEY, storageArea: local }, local)).toBe(true);
    expect(isBuildsChange({ key: RECIPE_KEY, storageArea: local }, local)).toBe(false);
    expect(isBuildsChange({ key: 'camper-workbench.setup.open', storageArea: local }, local)).toBe(false);
    expect(isBuildsChange({ key: BUILDS_KEY, storageArea: {} as Storage }, local)).toBe(false);
  });
});

describe('while nothing is the visitor’s yet (#110)', () => {
  it('a sample picked replaces the untouched first build instead of adding next to it', () => {
    const deps = makeDeps();
    const intro = loadBuilds(fakeStorage(), first, deps);
    const next = ok(addSample(intro, second, deps, true));
    expect(next.builds).toHaveLength(1);
    expect(activeBuild(next).recipe.name).toBe(second.name);
    expect(activeBuild(next).from).toEqual({ kind: 'sample', id: second.id });
  });

  it('a shared build used replaces it too', () => {
    const deps = makeDeps();
    const intro = loadBuilds(fakeStorage(), first, deps);
    const shared: Recipe = { ...structuredClone(second), name: 'A friend’s van' };
    const next = ok(addShared(intro, shared, deps, true));
    expect(next.builds.map((b) => b.recipe.name)).toEqual(['A friend’s van']);
    expect(activeBuild(next).from).toEqual({ kind: 'share' });
  });

  it('and so does a gallery build started from Explore', () => {
    const deps = makeDeps();
    const intro = loadBuilds(fakeStorage(), first, deps);
    const next = ok(addGallery(intro, second, 'a-gallery-build', deps, true));
    expect(next.builds).toHaveLength(1);
    expect(activeBuild(next).from).toEqual({ kind: 'gallery', id: 'a-gallery-build' });
  });

  it('once the visitor has acted, it adds as before', () => {
    const deps = makeDeps();
    const intro = loadBuilds(fakeStorage(), first, deps);
    expect(ok(addSample(intro, second, deps)).builds).toHaveLength(2);
    expect(ok(addShared(intro, second, deps)).builds).toHaveLength(2);
    expect(ok(addGallery(intro, second, 'g', deps)).builds).toHaveLength(2);
  });
});

describe('My builds', () => {
  const three = (deps: StoreDeps) => ok(addSample(ok(addSample(loadBuilds(fakeStorage(), first, deps), second, deps)), third, deps));

  it('"New build" starts from the first sample for the van and keeps the others', () => {
    const deps = makeDeps();
    const store = loadBuilds(fakeStorage(), first, deps);
    const van = RECIPES.find((r) => r.van !== first.van)!;
    const next = ok(addNew(store, van.van, RECIPES, deps));
    expect(next.builds).toHaveLength(2);
    expect(activeBuild(next).recipe.van).toBe(van.van);
    expect(activeBuild(next).recipe.name).toBe(van.name);
    expect(activeBuild(next).from).toEqual({ kind: 'new' });
  });

  it('"New build" on a van with no sample moves the first sample onto it and says so in the name', () => {
    const deps = makeDeps();
    const next = ok(addNew(loadBuilds(fakeStorage(), first, deps), 'transit-130-lr', RECIPES, deps));
    expect(activeBuild(next).recipe.van).toBe('transit-130-lr');
    expect(activeBuild(next).recipe.modules).toEqual(first.modules);
    expect(activeBuild(next).recipe.name).toBe('My Ford Transit 130 low roof build');
  });

  it('Duplicate adds "Copy of …" with everything the build has, and opens it', () => {
    const deps = makeDeps();
    const mine: Recipe = { ...structuredClone(first), name: 'Our van', done: ['strip'], swaps: { a: 'b' } };
    const store = loadBuilds(fakeStorage({ [RECIPE_KEY]: JSON.stringify(mine) }), first, deps);
    const next = ok(addCopy(store, store.active, deps));
    expect(next.builds).toHaveLength(2);
    const copy = activeBuild(next);
    expect(copy.recipe.name).toBe('Copy of Our van');
    expect(copy.recipe.done).toEqual(['strip']);
    expect(copy.recipe.swaps).toEqual({ a: 'b' });
    expect(copy.from).toEqual({ kind: 'copy' });
    expect(copy.recipe).not.toBe(store.builds[0].recipe);
    expect(addCopy(store, 'nope', deps).ok).toBe(false);
  });

  it('Undo puts a deleted build back in the same place, active again if it was', () => {
    const deps = makeDeps();
    const store = three(deps);
    const order = store.builds.map((b) => b.id);
    const gone = removeForUndo(store, order[1]);
    if (!gone.ok) throw new Error(gone.error.message);
    expect(gone.store.builds.map((b) => b.id)).toEqual([order[0], order[2]]);
    expect(restoreRemoved(gone.store, gone.removed)).toEqual(store);

    // the active one: deleting opens the newest left; Undo opens it again
    const active = removeForUndo(store, store.active);
    if (!active.ok) throw new Error(active.error.message);
    expect(active.store.active).not.toBe(store.active);
    expect(restoreRemoved(active.store, active.removed)).toEqual(store);
  });

  it('Undo after another change keeps that change and still restores the build', () => {
    const deps = makeDeps();
    const store = three(deps);
    const last = store.builds[2].id;
    const gone = removeForUndo(store, last);
    if (!gone.ok) throw new Error(gone.error.message);
    const added = ok(addSample(gone.store, first, deps));
    const back = restoreRemoved(added, gone.removed);
    expect(back.builds).toHaveLength(4);
    expect(back.builds[2].id).toBe(last);
    expect(back.active).toBe(added.active);
    // a second Undo of the same build changes nothing
    expect(restoreRemoved(back, gone.removed)).toBe(back);
  });

  it('the last build can’t be deleted', () => {
    const store = loadBuilds(fakeStorage(), first, makeDeps());
    const r = removeForUndo(store, store.active);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('last-build');
  });
});

describe('the build each tab shows (#111)', () => {
  it('a tab keeps its own build when the store’s active one is another', () => {
    const deps = makeDeps();
    const store = ok(addSample(loadBuilds(fakeStorage(), first, deps), second, deps));
    const mine = store.builds[1].id;
    expect(store.active).not.toBe(mine);
    expect(withTabActive(store, mine).active).toBe(mine);
    // a new tab, or a build that no longer exists, follows the store
    expect(withTabActive(store, null)).toBe(store);
    expect(withTabActive(store, 'deleted')).toBe(store);
  });

  it('keeps the id in sessionStorage, and survives it being blocked', () => {
    const tab = fakeStorage();
    expect(readTabActive(tab)).toBeNull();
    writeTabActive(tab, 'b2');
    expect(readTabActive(tab)).toBe('b2');
    expect(tab.data[TAB_ACTIVE_KEY]).toBe('b2');
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readTabActive(blocked)).toBeNull();
    expect(() => writeTabActive(blocked, 'b2')).not.toThrow();
    expect(readTabActive(null)).toBeNull();
  });

  it('another tab’s switch reloads the list but not this tab’s build; its delete does', () => {
    const deps = makeDeps();
    const storage = fakeStorage();
    const store = ok(addSample(loadBuilds(storage, first, deps), second, deps));
    const here = store.builds[1].id;
    // the other tab adds a third build, which becomes the store's active one
    const there = ok(addSample(store, third, deps));
    saveUnlessIntro(storage, there, false);
    const reloaded = withTabActive(loadBuilds(storage, first, deps), here);
    expect(reloaded.builds).toHaveLength(3);
    expect(reloaded.active).toBe(here);
    // the other tab deletes this tab's build: this tab follows the store
    const gone = removeForUndo(there, here);
    if (!gone.ok) throw new Error(gone.error.message);
    saveUnlessIntro(storage, gone.store, false);
    expect(withTabActive(loadBuilds(storage, first, deps), here).active).toBe(gone.store.active);
  });
});
