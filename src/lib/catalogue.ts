import type {
  Association,
  CatalogueData,
  CodeRegion,
  Commune,
  FicheMetier,
  Geographie,
  Metier,
  Mode,
  Regiment,
} from '../types/catalogue';

export interface Filtres {
  query: string;
  region: string;
  famille: string;
}

/** Métier rattaché à une unité par une association affichable. */
export interface LienMetier {
  association: Association;
  metier: Metier;
}

/** Modèle graphique affiché, en mode documentaire, faute d'association validée. */
export interface LienPresentation {
  association: null;
  metier: FicheMetier;
}

export type Lien = LienMetier | LienPresentation;

export interface Statistiques {
  unites: number;
  localisees: number;
  reperes: number;
  sansRepere: number;
}

export interface Lieu {
  code: string | null;
  nom: string;
  region: CodeRegion;
  departement: string;
}

export interface Catalogue {
  mode: Mode;
  publicationPrete: boolean;
  geographie: Geographie;
  /** Unités consultables dans le mode courant, dans l'ordre d'affichage. */
  unites: Regiment[];
  metiers: Metier[];
  /** Valeurs du second filtre : familles de métiers, ou catégories d'unités hors démonstration. */
  familles: string[];
  unite(id: string): Regiment | undefined;
  commune(code: string): Commune | undefined;
  lieu(unite: Regiment): Lieu;
  localisable(unite: Regiment): boolean;
  metiersDe(id: string): LienMetier[];
  liensAffiches(id: string): Lien[];
  autresUnitesProposant(metierId: string, uniteId: string): Regiment[];
  filtrer(filtres: Partial<Filtres>): Regiment[];
  grouper(unites: Regiment[]): Map<string, Regiment[]>;
  statistiques(unites: Regiment[]): Statistiques;
}

/** Minuscules sans accents, pour comparer des saisies à des libellés. */
export const normaliser = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Construit le modèle de consultation. Les données ont été validées à la compilation. */
export function creerCatalogue(data: CatalogueData, geographie: Geographie): Catalogue {
  const { config, regiments, metiers, postes, presentation } = data;
  const { mode, publicationPrete } = config;
  const demo = mode === 'demonstration';

  const unitesParId = new Map(regiments.map((r) => [r.id, r]));
  const metiersParId = new Map(metiers.map((m) => [m.id, m]));
  const communes = new Map(geographie.communes.map((c) => [c.code, { ...c }]));
  // Pour une unité réelle, le libellé de son référentiel prime sur celui du fond de carte.
  for (const r of regiments) {
    const commune = communes.get(r.commune);
    if (!r.fictif && r.communeNom && commune) commune.nom = r.communeNom;
  }

  const localisable = (r: Regiment) => r.repereConfirme && communes.has(r.commune);

  const consultable = (r: Regiment) =>
    r.actif && (demo || (r.publication_autorisee === true && localisable(r) && publicationPrete));

  const unites =
    mode === 'documentaire'
      ? [...regiments]
      : config.selectionRegiments
          .map((id) => unitesParId.get(id))
          .filter((r): r is Regiment => r !== undefined && consultable(r));

  const lieu = (r: Regiment): Lieu =>
    communes.get(r.commune) ?? {
      code: null,
      nom: r.communeNom || r.localiteSource || 'Commune à confirmer',
      region: r.region,
      departement: r.departement,
    };

  const liens = new Map<string, LienMetier[]>();
  for (const association of postes) {
    const metier = metiersParId.get(association.metier);
    if (!metier?.actif || !association.actif) continue;
    if (!demo && association.validee !== true) continue;
    if (mode === 'publication' && metier.publication_autorisee !== true) continue;
    const existants = liens.get(association.regiment) ?? [];
    liens.set(association.regiment, [...existants, { association, metier }]);
  }
  const metiersDe = (id: string) => liens.get(id) ?? [];

  const exemples: LienPresentation[] =
    mode === 'documentaire'
      ? (presentation?.exemples ?? []).map((metier) => ({ association: null, metier }))
      : [];

  const liensAffiches = (id: string): Lien[] => {
    const reels = metiersDe(id);
    return reels.length > 0 || !unitesParId.has(id) ? reels : exemples;
  };

  const valeursFamille = (r: Regiment): string[] =>
    demo ? metiersDe(r.id).map((l) => l.metier.famille) : r.categorie ? [r.categorie] : [];

  const familles = [...new Set(unites.flatMap(valeursFamille))].sort((a, b) =>
    a.localeCompare(b, 'fr'),
  );

  const index = new Map(
    unites.map((r) => [
      r.id,
      normaliser(
        [
          r.nom,
          r.sigle,
          lieu(r).nom,
          r.localiteSource ?? '',
          r.departement,
          ...metiersDe(r.id).map((l) => l.metier.titre),
        ].join(' '),
      ),
    ]),
  );

  const filtrer = ({ query = '', region = '', famille = '' }: Partial<Filtres>) => {
    const recherche = normaliser(query).trim();
    return unites.filter(
      (r) =>
        (!region || r.region === region) &&
        (!famille || valeursFamille(r).includes(famille)) &&
        (!recherche || index.get(r.id)?.includes(recherche)),
    );
  };

  const grouper = (rows: Regiment[]) => {
    const groupes = new Map<string, Regiment[]>();
    for (const r of rows.filter(localisable))
      groupes.set(r.commune, [...(groupes.get(r.commune) ?? []), r]);
    return groupes;
  };

  const statistiques = (rows: Regiment[]): Statistiques => {
    const localisees = rows.filter(localisable).length;
    return {
      unites: rows.length,
      localisees,
      reperes: grouper(rows).size,
      sansRepere: rows.length - localisees,
    };
  };

  return {
    mode,
    publicationPrete,
    geographie,
    unites,
    metiers,
    familles,
    unite: (id) => unites.find((r) => r.id === id),
    commune: (code) => communes.get(code),
    lieu,
    localisable,
    metiersDe,
    liensAffiches,
    autresUnitesProposant: (metierId, uniteId) =>
      unites.filter(
        (r) => r.id !== uniteId && metiersDe(r.id).some((l) => l.metier.id === metierId),
      ),
    filtrer,
    grouper,
    statistiques,
  };
}
