import { matchPath } from 'react-router';
import type { Regiment } from '../types/catalogue';
import type { Catalogue, Lien } from './catalogue';

export const chemins = {
  accueil: '/',
  sources: '/sources',
  unite: (id: string) => `/unites/${id}`,
  metier: (uniteId: string, metierId: string) => `/unites/${uniteId}/metiers/${metierId}`,
  commune: (code: string) => `/communes/${code}`,
};

export type Vue =
  | { type: 'accueil' }
  | { type: 'unite'; unite: Regiment }
  | { type: 'metier'; unite: Regiment; lien: Lien }
  | { type: 'commune'; code: string }
  | { type: 'introuvable' };

/** Traduit une adresse en fiche à afficher. */
export function resoudreVue(pathname: string, catalogue: Catalogue): Vue {
  if (pathname === chemins.accueil) return { type: 'accueil' };

  const fiche =
    matchPath('/unites/:unite/metiers/:metier', pathname) ?? matchPath('/unites/:unite', pathname);
  if (fiche) {
    const params: { unite?: string; metier?: string } = fiche.params;
    const unite = catalogue.unite(params.unite ?? '');
    if (!unite) return { type: 'introuvable' };
    if (!params.metier) return { type: 'unite', unite };
    const lien = catalogue.liensAffiches(unite.id).find((l) => l.metier.id === params.metier);
    return lien ? { type: 'metier', unite, lien } : { type: 'introuvable' };
  }

  const code = matchPath('/communes/:code', pathname)?.params.code;
  if (code && catalogue.commune(code)) return { type: 'commune', code };
  return { type: 'introuvable' };
}

/**
 * Convertit les adresses de l'ancienne version (`#regiment=…&metier=…`, `#commune=…`)
 * pour que les liens déjà partagés restent valides.
 */
export function cheminDepuisAncienneAdresse(hash: string): string | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const unite = params.get('regiment');
  const metier = params.get('metier');
  const commune = params.get('commune');
  if (unite && metier) return chemins.metier(unite, metier);
  if (unite) return chemins.unite(unite);
  if (commune) return chemins.commune(commune);
  return null;
}
