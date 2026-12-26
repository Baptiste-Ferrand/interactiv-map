import path from 'node:path';
import type { Metier, SourceData } from '../src/types/catalogue.ts';
import { chargerSource } from '../vite/catalogue/plugin.ts';

export const DOSSIER_DONNEES = path.resolve('data');

/** Jeu de démonstration livré, en copie modifiable. */
export const source = (): SourceData => structuredClone(donnees);
const donnees = chargerSource(DOSSIER_DONNEES);

/**
 * Jeux synthétiques, uniquement en mémoire : ils simulent la structure de données
 * réelles pour éprouver les modes documentaire et publication.
 */
export function documentaire(): SourceData {
  const data = source();
  data.config = {
    ...data.config,
    mode: 'documentaire',
    selectionRegiments: [],
    publicationPrete: false,
  };
  for (const r of data.regiments) {
    r.fictif = false;
    r.actif = false;
  }
  return { ...data, metiers: [], postes: [] };
}

const metierModele = (data: SourceData): Metier => {
  const [metier] = data.metiers;
  if (!metier) throw new Error('Aucun métier dans le jeu de démonstration');
  return metier;
};

export function publiable(nombre = 9): SourceData {
  const data = documentaire();
  data.regiments.forEach((r, i) => {
    if (i < nombre) {
      r.actif = true;
      r.publication_autorisee = true;
      r.texteCommunication = 'Texte approuvé en mémoire.';
      Object.assign(r, { notes: 'EXCLURE_NOTE_INTERNE' });
    } else r.nom = 'EXCLURE_UNITE_NON_SELECTIONNEE';
  });
  const selection = data.regiments.slice(0, nombre).map((r) => r.id);
  data.config.selectionRegiments = selection;

  const valide: Metier = {
    ...metierModele(source()),
    id: 'metier-valide',
    fictif: false,
    publication_autorisee: true,
    texteCommunication: 'Description approuvée.',
  };
  Object.assign(valide, { notes: 'EXCLURE_NOTE_METIER' });
  data.metiers = [
    valide,
    {
      ...valide,
      id: 'metier-interdit',
      publication_autorisee: false,
      titre: 'EXCLURE_METIER_INTERDIT',
    },
    { ...valide, id: 'metier-sans-lien', titre: 'EXCLURE_METIER_SANS_LIEN' },
  ];
  const lien = { fictif: false, actif: true, metier: valide.id };
  data.postes = [
    { ...lien, id: 'lien-valide', validee: true, regiment: selection[0] ?? '' },
    {
      ...lien,
      id: 'lien-interdit',
      validee: false,
      regiment: selection[1] ?? '',
      precision: 'EXCLURE_ASSOCIATION',
    },
  ];
  return data;
}
