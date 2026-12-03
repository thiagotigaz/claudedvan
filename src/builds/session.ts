/**
 * What `App.tsx` does with the saved builds, without React, so it can be tested: the first-visit
 * check, saving (never during the first-visit intro), and the actions that add or change a build.
 * The store logic itself is in `./store`.
 */
import { hasSavedBuild } from '../engine/saved';
import type { Recipe } from '../engine/types';
import { BUILDS_KEY, RECIPE_KEY, addBuild, saveBuilds, updateBuild, type BuildsResult, type BuildsStore, type StoreDeps } from './store';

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

/** A sample picked on Setup: a new build from it, made active. The current build stays in the list (story B3). */
export const addSample = (store: BuildsStore, sample: Recipe, deps?: StoreDeps): BuildsResult =>
  addBuild(store, structuredClone(sample), { kind: 'sample', id: sample.id }, deps);

/** "Use this build" on the shared-build banner: a new build, made active. Yours stays in the list (story B8). */
export const addShared = (store: BuildsStore, shared: Recipe, deps?: StoreDeps): BuildsResult => addBuild(store, shared, { kind: 'share' }, deps);

/** "Start from this build" on a gallery build opened from Explore: a new build, made active (story B10). */
export const addGallery = (store: BuildsStore, recipe: Recipe, id: string, deps?: StoreDeps): BuildsResult =>
  addBuild(store, structuredClone(recipe), { kind: 'gallery', id }, deps);

/** A `storage` event from another tab that changed the saved builds. */
export const isBuildsChange = (e: Pick<StorageEvent, 'key' | 'storageArea'>, storage: unknown): boolean => e.key === BUILDS_KEY && e.storageArea === storage;
