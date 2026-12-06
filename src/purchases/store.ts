/**
 * Purchases: what was bought for each saved build, in one localStorage key of its own
 * (spec §4, docs/specs/purchase-tracker.md; ADR-0020).
 *
 * Pure functions over a `Storage`-like object: no React, no DOM. `App.tsx` calls them.
 * The edit functions never change the store they are given; they return a new one. Purchases
 * are kept oldest first.
 *
 * Two tabs: the app reloads the store on a `storage` event for `PURCHASES_KEY`. If both tabs edit
 * purchases, the last write wins, as for builds. That is acceptable for stage 1.
 */
import { PHASES, type PhaseId } from '../engine/types';

/** Every purchase, by saved build id. */
export const PURCHASES_KEY = 'camper-workbench.purchases';
/** A copy of text under `PURCHASES_KEY` that wasn't JSON, kept once so nothing is lost. */
export const PURCHASES_BAK_KEY = 'camper-workbench.purchases.bak';
/** Purchases one build keeps. */
export const MAX_PURCHASES_PER_BUILD = 1000;
/** The whole key, as UTF-8 JSON. */
export const MAX_PURCHASES_BYTES = 1024 * 1024;

export type Purchase = {
  /** 8 random base36 characters, unique within the build */
  id: string;
  /** the plan line it pays for: the catalog id the modules asked for (`PricedLine.asked`). Absent for an extra. */
  line?: string;
  /** catalog id actually bought; may be another option of the line's group. Absent for an extra. */
  item?: string;
  /** only for an extra: what it is, 1 to 80 characters */
  name?: string;
  /** phase it counts toward */
  phase: PhaseId;
  /** in the catalog item's unit; > 0 */
  qty: number;
  /** US dollars for this purchase, tax and shipping in; >= 0 */
  paid: number;
  /** free text, at most 40 characters */
  store?: string;
  /** YYYY-MM-DD, the buyer's local date */
  date: string;
  /** at most 140 characters */
  note?: string;
};

export type PurchasesStore = {
  v: 1;
  /** saved build id (SavedBuild.id) → its purchases, oldest first */
  builds: Record<string, Purchase[]>;
};

export type PurchasesError =
  | { code: 'too-many'; message: string }
  | { code: 'too-big'; message: string; bytes: number }
  | { code: 'not-found'; message: string }
  | { code: 'invalid'; message: string };

export type PurchasesResult = { ok: true; store: PurchasesStore } | { ok: false; error: PurchasesError };

/** Injectable for tests. */
export interface PurchaseDeps {
  /** a new purchase id; defaults to 8 base36 characters from `crypto.getRandomValues` */
  newId?: () => string;
}

const TOO_MANY = 'This build has too many purchases to keep in the browser. Download a CSV and delete old ones.';

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

const FORBIDDEN_KEYS = ['__proto__', 'constructor', 'prototype'];
const ID_RE = /^[a-z0-9]{8}$/;
const CATALOG_ID_RE = /^[a-z0-9-]{1,64}$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const emptyStore = (): PurchasesStore => ({ v: 1, builds: {} });

/** A real calendar date written YYYY-MM-DD: 2026-02-30 is not one. */
function isCalendarDate(x: unknown): x is string {
  if (typeof x !== 'string') return false;
  const m = DATE_RE.exec(x);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d); // not Date.UTC: it reads years 0 to 99 as 1900 to 1999
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

type Checked = { ok: true; purchase: Purchase } | { ok: false; error: string };
const bad = (error: string): Checked => ({ ok: false, error });

/**
 * One entry, as spec §4.3 allows it. The result is a new object with only the known fields, in
 * a fixed order: unknown fields are stripped, not refused, so a later release that adds a field
 * can't make this one drop what was paid. Forbidden keys are refused outright.
 */
function checkEntry(raw: unknown): Checked {
  if (!isObject(raw)) return bad('is not a purchase.');
  const forbidden = Object.getOwnPropertyNames(raw).find((k) => FORBIDDEN_KEYS.includes(k));
  if (forbidden) return bad(`has a "${forbidden}" key, which is not allowed.`);
  const e = raw;

  if (typeof e.id !== 'string' || !ID_RE.test(e.id)) return bad('id must be 8 lowercase letters or digits.');
  if (e.line !== undefined && (typeof e.line !== 'string' || !CATALOG_ID_RE.test(e.line))) {
    return bad('line must be 1 to 64 lowercase letters, digits or dashes.');
  }
  if (e.item !== undefined && (typeof e.item !== 'string' || !CATALOG_ID_RE.test(e.item))) {
    return bad('item must be 1 to 64 lowercase letters, digits or dashes.');
  }
  const isExtra = e.line === undefined;
  if ((e.name !== undefined || isExtra) && (typeof e.name !== 'string' || e.name.length < 1 || e.name.length > 80)) {
    return bad(isExtra && e.name === undefined ? 'name is required for something not on the list.' : 'name must be 1 to 80 characters.');
  }
  if (typeof e.phase !== 'string' || !PHASES.some((p) => p.id === e.phase)) return bad('phase is not a phase.');
  if (typeof e.qty !== 'number' || !Number.isFinite(e.qty)) return bad('qty is not a number.');
  if (e.qty <= 0 || e.qty > 100_000) return bad('qty must be more than 0 and at most 100000.');
  if (typeof e.paid !== 'number' || !Number.isFinite(e.paid)) return bad('paid is not a number.');
  if (e.paid < 0 || e.paid > 1_000_000) return bad('paid must be from 0 to 1000000.');
  if (e.store !== undefined && (typeof e.store !== 'string' || e.store.length > 40)) return bad('store must be text of at most 40 characters.');
  if (!isCalendarDate(e.date)) return bad('date must be a real date written YYYY-MM-DD.');
  if (e.note !== undefined && (typeof e.note !== 'string' || e.note.length > 140)) return bad('note must be text of at most 140 characters.');

  const purchase: Purchase = { id: e.id, phase: e.phase as PhaseId, qty: e.qty, paid: e.paid, date: e.date };
  if (e.line !== undefined) purchase.line = e.line as string;
  if (e.item !== undefined) purchase.item = e.item as string;
  if (e.name !== undefined) purchase.name = e.name as string;
  if (e.store !== undefined) purchase.store = e.store as string;
  if (e.note !== undefined) purchase.note = e.note as string;
  return { ok: true, purchase };
}

export type CheckPurchases = { ok: true; purchases: Purchase[]; dropped: number } | { ok: false; error: string };

/**
 * Check one build's list of purchases (spec §4.3). Entries come back as new objects, in order.
 * - `drop` (loading): a bad entry, or one whose id repeats an earlier one, is dropped with a
 *   console warning and counted in `dropped`; the others load.
 * - `refuse` (files and CSV): the first bad entry refuses the whole list, and the error names its
 *   position, counting from 1: "Purchase 3: paid is not a number."
 * `line` and `item` are not looked up in the catalog: a catalog row renamed later must not
 * delete what someone paid.
 */
export function checkPurchases(raw: unknown, mode: 'drop' | 'refuse' = 'drop'): CheckPurchases {
  if (!Array.isArray(raw)) return { ok: false, error: 'Purchases are not a list.' };
  const purchases: Purchase[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (let i = 0; i < raw.length; i++) {
    const r = checkEntry(raw[i]);
    let problem: string | null = null;
    if (!r.ok) problem = r.error;
    else if (seen.has(r.purchase.id)) problem = 'id is used twice.';
    else {
      seen.add(r.purchase.id);
      purchases.push(r.purchase);
      continue;
    }
    if (mode === 'refuse') return { ok: false, error: `Purchase ${i + 1}: ${problem}` };
    console.warn(`Dropped purchase ${i + 1}: ${problem}`);
    dropped++;
  }
  return { ok: true, purchases, dropped };
}

/** A build id a store can hold: not empty, and not a key that could change an object's prototype. */
const isBuildId = (id: unknown): id is string => typeof id === 'string' && id !== '' && !FORBIDDEN_KEYS.includes(id);

/** The builds of a stored object, each list checked in `drop` mode. A bad build id or list is dropped and counted. */
function readBuilds(rawBuilds: Record<string, unknown>): { builds: Record<string, Purchase[]>; dropped: number } {
  const builds: Record<string, Purchase[]> = {};
  let dropped = 0;
  // getOwnPropertyNames, because JSON.parse makes "__proto__" an own key
  for (const id of Object.getOwnPropertyNames(rawBuilds)) {
    if (!isBuildId(id)) {
      console.warn(`Dropped the purchases of build "${id}": that is not a build id`);
      dropped++;
      continue;
    }
    const list = checkPurchases(rawBuilds[id], 'drop');
    if (!list.ok) {
      console.warn(`Dropped the purchases of build ${id}: ${list.error}`);
      dropped++;
      continue;
    }
    dropped += list.dropped;
    if (list.purchases.length > 0) builds[id] = list.purchases;
  }
  return { builds, dropped };
}

export type LoadedPurchases = {
  store: PurchasesStore;
  /** the saved store is from a newer version of the site: show it, never write it */
  readOnly?: true;
  /** the saved text could not be read; it was copied to `PURCHASES_BAK_KEY` and the store starts empty */
  recovered?: true;
  /** entries (and builds) dropped because they were broken */
  dropped: number;
};

/**
 * The saved purchases, never failing and never null:
 * - missing, or storage blocked: an empty store;
 * - `v` greater than 1: read for display, entries checked in `drop` mode, `readOnly: true`;
 * - not JSON, or JSON that is not a version 1 store (a wrong shape is treated like broken JSON,
 *   since nothing in it can be trusted): copied once to `PURCHASES_BAK_KEY`, an existing copy is
 *   never overwritten, then an empty store with `recovered: true`;
 * - otherwise each entry checked in `drop` mode: a broken entry is dropped and the rest load.
 *
 * Reading writes nothing, apart from that one `.bak` copy.
 */
export function loadPurchases(storage: Pick<Storage, 'getItem' | 'setItem'>): LoadedPurchases {
  let text: string | null;
  try {
    text = storage.getItem(PURCHASES_KEY);
  } catch {
    return { store: emptyStore(), dropped: 0 }; // storage itself is blocked
  }
  if (text === null) return { store: emptyStore(), dropped: 0 };

  const recover = (why: string): LoadedPurchases => {
    console.warn(`${PURCHASES_KEY} ${why}; starting with no purchases`);
    try {
      if (storage.getItem(PURCHASES_BAK_KEY) === null) storage.setItem(PURCHASES_BAK_KEY, text as string);
    } catch {
      // a full or blocked storage can't keep the copy; the store still starts empty
    }
    return { store: emptyStore(), recovered: true, dropped: 0 };
  };

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return recover('is not JSON');
  }
  if (!isObject(raw) || typeof raw.v !== 'number' || !Number.isInteger(raw.v) || raw.v < 1) {
    return recover('is not a purchases store');
  }
  if (raw.v > 1) {
    // Newer format: show what can be read, and keep it safe by never writing.
    const read = isObject(raw.builds) ? readBuilds(raw.builds) : { builds: {}, dropped: 0 };
    return { store: { v: 1, builds: read.builds }, readOnly: true, dropped: read.dropped };
  }
  if (!isObject(raw.builds)) return recover('is not a purchases store');
  const read = readBuilds(raw.builds);
  return { store: { v: 1, builds: read.builds }, dropped: read.dropped };
}

/** Size of the store as UTF-8 JSON, in bytes. */
export const storeBytes = (store: PurchasesStore) => new TextEncoder().encode(JSON.stringify(store)).length;

/**
 * Write the store. Returns false instead of throwing when: `readOnly` is true (pass the flag of
 * the `loadPurchases` result: a store from a newer version is never written), the JSON is over
 * `MAX_PURCHASES_BYTES`, or storage is full or blocked. The app keeps working for the session.
 */
export function savePurchases(storage: Pick<Storage, 'setItem'>, store: PurchasesStore, readOnly?: boolean): boolean {
  if (readOnly) return false;
  try {
    const json = JSON.stringify(store);
    if (new TextEncoder().encode(json).length > MAX_PURCHASES_BYTES) return false;
    storage.setItem(PURCHASES_KEY, json);
    return true;
  } catch {
    return false;
  }
}

/** One build's purchases, oldest first, or an empty list. Don't change the list; edit through the functions below. */
export function forBuild(store: PurchasesStore, buildId: string): Purchase[] {
  return Object.prototype.hasOwnProperty.call(store.builds, buildId) ? store.builds[buildId] : [];
}

const tooMany = (): PurchasesError => ({ code: 'too-many', message: TOO_MANY });
const notFound = (id: string): PurchasesError => ({ code: 'not-found', message: `No purchase has the id ${id}.` });

/** The store with the build's list replaced; an empty list removes the build's key. Refused when the key would pass 1 MB. */
function withList(store: PurchasesStore, buildId: string, list: Purchase[]): PurchasesResult {
  if (!isBuildId(buildId)) return { ok: false, error: { code: 'invalid', message: 'That is not a build id.' } };
  if (list.length > MAX_PURCHASES_PER_BUILD) return { ok: false, error: tooMany() };
  const builds: Record<string, Purchase[]> = {};
  for (const id of Object.keys(store.builds)) if (id !== buildId) builds[id] = store.builds[id];
  if (list.length > 0) builds[buildId] = list;
  const next: PurchasesStore = { v: 1, builds };
  const bytes = storeBytes(next);
  if (bytes > MAX_PURCHASES_BYTES) return { ok: false, error: { code: 'too-big', message: TOO_MANY, bytes } };
  return { ok: true, store: next };
}

/** 8 base36 characters. Bytes of 252 and up are skipped, so every character is equally likely. */
function randomId(): string {
  let id = '';
  while (id.length < 8) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 252 && id.length < 8) id += (b % 36).toString(36);
    }
  }
  return id;
}

/** A fresh id that no purchase in `list` already has. */
function freshId(list: Purchase[], deps: PurchaseDeps): string {
  const make = deps.newId ?? randomId;
  let id = make();
  while (list.some((p) => p.id === id)) id = make();
  return id;
}

/** Checks one purchase like a file would be: the same rules, so nothing the app writes fails the next load. */
function invalid(purchase: Purchase): PurchasesError | null {
  const r = checkEntry(purchase);
  return r.ok ? null : { code: 'invalid', message: `This purchase can't be saved: ${r.error}` };
}

/**
 * A new purchase at the end of the build's list, with a new id. Refused when the build already
 * holds `MAX_PURCHASES_PER_BUILD`, the key would pass `MAX_PURCHASES_BYTES`, or the purchase fails
 * the checks. The `id` of `draft`, if any, is ignored.
 */
export function addPurchase(store: PurchasesStore, buildId: string, draft: Omit<Purchase, 'id'>, deps: PurchaseDeps = {}): PurchasesResult {
  const list = forBuild(store, buildId);
  if (list.length >= MAX_PURCHASES_PER_BUILD) return { ok: false, error: tooMany() };
  const purchase = { ...draft, id: freshId(list, deps) } as Purchase;
  const problem = invalid(purchase);
  if (problem) return { ok: false, error: problem };
  return withList(store, buildId, [...list, purchase]);
}

/** The purchase with the same `id` replaced where it stands, so the order stays. */
export function updatePurchase(store: PurchasesStore, buildId: string, purchase: Purchase): PurchasesResult {
  const list = forBuild(store, buildId);
  if (!list.some((p) => p.id === purchase.id)) return { ok: false, error: notFound(purchase.id) };
  const problem = invalid(purchase);
  if (problem) return { ok: false, error: problem };
  return withList(store, buildId, list.map((p) => (p.id === purchase.id ? purchase : p)));
}

/** The store without the purchase. */
export function removePurchase(store: PurchasesStore, buildId: string, id: string): PurchasesResult {
  const list = forBuild(store, buildId);
  if (!list.some((p) => p.id === id)) return { ok: false, error: notFound(id) };
  return withList(store, buildId, list.filter((p) => p.id !== id));
}

/**
 * The build's list replaced by `list` (for files and CSV import). The list is checked here in
 * `refuse` mode, so a caller that checked it already pays only a little; the 1,000 and 1 MB limits
 * apply as well. An empty list removes the build's key.
 */
export function setBuildPurchases(store: PurchasesStore, buildId: string, list: Purchase[]): PurchasesResult {
  const checked = checkPurchases(list, 'refuse');
  if (!checked.ok) return { ok: false, error: { code: 'invalid', message: checked.error } };
  return withList(store, buildId, checked.purchases);
}

/** The store without the build's purchases (the build was deleted). */
export function dropBuild(store: PurchasesStore, buildId: string): PurchasesStore {
  const builds: Record<string, Purchase[]> = {};
  for (const id of Object.keys(store.builds)) if (id !== buildId) builds[id] = store.builds[id];
  return { v: 1, builds };
}

/** A `storage` event from another tab that changed the saved purchases. */
export const isPurchasesChange = (e: Pick<StorageEvent, 'key' | 'storageArea'>, storage: unknown): boolean => e.key === PURCHASES_KEY && e.storageArea === storage;

/** What a page shows for the build: nothing while a shared or Explore build is only being previewed. */
export const purchasesFor = (store: PurchasesStore, buildId: string, previewing: boolean): Purchase[] => (previewing ? NO_PURCHASES : forBuild(store, buildId));

/** The one empty list, so its identity stays the same from one render to the next. */
export const NO_PURCHASES: Purchase[] = Object.freeze([]) as unknown as Purchase[];

/** The store once a build's Undo has closed: the same store when the build has no entry, so nothing is written for it. */
export const keepAfterDelete = (store: PurchasesStore, buildId: string): PurchasesStore =>
  Object.prototype.hasOwnProperty.call(store.builds, buildId) ? dropBuild(store, buildId) : store;
