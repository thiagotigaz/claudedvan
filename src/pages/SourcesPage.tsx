import { vanSources } from '../engine/vanSources';
import { refHost } from '../model/format';
import { VANS } from '../vans';

const SOURCES = vanSources(VANS);

/**
 * Where each van's dimensions come from: every van parameter that links to a published or builder
 * source, and how many of the van's numbers are still estimates. It only reads the van profiles.
 */
export function SourcesPage() {
  return (
    <main className="page">
      <h1>Sources</h1>
      <p className="lede">
        Every van dimension that links to where it came from, one van at a time. Values are in inches.
        An estimate is a number nobody has measured on a real van yet, even if a builder's page is linked.
        {import.meta.env.DEV && (
          <>
            {' '}To add a source, set the <code>ref</code> on that parameter in <code>src/vans/&lt;van&gt;.ts</code>.
          </>
        )}
      </p>
      <p className="small muted">Anonymous usage statistics via Google Analytics.</p>
      {SOURCES.map(({ van, rows, estimates, total }) => (
        <section key={van.id} id={`van-${van.id}`}>
          <h2>
            {van.name} <span className={`tag${estimates > 0 ? ' est' : ''}`}>{estimates} of {total} still estimates</span>
          </h2>
          {rows.length === 0 ? (
            <p className="muted small">No linked sources yet.</p>
          ) : (
            <div className="tablewrap stack">
              <table className="fixed">
                <colgroup>
                  <col style={{ width: '38%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '34%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th className="num">Value (in)</th>
                    <th>Source kind</th>
                    <th>Link</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key}>
                      <td className="name">{r.label}</td>
                      <td className="num" data-label="Value (in)">{r.value}</td>
                      <td data-label="Source kind"><em className={`src ${r.source}`}>{r.source}</em></td>
                      <td data-label="Link">
                        <a className="srcref" href={r.ref} target="_blank" rel="noopener noreferrer" title={r.ref} aria-label={`Source for ${r.label}`}>
                          {refHost(r.ref)} ↗
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {van.paints && van.paints.length > 0 && (
            <>
              <h3>Paint colours</h3>
              <div className="tablewrap stack">
                <table className="fixed">
                  <colgroup>
                    <col style={{ width: '38%' }} />
                    <col style={{ width: '12%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '34%' }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Colour</th>
                      <th>Code</th>
                      <th>Years</th>
                      <th>Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {van.paints.map((p) => (
                      <tr key={p.code}>
                        <td className="name">{p.name}</td>
                        <td data-label="Code">{p.code}</td>
                        <td data-label="Years">{p.years[0]}–{p.years[1]}</td>
                        <td data-label="Source">
                          <a className="srcref" href={p.ref} target="_blank" rel="noopener noreferrer" title={p.ref} aria-label={`Source for ${p.name}`}>
                            {refHost(p.ref)} ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      ))}
    </main>
  );
}
