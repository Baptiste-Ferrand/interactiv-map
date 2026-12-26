import { z } from 'zod';
import type {
  Association,
  Commune,
  Config,
  Geographie,
  Metier,
  Presentation,
  Regiment,
} from '../../src/types/catalogue.ts';

/**
 * Forme attendue des fichiers `data/*.json`. Les champs inconnus sont conservés
 * en démonstration et en documentaire ; la liste blanche de `selection.ts` les
 * élimine en publication.
 */

const texte = z.string().refine((v) => v.trim() !== '', 'texte requis');
const identifiant = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]*$/, 'identifiant invalide (minuscules, chiffres et tirets)');
const codeRegion = z.enum(['84', '93'], 'région hors périmètre (84 ou 93)');

/** Chemin local, sans remontée de dossier ; la chaîne vide signifie « aucun média ». */
const media = (dossier: 'images' | 'documents') =>
  z.string().refine((v) => {
    if (v === '') return true;
    return v.startsWith(`assets/${dossier}/`) && /^[a-zA-Z0-9_./-]+$/.test(v) && !v.includes('..');
  }, `média non local : chemin attendu sous assets/${dossier}/`);

const pdf = media('documents').refine(
  (v) => v === '' || v.toLowerCase().endsWith('.pdf'),
  'document PDF attendu',
);

const entite = { id: identifiant, actif: z.boolean(), fictif: z.boolean() };

export const configSchema: z.ZodType<Config> = z.looseObject({
  mode: z.enum(['demonstration', 'documentaire', 'publication'], 'mode de consultation inconnu'),
  publicationPrete: z.boolean(),
  selectionRegiments: z.array(z.string()),
  version: z.string().optional(),
  titre: z.string().optional(),
});

export const regimentSchema: z.ZodType<Regiment> = z.looseObject({
  ...entite,
  nom: texte,
  sigle: texte,
  presentation: texte,
  region: codeRegion,
  departement: z.string(),
  commune: z.string(),
  repereConfirme: z.boolean(),
  publication_autorisee: z.boolean().optional(),
  categorie: z.string().optional(),
  communeNom: z.string().optional(),
  localiteSource: z.string().optional(),
  photo: media('images').optional(),
  insigne: media('images').optional(),
  photoCredit: z.string().optional(),
  insigneCredit: z.string().optional(),
  photoAutorisee: z.boolean().optional(),
  insigneAutorise: z.boolean().optional(),
  texteCommunication: z.string().nullish(),
  sourceUrl: z
    .string()
    .refine((v) => v === '' || v.startsWith('https://'), 'source non HTTPS')
    .optional(),
  dateVerification: z.string().optional(),
  motifSansRepere: z.string().optional(),
  filiere: z.string().optional(),
});

const fiche = { titre: texte, famille: texte, accroche: texte, description: texte };

export const metierSchema: z.ZodType<Metier> = z.looseObject({
  ...entite,
  ...fiche,
  activites: z.array(z.string()),
  qualites: z.array(z.string()),
  formation: z.string().optional(),
  conditionsAcces: z.string().optional(),
  publication_autorisee: z.boolean().optional(),
  photo: media('images').optional(),
  pdf: pdf.optional(),
  photoCredit: z.string().optional(),
  pdfCredit: z.string().optional(),
  photoAutorisee: z.boolean().optional(),
  pdfAutorise: z.boolean().optional(),
  texteCommunication: z.string().nullish(),
});

export const associationSchema: z.ZodType<Association> = z.looseObject({
  ...entite,
  regiment: z.string(),
  metier: z.string(),
  validee: z.boolean().optional(),
  precision: z.string().optional(),
  texteCommunication: z.string().nullish(),
});

export const presentationSchema: z.ZodType<Presentation> = z.looseObject({
  exemples: z.array(
    z.looseObject({
      ...fiche,
      id: z.string().regex(/^presentation-[a-z0-9-]+$/, 'identifiant de présentation invalide'),
      photo: z.literal('', 'les exemples utilisent les emplacements neutres').optional(),
      pdf: z.literal('', 'les exemples utilisent les emplacements neutres').optional(),
    }),
  ),
});

const lonLat = z.tuple([z.number(), z.number()]);

const communeSchema: z.ZodType<Commune> = z.looseObject({
  code: z.string().regex(/^\d[0-9AB]\d{3}$/, 'code INSEE textuel sur cinq caractères attendu'),
  nom: texte,
  departement: z.string(),
  region: codeRegion,
  coordonnees: lonLat,
  precision: z.string().optional(),
});

/** Les contours sont contrôlés dans leur structure, pas sommet par sommet. */
const contours = z.custom<GeoJSON.Polygon | GeoJSON.MultiPolygon>((v) => {
  if (typeof v !== 'object' || v === null || !('type' in v) || !('coordinates' in v)) return false;
  return (
    (v.type === 'Polygon' || v.type === 'MultiPolygon') &&
    Array.isArray(v.coordinates) &&
    v.coordinates.length > 0
  );
}, 'géométrie Polygon ou MultiPolygon attendue');

const collection = <P extends z.ZodType>(properties: P) =>
  z.object({
    type: z.literal('FeatureCollection'),
    features: z.array(z.object({ type: z.literal('Feature'), properties, geometry: contours })),
  });

export const geographieSchema: z.ZodType<Geographie> = z.object({
  source: z.record(z.string(), z.union([z.string(), z.number()])),
  regions: collection(z.object({ code: codeRegion, nom: texte })),
  departements: collection(
    z.object({ code: z.string(), nom: texte, region: codeRegion, etiquette: lonLat }),
  ),
  villes: z.array(communeSchema),
  communes: z.array(communeSchema),
});
