import { describe, expect, it } from 'vitest';
import { compose } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { RECIPES } from '../recipes';
import { compareBuilds, type Build } from './diff';
import { buildFacts, glance } from './facts';
import type { Section } from './rows';

const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;
const family = recipe('family-four-transit');
const couple = recipe('couple-transit');

const build = (r: Recipe): Build => ({ recipe: r, project: compose(r) });
const section = (s: Section[], id: Section['id']) => s.find((x) => x.id === id)!;

describe('mono cells', () => {
  it('a part row\'s cells are not mono, though they carry a price for the delta', () => {
    const rows = section(compareBuilds([build(family), build(couple)]), 'parts').rows;
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      for (const c of r.cells) {
        expect(c.mono, `${r.id}: ${c.text}`).toBeFalsy();
        if (!c.none) expect(c.money, `${r.id}: ${c.text}`).toBeDefined();
      }
    }
  });

  it('the money rows of at a glance and cost by phase are mono', () => {
    const s = glance([buildFacts(compose(family)), buildFacts(compose(couple))]);
    const glanceRows = section(s, 'glance').rows;
    for (const id of ['now', 'spare', 'later']) {
      const r = glanceRows.find((x) => x.id === id)!;
      for (const c of r.cells) expect(c.mono, `${id}: ${c.text}`).toBe(true);
    }
    const phases = section(s, 'phase').rows;
    expect(phases.length).toBeGreaterThan(0);
    for (const r of phases) for (const c of r.cells) expect(c.mono, `${r.id}: ${c.text}`).toBe(true);
  });
});
