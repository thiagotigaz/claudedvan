import { csvParse } from 'd3-dsv';
import purchasesCsv from '../../data/purchases.csv?raw';

/** One thing you can buy. Shared by every build. */
export interface CatalogItem {
  id: string;
  category: string;
  /** items with the same group can stand in for each other */
  group: string;
  name: string;
  spec: string;
  unit: string;
  /** board length in inches, for lumber the cut list packs */
  length?: number;
  price: number;
  priceStatus: string;
  /** when the price was last checked against a store */
  checked: string;
  link: string;
  notes: string;
}

/** What this build has bought so far. */
export interface Purchase {
  status: string;
  actual: number | null;
  notes: string;
}

/** Every data/catalog*.csv: catalog.csv first, then the others by name. Ids are unique across files. */
const catalogFiles = import.meta.glob<string>('../../data/catalog*.csv', { query: '?raw', import: 'default', eager: true });
const catalogCsv = Object.keys(catalogFiles)
  .sort((a, b) => Number(!a.endsWith('/catalog.csv')) - Number(!b.endsWith('/catalog.csv')) || a.localeCompare(b))
  .map((f) => csvParse(catalogFiles[f]))
  .flat();

export const CATALOG: CatalogItem[] = catalogCsv.map((r) => ({
  id: r['Id'] ?? '',
  category: r['Category'] ?? '',
  group: r['Group'] ?? '',
  name: r['Item'] ?? '',
  spec: r['Spec'] ?? '',
  unit: r['Unit'] ?? '',
  length: r['Length In'] ? Number(r['Length In']) : undefined,
  price: Number(r['Unit Price USD']) || 0,
  priceStatus: r['Price Status'] ?? '',
  checked: r['Checked'] ?? '',
  link: r['Link'] ?? '',
  notes: r['Notes'] ?? '',
}));

const byId = new Map(CATALOG.map((c) => [c.id, c]));
export const item = (id: string): CatalogItem | undefined => byId.get(id);

/** Other items that can replace this one, cheapest first. Includes the item itself. */
export const alternatives = (id: string): CatalogItem[] => {
  const g = byId.get(id)?.group;
  return g ? CATALOG.filter((c) => c.group === g).sort((a, b) => a.price - b.price) : [];
};

export const PURCHASES = new Map<string, Purchase>(
  csvParse(purchasesCsv).map((r) => [
    r['Id'] ?? '',
    { status: (r['Status'] ?? '').trim().toLowerCase() || 'planned', actual: r['Actual USD'] ? Number(r['Actual USD']) : null, notes: r['Notes'] ?? '' },
  ]),
);
