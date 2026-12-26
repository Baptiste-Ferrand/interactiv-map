import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** Ouvre une fiche en conservant la recherche et les filtres en cours. */
export function useOuvrir(): (chemin: string) => void {
  const naviguer = useNavigate();
  const { pathname, search } = useLocation();
  return useCallback(
    (chemin) => {
      void naviguer({ pathname: chemin, search }, { replace: chemin === pathname });
    },
    [naviguer, pathname, search],
  );
}
