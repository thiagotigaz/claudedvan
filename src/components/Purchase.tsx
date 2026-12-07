/**
 * Recording what you bought (spec docs/specs/purchase-tracker.md §6.1): the Bought form that opens
 * in the card, the purchase rows under a line, and the 10 s "Saved · Undo" bar. The Budget page
 * uses it, and the build calendar reuses `PurchaseForm`. Everything the form decides is a pure
 * function below, so it is tested without a DOM.
 */
import { useEffect, useRef, useState } from 'react';
import { alternatives } from '../engine/catalog';
import type { PricedLine } from '../engine/compose';
import { swapItem, PHASES, type PhaseId, type Recipe } from '../engine/types';
import { undoWindow, type UndoWindow } from '../builds/undo';
import { usd } from '../model/format';
import { addPurchase, removePurchase, updatePurchase, type Purchase } from '../purchases/store';
import type { LineSummary } from '../purchases/summary';
import { store as storeOf, swapLabel } from './Buy';
import { useMedia } from './useMedia';

const EPS = 1e-9;
const cents = (x: number) => Math.round(x * 100) / 100;
/** A quantity as text, without float dust ("2.2999999" becomes "2.3"). */
const num = (x: number) => String(Math.round(x * 1e6) / 1e6);
const money = (x: number) => cents(x).toFixed(2);
const parse = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));

/** Today as YYYY-MM-DD, in the browser's own time zone. */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-03" as "Dec 3". */
export function dateText(date: string): string {
  const [, m, d] = date.split('-');
  return `${MONTHS[Number(m) - 1] ?? ''} ${Number(d)}`.trim();
}

/** What the form holds. Numbers stay text while typing; `draftFrom` reads them. */
export interface FormState {
  name: string;
  phase: PhaseId;
  /** the catalog item chosen in Option; empty for something not on the list */
  item: string;
  qty: string;
  paid: string;
  /** once Paid is typed by hand, it stops following qty × price */
  paidEdited: boolean;
  store: string;
  date: string;
  note: string;
}

/** A new purchase of a line: what is left to buy, at the planned price, today. */
export function formDefaults(s: Pick<LineSummary, 'line' | 'bought' | 'phase'>, day: string): FormState {
  const left = Math.max(0, s.line.qty - s.bought);
  const qty = left > EPS ? left : 1; // fully bought: "Add" starts at one more
  return { name: '', phase: s.phase, item: s.line.item, qty: num(qty), paid: money(qty * s.line.price), paidEdited: false, store: '', date: day, note: '' };
}

/** Something not on the list. */
export function extraDefaults(phase: PhaseId, day: string): FormState {
  return { name: '', phase, item: '', qty: '1', paid: '', paidEdited: true, store: '', date: day, note: '' };
}

/** The form filled in from a saved purchase, to edit it. */
export function formFrom(p: Purchase): FormState {
  return { name: p.name ?? '', phase: p.phase, item: p.item ?? '', qty: num(p.qty), paid: money(p.paid), paidEdited: true, store: p.store ?? '', date: p.date, note: p.note ?? '' };
}

/** Paid follows qty × price until it has been typed by hand. `price` is null where there is no plan price. */
export function repriced(f: FormState, price: number | null): FormState {
  const q = parse(f.qty);
  if (f.paidEdited || price === null || !(q > 0)) return f;
  return { ...f, paid: money(q * price) };
}

/** The first thing wrong with the form, in plain words, or null. */
export function formError(f: FormState, named: boolean): string | null {
  if (named && !f.name.trim()) return 'Give it a name.';
  if (!(parse(f.qty) > 0)) return 'Quantity must be more than 0.';
  if (!(parse(f.paid) >= 0)) return 'Enter what you paid, like 12.50.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return 'Pick a date.';
  return null;
}

/** The purchase to store. A plan line keeps its `line` (the asked id) whatever Option was picked; an extra has a name instead. */
export function draftFrom(f: FormState, line: Pick<PricedLine, 'asked'> | null): Omit<Purchase, 'id'> {
  const d: Omit<Purchase, 'id'> = { phase: f.phase, qty: parse(f.qty), paid: cents(parse(f.paid)), date: f.date };
  if (line) {
    d.line = line.asked;
    d.item = f.item;
  } else if (f.name.trim()) d.name = f.name.trim();
  if (f.store.trim()) d.store = f.store.trim();
  if (f.note.trim()) d.note = f.note.trim();
  return d;
}

/**
 * A saved purchase after the form: its id, `line` and kind stay. `choosable` is true when Option was
 * on the form (the line is still in the plan); otherwise the purchase keeps the `item` it had.
 */
export function editedFrom(p: Purchase, f: FormState, choosable: boolean): Purchase {
  const d = draftFrom(f, p.line === undefined ? null : { asked: p.line });
  if (p.line !== undefined && !choosable) {
    if (p.item !== undefined) d.item = p.item;
    else delete d.item;
  }
  return { ...d, id: p.id };
}

/** The recipe with the swap a saved Option needs, or null when the line's item stays as it is (same as the dropdown). */
export function swapFor(recipe: Recipe, line: Pick<PricedLine, 'asked' | 'item'>, item: string): Recipe | null {
  return item && item !== line.item ? swapItem(recipe, line.asked, item) : null;
}

/** Store chips: the store of the option's link first, then the last three stores used in this build. */
export function storeChips(link: string | undefined, purchases: Purchase[]): string[] {
  const out = (link && storeOf(link)?.name) || '';
  const chips = out ? [out] : [];
  const recent: string[] = [];
  for (let i = purchases.length - 1; i >= 0 && recent.length < 3; i--) {
    const s = purchases[i].store;
    if (s && s !== out && !recent.includes(s)) recent.push(s);
  }
  return [...chips, ...recent];
}

/** A line's status: nothing, "2 of 5 sheets · $139.98", "Bought · $139.98" ("6 of 5 …" when more than needed was bought). */
export function statusText(s: Pick<LineSummary, 'line' | 'bought' | 'spent' | 'status'>): string {
  if (s.status === 'to-buy') return '';
  if (s.status === 'bought' && s.bought <= s.line.qty + EPS) return `Bought · ${usd(s.spent)}`;
  return `${num(s.bought)} of ${num(s.line.qty)} ${s.line.unit} · ${usd(s.spent)}`;
}

/** One purchase as a short row: "Dec 3 · Home Depot · 2 · $139.98". */
export function rowText(p: Purchase): string {
  return [p.name, dateText(p.date), p.store, num(p.qty), usd(p.paid)].filter(Boolean).join(' · ');
}

/** What `purchase_recorded` calls it. */
export function kindOf(p: Pick<Purchase, 'line' | 'item'>): 'plan' | 'other' | 'extra' {
  if (p.line === undefined) return 'extra';
  return p.item !== undefined && p.item !== p.line ? 'other' : 'plan';
}

/** True when a new purchase leaves some of the line still to buy. */
export function isPartial(qty: number, lineQty: number, alreadyBought: number): boolean {
  return qty + alreadyBought < lineQty - EPS;
}

export type Edit = { kind: 'add'; draft: Omit<Purchase, 'id'> } | { kind: 'update'; purchase: Purchase } | { kind: 'remove'; id: string };

/** The build's list after an edit, through the store's own checks; or the store's message when it refuses. */
export function applyEdit(list: Purchase[], e: Edit): { ok: true; list: Purchase[] } | { ok: false; message: string } {
  const s = { v: 1 as const, builds: { b: list } };
  const r = e.kind === 'add' ? addPurchase(s, 'b', e.draft) : e.kind === 'update' ? updatePurchase(s, 'b', e.purchase) : removePurchase(s, 'b', e.id);
  return r.ok ? { ok: true, list: r.store.builds.b ?? [] } : { ok: false, message: r.error.message };
}

/** What Undo puts back: the list as it was, and the recipe too when the save swapped an option. */
export interface Snapshot {
  label: 'Saved' | 'Deleted';
  list: Purchase[];
  recipe?: Recipe;
}

/** The 10 s Undo window for saves and deletes. `restore` is called with the snapshot when Undo is tapped in time. */
export function useUndoBar(restore: (s: Snapshot) => void) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const win = useRef<UndoWindow<Snapshot> | null>(null);
  if (!win.current) win.current = undoWindow<Snapshot>(() => {}, setSnap);
  useEffect(() => () => win.current?.flush(), []);
  return {
    snap,
    start: (s: Snapshot) => win.current?.start(s),
    undo: () => {
      const s = win.current?.undo();
      if (s) restore(s);
    },
  };
}

export function UndoBar({ snap, onUndo }: { snap: Snapshot | null; onUndo: () => void }) {
  if (!snap) return null;
  return (
    <div className="undobar" role="status">
      <span>{snap.label} ·</span>
      <button type="button" onClick={onUndo}>Undo</button>
    </div>
  );
}

/** The purchases of a line (or the extras), one short row each; tap one to edit it. */
export function PurchaseRows({ list, onOpen }: { list: Purchase[]; onOpen: (p: Purchase) => void }) {
  if (!list.length) return null;
  return (
    <ul className="prows">
      {list.map((p) => (
        <li key={p.id}>
          <button type="button" className="prow" onClick={() => onOpen(p)} aria-label={`Edit: ${rowText(p)}`}>
            {rowText(p)}
            {p.line !== undefined && p.item !== undefined && p.item !== p.line && <span className="tag"> other option</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export interface PurchaseFormProps {
  initial: FormState;
  /** the plan line being bought; none for something not on the list or a purchase no longer in the plan */
  line?: PricedLine;
  /** ask for a Name (something not on the list) */
  named?: boolean;
  /** every purchase of this build, for the store chips */
  purchases: Purchase[];
  /** saves the form: returns what went wrong, or null when it was saved */
  onSave: (f: FormState) => string | null;
  onDelete?: () => void;
  onCancel: () => void;
}

/** The Bought form: Option, Qty, Store chips, Paid with Save, and the date and note folded. */
export function PurchaseForm({ initial, line, named = false, purchases, onSave, onDelete, onCancel }: PurchaseFormProps) {
  const phone = useMedia('(max-width: 640px)');
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const alts = line ? alternatives(line.asked) : [];
  const alt = alts.find((a) => a.id === f.item);
  const chips = storeChips(alt?.link ?? line?.catalog?.link, purchases);
  const [other, setOther] = useState(f.store !== '' && !chips.includes(f.store));
  const priceOf = (item: string) => (line ? alts.find((a) => a.id === item)?.price ?? line.price : null);
  const set = (patch: Partial<FormState>) => setF((cur) => repriced({ ...cur, ...patch }, priceOf(patch.item ?? cur.item)));
  const q = parse(f.qty);
  const step = (by: number) => set({ qty: num(Math.max(0, (q > 0 ? q : 0) + by)) });

  return (
    <form
      className="pform"
      onSubmit={(e) => {
        e.preventDefault();
        const bad = formError(f, named);
        setErr(bad ?? onSave(f) ?? '');
      }}
    >
      {named && (
        <label className="pf-row">
          <span>Name</span>
          <input value={f.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} autoFocus />
        </label>
      )}
      {(named || !line) && (
        <label className="pf-row">
          <span>Phase</span>
          <select value={f.phase} onChange={(e) => set({ phase: e.target.value as PhaseId })}>
            {PHASES.map((ph) => (
              <option key={ph.id} value={ph.id}>{ph.name}</option>
            ))}
          </select>
        </label>
      )}
      {alts.length > 1 && (
        <label className="pf-row">
          <span>Option</span>
          <select value={f.item} onChange={(e) => set({ item: e.target.value })}>
            {alts.map((a) => (
              <option key={a.id} value={a.id}>{swapLabel(a, a.id === line?.asked, phone)}</option>
            ))}
          </select>
        </label>
      )}
      <div className="pf-row">
        <span>Qty</span>
        <div className="pf-qty">
          <button type="button" aria-label="One less" disabled={!(q > 1)} onClick={() => step(-1)}>−</button>
          <input inputMode="decimal" value={f.qty} aria-label="Quantity" onChange={(e) => set({ qty: e.target.value })} onFocus={(e) => e.target.select()} />
          {line && <span className="muted">{line.unit}</span>}
          <button type="button" aria-label="One more" onClick={() => step(1)}>+</button>
        </div>
      </div>
      <div className="pf-row">
        <span>Store</span>
        <div className="pf-chips" role="group" aria-label="Store">
          {chips.map((c) => (
            <button type="button" key={c} className="chip" aria-pressed={!other && f.store === c} onClick={() => { setOther(false); set({ store: f.store === c ? '' : c }); }}>{c}</button>
          ))}
          <button type="button" className="chip" aria-pressed={other} onClick={() => { if (!other) set({ store: '' }); setOther(!other); }}>Other</button>
          {other && <input value={f.store} maxLength={40} aria-label="Store name" onChange={(e) => set({ store: e.target.value })} autoFocus />}
        </div>
      </div>
      <div className="pf-row">
        <label className="pf-paid">
          <span>Paid $</span>
          <input inputMode="decimal" enterKeyHint="done" value={f.paid} onChange={(e) => set({ paid: e.target.value, paidEdited: true })} onFocus={(e) => e.target.select()} />
        </label>
        <button type="submit" className="pf-save">Save</button>
      </div>
      <details className="pf-more">
        <summary>{f.date === today() ? 'Today' : dateText(f.date)} · {f.note ? 'Note' : 'Add a note'}</summary>
        <label className="pf-row">
          <span>Date</span>
          <input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} />
        </label>
        <label className="pf-row">
          <span>Note</span>
          <input value={f.note} maxLength={140} onChange={(e) => set({ note: e.target.value })} />
        </label>
      </details>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="pf-end">
        <button type="button" onClick={onCancel}>Cancel</button>
        {onDelete && <button type="button" onClick={onDelete}>Delete</button>}
      </div>
    </form>
  );
}
