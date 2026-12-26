/** Modules produits à la compilation par `vite/catalogue/plugin.ts`. */
declare module 'virtual:catalogue' {
  const data: import('./catalogue').CatalogueData;
  export default data;
}

declare module 'virtual:geographie' {
  const geographie: import('./catalogue').Geographie;
  export default geographie;
}
