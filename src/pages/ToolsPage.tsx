import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { BuyButton, PriceStatus } from '../components/Buy';
import { Fold, type FoldDef } from '../components/Fold';
import { useCatalogDetails } from '../components/useCatalogDetails';
import { useStored } from '../components/useStored';
import type { CatalogDetails } from '../engine/catalog';
import type { Project } from '../engine/compose';
import { toolsFor, type ToolUse } from '../engine/tools';
import { usd } from '../model/format';
import { TOOL_GROUPS, toolById } from '../tools';

const NEED = { must: 'Needed', worth: 'Worth having', borrow: 'Borrow or rent' } as const;

/** Comes free with another tool's kit you still have to buy, so it is not counted twice. */
const inKit = (u: ToolUse, owned: Set<string>) => !!u.tool.kit && !owned.has(u.tool.kit);
/** What a tool still costs you: nothing if you own it, it is a person, the Budget already buys it, or a kit brings it. */
const toBuy = (u: ToolUse, owned: Set<string>) => (owned.has(u.tool.id) || u.tool.person || u.onList || u.standsIn.length || inKit(u, owned) ? 0 : (u.item?.price ?? 0));

function ToolRow({ u, owned, kitted, toggle, stepNo, details }: { u: ToolUse; owned: boolean; kitted: boolean; toggle: (id: string) => void; stepNo: (id: string) => number; details?: Record<string, CatalogDetails> }) {
  const { tool, steps, standsIn, item, options } = u;
  const first = steps[0];
  const alt = (tool.instead ?? []).map((id) => toolById(id)?.name).filter(Boolean);
  return (
    <li className={`toolrow${owned ? ' owned' : ''}`}>
      <label className="tool-have" title="Tick it if you already have one">
        <input type="checkbox" checked={owned} onChange={() => toggle(tool.id)} disabled={tool.person} />
        <span className="sr-only">I have the {tool.name}</span>
      </label>
      <div className="tool-main">
        <div className="tool-name">
          <strong>{tool.name}</strong>
          <span className={`tag need-${standsIn.length ? 'alt' : tool.need}`}>{standsIn.length ? 'Budget option' : NEED[tool.need]}</span>
          {owned && <span className="tag ok">you have it</span>}
        </div>
        <p className="tool-why">{tool.why}</p>
        {standsIn.length > 0 && <p className="tool-use">Can stand in for the {standsIn.map((t) => t.name.toLowerCase()).join(' and the ')}.</p>}
        {tool.with && steps.length === 0 && <p className="tool-use">Goes with the {toolById(tool.with)?.name.toLowerCase()}.</p>}
        {alt.length > 0 && <p className="tool-use">Or use: {alt.join(', ')}.</p>}
        {first && (
          <div className="tool-use">
            First needed at <a href={`#build/${first.id}`}>step {stepNo(first.id)}, {first.title}</a>
            {steps.length > 1 && (
              <details className="tool-steps">
                <summary>used in {steps.length} steps</summary>
                <ol>
                  {steps.map((s) => (
                    <li key={s.id}><a href={`#build/${s.id}`}>Step {stepNo(s.id)}: {s.title}</a></li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        )}
        {tool.always && !first && <p className="tool-use">Every step.</p>}
        {options.length > 1 && (
          <details className="tool-options">
            <summary>{options.length} buying options</summary>
            <ul>
              {options.map((o) => (
                <li key={o.id}>
                  <span className="tool-oname">{o.name}{details?.[o.id]?.spec ? <span className="muted"> · {details[o.id].spec}</span> : null}</span>
                  <span className="mono">{usd(o.price)}</span>
                  <PriceStatus status={o.priceStatus} checked={o.checked} />
                  <BuyButton item={o} compact />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="tool-buy">
        {tool.person ? null : u.onList ? (
          <span className="muted small">On the Budget already</span>
        ) : kitted ? (
          <span className="muted small">Comes in the {toolById(tool.kit!)?.name.toLowerCase()} kit</span>
        ) : item ? (
          <>
            <span className="mono tool-price">{usd(item.price)}</span>
            <BuyButton item={item} compact />
          </>
        ) : (
          <span className="muted small">No price yet</span>
        )}
      </div>
    </li>
  );
}

/** Every tool the build's steps call for, by kind, with when it is first needed and what it costs. */
export function ToolsPage({ project }: { project: Project }) {
  const details = useCatalogDetails();
  const uses = useMemo(() => toolsFor(project), [project]);
  const [ownedList, setOwned] = useStored<string[]>('camper-workbench.tools.owned', []);
  const [openFold, setOpenFold] = useStored<string>('camper-workbench.tools.open', 'cut');
  // Paper shows every group: open them all for the print snapshot. This is plain state, so the stored open group
  // (camper-workbench.tools.open) is never written while printing and the same group is open afterwards.
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);
  const owned = useMemo(() => new Set(ownedList), [ownedList]);
  const toggle = useCallback((id: string) => setOwned((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])), [setOwned]);
  const toggleFold = (id: string) => {
    setOpenFold((o) => (o === id ? '' : id));
    if (openFold !== id) setTimeout(() => document.getElementById(`fold-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };
  const stepNo = (id: string) => (project.stepIndex.get(id) ?? 0) + 1;

  const sum = (list: ToolUse[]) => list.reduce((s, u) => s + toBuy(u, owned), 0);
  const must = sum(uses.filter((u) => u.tool.need === 'must'));
  const worth = sum(uses.filter((u) => u.tool.need === 'worth'));
  const counted = uses.filter((u) => !u.tool.person && !u.standsIn.length);
  const have = counted.filter((u) => owned.has(u.tool.id)).length;

  const folds: FoldDef[] = TOOL_GROUPS.map((g): FoldDef => {
    const list = uses.filter((u) => u.tool.group === g.id);
    const left = list.filter((u) => !owned.has(u.tool.id) && !u.tool.person && !u.standsIn.length).length;
    const cost = sum(list);
    return {
      id: g.id,
      title: g.name,
      summary: left ? `${left} to get${cost ? ` · ${usd(cost)}` : ''}` : 'all set',
      tone: left ? undefined : 'ok',
      guide: g.note,
      body: (
        <ul className="toollist">
          {list.map((u) => <ToolRow key={u.tool.id} u={u} owned={owned.has(u.tool.id)} kitted={inKit(u, owned)} toggle={toggle} stepNo={stepNo} details={details} />)}
        </ul>
      ),
    };
  }).filter((f) => uses.some((u) => u.tool.group === f.id));

  return (
    <main className="page setup tools">
      <div className="setuphead">
        <h1>Tools</h1>
        <p className="lede">
          What your build's steps call for, and when you first need each one. Tick what you already have: the totals are what is left to buy. Tools are not in the Budget, apart from the few already listed there.
        </p>
        <dl className="totals">
          <div><dt>Needed, to buy</dt><dd>{usd(must)}</dd></div>
          <div><dt>Worth having</dt><dd>{usd(worth)}</dd></div>
          <div><dt>You have</dt><dd>{have} of {counted.length}</dd></div>
          <div><dt>Steps</dt><dd>{project.steps.length}</dd></div>
        </dl>
      </div>
      <div className="setupmain">
        {folds.map((f, i) => (
          <Fold key={f.id} n={i + 1} f={f} open={printing || openFold === f.id} onToggle={toggleFold} next={folds[i + 1]} />
        ))}
      </div>
    </main>
  );
}
