import { Fragment, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { compareChangedParams, track } from '../analytics';
import { compareBuilds } from '../compare/diff';
import { buildFacts, glance } from '../compare/facts';
import { loadPicks, MAX_COLS, savePicks, type Col, type ColKind, type Picks } from '../compare/picks';
import type { Cell, Row, Section } from '../compare/rows';
import type { Project } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { usd } from '../model/format';
import { LayoutMap, planMap, unionFrame } from './LayoutMap';
import { projectOf } from './MyBuilds';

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

function RowView({ row, plain }: { row: Row; plain: boolean }) {
  return (
    <div className={`cmp-row${row.same ? '' : ' diff'}${plain ? ' only' : ''}`} role="row">
      {plain ? <div className="cmp-label" aria-hidden="true" /> : <div className="cmp-label" role="rowheader">{row.label}</div>}
      {row.cells.map((c, i) => <CellView key={i} cell={c} delta={row.delta?.[i]} letter={LETTERS[i]} list={!plain} />)}
    </div>
  );
}

function SectionView({ s, differ, open, onToggle }: { s: Section; differ: boolean; open: boolean; onToggle: () => void }) {
  const rows = differ && HIDE_SAME.has(s.id) ? s.rows.filter((r) => !r.same) : s.rows;
  const body = rows.length ? rows.map((r) => <RowView key={r.id} row={r} plain={s.id === 'only'} />) : <p className="cmp-same muted">All the same</p>;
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
export function CompareBuilds({ options, project }: { options: PickOption[]; project: Project }) {
  const phone = usePhone();
  const [picks, setPicks] = useState<Picks>(() =>
    loadPicks(memory(), options.map((o) => ({ kind: o.kind, id: o.id, recipeId: o.recipe.id }))),
  );
  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const [planOf, setPlanOf] = useState(0);

  useEffect(() => {
    track('compare_opened', { source: 'tab', builds: picks.cols.length });
    // once, when the tab opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const optionOf = (c: Col) => options.find((o) => o.kind === c.kind && o.id === c.id) ?? options[0];

  // Only the shown columns compose; your own build is already composed by Setup.
  const shown = useMemo(
    () => picks.cols.map((c) => {
      const o = optionOf(c);
      return { o, project: o.kind === 'current' ? project : projectOf(o.recipe) ?? project };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picks.cols, options, project],
  );

  const sections = useMemo<Section[]>(
    () => [...glance(shown.map((b) => buildFacts(b.project))), ...compareBuilds(shown.map((b) => ({ recipe: b.o.recipe, project: b.project })))],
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
              <h4>{LETTERS[planAt]} · {shown[planAt].o.name}</h4>
              {mapOf(planAt)}
            </div>
          </div>
        ) : (
          <div className="cmp-maps">
            {shown.map((b, i) => (
              <div key={i}>
                <h4>{LETTERS[i]} · {b.o.name}</h4>
                {mapOf(i)}
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
