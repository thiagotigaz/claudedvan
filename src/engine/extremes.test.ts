import { describe, expect, it } from 'vitest';
import { compose, choicesFor, withModule, type Project } from './compose';
import { SLOTS, type ModuleDef, type ParamDef, type Recipe, type Value } from './types';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';

/**
 * Every module in every van with its options pushed to the ends of their ranges. A module that
 * cannot hold what it is asked to may say so with a failing or warning check, but it must not
 * throw, hang, or hand back NaN or an impossible size.
 */
const family = RECIPES[0];

/** Number params with no `max` get this stand-in: twice the default, or ten steps past the min. */
export const stretchMax = (def: { value: number; min?: number; step?: number }): number => {
  const min = def.min ?? 0;
  return Math.max(def.value * 2, min + 10 * (def.step ?? 1));
};

type Case = { label: string; values: Record<string, Value> };

/** The values to try for one param: both ends of a number, every option of a choice. */
function extremesOf(def: ParamDef): Value[] {
  if (def.kind === 'choice') return def.choices.map((c) => c.id);
  const min = def.min ?? 0;
  const max = def.max ?? stretchMax(def);
  return min === max ? [min] : [min, max];
}

/** One param at a time, then everything at its low end, then everything at its high end. */
function casesFor(m: ModuleDef): Case[] {
  const out: Case[] = [];
  const all: [string, Value[]][] = Object.entries(m.params).map(([k, def]) => [k, extremesOf(def)]);
  for (const [k, vals] of all) {
    for (const v of vals) if (v !== m.params[k].value) out.push({ label: `${k}=${v}`, values: { [`${m.id}.${k}`]: v } });
  }
  const pick = (which: 'first' | 'last') =>
    Object.fromEntries(all.map(([k, vals]) => [`${m.id}.${k}`, which === 'first' ? vals[0] : vals[vals.length - 1]]));
  out.push({ label: 'all params at min', values: pick('first') }, { label: 'all params at max', values: pick('last') });
  return out;
}

const BAD_TEXT = /NaN|Infinity|undefined/;

/** Everything wrong with a composed build: non-finite numbers, impossible sizes, garbled text. */
export function trouble(p: Project): string[] {
  const out: string[] = [];
  const finite = (what: string, n: unknown) => {
    if (typeof n !== 'number' || !Number.isFinite(n)) out.push(`${what} is ${String(n)}`);
  };
  const size = (what: string, n: unknown) => {
    finite(what, n);
    if (typeof n === 'number' && n < 0) out.push(`${what} is negative (${n})`);
  };
  const text = (what: string, s: string | undefined) => {
    if (s !== undefined && BAD_TEXT.test(s)) out.push(`${what} reads "${s}"`);
  };

  for (const [k, v] of Object.entries(p.p)) if (typeof v === 'number') finite(`p.${k}`, v);
  for (const s of p.solids) for (const k of ['x0', 'x1', 'h0', 'h1', 'd0', 'd1'] as const) finite(`solid ${s.part}.${k}`, s[k]);
  for (const s of p.surfaces) for (const k of ['h0', 'h1', 'd0', 'd1', 'offset'] as const) finite(`surface ${s.part}.${k}`, s[k]);
  for (const r of p.runs) {
    r.pts.forEach((q, i) => q.forEach((n, j) => finite(`run ${r.id}.pts[${i}][${j}]`, n)));
    size(`run ${r.id}.ft`, r.ft);
  }
  for (const f of p.fixtures) for (const k of ['x', 'h', 'd'] as const) finite(`fixture ${f.id}.${k}`, f[k]);
  for (const a of p.anchors) for (const k of ['x', 'h', 'd'] as const) finite(`anchor ${a.type}.${k}`, a[k]);
  for (const r of p.parts) {
    size(`part ${r.id}.qty`, r.qty);
    if (r.len !== undefined) size(`part ${r.id}.len`, r.len);
    text(`part ${r.id}.size`, r.size);
    text(`part ${r.id}.name`, r.name);
  }
  for (const l of p.bom) {
    size(`bom ${l.item}.qty`, l.qty);
    finite(`bom ${l.item}.total`, l.total);
    text(`bom ${l.item}.for`, l.for);
  }
  finite('totals.now', p.totals.now);
  for (const c of p.checks) {
    text(`check ${c.id}.value`, c.value);
    text(`check ${c.id}.detail`, c.detail);
  }
  for (const x of p.problems) out.push(`problem: ${x}`);
  return out;
}

describe('every module in every van, at the ends of its options', { timeout: 60_000 }, () => {
  for (const van of VANS) {
    for (const slot of SLOTS) {
      for (const m of choicesFor(slot.id)) {
        it(`${m.id} in ${van.id}`, () => {
          // the family build's own overrides for this module would hide the extremes
          const values = Object.fromEntries(Object.entries(family.values).filter(([k]) => !k.startsWith(`${m.id}.`)));
          const base: Recipe = { ...withModule(family, slot.id, m.id), van: van.id, values };
          for (const c of casesFor(m)) {
            const where = `${van.id} ${m.id} ${c.label}`;
            let p: Project;
            try {
              p = compose({ ...base, values: { ...values, ...c.values } });
            } catch (e) {
              throw new Error(`${where}: compose threw ${e instanceof Error ? e.message : String(e)}`);
            }
            // a module that cannot fit says so in a check; bad numbers are never the way to say it
            expect(trouble(p).slice(0, 5), where).toEqual([]);
          }
        });
      }
    }
  }
});
