/**
 * Saved builds: every build this browser keeps, in one localStorage key (spec §4,
 * docs/specs/saved-builds-and-explore.md).
 *
 * Pure functions over a `Storage`-like object: no React, no DOM. `App.tsx` calls them.
 * The edit functions never change the store they are given; they return a new one, with the
 * builds ordered newest change first.
 *
 * Two tabs: the app reloads the store on a `storage` event from another tab. If both tabs edit
 * the same build, the last write wins. That is acceptable for stage 1.
 */
import { sanitizeRecipe } from '../engine/compose';
import type { Recipe } from '../engine/types';

/** Every saved build. */
export const BUILDS_KEY = 'camper-workbench.builds';
/**
 * The single build saved before there was a list. Read once to migrate; until task SB-07 the
 * active build is also written here, so rolling back to the previous release still finds it.
 */
export const RECIPE_KEY = 'camper-workbench.recipe';
/** Builds one browser keeps. The owner can change this. */
export const MAX_BUILDS = 50;
/** The largest single build, as UTF-8 JSON. Builds are about 1 to 3 KB today. */
export const MAX_BUILD_BYTES = 64 * 1024;

export const SOURCE_KINDS = ['sample', 'gallery', 'share', 'file', 'new', 'copy'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];
/** Where a build came from. `id` only for samples and gallery builds. */
export interface BuildSource {
  kind: SourceKind;
  id?: string;
}

export interface SavedBuild {
  /** crypto.randomUUID() */
  id: string;
  recipe: Recipe;
  /** ISO 8601 */
  createdAt: string;
  updatedAt: string;
  from?: BuildSource;
}

export interface BuildsStore {
  v: 1;
  /** id of the build every page shows */
  active: string;
  /** newest change first */
  builds: SavedBuild[];
}

export type BuildsError =
  | { code: 'too-many'; message: string }
  | { code: 'too-big'; message: string; bytes: number }
  | { code: 'last-build'; message: string }
  | { code: 'not-found'; message: string };

export type BuildsResult = { ok: true; store: BuildsStore } | { ok: false; error: BuildsError };

/** Injectable for tests. */
export interface StoreDeps {
  /** a new build id; defaults to `crypto.randomUUID()` */
  newId?: () => string;
  /** the time now; defaults to `new Date()` */
  clock?: () => Date;
}

const uuid = (deps: StoreDeps) => (deps.newId ?? (() => crypto.randomUUID()))();
const nowIso = (deps: StoreDeps) => (deps.clock ?? (() => new Date()))().toISOString();

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** The build every page shows. A store always has at least one build. */
export function activeBuild(store: BuildsStore): SavedBuild {
  return store.builds.find((b) => b.id === store.active) ?? store.builds[0];
}

/** Size of a recipe as UTF-8 JSON, in bytes. */
export const recipeBytes = (recipe: Recipe) => new TextEncoder().encode(JSON.stringify(recipe)).length;

function tooBig(recipe: Recipe): BuildsError | null {
  const bytes = recipeBytes(recipe);
  if (bytes <= MAX_BUILD_BYTES) return null;
  return {
    code: 'too-big',
    bytes,
    message: `This build is ${Math.ceil(bytes / 1024)} KB. A build can be at most ${MAX_BUILD_BYTES / 1024} KB.`,
  };
}

const notFound = (id: string): BuildsError => ({ code: 'not-found', message: `No saved build has the id ${id}.` });

/** A source as the spec allows it: a known kind, and an id only for samples and gallery builds. */
function cleanSource(raw: unknown): BuildSource | undefined {
  if (!isObject(raw) || !SOURCE_KINDS.includes(raw.kind as SourceKind)) return undefined;
  const kind = raw.kind as SourceKind;
  return (kind === 'sample' || kind === 'gallery') && typeof raw.id === 'string' ? { kind, id: raw.id } : { kind };
}

/** A fresh id that no build in `builds` already has. */
function freshId(builds: SavedBuild[], deps: StoreDeps): string {
  let id = uuid(deps);
  while (builds.some((b) => b.id === id)) id = uuid(deps);
  return id;
}

function oneBuild(recipe: Recipe, from: BuildSource | undefined, deps: StoreDeps): BuildsStore {
  const at = nowIso(deps);
  const build: SavedBuild = { id: uuid(deps), recipe, createdAt: at, updatedAt: at };
  if (from) build.from = from;
  return { v: 1, active: build.id, builds: [build] };
}

const isIsoDate = (x: unknown): x is string => typeof x === 'string' && !Number.isNaN(Date.parse(x));

/** The saved store, with each recipe sanitized and each broken entry dropped. Null when the store itself is broken or empty. */
function parseStore(json: string, fallback: Recipe, deps: StoreDeps): BuildsStore | null {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    console.warn(`${BUILDS_KEY} is not JSON; falling back to ${RECIPE_KEY}`);
    return null;
  }
  if (!isObject(raw) || raw.v !== 1 || !Array.isArray(raw.builds)) {
    console.warn(`${BUILDS_KEY} is not a version 1 store; falling back to ${RECIPE_KEY}`);
    return null;
  }
  const builds: SavedBuild[] = [];
  raw.builds.forEach((entry: unknown, i: number) => {
    if (!isObject(entry) || typeof entry.id !== 'string' || entry.id === '' || !isObject(entry.recipe)) {
      console.warn(`Dropped saved build ${i}: it is not a build`, entry);
      return;
    }
    if (builds.some((b) => b.id === entry.id)) {
      console.warn(`Dropped saved build ${i}: its id ${entry.id} is used twice`);
      return;
    }
    const recipe = sanitizeRecipe(entry.recipe, fallback);
    const createdAt = isIsoDate(entry.createdAt) ? entry.createdAt : nowIso(deps);
    const build: SavedBuild = {
      id: entry.id,
      recipe,
      createdAt,
      updatedAt: isIsoDate(entry.updatedAt) ? entry.updatedAt : createdAt,
    };
    const from = cleanSource(entry.from);
    if (from) build.from = from;
    builds.push(build);
  });
  if (builds.length === 0) {
    console.warn(`${BUILDS_KEY} holds no readable build; falling back to ${RECIPE_KEY}`);
    return null;
  }
  const active = typeof raw.active === 'string' && builds.some((b) => b.id === raw.active) ? raw.active : builds[0].id;
  return { v: 1, active, builds };
}

/**
 * Every saved build, never failing:
 * 1. `camper-workbench.builds`, each recipe sanitized; a broken entry is dropped and the rest load;
 * 2. if that is missing or broken, the single build under `camper-workbench.recipe` (the migration),
 *    one build, active, named as it was;
 * 3. if that is missing too, or storage is blocked, one build from `fallback` (the first sample).
 *
 * Reading writes nothing: the caller saves when the visitor acts, as the first-visit intro needs.
 */
export function loadBuilds(storage: Pick<Storage, 'getItem'>, fallback: Recipe, deps: StoreDeps = {}): BuildsStore {
  const sample = () => oneBuild(structuredClone(fallback), { kind: 'sample', id: fallback.id }, deps);
  const read = (key: string): string | null | undefined => {
    try {
      return storage.getItem(key);
    } catch {
      return undefined; // storage itself is blocked
    }
  };
  const saved = read(BUILDS_KEY);
  if (saved === undefined) return sample();
  if (saved !== null) {
    const store = parseStore(saved, fallback, deps);
    if (store) return store;
  }
  const old = read(RECIPE_KEY);
  if (old === undefined) return sample();
  if (old !== null) {
    try {
      return oneBuild(sanitizeRecipe(JSON.parse(old), fallback), undefined, deps);
    } catch {
      console.warn(`${RECIPE_KEY} is not JSON; starting from the first sample`);
    }
  }
  return sample();
}

/**
 * Write the store, and the active recipe to the old key as a rollback mirror (until SB-07).
 * Returns false instead of throwing when storage is full or blocked: the app keeps working for
 * the session and My builds says it isn't saving.
 */
export function saveBuilds(storage: Pick<Storage, 'setItem'>, store: BuildsStore): boolean {
  try {
    storage.setItem(BUILDS_KEY, JSON.stringify(store));
    storage.setItem(RECIPE_KEY, JSON.stringify(activeBuild(store).recipe));
    return true;
  } catch {
    return false;
  }
}

/**
 * A new build at the top of the list, made active. Refused when the store already holds
 * `MAX_BUILDS` builds, or the recipe is over `MAX_BUILD_BYTES`.
 */
export function addBuild(store: BuildsStore, recipe: Recipe, from?: BuildSource, deps: StoreDeps = {}): BuildsResult {
  if (store.builds.length >= MAX_BUILDS) {
    return { ok: false, error: { code: 'too-many', message: `Delete a build first. This browser keeps up to ${MAX_BUILDS} builds.` } };
  }
  const big = tooBig(recipe);
  if (big) return { ok: false, error: big };
  const at = nowIso(deps);
  const build: SavedBuild = { id: freshId(store.builds, deps), recipe: structuredClone(recipe), createdAt: at, updatedAt: at };
  const source = cleanSource(from);
  if (source) build.from = source;
  return { ok: true, store: { v: 1, active: build.id, builds: [build, ...store.builds] } };
}

/** The build's recipe replaced, its `updatedAt` now, and the build moved to the top. The active build stays. */
export function updateBuild(store: BuildsStore, id: string, recipe: Recipe, deps: StoreDeps = {}): BuildsResult {
  const old = store.builds.find((b) => b.id === id);
  if (!old) return { ok: false, error: notFound(id) };
  const big = tooBig(recipe);
  if (big) return { ok: false, error: big };
  const build: SavedBuild = { ...old, recipe, updatedAt: nowIso(deps) };
  return { ok: true, store: { ...store, builds: [build, ...store.builds.filter((b) => b !== old)] } };
}

/**
 * The store without the build. Removing the active build makes the newest remaining one active.
 * The last build can't be removed.
 */
export function removeBuild(store: BuildsStore, id: string): BuildsResult {
  if (!store.builds.some((b) => b.id === id)) return { ok: false, error: notFound(id) };
  if (store.builds.length === 1) return { ok: false, error: { code: 'last-build', message: "The last build can't be deleted." } };
  const builds = store.builds.filter((b) => b.id !== id);
  return { ok: true, store: { v: 1, active: store.active === id ? builds[0].id : store.active, builds } };
}

/** Switch the build every page shows. Switching is not a change, so the order stays. */
export function setActive(store: BuildsStore, id: string): BuildsResult {
  if (!store.builds.some((b) => b.id === id)) return { ok: false, error: notFound(id) };
  return { ok: true, store: { ...store, active: id } };
}
