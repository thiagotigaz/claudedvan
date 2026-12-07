/**
 * Build files: "Download", "Download all" and "Open a file" in My builds (spec §6,
 * docs/specs/saved-builds-and-explore.md). Pure: no React and no DOM, so the tests run in plain node.
 *
 * Unlike a share link, a file keeps the finished steps and the swapped parts: it is the full backup,
 * and the way to move builds to another browser.
 */
import type { Recipe } from '../engine/types';
import { checkRecipe } from '../engine/validate';
import { checkPurchases, MAX_PURCHASES_PER_BUILD, type Purchase } from '../purchases/store';
import { MAX_BUILDS, addBuild, type BuildsResult, type BuildsStore, type StoreDeps } from './store';

export const ONE_FORMAT = 'claudedvan-build';
export const ALL_FORMAT = 'claudedvan-builds';
/** The largest file "Open a file" reads. Builds are about 1 to 3 KB; purchases (up to 1,000 per build) are most of a file's size, hence 4 MB. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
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
  /** what was bought for the build; absent in files from before purchases, and when there is none */
  purchases?: Purchase[];
}

export interface AllBuildsFile {
  format: typeof ALL_FORMAT;
  v: 1;
  /** ISO 8601 */
  exported: string;
  builds: Recipe[];
  /** one list per build, in the same order; absent in files from before purchases, and when no build has any */
  purchases?: Purchase[][];
}

/** One build, everything in it, finished steps and swaps included, and its purchases when it has some. */
export function oneBuildFile(recipe: Recipe, now = new Date(), purchases?: Purchase[]): OneBuildFile {
  const file: OneBuildFile = { format: ONE_FORMAT, v: 1, exported: now.toISOString(), build: recipe };
  if (purchases && purchases.length > 0) file.purchases = purchases;
  return file;
}

/** Every build, in the order given (My builds lists the newest change first), with one list of purchases per build when any has some. */
export function allBuildsFile(recipes: Recipe[], now = new Date(), purchases?: Purchase[][]): AllBuildsFile {
  const file: AllBuildsFile = { format: ALL_FORMAT, v: 1, exported: now.toISOString(), builds: recipes };
  if (purchases && purchases.some((list) => list.length > 0)) file.purchases = recipes.map((_, i) => purchases[i] ?? []);
  return file;
}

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
      /** each build's purchases, in the order of `recipes`: `[]` for none, and always so for a bare recipe */
      purchases: Purchase[][];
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
  // one raw list per build; empty when the file has none (a file from before purchases)
  let rawPurchases: unknown[] = [];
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
      if (raw.purchases !== undefined) rawPurchases = [raw.purchases];
    } else {
      kind = 'all';
      if (!Array.isArray(raw.builds)) return fail('The file has no list of builds.');
      if (raw.builds.length === 0) return fail('The file holds no builds.');
      if (raw.builds.length > MAX_FILE_BUILDS) return fail(`The file holds ${raw.builds.length} builds. A file can hold at most ${MAX_FILE_BUILDS}.`);
      builds = raw.builds;
      if (raw.purchases !== undefined) {
        if (!Array.isArray(raw.purchases) || raw.purchases.length !== raw.builds.length) return fail("The file's purchases don't match its builds.");
        rawPurchases = raw.purchases;
      }
    }
  }

  const recipes: Recipe[] = [];
  const purchases: Purchase[][] = [];
  let droppedSwaps = 0;
  let droppedFinishes = 0;
  for (const [i, b] of builds.entries()) {
    const subject = builds.length > 1 ? `Build ${i + 1} of ${builds.length} in the file` : 'The file';
    const checked = checkRecipe(b, subject, { unknownSwaps: 'drop' });
    if (!checked.ok) return checked;
    recipes.push(checked.recipe);
    droppedSwaps += checked.droppedSwaps ?? 0;
    droppedFinishes += checked.droppedFinishes ?? 0;
    if (rawPurchases[i] === undefined) {
      purchases.push([]);
      continue;
    }
    if (Array.isArray(rawPurchases[i]) && (rawPurchases[i] as unknown[]).length > MAX_PURCHASES_PER_BUILD) {
      return fail(`${subject}: ${(rawPurchases[i] as unknown[]).length} purchases. A build can keep at most ${MAX_PURCHASES_PER_BUILD}.`);
    }
    const list = checkPurchases(rawPurchases[i], 'refuse');
    if (!list.ok) return fail(`${subject}: ${list.error}`);
    purchases.push(list.purchases);
  }
  return { ok: true, recipes, purchases, kind, droppedSwaps, droppedFinishes };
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

/** When each build was last downloaded: `{ [buildId]: 'YYYY-MM-DD' }`, the visitor's local date. */
export const BACKUP_KEY = 'camper-workbench.backup-at';
/** Budget reminds to download once a build with purchases was last saved this many days ago. */
export const BACKUP_DAYS = 14;

type BackupStorage = Pick<Storage, 'getItem' | 'setItem'>;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The local calendar day as YYYY-MM-DD. */
function localDay(now: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The saved download days by build id. Bad JSON, blocked storage and values that aren't dates give what can be read. */
export function readBackups(storage: BackupStorage): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const text = storage.getItem(BACKUP_KEY);
    if (text === null) return out;
    const raw: unknown = JSON.parse(text);
    if (!isPlainObject(raw)) return out;
    // getOwnPropertyNames: JSON.parse makes "__proto__" an own key
    for (const id of Object.getOwnPropertyNames(raw)) {
      const day = raw[id];
      if (id !== '__proto__' && typeof day === 'string' && DAY_RE.test(day)) out[id] = day;
    }
  } catch {
    // unreadable: as if never downloaded
  }
  return out;
}

/** Record today's date for these builds. Never throws: a blocked or full storage only means the reminder shows again. */
export function markBackedUp(storage: BackupStorage, ids: string[], now = new Date()): void {
  try {
    const day = localDay(now);
    const next = readBackups(storage);
    for (const id of ids) if (id !== '__proto__') next[id] = day;
    storage.setItem(BACKUP_KEY, JSON.stringify(next));
  } catch {
    // not saved: the reminder stays
  }
}

/** Whole local calendar days from `from` (YYYY-MM-DD) to `now`; null when `from` isn't a date. Date.UTC keeps a clock change from shifting it. */
function daysSince(from: string, now: Date): number | null {
  const m = DAY_RE.exec(from);
  if (!m) return null;
  const then = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - then) / 86_400_000);
}

/** Whether Budget should remind: the build has purchases, and was never downloaded or not for `BACKUP_DAYS` days. */
export function backupDue(backups: Record<string, string>, buildId: string, purchaseCount: number, now: Date): boolean {
  if (purchaseCount === 0) return false;
  const last = Object.prototype.hasOwnProperty.call(backups, buildId) ? backups[buildId] : undefined;
  if (last === undefined) return true;
  const days = daysSince(last, now);
  return days === null || days >= BACKUP_DAYS;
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
