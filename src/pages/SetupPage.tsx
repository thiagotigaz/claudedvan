import { memo, useCallback, type Dispatch, type SetStateAction, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CompareBuilds, type Build } from '../components/CompareBuilds';
import { LayoutMap } from '../components/LayoutMap';
import { groupOf, groupSlots, type GroupId } from '../components/slotGroups';
import { recipeKey, whatIfs, type Summary } from '../components/whatIf';
import { ahPerDay } from '../engine/energy';
import { choicesFor, compose, sanitizeRecipe, valuesFor, withModule, type Project } from '../engine/compose';
import { shareHash } from '../engine/share';
import { SLOTS, type ParamDef, type Recipe, type Value } from '../engine/types';
import { usd } from '../model/format';
import { RECIPES } from '../recipes';
import { vanGroups } from '../vans';

const VAN_GROUPS = vanGroups();

/** Short link text for a source URL: its hostname, or "source" if it isn't a parseable URL. */
function refHost(ref: string): string {
  try {
    return new URL(ref).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
}

function ParamInput({ k, def, value, changed, onChange, readOnly = false }: { k: string; def: ParamDef; value: Value; changed: boolean; onChange: (v: Value | undefined) => void; readOnly?: boolean }) {
  return (
    <label className={`param${changed ? ' changed' : ''}`} title={def.note}>
      <span className="plabel">
        {def.label}
        {def.kind !== 'choice' && <em className={`src ${def.source}`}>{def.source}</em>}
        {def.kind !== 'choice' && def.ref && (
          <a
            className="srcref"
            href={def.ref}
            target="_blank"
            rel="noopener noreferrer"
            title={`Source for ${def.label}: ${def.ref}`}
            aria-label={`Source for ${def.label}`}
          >
            {refHost(def.ref)} ↗
          </a>
        )}
      </span>
      {def.kind === 'choice' ? (
        <select id={`param-${k}`} value={String(value)} disabled={readOnly} onChange={(e) => onChange(e.target.value === def.value ? undefined : e.target.value)}>
          {def.choices.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      ) : (
        <input
          id={`param-${k}`}
          type="number"
          step={def.step ?? 0.25}
          value={Number(value)}
          min={def.min ?? 0}
          max={def.max}
          disabled={readOnly}
          onChange={(e) => {
            // an empty or half-typed field is not a value yet; keep the last good one
            if (e.target.value.trim() === '') return;
            const v = Number(e.target.value);
            if (Number.isFinite(v) && v >= (def.min ?? 0) && v <= (def.max ?? Infinity)) onChange(v === def.value ? undefined : v);
          }}
        />
      )}
    </label>
  );
}

/** What every module draws in a day, grouped by name, for the energy budget the checks use. */
function EnergyTable({ project }: { project: Project }) {
  const rows = new Map<string, { watts: number; hours: number; ah: number; n: number }>();
  for (const l of project.loads) {
    const r = rows.get(l.label) ?? { watts: l.watts, hours: l.hoursPerDay, ah: 0, n: 0 };
    r.ah += ahPerDay(l);
    r.n += 1;
    rows.set(l.label, r);
  }
  const total = [...rows.values()].reduce((s, r) => s + r.ah, 0);
  return (
    <details>
      <summary>Power use per day <span className="muted">· {Math.round(total)} Ah at 12V</span></summary>
      <div className="tablewrap">
        <table>
          <thead>
            <tr><th>Load</th><th className="num">Watts</th><th className="num">Hours a day</th><th className="num">Ah a day</th></tr>
          </thead>
          <tbody>
            {[...rows].sort((a, b) => b[1].ah - a[1].ah).map(([label, r]) => (
              <tr key={label}>
                <td>{label}{r.n > 1 ? ` x ${r.n}` : ''}</td>
                <td className="num">{Math.round(r.watts)}</td>
                <td className="num">{r.hours}</td>
                <td className="num">{r.ah < 10 ? r.ah.toFixed(1) : Math.round(r.ah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const delta = (a: number, b: number) => {
  const d = Math.round(a - b);
  return d === 0 ? 'same' : d > 0 ? `+${usd(d)}` : `−${usd(-d)}`;
};

/** A small piece of page state kept in this browser. Storage can be missing; the page works without it. */
function useStored<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? init : (JSON.parse(raw) as T);
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      // private window or storage full: keep it for this visit only
    }
  }, [key, v]);
  return [v, setV];
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Fact = { text: string; cls: string; title?: string };

/** A few chips, the rest folded into "+n more" with the full list on hover. */
function Chips({ items, max = 3 }: { items: Fact[]; max?: number }) {
  const rest = items.slice(max);
  return (
    <>
      {items.slice(0, max).map((f, i) => <span key={i} className={`fact ${f.cls}`} title={f.title}>{f.text}</span>)}
      {rest.length > 0 && <span className="fact" title={rest.map((f) => f.text).join('\n')}>+{rest.length} more</span>}
    </>
  );
}

/**
 * What picking an option means besides the price: the steps its module brings, how many of them
 * cut through the van's steel, and the checks it would break or clear compared with the build as it is.
 */
function OptionFacts({ s, base, moduleId, chosen }: { s?: Summary; base: Summary; moduleId?: string; chosen: boolean }) {
  if (!s) return null;
  const own = moduleId ? s.byModule.get(moduleId) : undefined;
  const items: Fact[] = [];
  if (own) items.push({ text: plural(own.steps, 'step'), cls: '', title: 'Steps this module adds to the build order' });
  else if (!chosen && s.steps !== base.steps) items.push({ text: `${s.steps > base.steps ? '+' : '−'}${plural(Math.abs(s.steps - base.steps), 'step')}`, cls: '' });
  if (own && own.holes.length) items.push({ text: plural(own.holes.length, 'hole-cutting step'), cls: 'hole', title: `Cuts through the van's steel:\n${own.holes.join('\n')}` });
  if (!chosen) {
    const same = (a: { id: string; status: string }, b: { id: string; status: string }) => a.id === b.id && a.status === b.status;
    for (const c of s.bad) if (!base.bad.some((x) => same(x, c))) items.push({ text: `${c.status === 'fail' ? 'fails' : 'warns'}: ${c.label}`, cls: c.status, title: `${c.value}. ${c.detail}` });
    for (const p of s.problems) if (!base.problems.includes(p)) items.push({ text: p, cls: 'fail' });
    for (const c of base.bad) if (!s.bad.some((x) => x.id === c.id)) items.push({ text: `clears: ${c.label}`, cls: 'clear', title: `${c.value} now. ${c.detail}` });
  }
  if (!items.length) return null;
  return <span className="ofacts"><Chips items={items} /></span>;
}

type SlotDef = (typeof SLOTS)[number];
interface SlotProps {
  slot: SlotDef;
  chosen?: string;
  m?: Project['modules'][number];
  /** keys of this module's options that differ from their defaults, comma separated */
  changed: string;
  options: Map<string, Summary>;
  base: Summary;
  setModule: (slot: SlotDef['id'], id: string | undefined) => void;
  setValue: (key: string, v: Value | undefined) => void;
  /** a shared build is only shown: every control that edits the build is disabled */
  readOnly: boolean;
}

const sameValues = (a: Record<string, Value> = {}, b: Record<string, Value> = {}) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};
/** A card only redraws when its own module, its prices or its facts change, so typing in one field stays quick. */
const sameCard = (a: SlotProps, b: SlotProps) =>
  a.slot === b.slot && a.chosen === b.chosen && a.changed === b.changed && a.options === b.options && a.base === b.base &&
  a.setModule === b.setModule && a.setValue === b.setValue && a.readOnly === b.readOnly && a.m?.def === b.m?.def && sameValues(a.m?.values, b.m?.values);

/** One slot: its options with price and facts, and the chosen module's own options. */
const SlotCard = memo(function SlotCard({ slot, chosen, m, changed, options, base, setModule, setValue, readOnly }: SlotProps) {
  const isChanged = changed.split(',');
  const row = (id: string | undefined, name: string, blurb: string) => {
    const s = options.get(`${slot.id}:${id ?? ''}`);
    const on = chosen === id;
    return (
      <label key={id ?? ''} className={`option${on ? ' on' : ''}`}>
        <input type="radio" name={slot.id} checked={on} disabled={readOnly} onChange={() => setModule(slot.id, id)} />
        <span className="oname">{name}</span>
        <span className="oprice mono">{s ? (on ? usd(s.now) : delta(s.now, base.now)) : ''}</span>
        <span className="oblurb">{blurb}</span>
        <OptionFacts s={s} base={base} moduleId={id} chosen={on} />
      </label>
    );
  };
  return (
    <section className="card slotcard" id={`slot-${slot.id}`}>
      <h3>{slot.name}</h3>
      <div className="options">
        {choicesFor(slot.id).map((def) => row(def.id, def.name, def.blurb))}
        {!slot.required && row(undefined, 'None', 'Leave this out of the build.')}
      </div>
      {m && Object.keys(m.def.params).length > 0 && (
        <details>
          <summary>Options for {m.def.name}</summary>
          <div className="paramgrid">
            {Object.entries(m.def.params).map(([k, def]) => {
              const key = `${m.def.id}.${k}`;
              return <ParamInput key={key} k={key} def={def} value={m.values[k]} changed={isChanged.includes(key)} onChange={(v) => setValue(key, v)} readOnly={readOnly} />;
            })}
          </div>
        </details>
      )}
    </section>
  );
}, sameCard);

export function SetupPage({ recipe, setRecipe, project, readOnly = false }: { recipe: Recipe; setRecipe: (r: Recipe) => void; project: Project; readOnly?: boolean }) {
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState('');
  const [mode, setMode] = useStored<'pick' | 'compare'>('camper-workbench.setup.mode', 'pick');
  const [closed, setClosed] = useStored<GroupId[]>('camper-workbench.setup.closed', []);
  // the latest recipe, so the setters below keep one identity and the slot cards can skip redraws
  const latest = useRef(recipe);
  useLayoutEffect(() => {
    latest.current = recipe;
  });
  const setValue = useCallback((key: string, v: Value | undefined) => {
    if (readOnly) return;
    const r = latest.current;
    const values = { ...r.values };
    if (v === undefined) delete values[key];
    else values[key] = v;
    setRecipe({ ...r, values });
  }, [setRecipe, readOnly]);
  const setModule = useCallback((slot: SlotDef['id'], id: string | undefined) => {
    if (readOnly) return;
    setRecipe(withModule(latest.current, slot, id));
  }, [setRecipe, readOnly]);

  // The whole build with each alternative in each slot: about one compose per option. It runs on a
  // deferred copy of the recipe, so a number field takes the keystroke first and the prices follow.
  // The key leaves out the name, the spare money and progress, which change none of it.
  const deferred = useDeferredValue(recipe);
  const key = recipeKey(deferred);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const what = useMemo(() => whatIfs(deferred), [key]);
  const stale = recipeKey(recipe) !== key;
  const samples = useMemo<Build[]>(() => RECIPES.map((r) => ({ id: r.id, recipe: r, project: compose(r) })), []);
  const builds = useMemo<Build[]>(() => [{ id: 'current', recipe, project }, ...samples], [recipe, project, samples]);

  const total = project.totals.now;
  const van = project.van;
  const vanValues = valuesFor(van.id, van.params, recipe.values);
  const estimates = Object.entries(van.params).filter(([, d]) => d.source === 'estimate');
  const sample = RECIPES.find((r) => r.id === recipe.id);
  const changedCount = Object.keys(recipe.values).filter((k) => sample?.values[k] !== recipe.values[k]).length;
  const groups = groupSlots();
  const fails = project.checks.filter((c) => c.status === 'fail').length;
  const warns = project.checks.filter((c) => c.status === 'warn').length;

  const toggle = (id: GroupId) => setClosed((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  // a click on the floor plan opens the slot's section and scrolls to it
  const jump = useCallback((slot: string) => {
    const gid = groupOf(slot);
    setClosed((c) => (c.includes(gid) ? c.filter((x) => x !== gid) : c));
    setTimeout(() => document.getElementById(`slot-${slot}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  }, [setClosed]);

  const exportJson = async () => {
    const text = JSON.stringify(recipe, null, 2);
    setJson(text);
    try {
      await navigator.clipboard.writeText(text);
      setMsg('Copied to the clipboard.');
    } catch {
      setMsg('Select the text below and copy it.');
    }
  };
  const copyLink = async () => {
    const link = window.location.origin + window.location.pathname + window.location.search + shareHash(recipe);
    try {
      await navigator.clipboard.writeText(link);
      setMsg('Link copied.');
    } catch {
      // no clipboard (insecure page or denied): show the link so it can be copied by hand
      setJson(link);
      setMsg('Select the link below and copy it.');
    }
  };
  const importJson = () => {
    if (readOnly) return;
    try {
      const parsed = JSON.parse(json) as Partial<Recipe>;
      if (!parsed.van || !parsed.modules) throw new Error('missing van or modules');
      const r = sanitizeRecipe(parsed, recipe);
      setRecipe(r);
      setMsg(`Loaded "${r.name}".`);
    } catch (e) {
      setMsg(`That is not a recipe: ${(e as Error).message}`);
    }
  };

  return (
    <main className="page setup">
      <div className="setuphead">
        <div>
          <h1>
            <input className="titleinput" value={recipe.name} onChange={(e) => setRecipe({ ...recipe, name: e.target.value })} aria-label="Build name" readOnly={readOnly} />
          </h1>
          <p className="lede">
            Pick a van and one module for each part of the build. Steps, 3D, cut list and budget all follow. Each option shows the
            whole build's price with it, the steps it brings, how many of them cut holes in the van's steel, and any check it
            would break or clear.
          </p>
        </div>
        <dl className="totals">
          <div><dt>Build, now</dt><dd>{usd(total)}</dd></div>
          <div><dt>Plus {recipe.contingency}% spare</dt><dd>{usd(total + project.totals.contingency)}</dd></div>
          <div><dt>Bought later</dt><dd>{usd(project.totals.later)}</dd></div>
          <div><dt>Steps</dt><dd>{project.steps.length}</dd></div>
        </dl>
        <div className="modebar" role="tablist" aria-label="Setup mode">
          <button type="button" role="tab" aria-selected={mode === 'pick'} className={mode === 'pick' ? 'active' : ''} onClick={() => setMode('pick')}>Pick modules</button>
          <button type="button" role="tab" aria-selected={mode === 'compare'} className={mode === 'compare' ? 'active' : ''} onClick={() => setMode('compare')}>Compare builds</button>
        </div>
      </div>

      {mode === 'compare' ? (
        <CompareBuilds builds={builds} />
      ) : (
        <div className="setupgrid">
          <aside className="card setupmap">
            <h2>
              Floor plan
              <span className={`subtotal${fails ? ' failing' : ''}`}>{fails > 0 ? `${plural(fails, 'check')} failing` : warns > 0 ? plural(warns, 'warning') : 'all checks pass'}</span>
            </h2>
            <LayoutMap project={project} onPick={jump} />
            <p className="sub muted small">Seen from above, rear doors at the bottom. Click a footprint to jump to its slot.</p>
          </aside>

          <div className={`setupmain${stale ? ' stale' : ''}`}>
            <section className="card">
              <h2>Start from a sample</h2>
              <div className="samples">
                {samples.map(({ recipe: r, project: p }) => (
                  <button key={r.id} type="button" className={`sample${r.id === recipe.id ? ' on' : ''}`} disabled={readOnly} onClick={() => setRecipe({ ...structuredClone(r), done: recipe.done })}>
                    <strong>{r.name}</strong>
                    <span>{r.blurb}</span>
                    <span className="mono">{usd(p.totals.now)}</span>
                  </button>
                ))}
              </div>
              {sample && changedCount > 0 && (
                <p className="sub">
                  {changedCount} {changedCount === 1 ? 'value differs' : 'values differ'} from the sample.{' '}
                  <button type="button" disabled={readOnly} onClick={() => setRecipe({ ...structuredClone(sample), done: recipe.done })}>Reset to the sample</button>
                </p>
              )}
            </section>

            {project.problems.length > 0 && (
              <section className="card problems">
                <h2>Problems</h2>
                <ul>{project.problems.map((x) => <li key={x}>{x}</li>)}</ul>
              </section>
            )}

            <section className="card">
              <h2>Van</h2>
              <div className="vangroups">
                {VAN_GROUPS.map((m) => (
                  <div key={m.make} className="vanmake">
                    <h3>{m.make}</h3>
                    {m.wheelbases.map((w) => (
                      <div key={w.wheelbase} className="vanwheelbase">
                        <h4>{w.wheelbase}&quot; wheelbase</h4>
                        <div className="samples">
                          {w.vans.map((v) => (
                            <button key={v.id} type="button" className={`sample${v.id === recipe.van ? ' on' : ''}`} disabled={readOnly} onClick={() => setRecipe({ ...recipe, van: v.id })}>
                              <strong>{v.roof}</strong>
                              <span className="vanname">{v.name}</span>
                              <span>{v.blurb}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <details>
                <summary>Shell dimensions, bare steel <span className="muted">· {estimates.length} still estimates</span></summary>
                <p className="sub">Measure each estimate on the real van, type it in, and it is used everywhere.</p>
                <div className="paramgrid">
                  {Object.entries(van.params).map(([k, def]) => (
                    <ParamInput key={k} k={`${van.id}.${k}`} def={def} value={vanValues[k]} changed={recipe.values[`${van.id}.${k}`] !== undefined} onChange={(v) => setValue(`${van.id}.${k}`, v)} readOnly={readOnly} />
                  ))}
                </div>
              </details>
            </section>

            {groups.map((g) => {
              const open = !closed.includes(g.id);
              const picked = g.slots.map((s) => project.modules.find((m) => m.slot === s.id)?.def.name).filter(Boolean);
              return (
                <section key={g.id} className={`sgroup${open ? ' open' : ''}`} id={`group-${g.id}`}>
                  <h2 className="sgroup-head">
                    <button type="button" aria-expanded={open} aria-controls={`groupbody-${g.id}`} onClick={() => toggle(g.id)}>
                      <span className="chev" aria-hidden="true" />
                      <span className="gname">{g.name}</span>
                      <span className="gcount mono">{picked.length} of {g.slots.length}</span>
                      <span className="gsum">{open ? g.note : picked.length ? picked.join(' · ') : 'nothing picked'}</span>
                    </button>
                  </h2>
                  {open && (
                    <div className="sgroup-body" id={`groupbody-${g.id}`}>
                      {g.slots.map((slot) => (
                        <SlotCard
                          key={slot.id}
                          slot={slot}
                          chosen={recipe.modules[slot.id]}
                          m={project.modules.find((x) => x.slot === slot.id)}
                          changed={Object.keys(recipe.values).filter((k) => k.startsWith(`${recipe.modules[slot.id]}.`)).join(',')}
                          options={what.options}
                          base={what.base}
                          setModule={setModule}
                          setValue={setValue}
                          readOnly={readOnly}
                        />
                      ))}
                    </div>
                  )}
                </section>
              );
            })}

            <section className="card">
              <h2>Checks</h2>
              <ul className="checks">
                {project.checks.map((c) => (
                  <li key={c.id} className={c.status}>
                    <span className="pip" aria-label={c.status} />
                    <span className="name">{c.label}</span>
                    <span className="val">{c.value}</span>
                    <span className="detail">{c.detail}</span>
                  </li>
                ))}
              </ul>
              {project.loads.length > 0 && <EnergyTable project={project} />}
            </section>

            <section className="card">
              <h2>Share this build</h2>
              <p className="sub">A build is a small piece of JSON: the van, the modules and the values you changed. Copy a link anyone can open to see it, or copy the JSON and paste one to load it. A link leaves out your finished steps and any swapped parts.</p>
              <div className="sharebar">
                <button type="button" onClick={copyLink}>Copy share link</button>
                <button type="button" onClick={exportJson}>Copy as JSON</button>
                <button type="button" onClick={importJson} disabled={readOnly || !json.trim()}>Load pasted JSON</button>
                <label className="inline">
                  Spare money
                  <input type="number" min={0} max={50} value={recipe.contingency} disabled={readOnly} onChange={(e) => setRecipe({ ...recipe, contingency: Number(e.target.value) || 0 })} />%
                </label>
                {msg && <span className="muted">{msg}</span>}
              </div>
              <textarea className="json" value={json} onChange={(e) => setJson(e.target.value)} placeholder="Paste a build here" rows={8} spellCheck={false} />
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
