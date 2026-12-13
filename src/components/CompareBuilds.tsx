import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { compareChangedParams, track } from '../analytics';
import { compareBuilds } from '../compare/diff';
import { buildFacts, glance } from '../compare/facts';
import { loadPicks, MAX_COLS, recipeOn, savePicks, startWith, type Available, type Col, type ColKind, type Picks } from '../compare/picks';
import { vanGroups } from '../vans';
import type { Cell, Row, Section } from '../compare/rows';
import type { Project } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { usd } from '../model/format';
import { LayoutMap, planMap, unionFrame } from './LayoutMap';
import { projectOf } from './MyBuilds';

/** How Compare was opened, and the columns to start with when a button (not the tab) opened it. */
export interface CompareEntry {
  source: 'tab' | 'address' | 'my_builds' | 'explore';
  cols?: Col[];
}

/** A build the pickers offer. Names and recipes only: nothing is composed until a column shows it. */
export interface PickOption {
  kind: Exclude<ColKind, 'link'>;
  id: string;
  name: string;
  recipe: Recipe;
  /** shown under this heading in the pickers; builds without one come first */
  group?: string;
}

const LETTERS = ['A', 'B', 'C'] as const;
/** Sections that show "All the same" instead of rows when "Only what differs" is on and nothing differs. */
const HIDE_SAME = new Set(['parts', 'options', 'store', 'lines', 'checks', 'finishes']);
/** Sections that are always open and have no fold. */
const PLAIN = new Set(['glance', 'phase', 'only']);
/** Sections whose fold shows how many rows differ. */
const COUNTED = new Set(['parts', 'options', 'store', 'checks', 'finishes']);

const keyOf = (x: { kind: string; id: string }) => `${x.kind}:${x.id}`;

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => undefined };
  }
}

/** Below 640 px, the phone layout (spec §8.1). */
function usePhone(): boolean {
  const query = '(max-width: 639px)';
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setPhone(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return phone;
}

const signed = (d: number) => `${d > 0 ? '+' : '−'}${usd(Math.abs(d))}`;

function CellView({ cell, delta, letter, list }: { cell: Cell; delta: number | undefined; letter: string; list: boolean }) {
  const cls = ['cmp-cell', cell.status ? `st-${cell.status}` : '', cell.none ? 'none' : ''].filter(Boolean).join(' ');
  return (
    <div className={cls} role="cell">
      <span className="cmp-letter" aria-hidden="true">{letter}</span>
      <span className={cell.swatch ? 'cmp-line' : cell.money !== undefined ? 'mono' : undefined}>
        {cell.swatch && <span className="cmp-swatch" style={{ background: cell.swatch }} aria-hidden="true" />}
        {cell.swatch ? <span>{cell.text}</span> : cell.text}
      </span>
      {cell.approx && <small className="muted">approximate colour</small>}
      {!!delta && <span className="cmp-delta mono">{signed(delta)}</span>}
      {list && !!cell.list?.length && (
        <details className="cmp-listing">
          <summary>{cell.list.length} {cell.list.length === 1 ? 'item' : 'items'}</summary>
          <ul className="cmp-list">{cell.list.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

/** What the Van row needs to be a picker: each column's van and what picking one does. */
interface VanPick {
  ids: string[];
  onPick: (column: number, vanId: string) => void;
}

const VAN_GROUPS = vanGroups();

/** The Van row's cell: a `<select>` of every van, grouped by make (16 px, so a phone doesn't zoom in on it). */
function VanCell({ i, value, onPick }: { i: number; value: string; onPick: (column: number, vanId: string) => void }) {
  return (
    <div className="cmp-cell cmp-vancell" role="cell">
      <span className="cmp-letter" aria-hidden="true">{LETTERS[i]}</span>
      <select className="cmp-van" aria-label={`Van for build ${LETTERS[i]}`} value={value} onChange={(e) => onPick(i, e.target.value)}>
        {VAN_GROUPS.map((m) => (
          <optgroup key={m.make} label={m.make}>
            {m.wheelbases.flatMap((w) => w.vans).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

function RowView({ row, plain, van }: { row: Row; plain: boolean; van?: VanPick }) {
  const picker = row.id === 'van' && van;
  return (
    <div className={`cmp-row${row.same ? '' : ' diff'}${plain ? ' only' : ''}`} role="row">
      {plain ? <div className="cmp-label" aria-hidden="true" /> : <div className="cmp-label" role="rowheader">{row.label}</div>}
      {row.cells.map((c, i) => (picker ? <VanCell key={i} i={i} value={picker.ids[i]} onPick={picker.onPick} /> : <CellView key={i} cell={c} delta={row.delta?.[i]} letter={LETTERS[i]} list={!plain} />))}
    </div>
  );
}

function SectionView({ s, differ, open, onToggle, van }: { s: Section; differ: boolean; open: boolean; onToggle: () => void; van: VanPick }) {
  const rows = differ && HIDE_SAME.has(s.id) ? s.rows.filter((r) => !r.same) : s.rows;
  const body = rows.length ? rows.map((r) => <RowView key={r.id} row={r} plain={s.id === 'only'} van={s.id === 'glance' ? van : undefined} />) : <p className="cmp-same muted">All the same</p>;
  if (PLAIN.has(s.id)) {
    return (
      <section className="cmp-sec">
        <h3 className="cmp-title">{s.name}</h3>
        <div role="table" aria-label={s.name}>{body}</div>
      </section>
    );
  }
  const count = s.rows.filter((r) => !r.same).length;
  return (
    <section className={`cmp-sec cmp-sec-${s.id}`}>
      <h3 className="cmp-title">
        <button type="button" className="cmp-fold" aria-expanded={open} onClick={onToggle}>
          <span>{s.name}</span>
          {COUNTED.has(s.id) && <span className="muted cmp-count">{count} {count === 1 ? 'differs' : 'differ'}</span>}
          <span className="cmp-caret" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </button>
      </h3>
      {open && <div role="table" aria-label={s.name}>{body}</div>}
    </section>
  );
}

/** Two or three builds side by side: yours, your other saved builds, or the samples. */
export function CompareBuilds({ options, project, entry, onSave }: { options: PickOption[]; project: Project; entry?: CompareEntry; onSave?: (recipe: Recipe) => string | null }) {
  const phone = usePhone();
  const [picks, setPicks] = useState<Picks>(() => {
    const available: Available[] = options.map((o) => ({ kind: o.kind, id: o.id, recipeId: o.recipe.id }));
    const saved = loadPicks(memory(), available);
    return entry?.cols ? startWith(saved, entry.cols, available) : saved;
  });
  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const [planOf, setPlanOf] = useState(0);

  useEffect(() => {
    track('compare_opened', { source: entry?.source ?? 'tab', builds: picks.cols.length });
    // once, when the tab opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const optionOf = (c: Col) => options.find((o) => o.kind === c.kind && o.id === c.id) ?? options[0];

  // Only the shown columns compose; your own build is already composed by Setup, unless it is tried on another van.
  // `recipe` is the column's recipe on its van: the build's own modules and options, the van's own measurements.
  const shown = useMemo(
    () => picks.cols.map((c) => {
      const o = optionOf(c);
      const recipe = recipeOn(c, o.recipe);
      const moved = recipe !== o.recipe;
      return { o, recipe, moved, project: o.kind === 'current' && !moved ? project : projectOf(recipe) ?? project };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picks.cols, options, project],
  );

  const sections = useMemo<Section[]>(
    () => [...glance(shown.map((b) => buildFacts(b.project))), ...compareBuilds(shown.map((b) => ({ recipe: b.recipe, project: b.project })))],
    [shown],
  );

  // every floor plan at one scale, so a bigger bed looks bigger
  const plans = useMemo(() => shown.map((b) => planMap(b.project)), [shown]);
  const frame = useMemo(() => unionFrame(plans), [plans]);

  const n = picks.cols.length;
  const update = (next: Picks) => {
    setPicks(next);
    savePicks(memory(), next);
  };
  const change = (i: number, value: string) => {
    const o = options.find((x) => keyOf(x) === value);
    if (!o) return;
    update({ ...picks, cols: picks.cols.map((c, j) => (j === i ? { kind: o.kind, id: o.id } : c)) });
    track('compare_changed', compareChangedParams('build', { build: LETTERS[i], kind: o.kind }));
  };
  // the Van row: this column shows its build on another van (picking the build's own van clears it)
  const pickVan = (i: number, vanId: string) => {
    const col = picks.cols[i];
    const own = optionOf(col).recipe.van;
    const next: Col = vanId === own ? { kind: col.kind, id: col.id } : { kind: col.kind, id: col.id, van: vanId };
    update({ ...picks, cols: picks.cols.map((c, j) => (j === i ? next : c)) });
    track('compare_changed', compareChangedParams('van', { van: vanId }));
  };
  // "Save as a new build": the column's build on its van becomes a saved build, and the column shows that one
  const saveAs = (i: number) => {
    const b = shown[i];
    if (!onSave || !b.moved) return;
    const id = onSave(b.recipe);
    if (!id) return;
    update({ ...picks, cols: picks.cols.map((c, j) => (j === i ? { kind: 'saved', id } : c)) });
  };
  const add = () => {
    if (n >= MAX_COLS) return;
    const next = options.find((o) => !picks.cols.some((c) => keyOf(c) === keyOf(o))) ?? options[0];
    update({ ...picks, cols: [...picks.cols, { kind: next.kind, id: next.id }] });
    track('compare_changed', compareChangedParams('added', { build: LETTERS[n], kind: next.kind }));
  };
  const remove = (i: number) => {
    update({ ...picks, cols: picks.cols.filter((_, j) => j !== i) });
    track('compare_changed', compareChangedParams('removed', { build: LETTERS[i] }));
  };
  const setDiffer = (on: boolean) => {
    update({ ...picks, differ: on });
    track('compare_changed', compareChangedParams('differences', { on }));
  };

  const onVan = (b: { moved: boolean; project: Project }) => (b.moved ? ` · on ${b.project.van.name}` : '');
  const groups = [...new Set(options.map((o) => o.group ?? ''))];
  const planAt = Math.min(planOf, n - 1);
  const mapOf = (i: number) => (
    <LayoutMap project={shown[i].project} plan={plans[i]} frame={frame} title={`Floor plan of ${shown[i].o.name}`} />
  );

  return (
    <section className="card compare" style={{ '--n': n } as CSSProperties}>
      <h2>Compare builds</h2>
      <p className="sub muted">Rows that differ are marked. A price change under B or C is against A.</p>

      <div className="cmp-head">
        <div className="cmp-corner" aria-hidden="true" />
        {picks.cols.map((_, i) => (
          <div className="cmp-colhead" key={i}>
            <span className="cmp-chip" aria-hidden="true">{LETTERS[i]}</span>
            <select
              aria-label={`Build ${LETTERS[i]}`}
              value={keyOf(shown[i].o)}
              onChange={(e) => change(i, e.target.value)}
            >
              {groups.map((g) => {
                const list = options.filter((o) => (o.group ?? '') === g).map((o) => (
                  <option key={keyOf(o)} value={keyOf(o)}>{o.kind === 'current' ? `Your build: ${o.name}` : o.name}</option>
                ));
                return g ? <optgroup key={g} label={g}>{list}</optgroup> : <Fragment key="">{list}</Fragment>;
              })}
            </select>
            {i > 0 && (
              <button type="button" className="cmp-remove" aria-label={`Remove build ${LETTERS[i]}`} onClick={() => remove(i)}>✕</button>
            )}
            {shown[i].moved && (
              <div className="cmp-on">
                <span className="muted">on {shown[i].project.van.name}</span>
                {onSave && <button type="button" className="cmp-save" onClick={() => saveAs(i)}>Save as a new build</button>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="cmp-bar">
        <label className="cmp-differ">
          <input type="checkbox" checked={picks.differ} onChange={(e) => setDiffer(e.target.checked)} />
          <span>Only what differs</span>
        </label>
        {n < MAX_COLS && <button type="button" className="cmp-add" onClick={add}>+ Add a build</button>}
      </div>

      {sections.map((s) => (
        <SectionView
          key={s.id}
          s={s}
          differ={picks.differ}
          open={folds[s.id] ?? !phone}
          onToggle={() => setFolds((f) => ({ ...f, [s.id]: !(f[s.id] ?? !phone) }))}
          van={{ ids: shown.map((b) => b.project.van.id), onPick: pickVan }}
        />
      ))}

      <section className="cmp-sec">
        <h3 className="cmp-title">Floor plans</h3>
        {phone ? (
          <div className="cmp-maps one">
            {n > 1 && (
              <div className="cmp-chips" role="group" aria-label="Floor plan of">
                {shown.map((_, i) => (
                  <button key={i} type="button" className="cmp-chip btn" aria-pressed={i === planAt} onClick={() => setPlanOf(i)}>{LETTERS[i]}</button>
                ))}
              </div>
            )}
            <div>
              <h4>{LETTERS[planAt]} · {shown[planAt].o.name}{onVan(shown[planAt])}</h4>
              {mapOf(planAt)}
            </div>
          </div>
        ) : (
          <div className="cmp-maps">
            {shown.map((b, i) => (
              <div key={i}>
                <h4>{LETTERS[i]} · {b.o.name}{onVan(b)}</h4>
                {mapOf(i)}
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
