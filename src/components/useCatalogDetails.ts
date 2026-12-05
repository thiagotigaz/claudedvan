import { useEffect, useState } from 'react';
import type { CatalogDetails } from '../engine/catalog';

let loaded: CatalogDetails | undefined;
let loading: Promise<CatalogDetails> | undefined;

const load = () => {
  loading ??= import('virtual:catalog-details').then(
    (m) => (loaded = m.default),
    (e) => {
      loading = undefined; // try again on the next visit
      throw e;
    },
  );
  return loading;
};

/**
 * The spec and notes of every catalog item, by id. They are a separate chunk, so this is
 * undefined for a moment on the first visit to a page that shows them, and at once after.
 */
export function useCatalogDetails(): CatalogDetails | undefined {
  const [details, setDetails] = useState(loaded);
  useEffect(() => {
    if (loaded) {
      setDetails(loaded);
      return;
    }
    let live = true;
    load().then(
      (d) => live && setDetails(d),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  return details;
}
