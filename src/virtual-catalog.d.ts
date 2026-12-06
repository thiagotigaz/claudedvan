// Virtual modules made by the `catalog` plugin in vite.config.ts from data/catalog*.csv.
// No top-level import or export here, so these stay ambient declarations.
declare module 'virtual:catalog' {
  const rows: import('./engine/catalog').CatalogItem[];
  export default rows;
}

declare module 'virtual:catalog-details' {
  const details: Record<string, import('./engine/catalog').CatalogDetails>;
  export default details;
}
