import type { ReactNode } from 'react';
import { vanGroups } from '../vans';

const VAN_GROUPS = vanGroups();

/**
 * The vans grouped by make, then wheelbase, then roof. With `foldMakes` each make folds away, and
 * only the make of the chosen van starts open, so the list stays short on the Setup page.
 */
export function VanPicker({ selected, onPick, disabled = false, foldMakes = false }: { selected: string; onPick: (vanId: string) => void; disabled?: boolean; foldMakes?: boolean }) {
  return (
    <div className="vangroups">
      {VAN_GROUPS.map((m) => {
        const count = m.wheelbases.reduce((n, w) => n + w.vans.length, 0);
        const body: ReactNode = m.wheelbases.map((w) => (
          <div key={w.wheelbase} className="vanwheelbase">
            <h4>{w.wheelbase}&quot; wheelbase</h4>
            <div className="samples">
              {w.vans.map((v) => (
                <button key={v.id} type="button" className={`sample${v.id === selected ? ' on' : ''}`} disabled={disabled} onClick={() => onPick(v.id)} title={v.blurb}>
                  <strong>{v.roof}</strong>
                  <span className="vanname">{v.name}</span>
                  <span className="blurb">{v.blurb}</span>
                </button>
              ))}
            </div>
          </div>
        ));
        if (!foldMakes) {
          return (
            <div key={m.make} className="vanmake">
              <h3>{m.make}</h3>
              {body}
            </div>
          );
        }
        const here = m.wheelbases.some((w) => w.vans.some((v) => v.id === selected));
        return (
          <details key={m.make} className="vanmake" open={here}>
            <summary>
              <strong>{m.make}</strong> <span className="muted">· {count} {count === 1 ? 'van' : 'vans'}{here ? ' · yours' : ''}</span>
            </summary>
            {body}
          </details>
        );
      })}
    </div>
  );
}
