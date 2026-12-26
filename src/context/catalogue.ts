import { createContext, use } from 'react';
import type { Catalogue } from '../lib/catalogue';

export const CatalogueContext = createContext<Catalogue | null>(null);

export function useCatalogue(): Catalogue {
  const catalogue = use(CatalogueContext);
  if (!catalogue) throw new Error('useCatalogue doit être utilisé sous CatalogueContext');
  return catalogue;
}
