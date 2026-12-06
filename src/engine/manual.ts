import type { Geo } from '../model/derive';
import { fmtIn } from '../model/format';
import type { Params } from '../model/params';
import { CITES, type Check, type FloorHole, type HowStep, type NoDrillZone, type PartInfo, type Solid, type Step, type VanManual } from './types';

/** A no-drill zone in build coordinates: d forward from the rear doors. */
export interface PlacedZone extends NoDrillZone {
  at: { x0: number; x1: number; d0: number; d1: number };
}

/** Where the zones fall in this van: they are measured from the B pillar, the front edge of the sliding door opening. */
export function placeZones(manual: VanManual | undefined, p: Params): PlacedZone[] {
  const b = p.slideRear + p.slideWidth;
  return (manual?.noDrill ?? []).map((z) => ({ ...z, at: { x0: z.x0, x1: z.x1, d0: b + z.d0, d1: b + z.d1 } }));
}

const inside = (h: FloorHole, z: PlacedZone) => h.x >= z.at.x0 && h.x <= z.at.x1 && h.d >= z.at.d0 && h.d <= z.at.d1;
const across = (x: number) => (Math.abs(x) < 0.5 ? 'the center line' : `${fmtIn(Math.abs(x))} ${x < 0 ? 'driver' : 'passenger'} side`);

/**
 * What the van maker's manual adds to a build: its rules on the steps the build has, the floor zones
 * marked at layout, extra care on every step that drills inside one, and a check listing those holes.
 */
export function applyManual(manual: VanManual | undefined, p: Params, g: Geo, steps: Step[], holes: FloorHole[]) {
  const out = { checks: [] as Check[], solids: [] as Solid[], info: {} as Record<string, PartInfo>, extend: [] as { step: string; how: HowStep[] }[] };
  if (!manual) return out;
  const has = new Set(steps.map((s) => s.id));
  const cite = (page: string) => `(${manual.name}, ${page}.)`;
  for (const r of manual.rules) if (has.has(r.step)) out.extend.push({ step: r.step, how: [{ text: `${r.text} ${cite(r.page)}`, show: r.show }] });

  const zones = placeZones(manual, p);
  if (!zones.length) return out;
  const L = g.shell.length;
  const half = g.shell.pillarAt(0);
  const steel = -g.floor.top;
  const shown = zones.filter((z) => z.at.d0 < L + 20);
  for (const z of shown) {
    const part = `no-drill-${z.id}`;
    out.solids.push({
      part, kind: 'mark', step: 'layout', module: 'base', until: 'floor-insulate',
      x0: Math.max(-half, z.at.x0), x1: Math.min(half, z.at.x1), h0: steel, h1: steel + 0.1, d0: Math.max(0, z.at.d0), d1: Math.min(L + 20, z.at.d1),
    });
    out.info[part] = { name: z.label, note: `${manual.name}, ${z.page}. Drill here only with a drill stop and a shield, after looking underneath.` };
  }
  if (has.has('layout') && shown.length) {
    out.extend.push({
      step: 'layout',
      how: shown.map((z) => ({
        text: `Tape out the ${z.label.toLowerCase()} on the floor: from ${fmtIn(Math.max(0, z.at.d0))} to ${z.at.d1 > L ? 'the bench' : fmtIn(z.at.d1)} from the rear doors, from ${across(z.at.x0)} to ${across(z.at.x1)}.${z.optional ? ` ${z.optional}` : ''} ${cite(z.page)}`,
        show: [`no-drill-${z.id}`],
        view: 'top' as const,
      })),
    });
  }

  const hits = holes.map((h) => ({ h, z: zones.filter((z) => inside(h, z)) })).filter((x) => x.z.length);
  for (const step of new Set(hits.map((x) => x.h.step))) {
    const mine = hits.filter((x) => x.h.step === step);
    out.extend.push({ step, how: [{ text: `${[...new Set(mine.map((x) => x.h.label))].join(', ')}: over the ${mine[0].z[0].label.toLowerCase()}. ${manual.drillCare} ${cite(mine[0].z[0].page)}`, show: [`no-drill-${mine[0].z[0].id}`] }] });
  }
  const names = (xs: typeof hits) => [...new Set(xs.map((x) => `${x.h.label} (${fmtIn(x.h.d)} from the doors, ${across(x.h.x)})`))].join('; ');
  out.checks.push({
    id: 'no-drill-floor',
    group: 'safety',
    sources: [CITES['F-BEMM']],
    label: 'Floor holes clear of the fuel tank',
    value: hits.length ? `${new Set(hits.map((x) => x.h.label)).size} over it` : holes.length ? 'clear' : 'no holes',
    status: hits.length ? 'warn' : 'ok',
    detail: hits.length
      ? `Inside ${manual.name}'s precautionary drill zone (${zones[0].page}): ${names(hits)}. Move them, or look underneath first and drill with a stop and a shield. The zone is measured from the B pillar; check it on your van.`
      : `${holes.length} floor holes, none in ${manual.name}'s zone over the fuel tank (${zones[0].page}). The zone is measured from the B pillar; check it on your van.`,
  });
  return out;
}
