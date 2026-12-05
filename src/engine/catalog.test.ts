import { describe, expect, it } from 'vitest';
import details from 'virtual:catalog-details';
import { CATALOG } from './catalog';

describe('catalog details', () => {
  const ids = CATALOG.map((c) => c.id);

  it('has unique catalog ids', () => {
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has a details entry for every catalog id', () => {
    expect(ids.filter((id) => !(id in details))).toEqual([]);
  });

  it('has no details for an id that is not in the catalog', () => {
    const known = new Set(ids);
    expect(Object.keys(details).filter((id) => !known.has(id))).toEqual([]);
  });

  it('has as many details as catalog rows', () => {
    expect(Object.keys(details).length).toBe(CATALOG.length);
  });
});
