/**
 * Build files: "Download", "Download all" and "Open a file" in My builds (spec §6,
 * docs/specs/saved-builds-and-explore.md). Pure: no React and no DOM, so the tests run in plain node.
 *
 * Unlike a share link, a file keeps the finished steps and the swapped parts: it is the full backup,
 * and the way to move builds to another browser.
 */
import type { Recipe } from '../engine/types';
import { checkRecipe } from '../engine/validate';
import { MAX_BUILDS, addBuild, type BuildsResult, type BuildsStore, type StoreDeps } from './store';

export const ONE_FORMAT = 'claudedvan-build';
export const ALL_FORMAT = 'claudedvan-builds';
/** The largest file "Open a file" reads. Builds are about 1 to 3 KB, so 50 of them fit many times over. */
export const MAX_FILE_BYTES = 1024 * 1024;
/** The most builds one file may hold: as many as a browser keeps. */
export const MAX_FILE_BUILDS = MAX_BUILDS;
/** File names keep at most this many characters of the build name. */
export const SLUG_MAX = 40;

export interface OneBuildFile {
  format: typeof ONE_FORMAT;
  v: 1;
  /** ISO 8601 */
  exported: string;
  build: Recipe;
}

export interface AllBuildsFile {
  format: typeof ALL_FORMAT;
  v: 1;
  /** ISO 8601 */
  exported: string;
  builds: Recipe[];
}

/** One build, everything in it, finished steps and swaps included. */
export const oneBuildFile = (recipe: Recipe, now = new Date()): OneBuildFile => ({ format: ONE_FORMAT, v: 1, exported: now.toISOString(), build: recipe });

/** Every build, in the order given (My builds lists the newest change first). */
export const allBuildsFile = (recipes: Recipe[], now = new Date()): AllBuildsFile => ({ format: ALL_FORMAT, v: 1, exported: now.toISOString(), builds: recipes });

/** The text written to disk. Indented, so it reads in a text editor and diffs cleanly. */
export const fileText = (file: OneBuildFile | AllBuildsFile): string => `${JSON.stringify(file, null, 2)}\n`;

/** A build name as a file name: lowercase letters, digits and dashes, accents dropped, at most `SLUG_MAX` characters. */
export function slug(name: string): string {
  const s = name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/, '');
  return s || 'build';
}

/** `<name, slugged>.claudedvan.json` */
export const oneBuildFileName = (name: string) => `${slug(name)}.claudedvan.json`;

/** `claudedvan-builds-YYYY-MM-DD.json`, with the date where the visitor is. */
export function allBuildsFileName(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `claudedvan-builds-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

/** What "Open a file" found: the builds to add, or why the file adds nothing. */
export type Opened =
  | {
      ok: true;
      recipes: Recipe[];
      /** a build file, a file of all builds, or a bare recipe from "Copy as JSON" */
      kind: 'one' | 'all' | 'recipe';
      /** swaps left out because their parts are no longer in the catalog (#108) */
      droppedSwaps: number;
      /** finishes left out because their material or colour is not known here */
      droppedFinishes: number;
    }
  | { ok: false; error: string };

const NOT_A_BUILD_FILE = "This isn't a claudedvan build file.";

const isPlainObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Why a file of this many bytes can't be opened, or null when it is small enough. Checked before reading it, too. */
export function fileTooBig(bytes: number): string | null {
  return bytes > MAX_FILE_BYTES ? `The file is ${Math.ceil(bytes / 1024)} KB. A build file can be at most ${MAX_FILE_BYTES / 1024 / 1024} MB.` : null;
}

/**
 * Read an opened file: one build, all builds, or a bare recipe from "Copy as JSON". Every build goes
 * through `checkRecipe` (which sanitizes it). One bad build refuses the whole file, saying which;
 * swaps of parts no longer in the catalog are dropped and counted instead.
 */
export function readBuildFile(text: string): Opened {
  const fail = (error: string): Opened => ({ ok: false, error });
  const big = fileTooBig(new TextEncoder().encode(text).length);
  if (big) return fail(big);

  let raw: unknown;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    return fail(NOT_A_BUILD_FILE);
  }
  if (!isPlainObject(raw)) return fail(NOT_A_BUILD_FILE);

  let kind: 'one' | 'all' | 'recipe';
  let builds: unknown[];
  if (raw.format === undefined) {
    // a bare recipe, as "Copy as JSON" writes it
    if (!('van' in raw) && !('modules' in raw)) return fail(NOT_A_BUILD_FILE);
    kind = 'recipe';
    builds = [raw];
  } else {
    if (raw.format !== ONE_FORMAT && raw.format !== ALL_FORMAT) return fail(NOT_A_BUILD_FILE);
    if (raw.v !== 1) return fail('This build file was made by a different version of claudedvan.');
    if (raw.format === ONE_FORMAT) {
      kind = 'one';
      builds = [raw.build];
    } else {
      kind = 'all';
      if (!Array.isArray(raw.builds)) return fail('The file has no list of builds.');
      if (raw.builds.length === 0) return fail('The file holds no builds.');
      if (raw.builds.length > MAX_FILE_BUILDS) return fail(`The file holds ${raw.builds.length} builds. A file can hold at most ${MAX_FILE_BUILDS}.`);
      builds = raw.builds;
    }
  }

  const recipes: Recipe[] = [];
  let droppedSwaps = 0;
  let droppedFinishes = 0;
  for (const [i, b] of builds.entries()) {
    const subject = builds.length > 1 ? `Build ${i + 1} of ${builds.length} in the file` : 'The file';
    const checked = checkRecipe(b, subject, { unknownSwaps: 'drop' });
    if (!checked.ok) return checked;
    recipes.push(checked.recipe);
    droppedSwaps += checked.droppedSwaps ?? 0;
    droppedFinishes += checked.droppedFinishes ?? 0;
  }
  return { ok: true, recipes, kind, droppedSwaps, droppedFinishes };
}

/**
 * Add every build from a file, or none. They keep the file's order at the top of the list, and the
 * file's first build is open (it is added last). Refused as a whole when the browser can't keep them
 * all, or one is too big.
 */
export function addFileBuilds(store: BuildsStore, recipes: Recipe[], deps?: StoreDeps): BuildsResult {
  const room = MAX_BUILDS - store.builds.length;
  if (recipes.length > room) {
    const has = recipes.length === 1 ? 'The file has 1 build' : `The file has ${recipes.length} builds`;
    return { ok: false, error: { code: 'too-many', message: `${has} and this browser has room for ${Math.max(room, 0)} more. Delete builds first; a browser keeps up to ${MAX_BUILDS}.` } };
  }
  let next = store;
  for (const recipe of [...recipes].reverse()) {
    const r = addBuild(next, recipe, { kind: 'file' }, deps);
    if (!r.ok) return r;
    next = r.store;
  }
  return { ok: true, store: next };
}

/** The one line My builds shows after a file opened. */
export function openedMessage(recipes: Recipe[], droppedSwaps: number, droppedFinishes = 0): string {
  const name = recipes[0]?.name ?? '';
  const added = recipes.length === 1 ? `Added “${name.length > SLUG_MAX ? `${name.slice(0, SLUG_MAX - 1).trimEnd()}…` : name}” from the file.` : `Added ${recipes.length} builds from the file.`;
  const sentences = [added];
  if (droppedSwaps) {
    const parts = droppedSwaps === 1 ? '1 swapped part is' : `${droppedSwaps} swapped parts are`;
    sentences.push(`${parts} no longer in the catalog and ${droppedSwaps === 1 ? 'was' : 'were'} dropped.`);
  }
  if (droppedFinishes) {
    sentences.push(droppedFinishes === 1 ? "1 colour in this file isn't known here, so it uses the default." : `${droppedFinishes} colours in this file aren't known here, so they use the defaults.`);
  }
  return sentences.join(' ');
}
