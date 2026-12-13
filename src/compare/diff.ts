/** What differs between two or three builds, as sections of rows (compare-builds spec §6). Pure logic: no React, no DOM. */
import { groupSlots } from '../components/slotGroups';
import { valuesFor, type Project } from '../engine/compose';
import { FINISH_GROUPS, type FinishGroupId, type ParamDef, type Recipe, type Value } from '../engine/types';
import { formatFinish, resolveFinish, type ResolvedFinish } from '../finishes/resolve';
import { fmtIn, usd } from '../model/format';
import { vanById } from '../vans';
import { moneyDelta, row, type Cell, type Row, type Section } from './rows';

export interface Build {
  recipe: Recipe;
  project: Project;
}

/**
 * Setup prints every number bare, and a param has no unit field. Counts, hours, amps and the like are told
 * from lengths by their label; everything else is inches and gets shop fractions.
 */
const NOT_A_LENGTH = /number|amps|hours|liters|bays|drawers|bins|coats|waste|points|stacked/i;

function say(def: ParamDef, v: Value | undefined): string {
  if (v === undefined) return '—';
  if (def.kind === 'choice') return def.choices.find((c) => c.id === String(v))?.label ?? String(v);
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  return NOT_A_LENGTH.test(def.label) ? String(n) : fmtIn(n);
}

/** One row per param that reads differently across the builds. */
function paramRows(owner: string, ownerName: string, defs: Record<string, ParamDef>, values: Record<string, Value>[]): Row[] {
  const rows: Row[] = [];
  for (const [key, def] of Object.entries(defs)) {
    const cells: Cell[] = values.map((v) => ({ text: say(def, v[key]) }));
    const r = row(`${owner}.${key}`, `${ownerName} · ${def.label}`, cells);
    if (!r.same) rows.push(r);
  }
  return rows;
}

function onlyIn(builds: Build[]): Section {
  const ids = builds.map((b) => new Set(b.project.modules.map((m) => m.def.id)));
  const cells: Cell[] = builds.map((b, i) => {
    const list = b.project.modules.filter((m) => !ids.some((s, j) => j !== i && s.has(m.def.id))).map((m) => m.def.name);
    return { text: list.length ? list.join(', ') : 'Nothing', list };
  });
  return { id: 'only', name: 'Only in this build', rows: [row('only', 'Only in this build', cells)] };
}

function parts(builds: Build[]): Section {
  const rows: Row[] = [];
  for (const group of groupSlots()) {
    for (const slot of group.slots) {
      const mods = builds.map((b) => b.project.modules.find((m) => m.slot === slot.id));
      if (!mods.some(Boolean)) continue;
      const cells: Cell[] = mods.map((m, i) =>
        m
          ? { text: m.def.name, money: builds[i].project.totals.byModule.get(m.def.id) ?? 0 }
          : { text: 'none' in slot ? slot.none.name : 'None', none: true },
      );
      rows.push(row(slot.id, slot.name, cells, moneyDelta(cells)));
    }
  }
  return { id: 'parts', name: 'Parts of the build', rows };
}

function options(builds: Build[]): Section {
  const rows: Row[] = [];
  for (const group of groupSlots()) {
    for (const slot of group.slots) {
      const mods = builds.map((b) => b.project.modules.find((m) => m.slot === slot.id));
      const first = mods[0];
      if (!first || !mods.every((m) => m?.def.id === first.def.id)) continue;
      const def = first.def;
      const values = builds.map((b) => valuesFor(def.id, def.params, b.recipe.values));
      rows.push(...paramRows(def.id, def.name, def.params, values));
    }
  }
  const van = builds[0].project.van;
  if (builds.every((b) => b.project.van.id === van.id)) {
    const v = vanById(van.id);
    const values = builds.map((b) => valuesFor(v.id, v.params, b.recipe.values));
    rows.push(...paramRows(v.id, v.name, v.params, values));
  }
  return { id: 'options', name: 'Options', rows };
}

function storeParts(builds: Build[]): Section {
  // per build: catalog group -> the chosen items, in plan order
  const chosen = builds.map((b) => {
    const groups = new Map<string, Map<string, { name: string; price: number }>>();
    for (const l of b.project.bom) {
      const g = l.catalog?.group;
      if (!g) continue;
      if (!groups.has(g)) groups.set(g, new Map());
      if (!groups.get(g)!.has(l.item)) groups.get(g)!.set(l.item, { name: l.name, price: l.price });
    }
    return groups;
  });
  const rows: Row[] = [];
  const seen = new Set<string>();
  for (const groups of chosen) {
    for (const g of groups.keys()) {
      if (seen.has(g)) continue;
      seen.add(g);
      // a group only one build has is a difference in Parts, not a different choice of store part
      if (!chosen.every((c) => c.has(g))) continue;
      const cells: Cell[] = chosen.map((c) => ({ text: [...c.get(g)!.values()].map((i) => `${i.name} · ${usd(i.price)}`).join(' + ') }));
      const keys = chosen.map((c) => [...c.get(g)!.keys()].sort().join('|'));
      if (keys.every((k) => k === keys[0])) continue;
      rows.push(row(`store:${g}`, g, cells));
    }
  }
  return { id: 'store', name: 'Store parts', rows };
}

interface Line {
  name: string;
  qty: number;
  total: number;
}

function shoppingLines(builds: Build[]): Section {
  const perBuild = builds.map((b) => {
    const m = new Map<string, Line>();
    for (const l of b.project.bom) {
      const cur = m.get(l.item);
      if (cur) {
        cur.qty += l.qty;
        cur.total += l.total;
      } else m.set(l.item, { name: l.name, qty: l.qty, total: l.total });
    }
    return m;
  });
  const missing = (id: string) => perBuild.some((m) => !m.has(id));
  const cells: Cell[] = perBuild.map((m) => {
    const lines = [...m.entries()].filter(([id]) => missing(id)).map(([, l]) => l);
    const money = lines.reduce((s, l) => s + l.total, 0);
    return {
      text: `${lines.length} ${lines.length === 1 ? 'line' : 'lines'} · ${usd(money)}`,
      money,
      list: lines.map((l) => `${Math.round(l.qty * 100) / 100} × ${l.name} · ${usd(l.total)}`),
    };
  });
  return { id: 'lines', name: 'Shopping lines', rows: [row('lines', 'Not in every build', cells, moneyDelta(cells))] };
}

function checks(builds: Build[]): Section {
  const rows: Row[] = [];
  const seen = new Set<string>();
  for (const b of builds) {
    for (const c of b.project.checks) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      const each = builds.map((x) => x.project.checks.find((k) => k.id === c.id));
      if (each.every((k) => !k || k.status === 'ok')) continue;
      const cells: Cell[] = each.map((k) => (k ? { text: k.value, status: k.status } : { text: '—' }));
      rows.push(row(c.id, c.label, cells));
    }
  }
  return { id: 'checks', name: 'Checks', rows };
}

/** One finish row. `undefined` in `fs` is "not set"; `null` is a build with no part here. `same` compares material and colour, not the label. */
function finishRow(id: string, label: string, fs: (ResolvedFinish | undefined | null)[], builds: Build[]): Row {
  const cells: Cell[] = fs.map((f, i) => {
    if (f === null) return { text: '—' };
    if (!f) return { text: 'Not set' };
    const paint = f.material === 'factory' ? builds[i].project.van.paints?.find((p) => p.code === f.colour) : undefined;
    return { text: f.label, ...(f.hex ? { swatch: f.hex } : {}), ...(paint?.hexSource === 'estimate' ? { approx: true } : {}) };
  });
  const keys = fs.map((f) => (f ? formatFinish({ material: f.material, colour: f.colour }) : ''));
  return { id, label, cells, same: keys.every((k) => k === keys[0]) };
}

function finishes(builds: Build[]): Section {
  // per build: the group of each tagged part
  const groupOf = builds.map((b) => {
    const m = new Map<string, FinishGroupId>();
    for (const s of [...b.project.solids, ...b.project.surfaces]) if (s.finish && !m.has(s.part)) m.set(s.part, s.finish);
    return m;
  });
  const rows: Row[] = [];
  for (const g of FINISH_GROUPS) {
    if (!groupOf.some((m) => [...m.values()].includes(g.id))) continue;
    const fs = builds.map((b, i) =>
      [...groupOf[i].values()].includes(g.id)
        ? resolveFinish({ finishes: b.recipe.finishes, group: g.id, paints: b.project.van.paints }).finish
        : null,
    );
    rows.push(finishRow(`finishes:${g.id}`, g.name, fs, builds));
    const overrides = new Set<string>();
    builds.forEach((b, i) => {
      for (const [part, f] of b.project.finishes) if (f.from === 'part' && groupOf[i].get(part) === g.id) overrides.add(part);
    });
    for (const part of overrides) {
      const name = builds.map((b) => b.project.info[part]?.name).find(Boolean) ?? part;
      rows.push(finishRow(`finishes:${g.id}:${part}`, `${g.name} · ${name}`, builds.map((b, i) => (groupOf[i].has(part) ? b.project.finishes.get(part) : null)), builds));
    }
  }
  return { id: 'finishes', name: 'Colours and finishes', rows };
}

/** The sections of the comparison after "Cost by phase": only-in, parts, options, store parts, shopping lines, checks, colours and finishes. */
export function compareBuilds(builds: Build[]): Section[] {
  return [onlyIn(builds), parts(builds), options(builds), storeParts(builds), shoppingLines(builds), checks(builds), finishes(builds)];
}
