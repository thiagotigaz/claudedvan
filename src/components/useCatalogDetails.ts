import { useEffect, useState } from 'react';
import type { CatalogDetails } from '../engine/catalog';

type Details = Record<string, CatalogDetails>;

let loaded: Details | undefined;
let loading: Promise<Details> | undefined;

const load = () => (loading ??= import('virtual:catalog-details').then((m) => (loaded = m.default)));

/**
 * Catalog Spec and Notes, or undefined until they arrive. They are a separate chunk so the shell
 * stays small; the first page that asks fetches it and every page after that reuses it.
 */
export function useCatalogDetails(): Details | undefined {
  const [details, setDetails] = useState<Details | undefined>(loaded);
  useEffect(() => {
    if (loaded) {
      setDetails(loaded);
      return;
    }
    let live = true;
    load().then(
      (d) => live && setDetails(d),
      () => {
        loading = undefined; // try again next time a page asks
      },
    );
    return () => {
      live = false;
    };
  }, []);
  return details;
}
