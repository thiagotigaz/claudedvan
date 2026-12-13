/**
 * What `App.tsx` does with the saved builds, without React, so it can be tested: the first-visit
 * check, saving (never during the first-visit intro), and the actions that add or change a build.
 * The store logic itself is in `./store`.
 */
import { hasSavedBuild } from '../engine/saved';
import type { Recipe } from '../engine/types';
import { vanById } from '../vans';
import { BUILDS_KEY, RECIPE_KEY, addBuild, removeBuild, saveBuilds, updateBuild, type BuildSource, type BuildsError, type BuildsResult, type BuildsStore, type SavedBuild, type StoreDeps } from './store';

/**
 * A first visit: no saved builds under either key, no share link and no page asked for. Read once,
 * before anything is saved. Storage that throws is not a first visit, or the intro would show on
 * every load.
 */
export function isFirstVisit(hash: string, storage: Pick<Storage, 'getItem'>): boolean {
  // a share link (`#share/…`) or any page in the hash is not a first visit
  if (hash !== '') return false;
  return hasSavedBuild(storage, BUILDS_KEY) === false && hasSavedBuild(storage, RECIPE_KEY) === false;
}

/**
 * Save the store, except during the first-visit intro: the sample shown there is not the visitor's
 * build yet, and saving it would make a reload look like a return visit.
 */
export function saveUnlessIntro(storage: Pick<Storage, 'setItem'>, store: BuildsStore, intro: boolean): 'skipped' | 'saved' | 'failed' {
  if (intro) return 'skipped';
  return saveBuilds(storage, store) ? 'saved' : 'failed';
}

/** An edit on the page: it changes the active build. */
export const editActive = (store: BuildsStore, recipe: Recipe, deps?: StoreDeps): BuildsResult => updateBuild(store, store.active, recipe, deps);

/**
 * Add a build and make it active; with `replace`, it takes the place of every build instead. The
 * app replaces while the visitor has nothing of their own yet (#110): on a first visit, until they
 * edit, continue past the intro or pick a van, the one build is the untouched first sample.
 */
function addOrReplace(store: BuildsStore, recipe: Recipe, from: BuildSource, replace: boolean, deps?: StoreDeps): BuildsResult {
  return addBuild(replace ? { v: 1, active: '', builds: [] } : store, recipe, from, deps);
}

/** A sample picked on Setup: a new build from it, made active. The current build stays in the list (story B3). */
export const addSample = (store: BuildsStore, sample: Recipe, deps?: StoreDeps, replace = false): BuildsResult =>
  addOrReplace(store, structuredClone(sample), { kind: 'sample', id: sample.id }, replace, deps);

/** "Use this build" on the shared-build banner: a new build, made active. Yours stays in the list (story B8). */
export const addShared = (store: BuildsStore, shared: Recipe, deps?: StoreDeps, replace = false): BuildsResult =>
  addOrReplace(store, shared, { kind: 'share' }, replace, deps);

/** "New build" in My builds: the first sample for the van, or the first sample moved onto it, made active (story B2). */
export function addNew(store: BuildsStore, vanId: string, samples: Recipe[], deps?: StoreDeps): BuildsResult {
  const own = samples.find((r) => r.van === vanId);
  const recipe = own ? structuredClone(own) : { ...structuredClone(samples[0]), van: vanId, name: `My ${vanById(vanId).name} build` };
  return addBuild(store, recipe, { kind: 'new' }, deps);
}

/** Duplicate in My builds: "Copy of …", with everything the build has, made active (story B5). */
export function addCopy(store: BuildsStore, id: string, deps?: StoreDeps): BuildsResult {
  const b = store.builds.find((x) => x.id === id);
  if (!b) return { ok: false, error: { code: 'not-found', message: `No saved build has the id ${id}.` } };
  return addBuild(store, { ...structuredClone(b.recipe), name: `Copy of ${b.recipe.name}` }, { kind: 'copy' }, deps);
}

/**
 * "Save as a new build" under a Compare column on another van: the column's recipe (already on its
 * van) as a new build named "<name> on <van>". The open build stays open: `active` is put back.
 * `id` is the new build's id (it is at the top of the list).
 */
export function addCompared(store: BuildsStore, recipe: Recipe, deps?: StoreDeps): { ok: true; store: BuildsStore; id: string } | { ok: false; error: BuildsError } {
  const r = addBuild(store, { ...structuredClone(recipe), name: `${recipe.name} on ${vanById(recipe.van).name}` }, { kind: 'copy' }, deps);
  if (!r.ok) return r;
  return { ok: true, store: { ...r.store, active: store.active }, id: r.store.builds[0].id };
}

/** A build just deleted, kept so Undo can put it back where it was. */
export interface Removed {
  build: SavedBuild;
  /** its place in the list */
  index: number;
  wasActive: boolean;
}

/** Delete a build, keeping what Undo needs. The last build can't be deleted. */
export function removeForUndo(store: BuildsStore, id: string): { ok: true; store: BuildsStore; removed: Removed } | { ok: false; error: BuildsError } {
  const r = removeBuild(store, id);
  if (!r.ok) return r;
  const index = store.builds.findIndex((b) => b.id === id);
  return { ok: true, store: r.store, removed: { build: store.builds[index], index, wasActive: store.active === id } };
}

/** Undo: the build back in the same place, and active again if it was. Builds added since stay. */
export function restoreRemoved(store: BuildsStore, removed: Removed): BuildsStore {
  if (store.builds.some((b) => b.id === removed.build.id)) return store;
  const builds = [...store.builds];
  builds.splice(Math.min(removed.index, builds.length), 0, removed.build);
  return { v: 1, active: removed.wasActive ? removed.build.id : store.active, builds };
}

/**
 * Which build this tab shows, kept per tab (#111) under this key in `sessionStorage`. The store's
 * own `active` is still written on every change, so a new tab opens the build used last.
 */
export const TAB_ACTIVE_KEY = 'camper-workbench.tab-active';

/** This tab's build id, or null for a new tab (or when sessionStorage is blocked). */
export function readTabActive(storage: Pick<Storage, 'getItem'> | null): string | null {
  try {
    return storage?.getItem(TAB_ACTIVE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function writeTabActive(storage: Pick<Storage, 'setItem'> | null, id: string) {
  try {
    storage?.setItem(TAB_ACTIVE_KEY, id);
  } catch {
    // blocked: this tab follows the store's active build
  }
}

/**
 * The store showing this tab's build, if it still exists; otherwise the store's own active build.
 * Used on load and when another tab changes the list, so that tab's switch doesn't move this one,
 * unless it deleted the build this tab shows.
 */
export function withTabActive(store: BuildsStore, id: string | null): BuildsStore {
  return id && id !== store.active && store.builds.some((b) => b.id === id) ? { ...store, active: id } : store;
}

/** "Start from this build" on a gallery build opened from Explore: a new build, made active (story B10). */
export const addGallery = (store: BuildsStore, recipe: Recipe, id: string, deps?: StoreDeps, replace = false): BuildsResult =>
  addOrReplace(store, structuredClone(recipe), { kind: 'gallery', id }, replace, deps);

/** A `storage` event from another tab that changed the saved builds. */
export const isBuildsChange = (e: Pick<StorageEvent, 'key' | 'storageArea'>, storage: unknown): boolean => e.key === BUILDS_KEY && e.storageArea === storage;
