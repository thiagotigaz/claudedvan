import { readdirSync, readFileSync } from 'node:fs';
import { csvParse } from 'd3-dsv';
import details from 'virtual:catalog-details';
import { describe, expect, it } from 'vitest';
import { CATALOG } from './catalog';

describe('catalog details (virtual:catalog-details)', () => {
  it('has an entry for every catalog id, and no others', () => {
    const ids = CATALOG.map((c) => c.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => !details[id])).toEqual([]);
    expect(Object.keys(details).filter((id) => !ids.includes(id))).toEqual([]);
    expect(Object.keys(details)).toHaveLength(new Set(ids).size);
  });

  it('keeps Spec and Notes out of the catalog rows', () => {
    for (const c of CATALOG) {
      expect(c).not.toHaveProperty('spec');
      expect(c).not.toHaveProperty('notes');
    }
  });

  it('matches the CSV text of every row', () => {
    const rows = readdirSync('data')
      .filter((f) => /^catalog.*\.csv$/.test(f))
      .flatMap((f) => csvParse(readFileSync(`data/${f}`, 'utf8')));
    expect(rows.length).toBe(CATALOG.length);
    for (const r of rows) {
      expect(details[r['Id'] ?? '']).toEqual({ spec: r['Spec'] ?? '', notes: r['Notes'] ?? '' });
    }
  });
});
