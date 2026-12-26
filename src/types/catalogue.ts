/** Types du catalogue FOR ENGAGEMENT. Les noms de champs sont ceux des fichiers `data/*.json`. */

export type Mode = 'demonstration' | 'documentaire' | 'publication';

/** Codes INSEE des deux régions couvertes. */
export type CodeRegion = '84' | '93';

export interface Config {
  mode: Mode;
  publicationPrete: boolean;
  /** Identifiants des unités affichées, dans l'ordre de la liste. */
  selectionRegiments: string[];
  version?: string;
  titre?: string;
}

interface Entite {
  id: string;
  actif: boolean;
  fictif: boolean;
}

/** Unité. « Regiment » est le nom technique historique de la table. */
export interface Regiment extends Entite {
  nom: string;
  sigle: string;
  presentation: string;
  region: CodeRegion;
  departement: string;
  /** Code INSEE de la commune servant de repère sur la carte. */
  commune: string;
  repereConfirme: boolean;
  publication_autorisee?: boolean;
  categorie?: string;
  communeNom?: string;
  localiteSource?: string;
  photo?: string;
  insigne?: string;
  photoCredit?: string;
  insigneCredit?: string;
  photoAutorisee?: boolean;
  insigneAutorise?: boolean;
  texteCommunication?: string | null;
  sourceUrl?: string;
  dateVerification?: string;
  motifSansRepere?: string;
  filiere?: string;
}

/** Champs communs aux métiers et aux modèles de présentation. */
export interface FicheMetier {
  id: string;
  titre: string;
  famille: string;
  accroche: string;
  description: string;
  photo?: string;
  pdf?: string;
}

export interface Metier extends Entite, FicheMetier {
  activites: string[];
  qualites: string[];
  formation?: string;
  conditionsAcces?: string;
  publication_autorisee?: boolean;
  photoCredit?: string;
  pdfCredit?: string;
  photoAutorisee?: boolean;
  pdfAutorise?: boolean;
  texteCommunication?: string | null;
}

/** Lien unité ↔ métier (et non un nombre de postes ouverts). */
export interface Association extends Entite {
  regiment: string;
  metier: string;
  validee?: boolean;
  precision?: string;
  texteCommunication?: string | null;
}

/** Modèles graphiques du mode documentaire : jamais des métiers réels. */
export interface Presentation {
  exemples: FicheMetier[];
}

/** Coordonnées GeoJSON : [longitude, latitude]. */
export type LonLat = [number, number];

export interface Commune {
  code: string;
  nom: string;
  departement: string;
  region: CodeRegion;
  coordonnees: LonLat;
  precision?: string;
}

export type RegionProperties = { code: CodeRegion; nom: string };
export type DepartementProperties = {
  code: string;
  nom: string;
  region: CodeRegion;
  etiquette: LonLat;
};

type Contours = GeoJSON.Polygon | GeoJSON.MultiPolygon;

export interface Geographie {
  source: Record<string, string | number>;
  regions: GeoJSON.FeatureCollection<Contours, RegionProperties>;
  departements: GeoJSON.FeatureCollection<Contours, DepartementProperties>;
  /** Villes repères du fond de carte, sans lien avec les unités. */
  villes: Commune[];
  /** Communes servant de repère à au moins une unité. */
  communes: Commune[];
}

export interface CatalogueData {
  config: Config;
  regiments: Regiment[];
  metiers: Metier[];
  postes: Association[];
  presentation?: Presentation;
}

export interface SourceData extends CatalogueData {
  geographie: Geographie;
}
