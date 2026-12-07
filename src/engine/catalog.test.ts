import { readdirSync, readFileSync } from 'node:fs';
import { csvParse } from 'd3-dsv';
import { describe, expect, it } from 'vitest';

type Row = Record<string, string | undefined>;

const files = readdirSync('data').filter((f) => /^catalog.*\.csv$/.test(f));
const allRows: Row[] = files.flatMap((f) => csvParse(readFileSync(`data/${f}`, 'utf8')));

// WS-06: the safety kit file and the wire-10-3 rows in catalog.csv
const safetyRows: Row[] = csvParse(readFileSync('data/catalog-safety.csv', 'utf8'));
const wireRows: Row[] = csvParse(readFileSync('data/catalog.csv', 'utf8')).filter((r) => /^wire-10-3/.test(r['Id'] ?? ''));
const newRows = [...safetyRows, ...wireRows];

describe('catalog ids', () => {
  it('are unique across every data/catalog*.csv', () => {
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const r of allRows) {
      const id = r['Id'] ?? '';
      if (seen.has(id)) dupes.push(id);
      seen.add(id);
    }
    expect(dupes).toEqual([]);
  });
});

describe('WS-06 rows (data/catalog-safety.csv and wire-10-3 in data/catalog.csv)', () => {
  it('has the expected rows', () => {
    expect(safetyRows).toHaveLength(16);
    expect(wireRows.map((r) => r['Id'])).toEqual(['wire-10-3', 'wire-10-3-b']);
  });

  it('gives every row an id, a price above 0, a price status, a checked date and an https link', () => {
    for (const r of newRows) {
      const id = r['Id'] ?? '';
      expect(id, 'id').not.toBe('');
      const price = Number(r['Unit Price USD']);
      expect(Number.isFinite(price) && price > 0, `${id} price`).toBe(true);
      expect(['verified', 'listing', 'estimate'], `${id} price status`).toContain(r['Price Status']);
      expect(r['Checked'] ?? '', `${id} checked`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(r['Link'] ?? '', `${id} link`).toMatch(/^https:\/\//);
      expect(r['Spec'] ?? '', `${id} spec`).not.toBe('');
      expect(r['Notes'] ?? '', `${id} notes`).not.toBe('');
    }
  });

  it('puts at least two options in every group', () => {
    const groups = new Map<string, number>();
    for (const r of newRows) {
      const g = r['Group'] ?? '';
      expect(g, `${r['Id']} group`).not.toBe('');
      groups.set(g, (groups.get(g) ?? 0) + 1);
    }
    expect(groups.size).toBe(9);
    for (const [g, n] of groups) expect(n, `group ${g}`).toBeGreaterThanOrEqual(2);
  });

  it('does not mark any new row verified (nobody read the product page)', () => {
    expect(newRows.filter((r) => r['Price Status'] === 'verified').map((r) => r['Id'])).toEqual([]);
  });
});
