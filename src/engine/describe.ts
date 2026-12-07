import type { PricedLine, Project } from './compose';
import { item } from './catalog';
import { MATERIALS, type BuyRole } from '../finishes/materials';
import type { ResolvedFinish } from '../finishes/resolve';

/** The catalog items each finish product is bought as (quarts or gallons; the clear coat is the `finish` pack). */
const ROLE_ITEMS: Record<BuyRole, string[]> = {
  primer: ['primer-quart', 'primer-gallon'],
  paint: ['paint-quart', 'paint-gallon'],
  stain: ['stain-quart'],
  clear: ['finish'],
};

export interface Described {
  kind: 'part' | 'run' | 'fixture';
  /** for a part with a finish tag: what it is finished with */
  finish?: ResolvedFinish;
  title: string;
  /** qty, stock and size, or cable and length */
  spec?: string;
  note?: string;
  /** the step it is built in */
  step?: string;
  /** priced lines from this build's shopping list */
  lines: { line: PricedLine; share?: string }[];
}

/** Everything the app knows about a clicked thing: what it is, when it is built, what it costs. */
export function describe(project: Project, id: string): Described | null {
  const { parts, info, runs, fixtures, solids, stepIndex, bom } = project;
  const lineFor = (itemId: string) => bom.find((l) => l.item === itemId);
  const firstStep = (steps: string[]) => steps.sort((a, b) => (stepIndex.get(a) ?? 0) - (stepIndex.get(b) ?? 0))[0];

  const run = runs.find((r) => r.id === id);
  if (run) {
    const line = lineFor(run.item);
    const c = item(run.item);
    const roll = (c?.unit.match(/(\d+)\s*ft/) ?? c?.name.match(/(\d+)\s*ft/))?.[1];
    const share = line && roll && run.ft ? `${run.ft} ft of a ${roll} ft roll, about $${Math.round((run.ft / Number(roll)) * (c?.price ?? 0))}` : run.ft ? `${run.ft} ft` : undefined;
    return {
      kind: 'run',
      title: run.label,
      spec: `${run.from} to ${run.to}${run.ft ? ` · ${run.ft} ft with tails` : ''}`,
      note: run.system === 'main' || run.system === 'dc' || run.system === 'ac' || run.system === 'spk' ? 'Label both ends with this name.' : 'Capped at the end until it is connected.',
      step: run.step,
      lines: line ? [{ line, share }] : [],
    };
  }
  const fx = fixtures.find((f) => f.id === id);
  if (fx) {
    const ids = [fx.fitting, fx.cable].filter((x): x is string => !!x);
    return {
      kind: 'fixture',
      title: fx.label,
      spec: `${Math.round(fx.h)}" up, ${Math.round(fx.d)}" from the rear doors`,
      note: fx.note,
      step: runs.find((r) => r.to === fx.label)?.step ?? fx.step,
      lines: ids.flatMap((i) => (lineFor(i) ? [{ line: lineFor(i)! }] : [])),
    };
  }
  const rows = parts.filter((p) => p.id === id);
  const inf = info[id];
  const steps = solids.filter((s) => s.part === id).map((s) => s.step);
  if (!rows.length && !inf && !steps.length) return null;
  const finish = project.finishes.get(id);
  // the finish products this part's finish buys, as they appear on this build's shopping list
  const finishItems = finish ? MATERIALS[finish.material].buys.flatMap((b) => ROLE_ITEMS[b.role]) : [];
  const itemIds = [...new Set([...(inf?.items ?? []), ...rows.flatMap((r) => (r.item ? [r.item] : [])), ...finishItems])];
  return {
    kind: 'part',
    finish,
    title: inf?.name ?? rows[0]?.name ?? id,
    spec: rows.map((r) => `${r.qty}× ${r.stock} ${r.size}`).join(' · ') || undefined,
    note: inf?.note ?? rows[0]?.note,
    step: firstStep([...steps, ...rows.flatMap((r) => (r.step ? [r.step] : []))]),
    lines: itemIds.flatMap((i) => (lineFor(i) ? [{ line: lineFor(i)! }] : [])),
  };
}
