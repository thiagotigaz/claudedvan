import { readdirSync, readFileSync } from 'node:fs';
import { csvParse } from 'd3-dsv';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../engine/catalog';
import { compose, choicesFor, withModule } from '../engine/compose';
import { hostOf, preferredStore } from '../engine/stores';
import { FINISH_GROUPS, SLOTS, type FinishGroupId } from '../engine/types';
import { RECIPES } from '../recipes';
import { VANS } from '../vans';
import {
  FINISH_DEFAULTS,
  INTERIOR_SWATCHES,
  MATERIALS,
  STAIN_TONES,
  formatFinish,
  parseFinish,
  resolveFinish,
} from './index';
import { FINISH_COVERAGE, type FinishCoverage } from './coverage';

const groupIds: string[] = FINISH_GROUPS.map((g) => g.id);

describe('finish groups and materials', () => {
  it('has the seven groups of the spec', () => {
    expect(groupIds).toEqual(['walls', 'ceiling', 'cabinet-boxes', 'cabinet-fronts', 'counters', 'bed-frame', 'exterior']);
  });

  it('defaults follow the table', () => {
    expect(FINISH_DEFAULTS).toEqual({
      walls: 'natural',
      ceiling: 'natural',
      'cabinet-boxes': 'clear',
      'cabinet-fronts': 'clear',
      counters: 'clear',
      'bed-frame': 'clear',
      exterior: undefined,
    });
  });

  it('every material fits only known groups, and buys what the spec says', () => {
    for (const m of Object.values(MATERIALS)) {
      for (const g of m.fits) expect(groupIds).toContain(g);
    }
    expect(MATERIALS.paint.buys.map((b) => b.role)).toEqual(['primer', 'paint']);
    expect(MATERIALS.stain.buys.map((b) => b.role)).toEqual(['stain', 'clear']);
    expect(MATERIALS.clear.buys.map((b) => b.role)).toEqual(['clear']);
    expect(MATERIALS.natural.buys).toEqual([]);
    expect(MATERIALS.factory.buys).toEqual([]);
    expect(MATERIALS.paint.fits).not.toContain('counters');
    expect(MATERIALS.stain.fits).toContain('counters');
    expect(MATERIALS.factory.fits).toEqual(['exterior']);
  });

  it('palette ids and hex values are well formed', () => {
    for (const list of [INTERIOR_SWATCHES, STAIN_TONES]) {
      expect(new Set(list.map((s) => s.id)).size).toBe(list.length);
      for (const s of list) {
        expect(s.id).toMatch(/^[a-z0-9-]+$/);
        expect(s.hex).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const id of ['warm-white', 'sage', 'navy', 'charcoal']) expect(INTERIOR_SWATCHES.map((s) => s.id)).toContain(id);
    for (const id of ['golden-oak', 'walnut', 'ebony']) expect(STAIN_TONES.map((s) => s.id)).toContain(id);
  });
});

describe('parseFinish and formatFinish', () => {
  it('round-trip', () => {
    for (const s of ['paint/#2f4f4f', 'paint/navy', 'stain/walnut', 'clear', 'natural', 'factory/YZ']) {
      const f = parseFinish(s);
      expect(f, s).not.toBeNull();
      expect(formatFinish(f!)).toBe(s);
    }
  });

  it('lowercases a hex colour', () => {
    expect(parseFinish('paint/#2F4F4F')).toEqual({ material: 'paint', colour: '#2f4f4f' });
  });

  it('rejects bad colours', () => {
    for (const s of [
      'paint/#GGGGGG',
      'paint/#fff',
      'paint/javascript:alert(1)',
      `paint/${'a'.repeat(60)}`,
      'paint/no-such-swatch',
      'stain/navy',
      'paint',
      'paint/',
      'factory',
      'factory/',
      'wax/navy',
      '',
      'constructor',
    ]) {
      expect(parseFinish(s), s).toBeNull();
    }
    expect(parseFinish(42)).toBeNull();
  });

  it('rejects a colour on clear and natural', () => {
    expect(parseFinish('clear/#fff')).toBeNull();
    expect(parseFinish('natural/x')).toBeNull();
  });
});

describe('resolveFinish', () => {
  const base = { part: 'galley-door', group: 'cabinet-fronts' as FinishGroupId };

  it('a part key beats its group key', () => {
    const r = resolveFinish({ ...base, finishes: { 'cabinet-fronts': 'paint/navy', 'galley-door': 'paint/sage' } });
    expect(r.finish).toMatchObject({ material: 'paint', colour: 'sage', from: 'part', label: 'Paint, Sage' });
    expect(r.finish?.hex).toBe(INTERIOR_SWATCHES.find((s) => s.id === 'sage')!.hex);
    expect(r.ignored).toEqual([]);
  });

  it('a group key beats the default', () => {
    const r = resolveFinish({ ...base, finishes: { 'cabinet-fronts': 'paint/navy' } });
    expect(r.finish).toMatchObject({ material: 'paint', colour: 'navy', from: 'group', label: 'Paint, Navy' });
  });

  it('falls back to the default', () => {
    const r = resolveFinish({ ...base, finishes: undefined });
    expect(r.finish).toMatchObject({ material: 'clear', from: 'default', label: 'Clear coat' });
    expect(r.finish?.hex).toBeUndefined();
    expect(resolveFinish({ group: 'walls', finishes: {} }).finish).toMatchObject({ material: 'natural', label: 'Natural' });
  });

  it('the exterior has no default', () => {
    expect(resolveFinish({ group: 'exterior', finishes: {} })).toEqual({ finish: undefined, ignored: [] });
  });

  it('labels a free colour and a stain', () => {
    expect(resolveFinish({ group: 'counters', finishes: { counters: 'stain/#AABBCC' } }).finish).toMatchObject({
      material: 'stain',
      hex: '#aabbcc',
      label: 'Stain, #aabbcc',
    });
  });

  it('ignores paint on counters and says so', () => {
    const r = resolveFinish({ part: 'countertop', group: 'counters', finishes: { counters: 'paint/navy' } });
    expect(r.finish).toMatchObject({ material: 'clear', from: 'default' });
    expect(r.ignored).toEqual(['counters']);
  });

  it('lists a bad part key and still uses the group key', () => {
    const r = resolveFinish({ ...base, finishes: { 'galley-door': 'paint/#fff', 'cabinet-fronts': 'stain/walnut' } });
    expect(r.finish).toMatchObject({ material: 'stain', from: 'group' });
    expect(r.ignored).toEqual(['galley-door']);
  });

  it('ignores every invalid colour', () => {
    for (const s of ['paint/#GGGGGG', 'paint/#fff', 'paint/javascript:alert(1)', `paint/${'a'.repeat(60)}`, 'paint/nope']) {
      const r = resolveFinish({ ...base, finishes: { 'cabinet-fronts': s } });
      expect(r.finish?.from, s).toBe('default');
      expect(r.ignored, s).toEqual(['cabinet-fronts']);
    }
  });

  it('checks a factory code against the paint list, and accepts any code with an empty list', () => {
    const paints = [{ code: 'YZ', name: 'Oxford White', hex: '#f2f2f0' }];
    const finishes = { exterior: 'factory/ZZ' };
    expect(resolveFinish({ group: 'exterior', finishes, paints })).toEqual({ finish: undefined, ignored: ['exterior'] });
    expect(resolveFinish({ group: 'exterior', finishes, paints: [] }).finish).toMatchObject({ material: 'factory', colour: 'ZZ', from: 'group' });
    expect(resolveFinish({ group: 'exterior', finishes }).finish?.hex).toMatch(/^#[0-9a-f]{6}$/);
    const ok = resolveFinish({ group: 'exterior', finishes: { exterior: 'factory/YZ' }, paints });
    expect(ok.finish).toMatchObject({ hex: '#f2f2f0', label: 'Van paint, Oxford White' });
  });

  it('factory fits only the exterior', () => {
    for (const g of groupIds.filter((g) => g !== 'exterior')) {
      const r = resolveFinish({ group: g as FinishGroupId, finishes: { [g]: 'factory/YZ' } });
      expect(r.ignored, g).toEqual([g]);
      expect(r.finish?.material, g).not.toBe('factory');
    }
  });

  it('is not fooled by keys like constructor', () => {
    expect(resolveFinish({ part: 'constructor', group: 'walls', finishes: {} }).ignored).toEqual([]);
  });
});

describe('no part id is a finish group id', () => {
  const partIds = (p: ReturnType<typeof compose>) => [
    ...p.solids.map((s) => s.part),
    ...p.surfaces.map((s) => s.part),
    ...p.parts.map((r) => r.id),
    ...Object.keys(p.info),
  ];

  for (const r of RECIPES) {
    it(`${r.name}`, () => {
      for (const id of partIds(compose(r))) expect(groupIds, id).not.toContain(id);
    });
  }

  for (const van of VANS) {
    it(`every module in ${van.id}`, { timeout: 60000 }, () => {
      for (const slot of SLOTS) {
        for (const m of choicesFor(slot.id)) {
          const p = compose({ ...withModule(RECIPES[0], slot.id, m.id), van: van.id });
          for (const id of partIds(p)) expect(groupIds, `${id} in ${m.id}`).not.toContain(id);
        }
      }
    });
  }
});

describe('finish catalog and coverage', () => {
  const finishRows = csvParse(readFileSync('data/catalog-finish.csv', 'utf8'));
  const entries = Object.entries(FINISH_COVERAGE) as [string, FinishCoverage][];

  it('has the header and rows of the finish catalog', () => {
    expect(finishRows.columns).toEqual(['Id', 'Category', 'Group', 'Item', 'Spec', 'Unit', 'Length In', 'Unit Price USD', 'Price Status', 'Checked', 'Link', 'Notes']);
    expect(finishRows.length).toBeGreaterThanOrEqual(11);
    for (const r of finishRows) expect(r['Category'], r['Id']).toBe('Finish');
  });

  it('every finish row has a price, a status, a date and a link on a preferred store', () => {
    for (const r of finishRows) {
      const id = r['Id'];
      expect(Number(r['Unit Price USD']), id).toBeGreaterThan(0);
      expect(['verified', 'listing', 'estimate'], id).toContain(r['Price Status']);
      expect(r['Checked'], id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r['Link']?.startsWith('https://'), id).toBe(true);
      expect(preferredStore(r['Link'] ?? ''), `${id} links to ${hostOf(r['Link'] ?? '')}`).toBe(true);
    }
  });

  it('ids are unique across every catalog file', () => {
    const ids = readdirSync('data')
      .filter((f) => /^catalog.*\.csv$/.test(f))
      .flatMap((f) => csvParse(readFileSync(`data/${f}`, 'utf8')))
      .map((r) => r['Id']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('a spec coverage names its source, and an estimate says it is a guess', () => {
    for (const [id, c] of entries) {
      for (const [key, n] of Object.entries({ coverage: c.coverage, coats: c.coats, waste: c.waste })) {
        if (n.source === 'spec') expect(n.ref?.startsWith('https://'), `${id} ${key}`).toBe(true);
        if (n.source === 'estimate') expect(n.note, `${id} ${key}`).toBeTruthy();
        expect(n.label, `${id} ${key}`).toBeTruthy();
        expect(n.value, `${id} ${key}`).toBeGreaterThan(0);
      }
      expect(c.coverage.source, id).not.toBe('design');
      expect(c.coats.source, id).toBe('design');
      expect(c.waste.source, id).toBe('design');
    }
  });

  it('every group named in coverage has at least two options', () => {
    const groups = new Set([...entries.map(([, c]) => c.group), 'finish-clear']);
    for (const g of groups) expect(CATALOG.filter((c) => c.group === g).length, g).toBeGreaterThanOrEqual(2);
  });

  it('every group in the finish catalog is named in coverage', () => {
    const named = new Set(entries.map(([, c]) => c.group));
    for (const r of finishRows) expect(named, r['Id']).toContain(r['Group']);
  });

  it('the default item of each coverage entry is the first row of its group', () => {
    for (const [id, c] of entries) {
      const inGroup = CATALOG.filter((x) => x.group === c.group);
      expect(inGroup[0]?.id, id).toBe(c.item);
      expect(inGroup.map((x) => x.id), id).toContain(c.item);
    }
  });
});
