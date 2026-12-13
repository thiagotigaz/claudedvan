import type { Project } from '../engine/compose';
import { describe } from '../engine/describe';
import type { RunSystem } from '../engine/types';
import { fmtIn } from '../model/format';
import type { StepParts } from './stepParts';
import { SYSTEM_LABEL } from './tokens';

/** A name tag's anchor in model coordinates (x across, h up, d along the van). `V` turns it into three.js space. */
export interface TagPoint {
  key: string;
  at: { x: number; h: number; d: number };
  text: string;
  sub?: string;
}

/** Model coordinates for a name tag (x across, h up, d along the van); Build3D converts them (ADR-0004). */
const pt = (x: number, h: number, d: number) => ({ x, h, d });

/** Name tags for a step: what the current instruction points at, or what this step adds. No three.js here (PF-02 rule). */
export function stepLabels(
  project: Project,
  parts: Pick<StepParts, 'spot' | 'shown' | 'surfaces' | 'runs' | 'fixtures' | 'anchors'>,
  opts: { stepId: string; show?: string[]; sub: number | null; stepThings: { id: string }[] },
): TagPoint[] {
  const { stepId, show, sub, stepThings } = opts;
  const { spot, shown, surfaces, runs, fixtures, anchors } = parts;
  const { g } = project;
  const H = project.p.interiorHeight;

  const stepIds = new Set(stepThings.map((x) => x.id));
  const tagAll = sub === null && stepIds.size <= 12;
  const want = (id: string, kind: 'part' | 'run' | 'fixture' | 'anchor', extra?: string) => (show ? spot(id, kind, extra) : tagAll && stepIds.has(id));
  const labels: TagPoint[] = [];
  const nameOf = (id: string) => describe(project, id)?.title ?? id;
  const clusters = new Map<string, { x0: number; x1: number; top: number; d0: number; d1: number; part: string }>();
  for (const s of shown) {
    if (!want(s.part, 'part')) continue;
    const cx = (s.x0 + s.x1) / 2;
    const key = `${s.part}:${Math.abs(cx) > 6 ? Math.sign(cx) : 0}`;
    const c = clusters.get(key);
    if (c) Object.assign(c, { x0: Math.min(c.x0, s.x0), x1: Math.max(c.x1, s.x1), top: Math.max(c.top, s.h1), d0: Math.min(c.d0, s.d0), d1: Math.max(c.d1, s.d1) });
    else clusters.set(key, { x0: s.x0, x1: s.x1, top: s.h1, d0: s.d0, d1: s.d1, part: s.part });
  }
  for (const [key, c] of clusters) labels.push({ key, at: pt((c.x0 + c.x1) / 2, c.top + 3, (c.d0 + c.d1) / 2), text: nameOf(c.part) });
  const seenSurf = new Set<string>();
  for (const s of surfaces) {
    const key = `${s.part}:${s.side}`;
    if (!want(s.part, 'part') || seenSurf.has(key)) continue;
    seenSurf.add(key);
    const h = s.side === 0 ? H + s.offset : (s.h0 + s.h1) / 2;
    labels.push({ key, at: pt(s.side * (g.halfAt(Math.min(h, H)) + s.offset), h, (s.d0 + s.d1) / 2), text: nameOf(s.part) });
  }
  const litRuns = runs.filter((r) => want(r.id, 'run', r.system));
  if (litRuns.length <= 8) for (const r of litRuns) labels.push({ key: r.id, at: pt(...r.pts[Math.floor(r.pts.length / 2)]), text: r.label, sub: r.ft ? `${r.ft} ft` : undefined });
  else
    for (const sys of new Set(litRuns.map((r) => r.system))) {
      const list = litRuns.filter((r) => r.system === sys);
      labels.push({ key: `sys:${sys}`, at: pt(...list[0].pts[Math.floor(list[0].pts.length / 2)]), text: `${SYSTEM_LABEL[sys as RunSystem]} runs`, sub: `${list.length} of them` });
    }
  if (show) {
    for (const f of fixtures.filter((x) => spot(x.id, 'fixture'))) labels.push({ key: f.id, at: pt(f.x, f.h + 3, f.d), text: f.label, sub: stepId === 'layout' ? `${fmtIn(f.h + g.floor.top)} up` : undefined });
    for (const t of project.anchorTypes.filter((a) => spot(a.type, 'anchor', a.type))) {
      const list = anchors.filter((a) => a.type === t.type);
      if (list.length) labels.push({ key: `a:${t.type}`, at: pt(list[0].x, list[0].h + 3, list[0].d), text: t.label, sub: `${list.length} of them` });
    }
  }
  return labels;
}
