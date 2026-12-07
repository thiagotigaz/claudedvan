import { FINISH_COVERAGE, type CoverageId } from '../finishes/coverage';
import { MATERIALS, type BuyRole } from '../finishes/materials';
import { resolveFinish, type PaintRef, type ResolvedFinish } from '../finishes/resolve';
import { fmtIn } from '../model/format';
import { item } from './catalog';
import { FINISH_GROUPS, PHASES, type BomLine, type FinishGroupId, type Recipe, type Solid, type Step, type Surface } from './types';

/** The ground a ribbon needs: the half width of the van at a height, and how tall the walls go. */
export interface RibbonGeo {
  halfAt: (h: number) => number;
}

/** What the stage reads and adds to. The arrays are the ones compose builds; lines, steps and extensions are pushed into. */
export interface FinishInput {
  recipe: Recipe;
  paints?: readonly PaintRef[];
  g: RibbonGeo;
  /** interior height, where the walls end and the ceiling starts */
  height: number;
  solids: readonly Solid[];
  surfaces: readonly Surface[];
  steps: Step[];
  lines: (BomLine & { module: string })[];
  extensions: { step: string; how: Step['how'] }[];
}

export interface FinishResult {
  /** the finish of every tagged part, by part id */
  finishes: Map<string, ResolvedFinish>;
  /** finish keys in the recipe that were ignored (not valid for their group) */
  ignored: string[];
}

/** Module for the steps and lines this stage adds. */
export const FINISH_MODULE = 'finishes';

/** Solids that are not real material: layout marks, a future placeholder, deadener the floor covers. */
const NOT_FINISHED = new Set<string>(['mark', 'deadener', 'foam', 'insul', 'steel', 'future', 'vinyl', 'mattress']);

const WALL_GROUPS: FinishGroupId[] = ['walls', 'ceiling'];

const groupName = (id: FinishGroupId) => FINISH_GROUPS.find((x) => x.id === id)?.name ?? id;

/**
 * Square inches to finish on one solid. A thin panel (smallest side 1" or less) counts both faces and its edges,
 * which is all six faces of the box. Lumber counts its four long faces. Anything else thicker counts every face.
 */
export function solidArea(s: Solid): number {
  const a = Math.abs(s.x1 - s.x0);
  const b = Math.abs(s.h1 - s.h0);
  const c = Math.abs(s.d1 - s.d0);
  if (s.kind === 'lumber') {
    const [short1, short2, long] = [a, b, c].sort((x, y) => x - y);
    return 2 * (short1 + short2) * long;
  }
  return 2 * (a * b + a * c + b * c);
}

/** Square inches of a wall or ceiling ribbon: its developed length along the curve, times its length down the van, one face. */
export function surfaceArea(s: Surface, g: RibbonGeo, height: number): number {
  const length = Math.abs(s.d1 - s.d0);
  if (s.side === 0) return 2 * (g.halfAt(Math.max(0, height)) + Math.max(0, s.offset)) * length;
  const lo = Math.min(Math.max(0, Math.min(s.h0, s.h1)), height);
  const hi = Math.min(Math.max(0, Math.max(s.h0, s.h1)), height);
  const n = Math.max(1, Math.ceil((hi - lo) / 0.5));
  let developed = 0;
  let prev = g.halfAt(lo) + s.offset;
  for (let i = 1; i <= n; i++) {
    const h = lo + ((hi - lo) * i) / n;
    const x = g.halfAt(h) + s.offset;
    developed += Math.hypot(x - prev, (hi - lo) / n);
    prev = x;
  }
  return developed * length;
}

interface Bucket {
  step: 'wall-finish' | 'finish-parts';
  role: BuyRole;
  /** what the buy is for, in words */
  colour?: string;
  /** square feet, one coat */
  sqft: number;
  groups: Set<FinishGroupId>;
}

const SIZES: Record<BuyRole, { small: CoverageId; big?: CoverageId }> = {
  primer: { small: 'primer-quart', big: 'primer-gallon' },
  paint: { small: 'paint-quart', big: 'paint-gallon' },
  stain: { small: 'stain-quart' },
  clear: { small: 'clear-pack' },
};

const price = (id: CoverageId) => item(FINISH_COVERAGE[id].item)?.price ?? 0;

/** Whole units of one product to cover `sqft` of one coat, quarts or gallons plus quarts, whichever is cheaper. Coats and waste are in. */
export function unitsFor(role: BuyRole, sqft: number): { id: CoverageId; qty: number }[] {
  const { small, big } = SIZES[role];
  const s = FINISH_COVERAGE[small];
  const need = sqft * s.coats.value * (1 + s.waste.value);
  if (need <= 0) return [];
  const smallOnly = Math.ceil(need / s.coverage.value - 1e-9);
  if (!big) return [{ id: small, qty: smallOnly }];
  const b = FINISH_COVERAGE[big];
  let best = { gallons: 0, quarts: smallOnly, cost: smallOnly * price(small) };
  for (let gallons = 1; gallons <= Math.ceil(need / b.coverage.value - 1e-9); gallons++) {
    const quarts = Math.max(0, Math.ceil((need - gallons * b.coverage.value) / s.coverage.value - 1e-9));
    const cost = gallons * price(big) + quarts * price(small);
    if (cost < best.cost - 1e-9) best = { gallons, quarts, cost };
  }
  return [
    ...(best.gallons ? [{ id: big, qty: best.gallons }] : []),
    ...(best.quarts ? [{ id: small, qty: best.quarts }] : []),
  ];
}

const phaseIdx = (id: Step['phase']) => PHASES.findIndex((x) => x.id === id);

/** Make `a, b and c` out of a list. */
const andList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * Spec §6: measure the tagged parts, buy what their finishes need, and add the steps that apply them.
 * Runs before the steps are sorted, so it can push into `lines`, `steps` and `extensions`.
 */
export function applyFinishes(input: FinishInput): FinishResult {
  const { recipe, paints, g, height, solids, surfaces, steps, lines, extensions } = input;
  const finishes = new Map<string, ResolvedFinish>();
  const ignored = new Set<string>();

  // ---- every tagged part: its group, its finish, its area in square inches ----
  interface PartMeasure { group: FinishGroupId; finish?: ResolvedFinish; area: number; ribbon: boolean; steps: Set<string> }
  const measured = new Map<string, PartMeasure>();
  const touch = (part: string, group: FinishGroupId, area: number, ribbon: boolean, step: string) => {
    let m = measured.get(part);
    if (!m) {
      const r = resolveFinish({ finishes: recipe.finishes, part, group, paints });
      r.ignored.forEach((k) => ignored.add(k));
      m = { group, finish: r.finish, area: 0, ribbon, steps: new Set() };
      measured.set(part, m);
      if (r.finish) finishes.set(part, r.finish);
    }
    m.area += area;
    m.steps.add(step);
  };
  for (const s of solids) if (s.finish && !NOT_FINISHED.has(s.kind)) touch(s.part, s.finish, solidArea(s), false, s.step);
  for (const s of surfaces) if (s.finish) touch(s.part, s.finish, surfaceArea(s, g, height), true, s.step);

  // ---- area per (step, product, colour) ----
  const buckets = new Map<string, Bucket>();
  const add = (step: Bucket['step'], role: BuyRole, colour: string | undefined, group: FinishGroupId, sqin: number) => {
    const key = [step, role, role === 'paint' || role === 'stain' ? colour : ''].join('|');
    const b = buckets.get(key) ?? { step, role, colour, sqft: 0, groups: new Set() };
    b.sqft += sqin / 144;
    b.groups.add(group);
    buckets.set(key, b);
  };
  const need = { walls: false, parts: false };
  const touched = { walls: new Set<string>(), parts: new Set<string>(), partSteps: new Set<string>() };
  for (const [part, m] of measured) {
    if (!m.finish || m.group === 'exterior') continue;
    const walls = WALL_GROUPS.includes(m.group);
    const material = MATERIALS[m.finish.material];
    if (material.buys.length === 0) continue;
    need[walls ? 'walls' : 'parts'] = true;
    (walls ? touched.walls : touched.parts).add(part);
    if (!walls) m.steps.forEach((x) => touched.partSteps.add(x));
    for (const rule of material.buys) {
      add(walls ? 'wall-finish' : 'finish-parts', rule.role, m.finish.colour ? m.finish.label.replace(/^[^,]*, /, '') : undefined, m.group, m.area);
    }
  }

  // ---- priced lines ----
  const stepFor: Record<Bucket['step'], string> = { 'wall-finish': 'walls and ceiling', 'finish-parts': 'cabinets, counters and bed frame' };
  for (const b of buckets.values()) {
    const what = b.role === 'primer' ? 'primer' : b.role === 'clear' ? 'clear coat' : `${b.role}${b.colour ? `, ${b.colour}` : ''}`;
    for (const u of unitsFor(b.role, b.sqft)) {
      lines.push({ item: FINISH_COVERAGE[u.id].item, qty: u.qty, step: b.step, for: `${what} for the ${stepFor[b.step]}`, module: FINISH_MODULE });
    }
  }

  // ---- steps, only when something needs them ----
  const sqftOf = (step: Bucket['step']) => [...buckets.values()].filter((b) => b.step === step && (b.role === 'paint' || b.role === 'stain' || b.role === 'clear')).reduce((t, b) => t + b.sqft, 0);
  const uses = (step: Bucket['step'], role: BuyRole) => [...buckets.values()].some((b) => b.step === step && b.role === role);
  const halves = (n: number) => Math.round(n * 2) / 2;
  const nap = fmtIn(3 / 8);
  const edge = fmtIn(2);

  const howFor = (step: Bucket['step'], show: string[]): Step['how'] => {
    const out: Step['how'] = [];
    const sub = step === 'wall-finish' ? 'panel' : 'part';
    if (uses(step, 'primer')) {
      out.push({
        text: `Mask the floor, the windows and anything already fastened. With the brush, cut in ${edge} around every edge, then roll one coat of primer with a ${nap} nap roller. Let it dry as the can says.`,
        show,
      });
      out.push({ text: `Roll two coats of paint the same way, letting each dry before the next. Check each coat for runs and thin spots.`, show });
    }
    if (uses(step, 'stain')) {
      out.push({ text: `Wipe on the stain with a rag, with the grain, and wipe off the extra after a few minutes. Test it on a scrap ${sub} first. Let it dry fully.`, show });
    }
    if (uses(step, 'clear')) {
      out.push({ text: `Brush on a thin coat of clear coat, with the grain. Let it dry, sand lightly with fine sandpaper, wipe off the dust, then brush on the second coat.`, show });
    }
    return out;
  };

  const wallParts = [...touched.walls];
  if (need.walls) {
    steps.push({
      id: 'wall-finish', phase: 'close', order: 45, title: 'Finish the walls and ceiling',
      why: 'The van is empty now. Painting or sealing the panels is quick with no furniture in the way, and nothing has to be taped around later.',
      how: [
        { text: `Finish the ${andList(WALL_GROUPS.filter((gr) => [...measured.values()].some((m) => m.group === gr && m.finish && MATERIALS[m.finish.material].buys.length)).map((gr) => groupName(gr).toLowerCase()))} panels while the van is empty.`, show: wallParts },
        ...howFor('wall-finish', wallParts),
      ],
      check: 'Every panel has an even coat, with no bare patches along the edges.',
      needs: ['wall-panels', 'ceiling-panels'],
      tools: [...(uses('wall-finish', 'primer') ? ['roller'] : []), 'brush'],
      hours: Math.max(1, halves(sqftOf('wall-finish') / 60)),
      module: FINISH_MODULE,
    });
  }

  if (need.parts) {
    const partIds = [...touched.parts];
    const furnitureSteps = [...touched.partSteps].filter((id) => {
      const s = steps.find((x) => x.id === id);
      return s && phaseIdx(s.phase) <= phaseIdx('furniture');
    });
    steps.push({
      id: 'finish-parts', phase: 'furniture', order: 2, title: 'Finish the parts',
      why: 'Sanding and finishing every face is far easier flat on sawhorses than inside the van.',
      how: [
        { text: `Cut the cabinet, counter and bed parts from the cut list. Sand each one smooth, round the sharp corners, and wipe off the dust.`, show: partIds },
        { text: `Finish every face and edge flat on sawhorses, the hidden faces too, before any part goes in the van.`, show: partIds },
        ...howFor('finish-parts', partIds),
      ],
      check: 'Every face and edge of every part is coated, with no bare plywood showing.',
      ...(need.walls ? { needs: ['wall-finish'] } : {}),
      tools: ['sander', 'brush', ...(uses('finish-parts', 'primer') ? ['roller'] : [])],
      hours: Math.max(2, halves(sqftOf('finish-parts') / 40)),
      module: FINISH_MODULE,
    });
    steps.push({
      id: 'finish-touchup', phase: 'finish', order: 5, title: 'Touch up the finish',
      why: 'Fastening parts in the van scratches them, and screw holes need filling. This is the last chance before the mattresses go on.',
      how: [
        { text: `Fill the screw holes with wood filler, let it dry, and sand it flush with fine sandpaper.`, show: partIds },
        { text: `Brush on a last coat where the finish is scratched or thin, and touch up the filled holes.`, show: partIds },
      ],
      check: 'No bare wood, screw holes or scratches show from the aisle.',
      needs: furnitureSteps,
      tools: ['sander', 'brush'],
      hours: 1,
      module: FINISH_MODULE,
    });
    // module steps that cut those parts point at the one place the finish happens
    for (const id of touched.partSteps) {
      if (!steps.some((s) => s.id === id)) continue;
      extensions.push({ step: id, how: [{ text: 'Use the parts cut and finished in "Finish the parts". Fasten them in place; touch-ups come after.' }] });
    }
  }

  return { finishes, ignored: [...ignored] };
}
