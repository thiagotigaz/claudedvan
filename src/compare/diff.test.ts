import { describe, expect, it } from 'vitest';
import { alternatives } from '../engine/catalog';
import { compose } from '../engine/compose';
import type { Recipe } from '../engine/types';
import { moduleById } from '../modules';
import { RECIPES } from '../recipes';
import { compareBuilds, type Build } from './diff';
import type { Section } from './rows';

const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;
const family = recipe('family-four-transit');
const couple = recipe('couple-transit');
const bath = recipe('family-bath-front-transit');

const build = (r: Recipe): Build => ({ recipe: r, project: compose(r) });
const compare = (...rs: Recipe[]) => compareBuilds(rs.map(build));
const section = (s: Section[], id: Section['id']) => s.find((x) => x.id === id)!;
const names = (...ids: string[]) => ids.map((id) => moduleById(id)!.name);

describe('compareBuilds', () => {
  it('returns the seven sections in order, even with no rows', () => {
    const s = compare(family, family);
    expect(s.map((x) => [x.id, x.name])).toEqual([
      ['only', 'Only in this build'],
      ['parts', 'Parts of the build'],
      ['options', 'Options'],
      ['store', 'Store parts'],
      ['lines', 'Shopping lines'],
      ['checks', 'Checks'],
      ['finishes', 'Colours and finishes'],
    ]);
    // nothing differs between two copies, so these have no rows at all
    expect(section(s, 'options').rows).toEqual([]);
    expect(section(s, 'store').rows).toEqual([]);
  });

  it('two copies of one sample are the same everywhere, with nothing only in either', () => {
    const s = compare(family, family);
    for (const sec of s) for (const r of sec.rows) expect(r.same, `${sec.id}/${r.id}`).toBe(true);
    const only = section(s, 'only').rows[0];
    expect(only.cells.map((c) => c.text)).toEqual(['Nothing', 'Nothing']);
    expect(only.cells.map((c) => c.list)).toEqual([[], []]);
    expect(only.same).toBe(true);
  });

  it('lists what only each build has: family, couple, family with the bathroom by the bench', () => {
    const only = section(compare(family, couple, bath), 'only').rows[0];
    expect([...only.cells[0].list!].sort()).toEqual(
      names('wheel-well-tanks', 'galley-build', 'overhead-cabinets', 'diesel-heater', 'lifepo4-12v', 'solar-rigid', 'water-heater-120v').sort(),
    );
    expect([...only.cells[1].list!].sort()).toEqual(names('platform-bed', 'open-garage').sort());
    expect(only.cells[2].text).toBe('Nothing');
    expect(only.cells[2].list).toEqual([]);
    expect(only.same).toBe(false);
  });

  it('parts: one row per slot with a module in any column, an empty slot says so', () => {
    const rows = section(compare(family, couple), 'parts').rows;
    const ids = rows.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const a = build(family);
    const b = build(couple);
    for (const m of [...a.project.modules, ...b.project.modules]) expect(ids).toContain(m.slot);
    const bed = rows.find((r) => r.id === 'bed')!;
    expect(bed.cells[0].text).toBe(a.project.modules.find((m) => m.slot === 'bed')!.def.name);
    expect(bed.cells[0].money).toBe(a.project.totals.byModule.get(a.project.modules.find((m) => m.slot === 'bed')!.def.id));
    // a slot filled in only one column shows the other as empty
    const empty = rows.find((r) => r.cells.some((c) => c.none))!;
    expect(empty).toBeDefined();
    expect(empty.same).toBe(false);
    expect(empty.cells.find((c) => c.none)!.text.length).toBeGreaterThan(0);
  });

  it('a changed option on the same module gives exactly one Options row, not shown as inches', () => {
    const more: Recipe = { ...family, values: { ...family.values, 'solar-rigid.count': 4 } };
    const rows = section(compare(family, more), 'options').rows;
    expect(rows).toHaveLength(1);
    const r = rows[0];
    expect(r.id).toBe('solar-rigid.count');
    expect(r.label.startsWith(`${moduleById('solar-rigid')!.name} · `)).toBe(true);
    expect(r.cells.map((c) => c.text)).toEqual(['3', '4']);
    expect(r.same).toBe(false);
  });

  it('skips options for slots whose modules differ', () => {
    const [a, b] = [build(family), build(couple)];
    const rows = section(compareBuilds([a, b]), 'options').rows;
    const idIn = (x: Build, slot: string) => x.project.modules.find((m) => m.slot === slot)?.def.id;
    const differing = ['bed', 'underbed', 'galley'].filter((slot) => idIn(a, slot) !== idIn(b, slot));
    expect(differing.length).toBeGreaterThan(0);
    for (const slot of differing) {
      for (const id of [idIn(a, slot), idIn(b, slot)]) if (id) expect(rows.some((r) => r.id.startsWith(`${id}.`))).toBe(false);
    }
  });

  it('shows van measurements only when every build has the same van', () => {
    const van = compose(family).van;
    const [key, def] = Object.entries(van.params)[0] as [string, { value: number }];
    const moved: Recipe = { ...family, values: { ...family.values, [`${van.id}.${key}`]: def.value + 1 } };
    const same = section(compare(family, moved), 'options').rows;
    expect(same.map((r) => r.id)).toEqual([`${van.id}.${key}`]);
    expect(same[0].label.startsWith(`${van.name} · `)).toBe(true);
    const other = RECIPES.find((r) => r.van !== family.van);
    expect(other).toBeDefined();
    expect(section(compare(family, other!), 'options').rows.some((r) => r.id.startsWith(`${van.id}.`))).toBe(false);
  });

  it('a swap in one build gives one Store parts row', () => {
    const p = compose(family);
    const inBom = new Set(p.bom.map((l) => l.item));
    const l = p.bom.find((x) => x.catalog && x.qty > 0 && alternatives(x.item).some((c) => c.id !== x.item && !inBom.has(c.id)))!;
    const alt = alternatives(l.item).find((c) => c.id !== l.item && !inBom.has(c.id))!;
    const swapped: Recipe = { ...family, swaps: { [l.asked]: alt.id } };
    const rows = section(compare(family, swapped), 'store').rows;
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(`store:${l.catalog!.group}`);
    expect(rows[0].cells[0].text).toContain(l.name);
    expect(rows[0].cells[1].text).toContain(alt.name);
    expect(rows[0].same).toBe(false);
  });

  it('three builds where only C differs mark the row not same', () => {
    const more: Recipe = { ...family, values: { ...family.values, 'solar-rigid.count': 4 } };
    const rows = section(compare(family, family, more), 'options').rows;
    expect(rows).toHaveLength(1);
    expect(rows[0].cells.map((c) => c.text)).toEqual(['3', '3', '4']);
    expect(rows[0].same).toBe(false);
  });

  it('a check that warns in one build and is absent from the other shows a dash', () => {
    const rs = [family, couple, bath];
    let found = false;
    for (const a of rs) {
      for (const b of rs) {
        if (a === b) continue;
        const pa = compose(a);
        const pb = compose(b);
        const miss = pa.checks.find((c) => c.status !== 'ok' && !pb.checks.some((k) => k.id === c.id));
        if (!miss) continue;
        const r = section(compareBuilds([{ recipe: a, project: pa }, { recipe: b, project: pb }]), 'checks').rows.find((x) => x.id === miss.id)!;
        expect(r.cells[0]).toEqual({ text: miss.value, status: miss.status });
        expect(r.cells[1]).toEqual({ text: '—' });
        expect(r.label).toBe(miss.label);
        expect(r.same).toBe(false);
        found = true;
        break;
      }
      if (found) break;
    }
    expect(found).toBe(true);
  });

  describe('colours and finishes', () => {
    const rowsOf = (...rs: Recipe[]) => section(compare(...rs), 'finishes').rows;
    const fronts = (r: Recipe) => compose(r).solids.find((s) => s.finish === 'cabinet-fronts')!;

    it('two builds differing only in the cabinet fronts colour give exactly one differing row', () => {
      const navy: Recipe = { ...family, finishes: { ...family.finishes, 'cabinet-fronts': 'paint/navy' } };
      const rows = rowsOf(navy, family);
      const differing = rows.filter((r) => !r.same);
      expect(differing.map((r) => r.id)).toEqual(['finishes:cabinet-fronts']);
      expect(differing[0].label).toBe('Doors and drawer fronts');
      expect(differing[0].cells[0].text).toContain('Navy');
      expect(differing[0].cells[0].swatch).toMatch(/^#[0-9a-f]{6}$/i);
      // the default is a clear coat, which keeps the look of the part: a label and no swatch
      expect(differing[0].cells[1].text).toBe('Clear coat');
      expect(differing[0].cells[1].swatch).toBeUndefined();
    });

    it('a part override shows as its own row and the group row stays the same', () => {
      const part = fronts(family).part;
      const over: Recipe = { ...family, finishes: { ...family.finishes, [part]: 'paint/navy' } };
      const rows = rowsOf(over, family);
      const own = rows.find((r) => r.id === `finishes:cabinet-fronts:${part}`)!;
      expect(own).toBeDefined();
      expect(own.same).toBe(false);
      expect(own.label.startsWith('Doors and drawer fronts · ')).toBe(true);
      expect(rows.find((r) => r.id === 'finishes:cabinet-fronts')!.same).toBe(true);
      expect(rows.findIndex((r) => r.id === own.id)).toBe(rows.findIndex((r) => r.id === 'finishes:cabinet-fronts') + 1);
    });

    it('two all-default builds give every finishes row the same', () => {
      const rows = rowsOf(family, family);
      expect(rows.length).toBeGreaterThan(0);
      for (const r of rows) expect(r.same, r.id).toBe(true);
    });

    it('a build with no exterior finish reads "Not set"; an estimated paint is approximate', () => {
      // the family sample carries exterior factory/YZ (Oxford White); the bare copy has none
      const bare: Recipe = { ...family, finishes: undefined };
      const rows = rowsOf(bare, family);
      const van = rows.find((r) => r.id === 'finishes:exterior')!;
      expect(van.label).toBe('Van paint');
      expect(van.cells[0]).toEqual({ text: 'Not set' });
      expect(van.cells[1].approx).toBe(true);
      expect(van.cells[1].swatch).toBeDefined();
      expect(van.same).toBe(false);
    });

    it('gives every row one cell per build, with no row twice', () => {
      const ids = rowsOf(family, couple).map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const r of rowsOf(family, couple, bath)) expect(r.cells).toHaveLength(3);
    });
  });

  it('only lists checks that are not ok in at least one build', () => {
    const rows = section(compare(family, couple, bath), 'checks').rows;
    const ps = [family, couple, bath].map((r) => compose(r));
    for (const r of rows) expect(ps.some((p) => p.checks.some((c) => c.id === r.id && c.status !== 'ok'))).toBe(true);
    for (const p of ps) for (const c of p.checks) if (c.status !== 'ok') expect(rows.some((r) => r.id === c.id)).toBe(true);
  });

  it('line money per column adds up to the lines listed', () => {
    const builds = [family, couple, bath].map(build);
    const row = section(compareBuilds(builds), 'lines').rows[0];
    const perBuild = builds.map((b) => {
      const m = new Map<string, number>();
      for (const l of b.project.bom) m.set(l.item, (m.get(l.item) ?? 0) + l.total);
      return m;
    });
    row.cells.forEach((c, i) => {
      const expected = [...perBuild[i].entries()].filter(([id]) => perBuild.some((m) => !m.has(id))).map(([, t]) => t);
      expect(c.list).toHaveLength(expected.length);
      expect(c.money).toBeCloseTo(expected.reduce((s, t) => s + t, 0), 6);
      expect(c.text.startsWith(`${expected.length} line`)).toBe(true);
    });
    expect(row.delta![0]).toBeUndefined();
    expect(row.delta![1]).toBeCloseTo(row.cells[1].money! - row.cells[0].money!, 1);
  });
});
