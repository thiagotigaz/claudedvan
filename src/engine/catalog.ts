import { csvParse } from 'd3-dsv';
import rows from 'virtual:catalog';
import purchasesCsv from '../../data/purchases.csv?raw';

/** One thing you can buy. Shared by every build. */
export interface CatalogItem {
  id: string;
  category: string;
  /** items with the same group can stand in for each other */
  group: string;
  name: string;
  unit: string;
  /** board length in inches, for lumber the cut list packs */
  length?: number;
  price: number;
  priceStatus: string;
  /** when the price was last checked against a store */
  checked: string;
  link: string;
}

/** The long text of a catalog row. Only Parts, Tools and Budget show it, so it loads on its own (virtual:catalog-details). */
export interface CatalogDetails {
  spec: string;
  notes: string;
}

/** What this build has bought so far. */
export interface Purchase {
  status: string;
  actual: number | null;
  notes: string;
}

/**
 * Every data/catalog*.csv: catalog.csv first, then the others by name. Ids are unique across files.
 * The vite.config.ts plugin builds this without Spec and Notes; those load lazily (see CatalogDetails).
 */
export const CATALOG: CatalogItem[] = rows;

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
