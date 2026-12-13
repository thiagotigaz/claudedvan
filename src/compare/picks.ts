/**
 * Which builds Compare shows, and whether "Only what differs" is on, kept in `camper-workbench.compare`
 * (compare-builds spec §7.1). Ids only, never recipes. Pure over a `Storage`-like object, like `src/builds/store.ts`.
 */
import type { PickOption } from '../components/CompareBuilds';
import type { Recipe } from '../engine/types';
import { vanById } from '../vans';

export const COMPARE_KEY = 'camper-workbench.compare';
export const MAX_COLS = 3;
const MIN_COLS = 2;

export type ColKind = 'current' | 'saved' | 'sample' | 'gallery' | 'link';
const KINDS: readonly ColKind[] = ['current', 'saved', 'sample', 'gallery', 'link'];

/** One column: where the build comes from and its id there. `van` is for a build tried on another van. */
export interface Col {
  kind: ColKind;
  id: string;
  van?: string;
}

export interface Picks {
  v: 1;
  cols: Col[];
  /** "Only what differs" */
  differ: boolean;
}

/** A build the pickers offer. `recipeId` lets the first B be a build other than A's. */
export interface Available {
  kind: ColKind;
  id: string;
  recipeId?: string;
}

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem'>;

const same = (a: Col, b: Available) => a.kind === b.kind && a.id === b.id;

/** The first builds not shown yet, in the order offered. */
function fillTo(cols: Col[], available: Available[], count: number): Col[] {
  const out = [...cols];
  for (const a of available) {
    if (out.length >= count) break;
    if (a.kind !== 'link' && !out.some((c) => same(c, a))) out.push({ kind: a.kind, id: a.id });
  }
  return out;
}

/** A is your build; B is the first build whose recipe id differs from A's. "Only what differs" is on. */
export function defaultPicks(available: Available[]): Picks {
  const a = available.find((x) => x.kind !== 'link');
  if (!a) return { v: 1, cols: [], differ: true };
  const b = available.find((x) => x.kind !== 'link' && !same({ kind: a.kind, id: a.id }, x) && (a.recipeId === undefined || x.recipeId !== a.recipeId));
  const cols: Col[] = [{ kind: a.kind, id: a.id }];
  if (b) cols.push({ kind: b.kind, id: b.id });
  return { v: 1, cols: fillTo(cols, available, MIN_COLS), differ: true };
}

function isCol(x: unknown): x is Col {
  if (!x || typeof x !== 'object') return false;
  const c = x as Record<string, unknown>;
  return typeof c.id === 'string' && typeof c.kind === 'string' && (KINDS as readonly string[]).includes(c.kind) && (c.van === undefined || typeof c.van === 'string');
}

/**
 * The picks kept in storage, checked. Bad JSON, another version or the wrong shape starts fresh.
 * A column whose build is gone falls back to the next build not shown; link columns are dropped; at most three stay.
 */
export function loadPicks(storage: Reader, available: Available[]): Picks {
  let raw: unknown;
  try {
    const text = storage.getItem(COMPARE_KEY);
    if (text === null) return defaultPicks(available);
    raw = JSON.parse(text);
  } catch {
    return defaultPicks(available);
  }
  if (!raw || typeof raw !== 'object') return defaultPicks(available);
  const r = raw as Record<string, unknown>;
  if (r.v !== 1 || !Array.isArray(r.cols) || !r.cols.every(isCol) || typeof r.differ !== 'boolean') return defaultPicks(available);

  const kept = (r.cols as Col[]).filter((c) => c.kind !== 'link').slice(0, MAX_COLS);
  const cols: Col[] = [];
  for (const c of kept) {
    if (available.some((a) => same(c, a))) cols.push({ kind: c.kind, id: c.id, ...(c.van ? { van: c.van } : {}) });
    else {
      // gone: the next build not already shown (here or further along the saved columns)
      const taken = [...cols, ...kept.filter((k) => available.some((a) => same(k, a)))];
      const next = available.find((a) => a.kind !== 'link' && !taken.some((t) => same(t, a)));
      if (next) cols.push({ kind: next.kind, id: next.id });
    }
  }
  return { v: 1, cols: fillTo(cols, available, MIN_COLS), differ: r.differ };
}

/**
 * Open Compare on the given columns (from My builds or a card): they are kept as given, `differ` comes
 * from what was saved, and the columns are filled to two with the first builds not shown yet.
 */
export function startWith(saved: Picks, cols: Col[], available: Available[]): Picks {
  const given = cols.filter((c) => c.kind !== 'link').slice(0, MAX_COLS);
  return { v: 1, cols: fillTo(given, available, MIN_COLS), differ: saved.differ };
}

/** The most recently changed saved build that isn't the open one, as a column; null when there is none. */
export function recentOther(builds: { id: string; updatedAt: string }[], activeId: string): Col | null {
  let best: { id: string; updatedAt: string } | null = null;
  for (const b of builds) if (b.id !== activeId && (!best || b.updatedAt > best.updatedAt)) best = b;
  return best ? { kind: 'saved', id: best.id } : null;
}

/** The Gallery group of the pickers: nothing at all while the gallery is empty. */
export function galleryOptions(list: { id: string; recipe: Recipe }[]): PickOption[] {
  return list.map((g) => ({ kind: 'gallery', id: g.id, name: g.recipe.name, recipe: g.recipe, group: 'Gallery' }));
}

/** A column's recipe on its van: `{ ...recipe, van }` when the column is on another van that exists, else the recipe itself. */
export function recipeOn(col: Col, recipe: Recipe): Recipe {
  return col.van && col.van !== recipe.van && vanById(col.van).id === col.van ? { ...recipe, van: col.van } : recipe;
}

/** Keep the picks. Link columns are left out. Returns false when storage refuses. */
export function savePicks(storage: Writer, picks: Picks): boolean {
  const out: Picks = { v: 1, cols: picks.cols.filter((c) => c.kind !== 'link').slice(0, MAX_COLS), differ: picks.differ };
  try {
    storage.setItem(COMPARE_KEY, JSON.stringify(out));
    return true;
  } catch {
    return false;
  }
}
