import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useCatalogue } from '../context/catalogue';
import type { Filtres } from '../lib/catalogue';
import { REGIONS } from '../lib/libelles';

const PARAMETRES = { query: 'q', region: 'region', famille: 'famille' } as const;

/** Recherche et filtres, conservés dans l'adresse de la page. */
export function useFiltres() {
  const { familles } = useCatalogue();
  const [params, setParams] = useSearchParams();

  const filtres = useMemo((): Filtres => {
    const region = params.get(PARAMETRES.region) ?? '';
    const famille = params.get(PARAMETRES.famille) ?? '';
    return {
      query: params.get(PARAMETRES.query) ?? '',
      region: REGIONS.some((r) => r.code === region) ? region : '',
      famille: familles.includes(famille) ? famille : '',
    };
  }, [params, familles]);

  const modifier = useCallback(
    (changements: Partial<Filtres>) => {
      const suivants = new URLSearchParams();
      for (const [cle, valeur] of Object.entries({ ...filtres, ...changements }))
        if (valeur) suivants.set(PARAMETRES[cle as keyof Filtres], valeur);
      // flushSync : le champ de recherche est contrôlé par l'adresse, qui doit suivre chaque frappe.
      setParams(suivants, { replace: true, flushSync: true });
    },
    [filtres, setParams],
  );

  const reinitialiser = useCallback(
    () => setParams({}, { replace: true, flushSync: true }),
    [setParams],
  );

  return { filtres, modifier, reinitialiser };
}
