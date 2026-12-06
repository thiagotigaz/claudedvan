import { useMemo, useState } from 'react';
import { alternatives, CATALOG } from '../engine/catalog';
import type { Project } from '../engine/compose';
import { usd } from '../model/format';
import { BuyButton, PriceStatus } from '../components/Buy';
import { useCatalogDetails } from '../components/useCatalogDetails';

/**
 * Every item the tool knows, whether this build uses it or not, with a link to the store.
 * The catalog is shared by every build; add a row to data/catalog.csv to add an item.
 */
export function PartsPage({ project }: { project: Project }) {
  const details = useCatalogDetails();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [mine, setMine] = useState(false);
  const used = useMemo(() => new Map(project.bom.map((l) => [l.item, l])), [project]);
  const cats = useMemo(() => [...new Set(CATALOG.map((c) => c.category))], []);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = CATALOG.filter(
    (c) =>
      (cat === 'all' || c.category === cat) &&
      (!mine || used.has(c.id)) &&
      words.every((w) => `${c.name} ${details?.[c.id]?.spec ?? ''} ${details?.[c.id]?.notes ?? ''} ${c.category}`.toLowerCase().includes(w)),
  );

  return (
    <main className="page">
      <h1>Parts</h1>
      <p className="lede">
        Every item in the shared catalog, {CATALOG.length} so far, with its price and a link to buy it. Items this build uses show how many and
        at which step. Items in the same group can be swapped on the Budget and Build pages.
        {import.meta.env.DEV && (
          <>
            {' '}To add one, add a row to <code>data/catalog.csv</code>.
          </>
        )}
      </p>
      <div className="filters">
        <input className="search" type="search" placeholder="Search: plywood, rivnut, wire…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search parts" />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="all">All categories</option>
          {cats.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="inline">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> Only what this build uses
        </label>
        <span className="muted small">{rows.length} shown</span>
      </div>
      <div className="tablewrap stack">
        <table className="fixed">
          <colgroup>
            <col style={{ width: '38%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '17%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th className="num">Price</th>
              <th>In this build</th>
              <th>Store</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const l = used.get(c.id);
              const at = l ? project.stepIndex.get(l.step) : undefined;
              return (
                <tr key={c.id} className={l ? '' : 'unused'}>
                  <td className="name">
                    <strong className="small">{c.name}</strong>
                    {details?.[c.id]?.spec && <div className="muted small">{details[c.id].spec}</div>}
                    {details?.[c.id]?.notes && <div className="muted small">{details[c.id].notes}</div>}
                    {alternatives(c.id).length > 1 && (
                      <div className="small alts">
                        Swaps with:{' '}
                        {alternatives(c.id)
                          .filter((a) => a.id !== c.id)
                          .map((a) => `${a.name} (${usd(a.price)})`)
                          .join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="small" data-label="Category">{c.category}</td>
                  <td className="num" data-label="Price">
                    {usd(c.price)}
                    <div className="muted small">per {c.unit}</div>
                    <PriceStatus status={c.priceStatus} checked={c.checked} />
                  </td>
                  <td className="small" data-label="In this build">
                    {l ? (
                      <>
                        <strong>{l.qty} {l.unit} · {usd(l.total)}</strong>
                        {at !== undefined && (
                          <div>
                            <a href={`#build/${l.step}`}>{at + 1}. {project.steps[at].title}</a>
                          </div>
                        )}
                        {l.later && <div className="muted">bought later</div>}
                      </>
                    ) : (
                      <span className="muted">not used</span>
                    )}
                  </td>
                  <td data-label="Store">
                    <BuyButton item={c} compact />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
