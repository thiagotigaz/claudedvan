/**
 * Purchases as a spreadsheet file (spec §7, docs/specs/purchase-tracker.md): "Download CSV",
 * "Download shopping list" and "Import CSV". Pure: no React, no DOM, no clock unless one is given.
 *
 * Both downloads follow §7.3: UTF-8 with a byte-order mark, CRLF line ends, numbers as `1234.50`,
 * and a leading `'` on a text cell that a spreadsheet could run as a formula.
 */
import { csvFormat, csvParse, type DSVRowArray } from 'd3-dsv';
import { slug } from '../builds/file';
import type { Project } from '../engine/compose';
import { item as catalogItem } from '../engine/catalog';
import { PHASES, type PhaseId } from '../engine/types';
import { MAX_PURCHASES_PER_BUILD, checkPurchases, type Purchase } from './store';
import type { Summary } from './summary';

/** Largest file `readPurchasesCsv` reads, in bytes. */
export const MAX_CSV_BYTES = 1024 * 1024;
/** Most data rows (the header not counted) `readPurchasesCsv` reads. */
export const MAX_CSV_ROWS = 1000;

const PURCHASE_COLUMNS = ['Date', 'Phase', 'Item', 'Option id', 'Plan line', 'Qty', 'Unit', 'Paid USD', 'Planned USD', 'Store', 'Note', 'Purchase id'] as const;
const LIST_COLUMNS = ['Phase', 'Item', 'Option id', 'Qty', 'Unit', 'Each USD', 'Planned USD', 'Bought qty', 'Spent USD', 'Left USD', 'Status', 'Link'] as const;

const BOM = '\uFEFF';
const ID_RE = /^[a-z0-9]{8}$/;

/** Today as YYYY-MM-DD, in the browser's own time zone. */
function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** `<build name, slugged>-purchases-<YYYY-MM-DD>.csv`, or `-shopping-list-` for the shopping list. */
export function csvFileName(buildName: string, kind: 'purchases' | 'shopping-list', day = localDay()): string {
  return `${slug(buildName)}-${kind}-${day}.csv`;
}

// ---- writing -------------------------------------------------------------------------------

/** Text that a spreadsheet could run as a formula gets a leading `'`. A `'` before such text is guarded too, so reading can strip exactly one. */
const FORMULA_START = /^'?[=+\-@\t\r]/;
const guard = (s: string) => (FORMULA_START.test(s) ? `'${s}` : s);
/** Undo `guard`. */
const unguard = (s: string) => (s.startsWith("'") && FORMULA_START.test(s.slice(1)) ? s.slice(1) : s);

const money = (x: number) => (Math.round(x * 100) / 100).toFixed(2);
/** A quantity without float dust: 3, 2.5. */
const qtyText = (x: number) => String(Math.round(x * 1e6) / 1e6);
const phaseName = (id: PhaseId) => PHASES.find((p) => p.id === id)?.name ?? id;

type Cells = Record<string, string>;

/** The file text: BOM, header, rows, CRLF throughout and at the end. */
function write(columns: readonly string[], rows: Cells[]): string {
  const text = csvFormat(rows, columns).replace(/\r?\n/g, '\r\n');
  return `${BOM}${text}\r\n`;
}

/** The purchases of the build, oldest first, as §7.1 lays them out. */
export function purchasesCsv(_project: Project, purchases: Purchase[]): string {
  const rows = purchases.map((p): Cells => {
    const option = p.line === undefined ? undefined : catalogItem(p.item ?? p.line);
    const extra = p.line === undefined;
    return {
      Date: p.date,
      Phase: phaseName(p.phase),
      Item: guard(extra ? (p.name ?? '') : (option?.name ?? p.item ?? p.line ?? '')),
      'Option id': extra ? '' : guard(p.item ?? ''),
      'Plan line': extra ? '' : guard(p.line ?? ''),
      Qty: qtyText(p.qty),
      Unit: extra ? '' : guard(option?.unit ?? ''),
      'Paid USD': money(p.paid),
      'Planned USD': extra || !option ? '' : money(p.qty * option.price),
      Store: guard(p.store ?? ''),
      Note: guard(p.note ?? ''),
      'Purchase id': guard(p.id),
    };
  });
  return write(PURCHASE_COLUMNS, rows);
}

/** One row per line of the build, then the extras and the purchases no longer in the plan (§7.2). */
export function shoppingListCsv(_project: Project, summary: Summary): string {
  const rows: Cells[] = [];
  for (const s of summary.lines.values()) {
    const l = s.line;
    rows.push({
      Phase: phaseName(s.phase),
      Item: guard(l.name),
      'Option id': guard(l.item),
      Qty: qtyText(l.qty),
      Unit: guard(l.unit),
      'Each USD': money(l.price),
      'Planned USD': money(s.planned),
      'Bought qty': qtyText(s.bought),
      'Spent USD': money(s.spent),
      'Left USD': money(s.left),
      Status: s.status === 'to-buy' ? 'To buy' : s.status === 'part' ? 'Part bought' : 'Bought',
      Link: guard(l.catalog?.link ?? ''),
    });
  }
  const more = (p: Purchase, status: string): Cells => {
    const id = p.item ?? p.line ?? '';
    const found = p.line === undefined ? undefined : catalogItem(id);
    return {
      Phase: phaseName(p.phase),
      Item: guard(p.line === undefined ? (p.name ?? '') : (found?.name ?? id)),
      'Option id': p.line === undefined ? '' : guard(id),
      Qty: qtyText(p.qty),
      Unit: p.line === undefined ? '' : guard(found?.unit ?? ''),
      'Each USD': '',
      'Planned USD': '',
      'Bought qty': qtyText(p.qty),
      'Spent USD': money(p.paid),
      'Left USD': '',
      Status: status,
      Link: '',
    };
  };
  for (const p of summary.extras) rows.push(more(p, 'Not on the list'));
  for (const p of summary.gone) rows.push(more(p, 'No longer in the plan'));
  return write(LIST_COLUMNS, rows);
}

// ---- reading -------------------------------------------------------------------------------

export interface ReadDeps {
  /** the import day, YYYY-MM-DD; defaults to today */
  today?: string;
  /** a new purchase id; defaults to 8 base36 characters from `crypto.getRandomValues` */
  newId?: () => string;
}

export type ReadResult =
  | {
      ok: true;
      /** the build's whole list to set: the existing purchases in order, replacements in place, new ones at the end */
      purchases: Purchase[];
      added: number;
      replaced: number;
    }
  | { ok: false; error: string };

const refuse = (error: string): ReadResult => ({ ok: false, error });

function randomId(): string {
  let id = '';
  while (id.length < 8) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 252 && id.length < 8) id += (b % 36).toString(36);
    }
  }
  return id;
}

/** A number written in a cell: `12.50`, `$12.50`, `12,5`. NaN when it is empty or not a number. */
function number(s: string): number {
  const t = s.trim().replace(/^\$\s*/, '').replace(',', '.');
  return t === '' ? NaN : Number(t);
}

const cents = (x: number) => Math.round(x * 100) / 100;

/** A draft purchase and the spreadsheet row it came from. */
interface Built {
  row: number;
  purchase: Purchase;
}

/**
 * Read a CSV into purchases for the open build (spec §7.4). Our own file and the old dev file
 * (`Id,Status,Actual USD,Notes`) are both read, by header name in any order. Nothing is half
 * imported: the first bad row refuses the file and is named by its spreadsheet row (the header is
 * row 1, the first purchase row 2).
 *
 * A row with a Purchase id already in `existing` replaces that purchase. Another row keeps its
 * Purchase id when it is a valid one nobody else uses, so a file downloaded from this build and
 * imported into an empty one gives the same purchases; otherwise it gets a new id.
 */
export function readPurchasesCsv(text: string, project: Project, existing: Purchase[], deps: ReadDeps = {}): ReadResult {
  if (new TextEncoder().encode(text).length > MAX_CSV_BYTES) return refuse('That file is over 1 MB, which is too big for a purchases file.');
  const body = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  let parsed: DSVRowArray<string>;
  try {
    parsed = csvParse(body);
  } catch {
    return refuse("That file can't be read as a CSV.");
  }
  if (parsed.length > MAX_CSV_ROWS) return refuse(`That file has more than ${MAX_CSV_ROWS.toLocaleString('en-US')} rows.`);

  // header name (lowercase, trimmed) → the column as written
  const col = new Map<string, string>();
  for (const c of parsed.columns) col.set(c.trim().toLowerCase(), c);
  const rows: { row: number; get: (name: string) => string }[] = [];
  parsed.forEach((r, i) => {
    const get = (name: string) => {
      const c = col.get(name);
      return c === undefined ? '' : unguard((r[c] ?? '').trim());
    };
    if (Object.values(r).every((v) => (v ?? '').trim() === '')) return; // a blank line
    rows.push({ row: i + 2, get });
  });

  const day = deps.today ?? localDay();
  const built: Built[] = [];

  if (col.has('paid usd') || col.has('purchase id')) {
    if (!col.has('paid usd')) return refuse('That file has no "Paid USD" column.');
    const taken = new Set(existing.map((p) => p.id));
    const used = new Set<string>(); // ids this file keeps
    const make = deps.newId ?? randomId;
    const fresh = () => {
      let id = make();
      while (taken.has(id) || used.has(id)) id = make();
      used.add(id);
      return id;
    };
    for (const { row, get } of rows) {
      const qty = number(get('qty'));
      if (!Number.isFinite(qty)) return refuse(`Row ${row}: Qty is not a number.`);
      const paid = number(get('paid usd'));
      if (!Number.isFinite(paid)) return refuse(`Row ${row}: Paid USD is not a number.`);
      const phaseText = get('phase').toLowerCase();
      const phase = PHASES.find((p) => p.id === phaseText || p.name.toLowerCase() === phaseText);
      if (!phase) return refuse(`Row ${row}: Phase is not a phase.`);

      const optionId = get('option id');
      const planLine = get('plan line');
      const itemName = get('item');
      const known = optionId ? catalogItem(optionId) : undefined;
      const purchase: Partial<Purchase> = { phase: phase.id as PhaseId, qty, paid: cents(paid), date: get('date') || day };
      if (known) {
        purchase.line = planLine || known.id;
        purchase.item = known.id;
      } else if (!optionId && planLine) {
        purchase.line = planLine; // a line with no option written: the line's own item
      } else {
        if (itemName) purchase.name = itemName; // not in today's catalog: something not on the list
      }
      const store = get('store');
      const note = get('note');
      if (store) purchase.store = store;
      if (note) purchase.note = note;

      // an id already here replaces that purchase; a valid unused one is kept; anything else is new
      const id = get('purchase id');
      if ((taken.has(id) || ID_RE.test(id)) && !used.has(id)) {
        purchase.id = id;
        used.add(id);
      } else {
        purchase.id = fresh();
      }
      built.push({ row, purchase: purchase as Purchase });
    }
  } else if (col.has('id') && col.has('status')) {
    const make = deps.newId ?? randomId;
    const used = new Set(existing.map((p) => p.id));
    const fresh = () => {
      let id = make();
      while (used.has(id)) id = make();
      used.add(id);
      return id;
    };
    for (const { row, get } of rows) {
      if (get('status').toLowerCase() !== 'bought') continue;
      const id = get('id');
      const l = project.bom.find((b) => b.asked === id || b.item === id);
      const found = l ? undefined : catalogItem(id);
      if (!l && !found) return refuse(`Row ${row}: ${id || 'the Id'} is not in the catalog.`);
      const qty = l ? l.qty : 1;
      const price = l ? l.price : (found?.price ?? 0);
      const phase: PhaseId = l ? (project.steps[project.stepIndex.get(l.step) ?? 0]?.phase ?? PHASES[0].id) : PHASES[0].id;
      const actual = get('actual usd');
      const paid = actual === '' ? cents(qty * price) : number(actual);
      if (!Number.isFinite(paid)) return refuse(`Row ${row}: Actual USD is not a number.`);
      const purchase: Purchase = { id: fresh(), line: l ? l.asked : id, item: l ? l.item : id, phase, qty, paid: cents(paid), date: day };
      const note = get('notes');
      if (note) purchase.note = note;
      built.push({ row, purchase });
    }
  } else {
    return refuse('That is not a purchases file. Download a CSV from Budget to see the columns it expects.');
  }

  const checked = checkPurchases(built.map((b) => b.purchase), 'refuse');
  if (!checked.ok) {
    const m = /^Purchase (\d+): (.*)$/.exec(checked.error);
    return refuse(m ? `Row ${built[Number(m[1]) - 1]?.row ?? m[1]}: ${m[2]}` : checked.error);
  }

  const list = existing.slice();
  const at = new Map(existing.map((p, i) => [p.id, i]));
  let added = 0;
  let replaced = 0;
  for (const p of checked.purchases) {
    const i = at.get(p.id);
    if (i !== undefined) {
      list[i] = p;
      replaced++;
    } else {
      at.set(p.id, list.length);
      list.push(p);
      added++;
    }
  }
  if (list.length > MAX_PURCHASES_PER_BUILD) {
    return refuse(`This build would have ${list.length.toLocaleString('en-US')} purchases; it keeps at most ${MAX_PURCHASES_PER_BUILD.toLocaleString('en-US')}.`);
  }
  return { ok: true, purchases: list, added, replaced };
}
