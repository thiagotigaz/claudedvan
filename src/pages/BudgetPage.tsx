import { Fragment, useMemo, useRef, useState } from 'react';
import { purchaseRecordedParams, purchasesFileParams, track } from '../analytics';
import { CATALOG } from '../engine/catalog';
import type { PricedLine, Project } from '../engine/compose';
import { BACKUP_DAYS, backupDue, readBackups } from '../builds/file';
import { PHASES, swapItem, type PhaseId, type Recipe } from '../engine/types';
import { usd } from '../model/format';
import { summarize, type LineSummary, type Summary } from '../purchases/summary';
import type { Purchase } from '../purchases/store';
import { MAX_CSV_BYTES, csvFileName, purchasesCsv, readPurchasesCsv, shoppingListCsv } from '../purchases/csv';
import { BuyButton, PriceStatus, SwapSelect } from '../components/Buy';
import {
  PurchaseForm,
  PurchaseRows,
  UndoBar,
  applyEdit,
  dateText,
  draftFrom,
  editedFrom,
  extraDefaults,
  formDefaults,
  formFrom,
  isPartial,
  kindOf,
  statusText,
  swapFor,
  today,
  useUndoBar,
  type Edit,
  type FormState,
  type Snapshot,
} from '../components/Purchase';
import { downloadBuildFile } from '../components/MyBuilds';
import { useCatalogDetails } from '../components/useCatalogDetails';
import { useMedia } from '../components/useMedia';
import { useStored } from '../components/useStored';

type Group = 'step' | 'category';
type Show = 'todo' | 'bought' | 'all';
interface View {
  find: string;
  show: Show;
}
/** What is being edited: a new purchase of a line, one already saved, or something not on the list. */
type Open = { k: 'new'; item: string } | { k: 'edit'; id: string } | { k: 'extra' } | null;

const SHOWS: [Show, string][] = [['todo', 'To buy'], ['bought', 'Bought'], ['all', 'All']];
const phaseName = (id: PhaseId) => PHASES.find((ph) => ph.id === id)?.name ?? 'Other';

const SHORT_PHASE: Record<PhaseId, string> = { prep: 'Prep', floor: 'Floor', rough: 'Rough-in', close: 'Close', furniture: 'Furniture', finish: 'Finish' };

/** Over or under the plan in words: "$420 over", "$130 under", or "right on plan" at 0. */
export function overUnder(diff: number): string {
  const d = Math.round(diff * 100) / 100;
  if (d > 0) return `${usd(Math.abs(d))} over`;
  if (d < 0) return `${usd(Math.abs(d))} under`;
  return 'right on plan';
}

export interface PhaseRow {
  id: PhaseId;
  name: string;
  planned: number;
  spent: number;
  left: number;
  /** positive is over the plan, negative is under */
  diff: number;
}

/** One row per phase, in build order: the numbers of this build, or of what is bought later. */
export function phaseRows(summary: Summary, later: boolean): PhaseRow[] {
  return PHASES.map((ph) => {
    const t = summary.phases[ph.id][later ? 'later' : 'build'];
    return { id: ph.id, name: SHORT_PHASE[ph.id], planned: t.planned, spent: t.spent, left: t.left, diff: t.diff };
  });
}

/** The stored view can be anything a past version or a hand edit left there. */
function cleanView(v: unknown): View {
  const o = (v ?? {}) as Partial<View>;
  return { find: typeof o.find === 'string' ? o.find.slice(0, 80) : '', show: o.show === 'todo' || o.show === 'bought' ? o.show : 'all' };
}

/** `localStorage`, or a stand-in that holds nothing when the browser blocks it. */
function browserStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    return localStorage;
  } catch {
    return { getItem: () => null, setItem: () => undefined };
  }
}

/** Hand a CSV to the browser as a file to save. */
function saveCsv(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Ask the browser to keep this storage, once, on the first purchase saved here (spec open question 3). */
function askToKeepStorage() {
  try {
    if (localStorage.getItem('camper-workbench.persist-asked') !== null) return;
    localStorage.setItem('camper-workbench.persist-asked', '1');
    void navigator.storage?.persist?.();
  } catch {
    // no storage or no permission: the purchase is saved either way
  }
}

/**
 * The shopping list for this build: every catalog item the modules need, priced and merged,
 * in the order you need to buy it, with what you bought against each line. Prices come from
 * data/catalog.csv; purchases are recorded here, in this browser, with this build.
 */
export function BudgetPage({
  project,
  setRecipe,
  readOnly = false,
  purchases,
  setPurchases,
  buildId,
}: {
  project: Project;
  setRecipe: (r: Recipe) => void;
  readOnly?: boolean;
  purchases: Purchase[];
  setPurchases: (list: Purchase[]) => void;
  /** the open build's id: its last download day is kept under it */
  buildId: string;
}) {
  const details = useCatalogDetails();
  // when each build was last downloaded, for the reminder line
  const [backups, setBackups] = useState(() => readBackups(browserStorage()));
  const [group, setGroup] = useState<Group>('step');
  const [later, setLater] = useState(false);
  const [stored, setView] = useStored<View>('camper-workbench.budget-view', { find: '', show: 'all' });
  const view = cleanView(stored);
  const [open, setOpen] = useState<Open>(null);
  const phone = useMedia('(max-width: 640px)');
  // the "CSV ▾" menu on phones, and what the last import said when it was refused
  const [csvMenu, setCsvMenu] = useState(false);
  const [csvNotice, setCsvNotice] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const { bom, steps, stepIndex, totals } = project;
  const summary = useMemo(() => summarize(project, purchases), [project, purchases]);
  const undo = useUndoBar((s) => {
    setPurchases(s.list);
    if (s.recipe) setRecipe(s.recipe);
  });
  const shown = bom.filter((l) => !!l.later === later);
  const needle = view.find.trim().toLowerCase();
  const sum = (l: PricedLine) => summary.lines.get(l.item) as LineSummary;

  const lineShown = (l: PricedLine) => {
    const st = sum(l).status;
    if (view.show === 'todo' ? st === 'bought' : view.show === 'bought' ? st === 'to-buy' : false) return false;
    return !needle || `${l.name} ${l.for ?? ''} ${details?.[l.item]?.spec ?? ''} ${l.catalog?.category ?? ''}`.toLowerCase().includes(needle);
  };
  const noteShown = (p: Purchase) => !needle || `${p.name ?? ''} ${p.store ?? ''} ${p.note ?? ''}`.toLowerCase().includes(needle);
  const extras = later || view.show === 'todo' ? [] : summary.extras.filter(noteShown);
  const gone = later || view.show === 'todo' ? [] : summary.gone.filter(noteShown);

  const byName = new Map<string, { lines: PricedLine[]; extras: Purchase[] }>();
  const at = (k: string) => {
    let g = byName.get(k);
    if (!g) byName.set(k, (g = { lines: [], extras: [] }));
    return g;
  };
  for (const l of shown.filter(lineShown)) {
    at(group === 'category' ? (l.catalog?.category ?? 'Other') : phaseName(steps[stepIndex.get(l.step) ?? 0]?.phase)).lines.push(l);
  }
  for (const p of extras) at(group === 'category' ? 'Not on the list' : phaseName(p.phase)).extras.push(p);
  const groups = [...byName];
  // by phase, the sections follow the order of the build
  if (group === 'step') groups.sort((a, b) => PHASES.findIndex((ph) => ph.name === a[0]) - PHASES.findIndex((ph) => ph.name === b[0]));

  const whole = later ? summary.whole.later : summary.whole.build;

  /** Run an edit through the store's checks; on success close the form and open the Undo bar. */
  const commit = (e: Edit, label: Snapshot['label'], swap: Recipe | null = null): string | null => {
    const r = applyEdit(purchases, e);
    if (!r.ok) return r.message;
    if (swap) setRecipe(swap);
    setPurchases(r.list);
    undo.start({ label, list: purchases, ...(swap ? { recipe: project.recipe } : {}) });
    setOpen(null);
    return null;
  };
  const recorded = (draft: Omit<Purchase, 'id'>, partial: boolean) => {
    askToKeepStorage();
    track('purchase_recorded', purchaseRecordedParams(kindOf(draft), partial));
  };
  const saveNew = (s: LineSummary) => (f: FormState) => {
    const draft = draftFrom(f, s.line);
    const err = commit({ kind: 'add', draft }, 'Saved', swapFor(project.recipe, s.line, f.item));
    if (!err) recorded(draft, isPartial(draft.qty, s.line.qty, s.bought));
    return err;
  };
  const saveExtra = (f: FormState) => {
    const draft = draftFrom(f, null);
    const err = commit({ kind: 'add', draft }, 'Saved');
    if (!err) recorded(draft, false);
    return err;
  };
  const saveEdit = (p: Purchase, choosable: boolean) => (f: FormState) => commit({ kind: 'update', purchase: editedFrom(p, f, choosable) }, 'Saved');
  const remove = (p: Purchase) => () => {
    commit({ kind: 'remove', id: p.id }, 'Deleted');
  };

  const download = (action: 'export' | 'list') => {
    setCsvMenu(false);
    const name = csvFileName(project.recipe.name, action === 'export' ? 'purchases' : 'shopping-list', today());
    saveCsv(name, action === 'export' ? purchasesCsv(project, purchases) : shoppingListCsv(project, summary));
    track('purchases_file', purchasesFileParams(action));
  };
  /** Read the chosen file; a bad one says why, a good one asks once and then shows the Undo bar. */
  const importFile = async (file: File | undefined) => {
    if (!file) return;
    setCsvNotice('');
    // one byte past the limit is enough for the reader to say "too big"
    const text = await file.slice(0, MAX_CSV_BYTES + 1).text();
    const r = readPurchasesCsv(text, project, purchases);
    track('purchases_file', purchasesFileParams('import', r.ok));
    if (!r.ok) return setCsvNotice(r.error);
    const total = r.added + r.replaced;
    if (total === 0) return setCsvNotice('There are no purchases in that file.');
    if (!window.confirm(`Add ${total} purchases to “${project.recipe.name}”? ${r.replaced} of them replace ones already here.`)) return;
    setPurchases(r.purchases);
    undo.start({ label: 'Saved', list: purchases });
    setOpen(null);
  };
  const csvButtons = (
    <>
      <button type="button" style={phone ? { minHeight: 44 } : undefined} onClick={() => download('export')}>Download CSV</button>
      <button type="button" style={phone ? { minHeight: 44 } : undefined} onClick={() => download('list')}>Download shopping list</button>
      {!readOnly && (
        <button
          type="button"
          style={phone ? { minHeight: 44 } : undefined}
          onClick={() => {
            setCsvMenu(false);
            fileInput.current?.click();
          }}
        >
          Import CSV
        </button>
      )}
    </>
  );

  const editing = open?.k === 'edit' ? purchases.find((p) => p.id === open.id) : undefined;
  const firstPhase = PHASES.find((ph) => steps.some((st) => st.phase === ph.id && !project.recipe.done?.includes(st.id)))?.id ?? PHASES[0].id;
  const nameOf = (p: Purchase) => CATALOG.find((c) => c.id === (p.item ?? p.line))?.name ?? p.line ?? 'Item';

  /** A purchase with no plan line (not on the list, or no longer in the plan) as a table row, and its form when open. */
  const extraRow = (p: Purchase, isGone: boolean) => (
    <Fragment key={p.id}>
      <tr className={open?.k === 'edit' && open.id === p.id ? 'hasform' : ''}>
        <td className="name">
          <strong className="small">{isGone ? nameOf(p) : p.name}</strong>
          <div className="tags">
            <span className="tag">{isGone ? 'no longer in the plan' : 'not on the list'}</span>
          </div>
        </td>
        <td className="num" data-label="Qty">{p.qty}</td>
        <td className="num" data-label="Each" />
        <td className="num" data-label="Total">{usd(p.paid)}</td>
        <td data-label="Store">
          <div className="storecell">
            {p.store && <span className="small">{p.store}</span>}
            {!readOnly && <button type="button" className="mini" onClick={() => setOpen({ k: 'edit', id: p.id })}>Edit</button>}
          </div>
        </td>
        <td className="small" data-label="Bought on">{dateText(p.date)}</td>
      </tr>
      {editing?.id === p.id && (
        <tr className="pformrow">
          <td colSpan={6}>
            <PurchaseForm initial={formFrom(p)} named={!isGone} purchases={purchases} onSave={saveEdit(p, !isGone)} onDelete={remove(p)} onCancel={() => setOpen(null)} />
          </td>
        </tr>
      )}
    </Fragment>
  );

  const table = (rows: PricedLine[], more: Purchase[]) => (
    <div className="tablewrap stack">
      <table className="fixed">
        <colgroup>
          <col style={{ width: '32%' }} />
          <col style={{ width: '9%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '8%' }} />
          <col style={{ width: '19%' }} />
          <col style={{ width: '24%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Item</th>
            <th className="num">Qty</th>
            <th className="num">Each</th>
            <th className="num">Total</th>
            <th>Store</th>
            <th>Needed at</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const st = steps[stepIndex.get(r.step) ?? 0];
            const s = sum(r);
            const status = statusText(s);
            const adding = open?.k === 'new' && open.item === r.item;
            const mine = editing && s.purchases.some((p) => p.id === editing.id) ? editing : undefined;
            return (
              <Fragment key={r.item}>
                <tr className={`${s.status === 'bought' ? 'done' : ''} ${adding || mine ? 'hasform' : ''}`}>
                  <td className="name">
                    <strong className="small">{r.name}</strong>
                    <div className="muted small">{r.for ?? details?.[r.item]?.spec}</div>
                    <div className="tags">
                      {r.catalog && <PriceStatus status={r.catalog.priceStatus} checked={r.catalog.checked} />}
                      {r.item !== r.asked && <span className="tag">swapped</span>}
                    </div>
                    {status && <div className="pstatus">{status}</div>}
                    <PurchaseRows list={s.purchases} onOpen={(p) => !readOnly && setOpen({ k: 'edit', id: p.id })} />
                    {!readOnly && <SwapSelect line={r} onSwap={(asked, to) => setRecipe(swapItem(project.recipe, asked, to))} />}
                  </td>
                  <td className="num" data-label="Qty">{r.qty} {r.unit}</td>
                  <td className="num" data-label="Each">{usd(r.price)}</td>
                  <td className="num" data-label="Total">{usd(r.total)}</td>
                  <td data-label="Store">
                    <div className="storecell">
                      <BuyButton item={r.catalog} compact />
                      {!readOnly && (
                        <button type="button" className={`boughtbtn${s.status === 'bought' ? ' quiet' : ''}`} onClick={() => setOpen(adding ? null : { k: 'new', item: r.item })}>
                          {s.status === 'bought' ? 'Add' : 'Bought'}
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="small" data-label="Needed at">
                    <a href={`#build/${r.step}`}>{(stepIndex.get(r.step) ?? 0) + 1}. {st?.title}</a>
                  </td>
                </tr>
                {(adding || mine) && !readOnly && (
                  <tr className="pformrow">
                    <td colSpan={6}>
                      {mine ? (
                        <PurchaseForm
                          key={mine.id}
                          initial={{ ...formFrom(mine), item: mine.item ?? r.item }}
                          line={r}
                          purchases={purchases}
                          onSave={saveEdit(mine, true)}
                          onDelete={remove(mine)}
                          onCancel={() => setOpen(null)}
                        />
                      ) : (
                        <PurchaseForm key={r.item} initial={formDefaults(s, today())} line={r} purchases={purchases} onSave={saveNew(s)} onCancel={() => setOpen(null)} />
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {more.map((p) => extraRow(p, false))}
        </tbody>
      </table>
    </div>
  );

  return (
    <main className="page">
      <h1>Budget</h1>
      <p className="lede">
        Everything this build needs, priced, in the order you buy it. Quantities come from the modules: board counts from the cut
        list, wire from the length of every run. Mark what you buy. Purchases stay in this browser, with this build; download a CSV
        or the build file to keep a copy.
      </p>
      {!readOnly && backupDue(backups, buildId, purchases.length, new Date()) && (
        <p className="mb-note" role="status">
          <span>This build's purchases haven't been downloaded in {BACKUP_DAYS} days. Download the build file to keep a copy.</span>
          <button
            type="button"
            className="mini"
            onClick={() => {
              downloadBuildFile(project.recipe, buildId, purchases);
              setBackups(readBackups(browserStorage()));
            }}
          >
            Download
          </button>
        </p>
      )}

      <dl className="totals budgettotals">
        <div><dt>Planned</dt><dd>{usd(whole.planned)}</dd></div>
        {!later && <div><dt>Plus {project.recipe.contingency}% spare</dt><dd>{usd(whole.planned + totals.contingency)}</dd></div>}
        <div><dt>Spent</dt><dd>{usd(whole.spent)}</dd></div>
        <div><dt>Left to buy</dt><dd>{usd(whole.left)}</dd></div>
        <div>
          <dt>Expected</dt>
          <dd>
            {usd(whole.expected)}{' '}
            <span className={`overunder ${whole.diff > 0 ? 'over' : whole.diff < 0 ? 'under' : ''}`}>{overUnder(whole.diff)}</span>
          </dd>
        </div>
      </dl>

      <div className="filters">
        <input
          type="search"
          className="search"
          placeholder="Find an item"
          aria-label="Find"
          value={view.find}
          maxLength={80}
          onChange={(e) => setView({ ...view, find: e.target.value })}
        />
        <div role="group" aria-label="Show">
          {SHOWS.map(([id, label]) => (
            <button key={id} type="button" className={view.show === id ? 'active' : ''} onClick={() => setView({ ...view, show: id })}>{label}</button>
          ))}
        </div>
        <div role="group" aria-label="Now or later">
          <button type="button" className={!later ? 'active' : ''} onClick={() => setLater(false)}>This build</button>
          <button type="button" className={later ? 'active' : ''} onClick={() => setLater(true)}>Bought later</button>
        </div>
        <div role="group" aria-label="Group by">
          <button type="button" className={group === 'step' ? 'active' : ''} onClick={() => setGroup('step')}>By phase</button>
          <button type="button" className={group === 'category' ? 'active' : ''} onClick={() => setGroup('category')}>By category</button>
        </div>
      </div>

      <div className="pextra">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {!readOnly && <button type="button" onClick={() => setOpen(open?.k === 'extra' ? null : { k: 'extra' })}>Add something not on the list</button>}
          {phone ? (
            <button type="button" style={{ minHeight: 44 }} aria-haspopup="true" aria-expanded={csvMenu} onClick={() => setCsvMenu(!csvMenu)}>CSV ▾</button>
          ) : (
            csvButtons
          )}
        </div>
        {phone && csvMenu && (
          <div role="group" aria-label="CSV" style={{ display: 'grid', gap: 8 }}>
            {csvButtons}
          </div>
        )}
        {!readOnly && (
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            aria-label="Import CSV"
            hidden
            onChange={(e) => {
              const input = e.currentTarget;
              void importFile(input.files?.[0]).finally(() => {
                input.value = '';
              });
            }}
          />
        )}
        {csvNotice && <p className="small" role="alert">{csvNotice}</p>}
        {!readOnly && open?.k === 'extra' && (
          <PurchaseForm key="extra" initial={extraDefaults(firstPhase, today())} named purchases={purchases} onSave={saveExtra} onCancel={() => setOpen(null)} />
        )}
      </div>

      {group === 'step' && (
        <div className="phasetable">
          <table>
            <thead>
              <tr>
                <th>Phase</th>
                <th className="num">Planned</th>
                <th className="num">Spent</th>
                <th className="num">Left</th>
              </tr>
            </thead>
            <tbody>
              {phaseRows(summary, later).map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.name}</th>
                  <td className="num">{usd(r.planned)}</td>
                  <td className="num">{usd(r.spent)}</td>
                  <td className="num">{usd(r.left)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {groups.map(([name, g]) => {
        const sectionPlanned = g.lines.reduce((s, r) => s + r.total, 0);
        const sectionSpent = g.lines.reduce((s, r) => s + sum(r).spent, 0) + g.extras.reduce((s, p) => s + p.paid, 0);
        return (
          <section key={name}>
            <h2>
              {name} <span className="subtotal">spent {usd(sectionSpent)} of {usd(sectionPlanned)}</span>
            </h2>
            {table(g.lines, g.extras)}
          </section>
        );
      })}

      {gone.length > 0 && (
        <section>
          <h2>No longer in the plan</h2>
          <div className="tablewrap stack">
            <table className="fixed">
              <colgroup>
                <col style={{ width: '32%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '19%' }} />
                <col style={{ width: '24%' }} />
              </colgroup>
              <tbody>{gone.map((p) => extraRow(p, true))}</tbody>
            </table>
          </div>
        </section>
      )}

      <UndoBar snap={undo.snap} onUndo={undo.undo} />
    </main>
  );
}
