import { describe, expect, it } from 'vitest';
import { choicesFor, compose, withModule } from './compose';
import { CATALOG } from './catalog';
import { toolsFor } from './tools';
import { SLOTS } from './types';
import { RECIPES } from '../recipes';
import { TOOLS, toolById, toolItemId } from '../tools';

const family = RECIPES[0];
const names = (r = family) => toolsFor(compose(r)).map((u) => u.tool.id);

describe('tools', () => {
  it('every tool a step names exists, in every module', () => {
    for (const r of RECIPES) {
      for (const slot of SLOTS) {
        for (const m of choicesFor(slot.id)) {
          for (const s of compose(withModule(r, slot.id, m.id)).steps) {
            for (const id of s.tools ?? []) expect(toolById(id), `${m.id} ${s.id}: ${id}`).toBeDefined();
          }
        }
      }
    }
  });

  it('tool ids are unique, and every stand-in or add-on names a real tool', () => {
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
    for (const t of TOOLS) for (const id of [...(t.instead ?? []), ...(t.with ? [t.with] : []), ...(t.kit ? [t.kit] : [])]) expect(toolById(id), `${t.id} -> ${id}`).toBeDefined();
  });

  it('the family build needs the saws, drills and safety gear, with when each is first used', () => {
    const uses = toolsFor(compose(family));
    for (const id of ['track-saw', 'jigsaw', 'drill', 'step-drill', 'rivnut-tool', 'lug-crimper', 'safety-glasses']) expect(uses.map((u) => u.tool.id), id).toContain(id);
    const jig = uses.find((u) => u.tool.id === 'jigsaw')!;
    expect(jig.steps.length).toBeGreaterThan(3);
    // the steps come in build order
    const p = compose(family);
    const order = jig.steps.map((s) => p.stepIndex.get(s.id)!);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('a circular saw shows as the budget stand-in for the track and miter saws, its guide with it', () => {
    const uses = toolsFor(compose(family));
    const circ = uses.find((u) => u.tool.id === 'circular-saw');
    expect(circ?.steps).toEqual([]);
    expect(circ?.standsIn.map((t) => t.id).sort()).toEqual(['miter-saw', 'track-saw']);
    expect(names()).toContain('straight-edge');
    expect(names()).toContain('bits');
  });

  it('a tool the Budget already buys is marked so it is not counted twice', () => {
    expect(toolsFor(compose(family)).find((u) => u.tool.id === 'rivnut-tool')?.onList).toBe(true);
  });

  it('a build without solar needs no MC4 crimper', () => {
    expect(names()).toContain('mc4-crimper');
    expect(names(withModule(family, 'solar', undefined))).not.toContain('mc4-crimper');
  });

  it('tool rows in the catalog belong to a tool, and each tool with rows has its default row', () => {
    const rows = CATALOG.filter((c) => c.category === 'Tools');
    for (const c of rows) expect(toolById(c.group.replace(/^tool-/, '')), c.id).toBeDefined();
    for (const g of new Set(rows.map((c) => c.group))) {
      const t = toolById(g.replace(/^tool-/, ''))!;
      expect(CATALOG.some((c) => c.id === toolItemId(t)), g).toBe(true);
    }
  });
});
