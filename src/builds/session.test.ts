import { describe, expect, it } from 'vitest';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { addGallery, addSample, addShared, editActive, isBuildsChange, isFirstVisit, saveUnlessIntro } from './session';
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

describe('another tab', () => {
  it('reloads only for the builds key in the same storage', () => {
    const local = {} as Storage;
    expect(isBuildsChange({ key: BUILDS_KEY, storageArea: local }, local)).toBe(true);
    expect(isBuildsChange({ key: RECIPE_KEY, storageArea: local }, local)).toBe(false);
    expect(isBuildsChange({ key: 'camper-workbench.setup.open', storageArea: local }, local)).toBe(false);
    expect(isBuildsChange({ key: BUILDS_KEY, storageArea: {} as Storage }, local)).toBe(false);
  });
});
