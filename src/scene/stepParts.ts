import type { Project } from '../engine/compose';
import type { Anchor, Fixture, Run, Solid, Surface } from '../engine/types';

/** What a step shows, worked out from the build alone. No three.js here (PF-02 rule): the Build page and
 *  the binder's pictures both use it. */
export interface StepParts {
  visible: (s: string, until?: string) => boolean;
  now: (s: string) => boolean;
  spot: (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) => boolean;
  shown: Solid[];
  surfaces: Surface[];
  runs: Run[];
  fixtures: Fixture[];
  anchors: Anchor[];
  anchorColor: Map<string, string>;
}

export interface StepPartsOpts {
  only: boolean;
  seeThrough: boolean;
  showAnchors: boolean;
  /** which side of the van the camera is on, and whether it is above: those wall layers step aside */
  cam: { side: -1 | 0 | 1; above: boolean };
  /** what the current instruction points at */
  show?: string[];
}

export function stepParts(project: Project, cur: number, opts: StepPartsOpts): StepParts {
  const { only, seeThrough, showAnchors, cam, show } = opts;
  const idx = (s: string) => project.stepIndex.get(s) ?? Infinity;
  const visible = (s: string, until?: string) => (only ? idx(s) === cur : idx(s) <= cur && (!until || cur < idx(until)));
  const now = (s: string) => idx(s) === cur;

  const spot = (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) =>
    !!show?.some(
      (tok) =>
        tok === id ||
        (tok.endsWith('*') && id.startsWith(tok.slice(0, -1))) ||
        (tok === '@fixtures' && kind === 'fixture') ||
        (tok === '@runs' && kind === 'run') ||
        (tok.startsWith('@runs:') && kind === 'run' && extra === tok.slice(6)) ||
        (tok.startsWith('@anchors:') && kind === 'anchor' && extra === tok.slice(9)),
    );
  // wall layers on the camera's side, and the ceiling from above, step aside so you can see in
  const inTheWay = (s: (typeof project.solids)[number]) =>
    (s.layer === 'wall' && cam.side !== 0 && Math.sign(s.x0 + s.x1) === cam.side) || (s.layer === 'ceiling' && cam.above);
  // once the panels are on, what is inside the walls is hidden unless you ask to see it
  const panelsAt = Math.min(...project.surfaces.filter((s) => s.kind === 'panel').map((s) => idx(s.step)));
  const closed = cur >= panelsAt && !seeThrough && !only;
  const shown = project.solids.filter((s) => visible(s.step, s.until) && !inTheWay(s) && !(closed && s.layer));
  const surfaces = project.surfaces.filter((s) => visible(s.step) && !(closed && s.kind === 'insul'));
  const runs = closed ? [] : project.runs.filter((r) => visible(r.step));
  const fixtures = project.fixtures.filter((f) => visible(f.step) && !(closed && f.system !== 'dc' && f.system !== 'ac' && f.system !== 'spk'));
  // fastening points of this step always; earlier ones when asked
  const anchors = project.anchors.filter((a) => (showAnchors ? visible(a.step) : now(a.step) || (visible(a.step) && spot(a.type, 'anchor', a.type))));
  const anchorColor = new Map(project.anchorTypes.map((a) => [a.type, a.color]));
  return { visible, now, spot, shown, surfaces, runs, fixtures, anchors, anchorColor };
}
