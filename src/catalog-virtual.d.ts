// Virtual modules made by the `catalog` plugin in vite.config.ts from data/catalog*.csv.
declare module 'virtual:catalog' {
  const catalog: import('./engine/catalog').CatalogItem[];
  export default catalog;
}

declare module 'virtual:catalog-details' {
  const details: import('./engine/catalog').CatalogDetails;
  export default details;
}
