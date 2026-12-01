import type { Project } from '../engine/compose';
import { describe } from '../engine/describe';
import { fmtIn } from '../model/format';

interface Row {
  id: string;
  what: string;
  forward: string;
  sideways: string;
  height: string;
}

/** Where a span sits across the van, in words a person with a tape can follow. */
function across(x0: number, x1: number): string {
  if (x0 < -1 && x1 > 1 && Math.abs(x0 + x1) < 1) return `${fmtIn(x1)} each side`;
  const side = (x1 + x0) / 2 < 0 ? 'driver' : 'passenger';
  const [a, b] = [Math.abs(x0), Math.abs(x1)].sort((m, n) => m - n);
  return Math.abs(b - a) < 0.5 ? `${fmtIn(a)} ${side} side` : `${fmtIn(a)} to ${fmtIn(b)} ${side} side`;
}

/**
 * Every mark of the layout step, measured the way you measure in the van: forward from the
 * rear doors, sideways from the chalk center line, and up from the bare steel floor.
 */
export function LayoutTable({ project, onPick }: { project: Project; onPick: (id: string) => void }) {
  const { solids, fixtures, g } = project;
  const steel = g.floor.top;
  const rows: Row[] = [];

  // floor marks and taped footprints, mirrored pairs merged into one row
  const parts = new Map<string, { x0: number; x1: number; d0: number; d1: number; h0: number; sides: Set<number>; boxes: typeof solids }>();
  for (const s of solids.filter((x) => x.step === 'layout')) {
    const p = parts.get(s.part) ?? { x0: Infinity, x1: -Infinity, d0: Infinity, d1: -Infinity, h0: Infinity, sides: new Set<number>(), boxes: [] };
    Object.assign(p, { x0: Math.min(p.x0, s.x0), x1: Math.max(p.x1, s.x1), d0: Math.min(p.d0, s.d0), d1: Math.max(p.d1, s.d1), h0: Math.min(p.h0, s.h0) });
    p.sides.add(Math.sign(s.x0 + s.x1));
    p.boxes.push(s);
    parts.set(s.part, p);
  }
  for (const [id, p] of parts) {
    if (id === 'mark-center') continue;
    // a pair of marks, one each side: report one side's span
    const pair = p.sides.has(-1) && p.sides.has(1) && !p.sides.has(0) && p.boxes.every((b) => Math.sign(b.x0) === Math.sign(b.x1));
    const one = pair ? p.boxes.filter((b) => b.x0 > 0) : p.boxes;
    const x0 = Math.min(...one.map((b) => b.x0));
    const x1 = Math.max(...one.map((b) => b.x1));
    const fronts = [...new Set(one.map((b) => Math.round((b.d0 + b.d1) / 2)))];
    rows.push({
      id,
      what: describe(project, id)?.title ?? id,
      forward: fronts.length > 1 && pair ? fronts.map((d) => fmtIn(d)).join(' and ') : `${fmtIn(p.d0)} to ${fmtIn(p.d1)}`,
      sideways: pair ? `${fmtIn(Math.min(Math.abs(x0), Math.abs(x1)))} to ${fmtIn(Math.max(Math.abs(x0), Math.abs(x1)))} each side` : across(x0, x1),
      // marks sit on the steel unless they are on the wheel tubs; footprints are taped on the floor
      height: p.boxes.some((b) => b.kind === 'mark' && b.h0 > 1) ? 'on the floor, and on top of the wheel tubs' : p.boxes[0].kind === 'mark' ? 'on the floor' : 'footprint, on the floor',
    });
  }
  for (const f of fixtures.filter((x) => x.step === 'layout')) {
    rows.push({
      id: f.id,
      what: f.label,
      forward: fmtIn(f.d),
      sideways: f.d > g.shell.length ? 'under the bench' : Math.abs(f.x) > g.p.widthLow / 2 - 6 ? `${f.x < 0 ? 'driver' : 'passenger'} wall` : across(f.x, f.x),
      height: fmtIn(f.h + steel),
    });
  }

  return (
    <div className="layouttable">
      <h3>What to mark</h3>
      <p className="small muted">
        <strong>Forward</strong> is measured along the floor from the inside face of the closed rear doors. <strong>Sideways</strong> is measured
        square off the chalk center line; "each side" means one mark on the driver side and one on the passenger side. <strong>Height</strong> is
        from the bare steel floor, because the new floor is not in yet. Click a row to find it in 3D.
      </p>
      <ul className="marks">
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onPick(r.id)}>
              <strong>{r.what}</strong>
              <dl>
                <div><dt>Forward</dt><dd>{r.forward}</dd></div>
                <div><dt>Sideways</dt><dd>{r.sideways}</dd></div>
                <div><dt>Height</dt><dd>{r.height}</dd></div>
              </dl>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
