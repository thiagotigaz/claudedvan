import { derive } from '../model/derive';
import { STOCK, WELL_LID, WELL_SIDE, type Params } from '../model/params';
import { MODULES, moduleById } from '../modules';
import { BASE } from '../modules/base';
import { vanById } from '../vans';
import { CATALOG, PURCHASES, item, type CatalogItem, type Purchase } from './catalog';
import { packBoards, runFeet } from './geom';
import { circuits, fuseListText, type OneLine } from '../electrical/circuits';
import { electricalChecks } from '../electrical/checks';
import { applyFinishes, FINISH_MODULE } from './finishes';
import type { ResolvedFinish } from '../finishes/resolve';
import { doorCheck, fixtureClear } from './layout';
import { applyManual, placeZones } from './manual';
import { applySafety } from '../safety/apply';
import { buildFacts } from '../safety/rules';
import { moverProblems, openChecks } from './movers';
import { mergeDetail } from '../howto/detail';
import { cleanCalendar } from '../calendar/settings';
import {
  PHASES, SLOTS, howOf,
  type Anchor, type AnchorType, type BayItem, type BomLine, type Charge, type Check, type Contribution, type Ctx, type Facts, type Fixture, type FloorHole, type Load, type ModuleDef, type Mover, type ParamDefs,
  type PartInfo, type PartRow, type PhaseId, type PowerPart, type Recipe, type Run, type SlotId, type Solid, type Step, type Surface, type Value,
} from './types';

/** Values a module or van runs with: its defaults, overridden by the recipe. */
export function valuesFor(owner: string, defs: ParamDefs, values: Recipe['values']): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const [k, def] of Object.entries(defs)) {
    const v = values[`${owner}.${k}`];
    // a number saved before an option became a choice (a TV size) still picks its choice
    if (def.kind === 'choice' && v !== undefined) out[k] = def.choices.some((c) => c.id === String(v)) ? String(v) : def.value;
    else if (v === undefined || typeof v !== typeof def.value) out[k] = def.value;
    else if (def.kind !== 'choice') {
      const n = Number(v);
      out[k] = Number.isFinite(n) ? Math.min(def.max ?? Infinity, Math.max(def.min ?? 0, n)) : def.value;
    }
  }
  return out;
}

/** Make anything read from storage or pasted by a person into a recipe the app can run. */
export function sanitizeRecipe(raw: unknown, fallback: Recipe): Recipe {
  if (!raw || typeof raw !== 'object') return structuredClone(fallback);
  const r = raw as Partial<Recipe>;
  const obj = <T,>(x: unknown): x is Record<string, T> => !!x && typeof x === 'object' && !Array.isArray(x);
  const van = typeof r.van === 'string' ? r.van : fallback.van;
  const values: Recipe['values'] = {};
  if (obj<Value>(r.values)) {
    for (const [k, v] of Object.entries(r.values)) {
      if (typeof v !== 'number' && typeof v !== 'string') continue;
      // older builds kept van measurements under "van."; they belong to the van they were taken on
      values[k.startsWith('van.') ? `${van}.${k.slice(4)}` : k] = v;
    }
  }
  const strings = (x: unknown) => (obj<unknown>(x) ? Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v === 'string')) as Record<string, string> : {});
  const finishes = strings(r.finishes);
  const calendar = cleanCalendar(r.calendar);
  return {
    id: typeof r.id === 'string' ? r.id : 'custom',
    name: typeof r.name === 'string' && r.name.trim() ? r.name : 'My build',
    blurb: typeof r.blurb === 'string' ? r.blurb : '',
    van,
    modules: strings(r.modules) as Recipe['modules'],
    values,
    contingency: typeof r.contingency === 'number' && r.contingency >= 0 ? r.contingency : 12,
    swaps: strings(r.swaps),
    ...(Object.keys(finishes).length ? { finishes } : {}),
    done: Array.isArray(r.done) ? r.done.filter((x): x is string => typeof x === 'string') : [],
    ...(calendar ? { calendar } : {}),
  };
}

/** Used when a slot is empty, so the shell and bed geometry always resolve. */
const FALLBACK: Omit<Params, 'slideRear' | 'slideWidth' | 'slideHeight' | 'interiorHeight' | 'widthLow' | 'widthTop' | 'curveStart' | 'betweenWells' | 'wellStart' | 'wellLength' | 'wellHeight' | 'doorOpening' | 'floorAboveGround' | 'buildLength' | 'wallCavity' | 'pillarFirst' | 'pillarSpacing' | 'floorRib'> = {
  floorFoam: 0, floorPly: 0, floorVinyl: 0, floorGap: 0.25,
  wallBuild: 0, ceilingBuild: 0, wireChase: 40, frontPostsOnBed: 0, tankDepth: 0, baySide: -1, chaseSide: -1, powerCupboard: 0, aisleCupboardDriver: 0, aisleCupboardPassenger: 0,
  flareDepth: 0, rearGap: 1.5, zoneDepth: 52, beamInset: STOCK.post.w, postTop: 76,
  lowerDeck: 25, lowerMattress: 4, bunkSleepDeck: 59.5, bunkRaisedDeck: 73, bunkMattress: 3,
  slabLength: 26, slabTop: 4.5, stoveBay: 7,
};

export interface PricedLine extends BomLine {
  /** the item the modules asked for, before any swap */
  asked: string;
  name: string;
  unit: string;
  price: number;
  total: number;
  catalog?: CatalogItem;
  purchase?: Purchase;
  module: string;
}

export interface Project {
  recipe: Recipe;
  van: ReturnType<typeof vanById>;
  modules: { slot: SlotId; def: ModuleDef; values: Record<string, Value> }[];
  p: Params;
  g: ReturnType<typeof derive>;
  steps: Step[];
  stepIndex: Map<string, number>;
  solids: Solid[];
  surfaces: Surface[];
  runs: Run[];
  fixtures: Fixture[];
  /** the moving parts modules declared, closed; solids name them with `mover` */
  movers: Mover[];
  anchors: Anchor[];
  /** every hole through the floor steel, checked against the van maker's no-drill zones */
  holes: FloorHole[];
  anchorTypes: AnchorType[];
  bom: PricedLine[];
  parts: PartRow[];
  info: Record<string, PartInfo>;
  checks: Check[];
  /** what draws power every day, and what charges the battery */
  loads: Load[];
  /** the power system's parts with their ratings, and the one-line diagram's circuits made from them (wiring-and-safety §5.3) */
  power: PowerPart[];
  circuits: OneLine;
  charges: Charge[];
  /** numbers the modules report for comparing builds; {} when none report any */
  facts: Facts;
  problems: string[];
  /** the finish of every tagged part, by part id (finishes spec §6) */
  finishes: Map<string, ResolvedFinish>;
  totals: { now: number; later: number; contingency: number; byStep: Map<string, number>; byModule: Map<string, number> };
}

const phaseIdx = (ph: PhaseId) => PHASES.findIndex((x) => x.id === ph);

/** Turn a recipe into everything the pages show: dimensions, geometry, ordered steps, priced parts. */
export function compose(recipe: Recipe, opts: { t?: number } = {}): Project {
  const van = vanById(recipe.van);
  const vv = valuesFor(van.id, van.params, recipe.values) as Record<keyof typeof van.params, number>;
  const problems: string[] = [];
  if (van.id !== recipe.van) problems.push(`Unknown van "${recipe.van}". Showing the ${van.name}.`);

  const modules = SLOTS.flatMap((slot) => {
    const id = recipe.modules[slot.id];
    if (!id) {
      if (slot.required) problems.push(`Nothing picked for ${slot.name}.`);
      return [];
    }
    const def = moduleById(id);
    if (!def || def.slot !== slot.id) {
      problems.push(`Unknown module "${id}" for ${slot.name}.`);
      return [];
    }
    return [{ slot: slot.id, def, values: valuesFor(def.id, def.params, recipe.values) }];
  });
  const has = (slot: SlotId) => modules.find((m) => m.slot === slot)?.def.id;
  for (const m of modules) for (const r of m.def.requires ?? []) if (!has(r)) problems.push(`${m.def.name} needs something in ${SLOTS.find((s) => s.id === r)?.name}.`);

  // ---- resolve the flat dimensions: van shell less the floor and wall build-up ----
  const decided: Partial<Params> = {};
  for (const m of modules) Object.assign(decided, m.def.resolve?.(m.values as never));
  const b = { ...FALLBACK, ...decided };
  const floorUp = b.floorFoam + b.floorPly + b.floorVinyl;
  const p: Params = {
    ...b,
    interiorHeight: vv.heightBare - floorUp - b.ceilingBuild,
    widthLow: vv.widthLowBare - 2 * b.wallBuild,
    widthTop: vv.widthTopBare - 2 * b.wallBuild,
    curveStart: vv.curveStartBare - floorUp,
    betweenWells: vv.wellsBare - 2 * WELL_SIDE,
    wellStart: vv.wellStart,
    wellLength: vv.wellLength,
    wellHeight: vv.wellTub + WELL_LID - floorUp,
    doorOpening: vv.doorOpening,
    floorAboveGround: vv.floorAboveGround + floorUp,
    buildLength: vv.buildLength,
    wallCavity: vv.wallCavity,
    pillarFirst: vv.pillarFirst,
    pillarSpacing: vv.pillarSpacing,
    slideRear: vv.slideRear,
    slideWidth: vv.slideWidth,
    slideHeight: vv.slideHeight - floorUp,
    floorRib: vv.floorRib,
  };
  const g = derive(p);
  const fixtures: Fixture[] = [];
  const solids: Solid[] = [];
  // what later modules see as taking up space: not layout marks, and not things a later step
  // covers up (floor deadener under the foam), which are flat on the steel
  const inTheWay: Solid[] = [];
  const ctx: Ctx = { p, g, t: opts.t ?? 0, has, fixtures, solids: inTheWay, noDrill: placeZones(van.manual, p).map((z) => z.at) };

  // ---- collect every module's contribution ----
  const steps: Step[] = [];
  const surfaces: Surface[] = [];
  const runs: Run[] = [];
  const anchors: Anchor[] = [];
  const holes: FloorHole[] = [];
  const anchorTypes: AnchorType[] = [];
  const lines: (BomLine & { module: string })[] = [];
  const parts: PartRow[] = [];
  const info: Record<string, PartInfo> = {};
  const checks: Check[] = [];
  const movers: Mover[] = [];
  const slotOrder = new Map<string, number>();
  const extensions: { step: string; how: Step['how'] }[] = [];
  const loads: Load[] = [];
  const charges: Charge[] = [];
  const bay: BayItem[] = [];
  const power: PowerPart[] = [];
  const facts: Facts = {};
  const settles: NonNullable<Contribution['settle']>[] = [];
  for (const [i, m] of [{ def: BASE, values: {} }, ...modules].entries()) {
    const c = m.def.build(ctx, m.values as never);
    slotOrder.set(m.def.id, i);
    // authored sub-step detail goes in first, so no other module's line can shift an index
    const merged = mergeDetail(c.steps ?? [], c.detail);
    problems.push(...merged.problems.map((p) => `${m.def.name}: ${p}`));
    for (const s of merged.steps) steps.push({ ...s, module: m.def.id });
    extensions.push(...(c.extend ?? []));
    const mine = (c.solids ?? []).map((s) => ({ ...s, module: m.def.id }));
    solids.push(...mine);
    inTheWay.push(...mine.filter((s) => s.kind !== 'mark' && s.kind !== 'deadener'));
    surfaces.push(...(c.surfaces ?? []));
    runs.push(...(c.runs ?? []).map((r) => ({ ...r, ft: runFeet(r) })));
    fixtures.push(...(c.fixtures ?? []).map((f) => ({ ...f, module: m.def.id })));
    movers.push(...(c.movers ?? []).map((mv) => ({ ...mv, module: m.def.id })));
    anchors.push(...(c.anchors ?? []));
    holes.push(...(c.holes ?? []));
    anchorTypes.push(...(c.anchorTypes ?? []));
    lines.push(...(c.bom ?? []).map((l) => ({ ...l, module: m.def.id })));
    parts.push(...(c.parts ?? []));
    Object.assign(info, c.info);
    checks.push(...(c.checks ?? []));
    loads.push(...(c.loads ?? []));
    charges.push(...(c.charges ?? []));
    bay.push(...(c.bay ?? []));
    power.push(...(c.power ?? []));
    Object.assign(facts, c.facts);
    if (c.settle) settles.push(c.settle);
  }
  // ---- checks that need the whole build: the energy budget, what fits in the bay ----
  for (const settle of settles) {
    const c = settle({ loads, charges, bay, solids: [...solids] });
    solids.push(...(c.solids ?? []));
    checks.push(...(c.checks ?? []));
    Object.assign(facts, c.facts);
  }

  // ---- the one-line diagram's circuits: wire, amps, fuse and voltage drop per branch (wiring-and-safety §5.3) ----
  const oneLine = circuits({ runs, fixtures, power, van, loads });
  checks.push(...electricalChecks(oneLine, { power, fixtures }));

  // ---- the connect step's fuse list comes from those circuits: a module's `build` runs before they exist ----
  const fuseList = fuseListText(oneLine);
  const connect = steps.find((s) => s.id === 'power-connect');
  if (connect && fuseList) {
    const at = connect.how.findIndex((h) => howOf(h).show?.includes('@runs:dc'));
    if (at >= 0) {
      const feed = power.find((p) => p.kind === 'fuse-block')?.fuse;
      const text = `Feed the fuse block from the positive busbar${feed ? ` through its ${feed} A feed fuse` : ''}. Land every labeled 12V tail on its own fuse, sized for its wire: ${fuseList}.`;
      connect.how = connect.how.map((h, i) => (i === at ? { ...howOf(h), text } : h));
    }
  }

  // ---- nothing in the sliding door opening, whichever module put it there ----
  checks.push(doorCheck(g, fixtures, solids));
  // ---- no wall fixture inside or right over another module's furniture ----
  checks.push(fixtureClear(fixtures, solids));
  // ---- every drawer and tray opened all the way hits nothing, and the aisle left beside it ----
  checks.push(...openChecks(movers, solids, new Set(steps.map((s) => s.id)), g.halfAt));

  // ---- what the van maker's manual says: rules on steps, floor zones over the fuel tank ----
  const manual = applyManual(van.manual, p, g, steps, holes);
  extensions.push(...manual.extend);
  // ---- what the safety rules say: rules on steps, each with its source (wiring-and-safety §7.1) ----
  extensions.push(...applySafety(buildFacts({ oneLine, power, lines, solids, holes }), steps).extend);
  solids.push(...manual.solids);
  Object.assign(info, manual.info);
  checks.push(...manual.checks);

  // ---- what the finishes need: priced lines and the steps that apply them (finishes spec §6) ----
  slotOrder.set(FINISH_MODULE, modules.length + 1);
  const { finishes } = applyFinishes({ recipe, paints: van.paints, g, height: p.interiorHeight, solids, surfaces, steps, lines, extensions });

  // ---- instructions other modules add to a step, then the step's own closing ones ----
  for (const s of steps) {
    const more = extensions.filter((e) => e.step === s.id).flatMap((e) => e.how);
    if (more.length || s.howEnd) s.how = [...s.how, ...more, ...(s.howEnd ?? [])];
  }

  // ---- build order ----
  steps.sort((a, b) => phaseIdx(a.phase) - phaseIdx(b.phase) || a.order - b.order || slotOrder.get(a.module!)! - slotOrder.get(b.module!)!);
  const stepIndex = new Map(steps.map((s, i) => [s.id, i]));
  for (const s of steps) {
    for (const n of s.needs ?? []) {
      const i = stepIndex.get(n);
      if (i !== undefined && i > stepIndex.get(s.id)!) problems.push(`"${s.title}" needs "${steps[i].title}", which comes later.`);
    }
  }
  const known = (step: string, what: string) => {
    if (!stepIndex.has(step)) problems.push(`${what} belongs to step "${step}", which is not in this build.`);
  };
  for (const x of [...solids, ...surfaces, ...runs, ...fixtures, ...anchors, ...lines]) known(x.step, 'part' in x ? x.part : 'id' in x ? x.id : 'item' in x ? x.item : x.type);
  problems.push(...moverProblems(movers, solids, new Set(steps.map((s) => s.id))));

  // ---- lumber: pack every cut of the same stock onto boards ----
  const cutsByItem = new Map<string, { cuts: number[]; step: string }>();
  for (const part of parts) {
    if (!part.item || part.len === undefined) continue;
    const e = cutsByItem.get(part.item) ?? { cuts: [], step: part.step ?? steps[0].id };
    for (let i = 0; i < part.qty; i++) e.cuts.push(part.len);
    if (part.step && (stepIndex.get(part.step) ?? 1e9) < (stepIndex.get(e.step) ?? 1e9)) e.step = part.step;
    cutsByItem.set(part.item, e);
  }
  for (const [id, e] of cutsByItem) {
    const board = item(id)?.length ?? 96;
    const n = packBoards(e.cuts, board).length;
    lines.push({ item: id, qty: n, step: e.step, for: `${e.cuts.length} cuts, packed onto ${board / 12} ft boards`, module: 'cut list' });
  }

  // ---- swap items the recipe replaced with an alternative from the same group ----
  for (const l of lines) {
    const to = recipe.swaps?.[l.item];
    const from = item(l.item);
    (l as { asked?: string }).asked = l.item;
    if (to && from?.group && item(to)?.group === from.group) l.item = to;
  }

  // ---- merge lines for the same item, buy at the earliest step ----
  const merged = new Map<string, PricedLine>();
  for (const l of lines as (BomLine & { module: string; asked: string })[]) {
    const c = item(l.item);
    if (!c) problems.push(`Catalog has no item "${l.item}".`);
    const prev = merged.get(l.item);
    if (prev) {
      prev.qty += l.qty;
      if ((stepIndex.get(l.step) ?? 1e9) < (stepIndex.get(prev.step) ?? 1e9)) prev.step = l.step;
      prev.for = [prev.for, l.for].filter(Boolean).join('; ');
      prev.later = prev.later && l.later;
    } else {
      merged.set(l.item, { ...l, name: c?.name ?? l.item, unit: c?.unit ?? '', price: c?.price ?? 0, total: 0, catalog: c, purchase: PURCHASES.get(l.item) });
    }
  }
  const bom = [...merged.values()].map((l) => ({ ...l, qty: Math.round(l.qty * 100) / 100, total: Math.round(l.qty * l.price * 100) / 100 }));
  bom.sort((a, b) => (stepIndex.get(a.step) ?? 0) - (stepIndex.get(b.step) ?? 0));

  const byStep = new Map<string, number>();
  const byModule = new Map<string, number>();
  let now = 0;
  let later = 0;
  for (const l of bom) {
    if (l.later) later += l.total;
    else {
      now += l.total;
      byStep.set(l.step, (byStep.get(l.step) ?? 0) + l.total);
    }
  }
  for (const l of lines) {
    const c = item(l.item);
    if (c && !l.later) byModule.set(l.module, (byModule.get(l.module) ?? 0) + l.qty * c.price);
  }

  return {
    recipe, van, modules, p, g, steps, stepIndex, solids, surfaces, runs, fixtures, movers, anchors, holes, anchorTypes, bom, parts, info, checks, loads, power, circuits: oneLine, charges, facts, problems, finishes,
    totals: { now, later, contingency: Math.round((now * recipe.contingency) / 100), byStep, byModule },
  };
}

/** Every module that could fill a slot. */
export const choicesFor = (slot: SlotId) => MODULES.filter((m) => m.slot === slot);

/** The recipe with one slot swapped, for comparing prices. */
export const withModule = (r: Recipe, slot: SlotId, id: string | undefined): Recipe => ({ ...r, modules: { ...r.modules, [slot]: id } });

export { CATALOG };
