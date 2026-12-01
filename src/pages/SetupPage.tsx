import { useMemo, useState } from 'react';
import { ahPerDay } from '../engine/energy';
import { choicesFor, compose, sanitizeRecipe, valuesFor, withModule, type Project } from '../engine/compose';
import { SLOTS, type ParamDef, type Recipe, type Value } from '../engine/types';
import { usd } from '../model/format';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';

function ParamInput({ k, def, value, changed, onChange }: { k: string; def: ParamDef; value: Value; changed: boolean; onChange: (v: Value | undefined) => void }) {
  return (
    <label className={`param${changed ? ' changed' : ''}`} title={def.note}>
      <span className="plabel">
        {def.label}
        {def.kind !== 'choice' && <em className={`src ${def.source}`}>{def.source}</em>}
      </span>
      {def.kind === 'choice' ? (
        <select id={`param-${k}`} value={String(value)} onChange={(e) => onChange(e.target.value === def.value ? undefined : e.target.value)}>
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

export function SetupPage({ recipe, setRecipe, project }: { recipe: Recipe; setRecipe: (r: Recipe) => void; project: Project }) {
  const [json, setJson] = useState('');
  const [msg, setMsg] = useState('');
  const setValue = (key: string, v: Value | undefined) => {
    const values = { ...recipe.values };
    if (v === undefined) delete values[key];
    else values[key] = v;
    setRecipe({ ...recipe, values });
  };

  // price of the whole build with each alternative in each slot; the name and progress do not change prices
  const priceKey = JSON.stringify([recipe.van, recipe.modules, recipe.values, recipe.swaps]);
  const prices = useMemo(() => {
    const m = new Map<string, number>();
    for (const slot of SLOTS) {
      for (const def of choicesFor(slot.id)) m.set(`${slot.id}:${def.id}`, compose(withModule(recipe, slot.id, def.id)).totals.now);
      if (!slot.required) m.set(`${slot.id}:`, compose(withModule(recipe, slot.id, undefined)).totals.now);
    }
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceKey]);
  const samplePrices = useMemo(() => new Map(RECIPES.map((r) => [r.id, compose(r).totals.now])), []);
  const total = project.totals.now;
  const van = project.van;
  const vanValues = valuesFor(van.id, van.params, recipe.values);
  const estimates = Object.entries(van.params).filter(([, d]) => d.source === 'estimate');
  const sample = RECIPES.find((r) => r.id === recipe.id);
  const changedCount = Object.keys(recipe.values).filter((k) => sample?.values[k] !== recipe.values[k]).length;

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
  const importJson = () => {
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
            <input className="titleinput" value={recipe.name} onChange={(e) => setRecipe({ ...recipe, name: e.target.value })} aria-label="Build name" />
          </h1>
          <p className="lede">
            Pick a van and one module for each part of the build. Steps, 3D, cut list and budget all follow. Prices on each
            option are for the whole build with that option.
          </p>
        </div>
        <dl className="totals">
          <div><dt>Build, now</dt><dd>{usd(total)}</dd></div>
          <div><dt>Plus {recipe.contingency}% spare</dt><dd>{usd(total + project.totals.contingency)}</dd></div>
          <div><dt>Bought later</dt><dd>{usd(project.totals.later)}</dd></div>
          <div><dt>Steps</dt><dd>{project.steps.length}</dd></div>
        </dl>
      </div>

      <section className="card">
        <h2>Start from a sample</h2>
        <div className="samples">
          {RECIPES.map((r) => (
            <button key={r.id} type="button" className={`sample${r.id === recipe.id ? ' on' : ''}`} onClick={() => setRecipe({ ...structuredClone(r), done: recipe.done })}>
              <strong>{r.name}</strong>
              <span>{r.blurb}</span>
              <span className="mono">{usd(samplePrices.get(r.id) ?? 0)}</span>
            </button>
          ))}
        </div>
        {sample && changedCount > 0 && (
          <p className="sub">
            {changedCount} {changedCount === 1 ? 'value differs' : 'values differ'} from the sample.{' '}
            <button type="button" onClick={() => setRecipe({ ...structuredClone(sample), done: recipe.done })}>Reset to the sample</button>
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
        <div className="samples">
          {VANS.map((v) => (
            <button key={v.id} type="button" className={`sample${v.id === recipe.van ? ' on' : ''}`} onClick={() => setRecipe({ ...recipe, van: v.id })}>
              <strong>{v.name}</strong>
              <span>{v.blurb}</span>
            </button>
          ))}
        </div>
        <details>
          <summary>Shell dimensions, bare steel <span className="muted">· {estimates.length} still estimates</span></summary>
          <p className="sub">Measure each estimate on the real van, type it in, and it is used everywhere.</p>
          <div className="paramgrid">
            {Object.entries(van.params).map(([k, def]) => (
              <ParamInput key={k} k={`${van.id}.${k}`} def={def} value={vanValues[k]} changed={recipe.values[`${van.id}.${k}`] !== undefined} onChange={(v) => setValue(`${van.id}.${k}`, v)} />
            ))}
          </div>
        </details>
      </section>

      {SLOTS.map((slot) => {
        const chosen = recipe.modules[slot.id];
        const options = choicesFor(slot.id);
        const m = project.modules.find((x) => x.slot === slot.id);
        return (
          <section key={slot.id} className="card">
            <h2>{slot.name}</h2>
            <div className="options">
              {options.map((def) => {
                const price = prices.get(`${slot.id}:${def.id}`) ?? 0;
                return (
                  <label key={def.id} className={`option${chosen === def.id ? ' on' : ''}`}>
                    <input type="radio" name={slot.id} checked={chosen === def.id} onChange={() => setRecipe(withModule(recipe, slot.id, def.id))} />
                    <span className="oname">{def.name}</span>
                    <span className="oprice mono">{chosen === def.id ? usd(price) : delta(price, total)}</span>
                    <span className="oblurb">{def.blurb}</span>
                  </label>
                );
              })}
              {!slot.required && (
                <label className={`option${!chosen ? ' on' : ''}`}>
                  <input type="radio" name={slot.id} checked={!chosen} onChange={() => setRecipe(withModule(recipe, slot.id, undefined))} />
                  <span className="oname">None</span>
                  <span className="oprice mono">{!chosen ? usd(total) : delta(prices.get(`${slot.id}:`) ?? 0, total)}</span>
                  <span className="oblurb">Leave this out of the build.</span>
                </label>
              )}
            </div>
            {m && Object.keys(m.def.params).length > 0 && (
              <details>
                <summary>Options for {m.def.name}</summary>
                <div className="paramgrid">
                  {Object.entries(m.def.params).map(([k, def]) => {
                    const key = `${m.def.id}.${k}`;
                    return <ParamInput key={key} k={key} def={def} value={m.values[k]} changed={recipe.values[key] !== undefined} onChange={(v) => setValue(key, v)} />;
                  })}
                </div>
              </details>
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
        <p className="sub">A build is a small piece of JSON: the van, the modules and the values you changed. Copy it to share, paste one to load it.</p>
        <div className="sharebar">
          <button type="button" onClick={exportJson}>Copy as JSON</button>
          <button type="button" onClick={importJson} disabled={!json.trim()}>Load pasted JSON</button>
          <label className="inline">
            Spare money
            <input type="number" min={0} max={50} value={recipe.contingency} onChange={(e) => setRecipe({ ...recipe, contingency: Number(e.target.value) || 0 })} />%
          </label>
          {msg && <span className="muted">{msg}</span>}
        </div>
        <textarea className="json" value={json} onChange={(e) => setJson(e.target.value)} placeholder="Paste a build here" rows={8} spellCheck={false} />
      </section>
    </main>
  );
}
