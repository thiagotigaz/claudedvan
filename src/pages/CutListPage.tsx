import { useState } from 'react';
import type { Project } from '../engine/compose';
import { packBoards } from '../engine/geom';
import type { PartRow } from '../engine/types';
import { fmtIn } from '../model/format';
import { item } from '../engine/catalog';
import { BuyButton } from '../components/Buy';

const LENGTHS = [8, 10, 12];

export function CutListPage({ project }: { project: Project }) {
  const [feet, setFeet] = useState(10);
  const BOARD = feet * 12;
  const groups = new Map<string, PartRow[]>();
  for (const part of project.parts) groups.set(part.group, [...(groups.get(part.group) ?? []), part]);

  const linear = new Map<string, number[]>();
  for (const part of project.parts) {
    if (part.len === undefined) continue;
    const list = linear.get(part.stock) ?? [];
    for (let i = 0; i < part.qty; i++) list.push(part.len);
    linear.set(part.stock, list);
  }

  return (
    <main className="page">
      <h1>Cut list</h1>
      <p className="lede">
        Computed from the same dimensions as the drawings. Change a dimension and these lengths change with it. Cut one,
        test-fit, then cut the rest.
      </p>

      <h2>Boards to buy</h2>
      <div className="boardopts" role="group" aria-label="Board length">
        Board length
        {LENGTHS.map((ft) => (
          <button key={ft} type="button" className={feet === ft ? 'active' : ''} onClick={() => setFeet(ft)}>
            {ft} ft
          </button>
        ))}
        <span>Longer boards waste less here, because most cuts are over 4 ft. The budget buys the board length listed in the catalog.</span>
      </div>
      <div className="boards">
        {[...linear].map(([stock, cuts]) => {
          const boards = packBoards(cuts, BOARD);
          const options = LENGTHS.map((ft) => `${packBoards(cuts, ft * 12).length} × ${ft} ft`).join(' · ');
          return (
            <div key={stock} className="boardset">
              <h3>
                {stock} <span>{options}</span>
                <BuyButton item={item(project.parts.find((x) => x.stock === stock && x.item)?.item ?? '')} compact />
              </h3>
              {boards.map((b, i) => {
                const used = b.reduce((s, c) => s + c, 0);
                const offcut = BOARD - used >= BOARD * 0.07 ? `${fmtIn(BOARD - used)} off` : '';
                return (
                  <div key={i}>
                    <div className="board" aria-label={`Board ${i + 1}: ${b.map(fmtIn).join(', ')}`}>
                      {b.map((c, j) => (
                        <span key={j} className="cut" style={{ width: `${(c / BOARD) * 100}%` }} title={fmtIn(c)}>
                          <span className="lbl-full">{fmtIn(c)}</span>
                          <span className="lbl-num">{Math.round(c)}</span>
                        </span>
                      ))}
                      <span className="off">{offcut && <span className="lbl-off">{offcut}</span>}</span>
                    </div>
                    <div className="boardlist" aria-hidden="true">
                      {b.map(fmtIn).join(' · ')}
                      {offcut ? ` · ${offcut}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {[...groups].map(([group, rows]) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Stock</th>
                  <th className="num">Qty</th>
                  <th>Size</th>
                  <th>Notes</th>
                  <th>Step</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name + r.size}>
                    <td>{r.name}</td>
                    <td>{r.stock}</td>
                    <td className="num">{r.qty}</td>
                    <td className="mono">{r.size}</td>
                    <td className="muted">{r.note}</td>
                    <td className="small">{r.step && project.stepIndex.has(r.step) ? <a href={`#build/${r.step}`}>{project.stepIndex.get(r.step)! + 1}. {project.steps[project.stepIndex.get(r.step)!].title}</a> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </main>
  );
}
