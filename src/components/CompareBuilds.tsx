import { Fragment, useState, type ReactNode } from 'react';
import type { Project } from '../engine/compose';
import { moduleById } from '../modules';
import type { Recipe } from '../engine/types';
import { usd } from '../model/format';
import { vanById } from '../vans';
import { LayoutMap, planMap, unionFrame } from './LayoutMap';
import { groupSlots } from './slotGroups';
import { summaryOf, type Summary } from './whatIf';

export interface Build {
  id: string;
  recipe: Recipe;
  project: Project;
  /** shown under this heading in the pickers; builds without one come first */
  group?: string;
}

interface Side {
  b: Build;
  name: string;
  s: Summary;
  spare: number;
}

const delta = (a: number, b: number, money = true) => {
  const d = Math.round(b - a);
  if (d === 0) return '';
  const v = money ? usd(Math.abs(d)) : String(Math.abs(d));
  return d > 0 ? `+${v}` : `−${v}`;
};

/** A list of check labels, or a dash. */
function List({ items, cls }: { items: string[]; cls?: string }) {
  if (!items.length) return <span className="muted">none</span>;
  return <ul className={`cmp-list ${cls ?? ''}`}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

/** Two builds side by side: the one open, your other saved builds, or the samples. */
export function CompareBuilds({ builds }: { builds: Build[] }) {
  const [aId, setA] = useState(builds[0].id);
  const [bId, setB] = useState(() => builds.find((x) => x.id !== builds[0].id && x.recipe.id !== builds[0].recipe.id)?.id ?? builds[1]?.id ?? builds[0].id);
  const pick = (id: string) => builds.find((x) => x.id === id) ?? builds[0];
  const side = (b: Build): Side => ({
    b,
    name: b.recipe.name,
    s: summaryOf(b.recipe, b.project),
    spare: b.project.totals.contingency,
  });
  const A = side(pick(aId));
  const B = side(pick(bId));
  const groups = groupSlots();
  // both maps at one scale, so a bigger bed looks bigger
  const planA = planMap(A.b.project);
  const planB = planMap(B.b.project);
  const frame = unionFrame([planA, planB]);
  const modName = (r: Recipe, slot: string) => {
    const id = r.modules[slot as keyof Recipe['modules']];
    return id ? moduleById(id)?.name ?? id : undefined;
  };
  const failing = (s: Summary, status: 'fail' | 'warn') => s.bad.filter((c) => c.status === status).map((c) => `${c.label}: ${c.value}`);
  const changed = (r: Recipe) => Object.keys(r.values).length;
  const select = (value: string, set: (v: string) => void, label: string) => (
    <label className="cmp-pick">
      <span className="muted">{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)}>
        {[...new Set(builds.map((x) => x.group ?? ''))].map((g) => {
          const options = builds.filter((x) => (x.group ?? '') === g).map((x) => <option key={x.id} value={x.id}>{x.id === 'current' ? `Your build: ${x.recipe.name}` : x.recipe.name}</option>);
          return g ? <optgroup key={g} label={g}>{options}</optgroup> : <Fragment key="">{options}</Fragment>;
        })}
      </select>
    </label>
  );
  const row = (label: string, a: ReactNode, b: ReactNode, diff: boolean, note?: string) => (
    <tr className={diff ? 'diff' : ''}>
      <th scope="row">{label}</th>
      <td>{a}</td>
      <td>{b}{note && <span className="cmp-delta mono"> {note}</span>}</td>
    </tr>
  );

  return (
    <section className="card compare">
      <h2>Compare two builds</h2>
      <p className="sub muted">Rows that differ are marked. The change on the right is B minus A.</p>
      <div className="cmp-pickers">
        {select(aId, setA, 'A')}
        {select(bId, setB, 'B')}
      </div>
      <div className="tablewrap">
        <table className="cmp-table">
          <thead>
            <tr><th scope="col">Slot</th><th scope="col">A</th><th scope="col">B</th></tr>
          </thead>
          <tbody>
            <tr className="cmp-group"><th colSpan={3} scope="colgroup">Totals</th></tr>
            {row('Build, now', <span className="mono">{usd(A.s.now)}</span>, <span className="mono">{usd(B.s.now)}</span>, Math.round(A.s.now) !== Math.round(B.s.now), delta(A.s.now, B.s.now))}
            {row('With spare money', <span className="mono">{usd(A.s.now + A.spare)}</span>, <span className="mono">{usd(B.s.now + B.spare)}</span>, Math.round(A.s.now + A.spare) !== Math.round(B.s.now + B.spare), delta(A.s.now + A.spare, B.s.now + B.spare))}
            {row('Bought later', <span className="mono">{usd(A.s.later)}</span>, <span className="mono">{usd(B.s.later)}</span>, Math.round(A.s.later) !== Math.round(B.s.later), delta(A.s.later, B.s.later))}
            {row('Steps', <span className="mono">{A.s.steps}</span>, <span className="mono">{B.s.steps}</span>, A.s.steps !== B.s.steps, delta(A.s.steps, B.s.steps, false))}
            {row('Holes in the body', <List items={A.s.holes} />, <List items={B.s.holes} />, A.s.holes.join() !== B.s.holes.join())}
            {row('Checks that fail', <List items={failing(A.s, 'fail')} cls="fail" />, <List items={failing(B.s, 'fail')} cls="fail" />, failing(A.s, 'fail').join() !== failing(B.s, 'fail').join())}
            {row('Checks that warn', <List items={failing(A.s, 'warn')} cls="warn" />, <List items={failing(B.s, 'warn')} cls="warn" />, failing(A.s, 'warn').join() !== failing(B.s, 'warn').join())}
            {(A.s.problems.length > 0 || B.s.problems.length > 0) && row('Problems', <List items={A.s.problems} cls="fail" />, <List items={B.s.problems} cls="fail" />, true)}

            <tr className="cmp-group"><th colSpan={3} scope="colgroup">Van</th></tr>
            {row('Van', vanById(A.b.recipe.van).name, vanById(B.b.recipe.van).name, A.b.recipe.van !== B.b.recipe.van)}
            {row('Values changed', <span className="mono">{changed(A.b.recipe)}</span>, <span className="mono">{changed(B.b.recipe)}</span>, JSON.stringify(A.b.recipe.values) !== JSON.stringify(B.b.recipe.values))}

            {groups.map((g) => (
              <Group key={g.id} name={g.name}>
                {g.slots.map((slot) => {
                  const a = modName(A.b.recipe, slot.id);
                  const b = modName(B.b.recipe, slot.id);
                  if (!a && !b) return null;
                  return <tr key={slot.id} className={a !== b ? 'diff' : ''}><th scope="row">{slot.name}</th><td>{a ?? <span className="muted">none</span>}</td><td>{b ?? <span className="muted">none</span>}</td></tr>;
                })}
              </Group>
            ))}
          </tbody>
        </table>
      </div>
      <div className="cmp-maps">
        <div><h3>A · {A.name}</h3><LayoutMap project={A.b.project} plan={planA} frame={frame} title={`Floor plan of ${A.name}`} /></div>
        <div><h3>B · {B.name}</h3><LayoutMap project={B.b.project} plan={planB} frame={frame} title={`Floor plan of ${B.name}`} /></div>
      </div>
    </section>
  );
}

function Group({ name, children }: { name: string; children: ReactNode[] }) {
  if (!children.some(Boolean)) return null;
  return <>
    <tr className="cmp-group"><th colSpan={3} scope="colgroup">{name}</th></tr>
    {children}
  </>;
}
