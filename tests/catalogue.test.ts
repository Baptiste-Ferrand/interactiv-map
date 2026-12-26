import { describe, expect, test } from 'vitest';
import { creerCatalogue } from '../src/lib/catalogue.ts';
import type { SourceData } from '../src/types/catalogue.ts';
import { type ModeBuild, selectionner } from '../vite/catalogue/selection.ts';
import { documentaire, publiable, source } from './fixtures.ts';

const modele = (data: SourceData, mode: ModeBuild) => {
  const { geographie, ...tables } = selectionner(data, mode);
  return creerCatalogue(tables, geographie);
};
const demo = modele(source(), 'demo');

describe('jeu de démonstration', () => {
  test('21 unités, chacune avec ses trois métiers', () => {
    expect(demo.unites).toHaveLength(21);
    for (const r of demo.unites)
      expect(demo.metiersDe(r.id).map((l) => l.metier.titre)).toEqual([
        'Cuisinier',
        'Mécanicien',
        'Autre métier de démonstration',
      ]);
  });

  test('trois communes regroupent deux unités', () => {
    const partagees = [...demo.grouper(demo.unites)].filter(([, unites]) => unites.length > 1);
    expect(partagees.map(([code]) => code)).toEqual(['01032', '38524', '83082']);
  });

  test.each([
    ['', 21, 18],
    ['84', 10, 8],
    ['93', 11, 10],
  ])('région « %s » : %i unités sur %i points', (region, unites, reperes) => {
    expect(demo.statistiques(demo.filtrer({ region }))).toEqual({
      unites,
      localisees: unites,
      reperes,
      sansRepere: 0,
    });
  });

  test.each([
    [{ query: 'Beligneux', region: '84', famille: 'Technique' }, 2],
    [{ query: 'Beligneux', region: '93' }, 0],
    [{ query: 'Unité fictive 01', famille: 'Soutien' }, 1],
    [{ query: '  HYERES ' }, 1],
    [{ query: 'Mecanicien' }, 21],
    [{ query: 'demo 07' }, 1],
    [{ famille: 'Famille inexistante' }, 0],
  ])('recherche %o : %i résultat(s)', (filtres, attendu) => {
    expect(demo.filtrer(filtres)).toHaveLength(attendu);
  });
});

describe('mode documentaire', () => {
  test('affiche les modèles faute d’association validée', () => {
    const catalogue = modele(documentaire(), 'documentaire');
    expect(catalogue.unites).toHaveLength(21);
    for (const { id } of catalogue.unites) {
      expect(catalogue.metiersDe(id)).toEqual([]);
      expect(catalogue.liensAffiches(id).map((l) => l.association)).toEqual([null, null, null]);
    }
  });

  test('une association validée remplace les modèles', () => {
    const data = publiable();
    const catalogue = modele(data, 'documentaire');
    const [premiere, deuxieme] = catalogue.unites;
    expect(catalogue.liensAffiches(premiere?.id ?? '').map((l) => l.metier.id)).toEqual([
      'metier-valide',
    ]);
    expect(catalogue.liensAffiches(deuxieme?.id ?? '')).toHaveLength(3);
  });
});

test('mode publication : neuf unités, sans aucun modèle', () => {
  const catalogue = modele(publiable(), 'publication');
  expect(catalogue.unites).toHaveLength(9);
  expect(catalogue.liensAffiches(catalogue.unites[1]?.id ?? '')).toEqual([]);
});

test('une unité sans repère reste dans la liste, sans point sur la carte', () => {
  const data = documentaire();
  Object.assign(data.regiments[0] ?? {}, { repereConfirme: false });
  const catalogue = modele(data, 'documentaire');
  expect(catalogue.statistiques(catalogue.unites)).toMatchObject({ unites: 21, sansRepere: 1 });
});
