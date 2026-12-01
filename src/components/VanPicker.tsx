import { vanGroups } from '../vans';

const VAN_GROUPS = vanGroups();

/** The vans grouped by make, then wheelbase, then roof. */
export function VanPicker({ selected, onPick, disabled = false }: { selected: string; onPick: (vanId: string) => void; disabled?: boolean }) {
  return (
    <div className="vangroups">
      {VAN_GROUPS.map((m) => (
        <div key={m.make} className="vanmake">
          <h3>{m.make}</h3>
          {m.wheelbases.map((w) => (
            <div key={w.wheelbase} className="vanwheelbase">
              <h4>{w.wheelbase}&quot; wheelbase</h4>
              <div className="samples">
                {w.vans.map((v) => (
                  <button key={v.id} type="button" className={`sample${v.id === selected ? ' on' : ''}`} disabled={disabled} onClick={() => onPick(v.id)}>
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
  );
}
