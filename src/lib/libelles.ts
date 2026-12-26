import type { Regiment } from '../types/catalogue';
import type { Catalogue, Statistiques } from './catalogue';

interface LibellesMode {
  bandeau: string;
  statut: [string, string];
  repere: string;
  badge: string;
  titre: string;
  intro: string;
  recherche: string;
  filtreFamille: string;
  toutesFamilles: string;
  aucunResultat: string;
  mentionUnite: string;
  mentionMetier: string;
}

const AUCUN_RESULTAT =
  'Aucune unité ne correspond à ces filtres. Modifiez la recherche ou réinitialisez les sélections.';

/** Textes d'interface propres à chaque mode de consultation. */
export function libelles({
  mode,
  publicationPrete,
}: Pick<Catalogue, 'mode' | 'publicationPrete'>): LibellesMode {
  switch (mode) {
    case 'demonstration':
      return {
        bandeau: 'Jeu fictif séparé · Aucune association avec les unités réelles',
        statut: ['EXEMPLES', 'FICTIFS'],
        repere: 'Unité fictive',
        badge: 'Exemple fictif · jeu séparé',
        titre: 'À chacun son parcours.',
        intro: 'Explorez les exemples fictifs pour tester les fiches métiers. Aucune offre réelle.',
        recherche: 'Ville, régiment ou métier',
        filtreFamille: 'Famille de métiers',
        toutesFamilles: 'Toutes les familles',
        aucunResultat: AUCUN_RESULTAT,
        mentionUnite:
          'Fiche fictive. Ni ces associations ni cette implantation ne constituent des offres réelles.',
        mentionMetier: 'Métier et associations fictifs, isolés des unités réelles.',
      };
    case 'documentaire':
      return {
        bandeau:
          'Aperçu documentaire provisoire · Visibilité locale, aucune autorisation de publication',
        statut: ['APERÇU', 'DOCUMENTAIRE'],
        repere: 'Unité documentaire',
        badge: 'Documentaire provisoire · non publiable',
        titre: 'Les unités du vivier.',
        intro:
          'Un aperçu des fiches de l’atelier 01. La sélection des neuf unités et les contenus définitifs restent à valider.',
        recherche: 'Ville, unité ou sigle',
        filtreFamille: 'Catégorie d’unité',
        toutesFamilles: 'Toutes les catégories',
        aucunResultat: AUCUN_RESULTAT,
        mentionUnite:
          'Cette fiche est visible pour le travail documentaire. Elle ne vaut ni sélection définitive ni autorisation de publication.',
        mentionMetier:
          'Les contenus présentés correspondent aux associations validées du catalogue.',
      };
    case 'publication':
      return {
        bandeau: publicationPrete
          ? 'Catalogue validé · Communes publiques uniquement'
          : 'Préparation web · Aucun contenu autorisé à publication',
        statut: ['PRÉPARATION', 'WEB'],
        repere: 'Unité validée',
        badge: 'Préparation de publication',
        titre: publicationPrete ? 'Les unités du catalogue.' : 'Catalogue en préparation',
        intro: publicationPrete
          ? 'Découvrez les unités et leurs métiers validés.'
          : 'Aucune unité n’est autorisée à publication dans cette préparation. Les contenus validés seront intégrés ultérieurement.',
        recherche: 'Ville, unité ou sigle',
        filtreFamille: 'Catégorie d’unité',
        toutesFamilles: 'Toutes les catégories',
        aucunResultat: 'La sélection et les contenus autorisés seront ajoutés après validation.',
        mentionUnite: 'Repère indicatif de la commune publique, sans détail d’emprise militaire.',
        mentionMetier:
          'Les contenus présentés correspondent aux associations validées du catalogue.',
      };
  }
}

export const REGIONS = [
  { code: '84', nom: 'Auvergne-Rhône-Alpes' },
  { code: '93', nom: "Provence-Alpes-Côte d'Azur" },
] as const;

export const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;

export const resumeResultats = (s: Statistiques, total: number): string =>
  `${pluriel(s.unites, 'unité')} sur ${total}`;

export const resumeCarte = (s: Statistiques): string =>
  `${s.localisees} avec repère · ${pluriel(s.reperes, 'point')} sur la carte${
    s.sansRepere ? ` · ${s.sansRepere} à confirmer` : ''
  }`;

export const annonceResultats = (s: Statistiques): string =>
  `${s.unites} unités dans la liste, ${s.localisees} avec repère, regroupées en ${s.reperes} points.`;

/** Nom d'un point de la carte : l'unité seule, ou le nombre d'unités qu'il regroupe. */
export const libellePoint = (mode: Catalogue['mode'], unites: Regiment[]): string => {
  const [premiere] = unites;
  if (unites.length === 1 && premiere) return premiere.nom;
  return `${unites.length} unités ${mode === 'demonstration' ? 'fictives' : 'documentaires'}`;
};
