import { useMemo, useState } from 'react';
import type { PricedLine, Project } from '../engine/compose';
import { PHASES, swapItem, type Recipe } from '../engine/types';
import { usd } from '../model/format';
import { BuyButton, PriceStatus, PurchaseControl, SwapSelect } from '../components/Buy';
import { useCatalogDetails } from '../components/useCatalogDetails';

type Group = 'step' | 'category';

/**
 * The shopping list for this build: every catalog item the modules need, priced and merged,
 * in the order you need to buy it. Prices come from data/catalog.csv, what you have bought
 * from data/purchases.csv.
 */
export function BudgetPage({ project, setRecipe, readOnly = false }: { project: Project; setRecipe: (r: Recipe) => void; readOnly?: boolean }) {
  const [group, setGroup] = useState<Group>('step');
  const [later, setLater] = useState(false);
  const details = useCatalogDetails();
  const { bom, steps, stepIndex, totals } = project;
  const shown = bom.filter((l) => !!l.later === later);

  const groups = useMemo(() => {
    const m = new Map<string, PricedLine[]>();
    for (const l of shown) {
      const key = group === 'category' ? (l.catalog?.category ?? 'Other') : PHASES.find((ph) => ph.id === steps[stepIndex.get(l.step) ?? 0]?.phase)?.name ?? 'Other';
      m.set(key, [...(m.get(key) ?? []), l]);
    }
    return [...m];
  }, [shown, group, steps, stepIndex]);

  const bought = shown.filter((l) => l.purchase?.status === 'bought');
  const spent = bought.reduce((s, l) => s + (l.purchase?.actual ?? l.total), 0);
  const planned = shown.reduce((s, l) => s + l.total, 0);

  return (
    <main className="page">
      <h1>Budget</h1>
      <p className="lede">
        Everything this build needs, priced, in the order you buy it. Quantities come from the modules: board counts from the cut
        list, wire from the length of every run.
        {import.meta.env.DEV && (
          <>
            {' '}Prices come from <code>data/catalog.csv</code>. What you bought lives in <code>data/purchases.csv</code>. The Mark
            bought button does that for you while <code>npm run dev</code> runs.
          </>
        )}
      </p>

      <div className="filters">
        <div role="group" aria-label="Now or later">
          <button type="button" className={!later ? 'active' : ''} onClick={() => setLater(false)}>This build</button>
          <button type="button" className={later ? 'active' : ''} onClick={() => setLater(true)}>Bought later</button>
        </div>
        <div role="group" aria-label="Group by">
          <button type="button" className={group === 'step' ? 'active' : ''} onClick={() => setGroup('step')}>By phase</button>
          <button type="button" className={group === 'category' ? 'active' : ''} onClick={() => setGroup('category')}>By category</button>
        </div>
      </div>

      <dl className="totals">
        <div><dt>Planned</dt><dd>{usd(planned)}</dd></div>
        {!later && <div><dt>Plus {project.recipe.contingency}% spare</dt><dd>{usd(planned + totals.contingency)}</dd></div>}
        <div><dt>Spent</dt><dd>{usd(spent)}</dd></div>
        <div><dt>Items bought</dt><dd>{bought.length} of {shown.length}</dd></div>
      </dl>

      {groups.map(([name, rows]) => (
        <section key={name}>
          <h2>
            {name} <span className="subtotal">{usd(rows.reduce((s, r) => s + r.total, 0))}</span>
          </h2>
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
                  const status = r.purchase?.status ?? 'planned';
                  return (
                    <tr key={r.item} className={status === 'bought' ? 'done' : ''}>
                      <td className="name">
                        <strong className="small">{r.name}</strong>
                        <div className="muted small">{r.for ?? details?.[r.item]?.spec}</div>
                        <div className="tags">
                          {r.catalog && <PriceStatus status={r.catalog.priceStatus} checked={r.catalog.checked} />}
                          {r.item !== r.asked && <span className="tag">swapped</span>}
                        </div>
                        {!readOnly && <SwapSelect line={r} onSwap={(asked, to) => setRecipe(swapItem(project.recipe, asked, to))} />}
                      </td>
                      <td className="num" data-label="Qty">{r.qty} {r.unit}</td>
                      <td className="num" data-label="Each">{usd(r.price)}</td>
                      <td className="num" data-label="Total">{usd(r.total)}</td>
                      <td data-label="Store">
                        <div className="storecell">
                          <BuyButton item={r.catalog} compact />
                          {/* purchases are written by the dev server, so this only shows when running locally; a shared build never writes them */}
                          {import.meta.env.DEV && !readOnly ? <PurchaseControl line={r} /> : r.purchase?.status === 'bought' && <span className="tag bought">bought</span>}
                        </div>
                      </td>
                      <td className="small" data-label="Needed at">
                        <a href={`#build/${r.step}`}>{(stepIndex.get(r.step) ?? 0) + 1}. {st?.title}</a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </main>
  );
}
