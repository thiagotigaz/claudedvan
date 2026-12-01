import type { Source, VanKey, VanProfile } from './types';

/** One van parameter that has a linked source, as the Sources page lists it. */
export interface SourceRow {
  key: VanKey;
  label: string;
  value: number;
  source: Source;
  ref: string;
}

export interface VanSources {
  van: VanProfile;
  /** parameters with a non-empty `ref`, in the profile's key order */
  rows: SourceRow[];
  /** how many of the van's parameters are still `source: 'estimate'`, linked or not */
  estimates: number;
  /** how many parameters the van has */
  total: number;
}

/** For each van: the parameters that link to a source, and how many are still estimates. Reads the profiles only; copies no data but the row fields. */
export function vanSources(vans: VanProfile[]): VanSources[] {
  return vans.map((van) => {
    const entries = Object.entries(van.params) as [VanKey, VanProfile['params'][VanKey]][];
    const rows: SourceRow[] = [];
    for (const [key, d] of entries) {
      if (d.ref && d.ref.trim() !== '') rows.push({ key, label: d.label, value: d.value, source: d.source, ref: d.ref });
    }
    return { van, rows, estimates: entries.filter(([, d]) => d.source === 'estimate').length, total: entries.length };
  });
}
