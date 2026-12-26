import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { catalogue, lireMedia, mediasReferences } from '../vite/catalogue/plugin.ts';
import { selectionner } from '../vite/catalogue/selection.ts';
import { documentaire, publiable, source } from './fixtures.ts';

describe('démonstration', () => {
  test('conserve exactement le jeu fictif, sans les modèles documentaires', () => {
    const { presentation, ...attendu } = source();
    expect(presentation?.exemples).toHaveLength(3);
    expect(selectionner(source(), 'demo')).toEqual(attendu);
  });

  test('refuse un jeu contenant une donnée réelle', () => {
    expect(() => selectionner(documentaire(), 'demo')).toThrow(/exclusivement fictif/);
  });
});

test('le mode documentaire refuse le jeu fictif', () => {
  expect(() => selectionner(source(), 'documentaire')).toThrow(/distinct du jeu fictif/);
});

describe('publication', () => {
  const contenu = JSON.stringify(selectionner(publiable(), 'publication'));

  test('refuse le jeu fictif livré', () => {
    expect(() => selectionner(source(), 'publication')).toThrow(/DIFFUSION REFUSÉE/);
  });

  test.each([8, 10])('refuse une sélection de %i unités', (nombre) => {
    expect(() => selectionner(publiable(nombre), 'publication')).toThrow(/DIFFUSION REFUSÉE/);
  });

  test.each(['publication_autorisee', 'repereConfirme', 'actif'] as const)(
    'refuse une unité dont « %s » est faux',
    (champ) => {
      const data = publiable();
      Object.assign(data.regiments[0] ?? {}, { [champ]: false });
      expect(() => selectionner(data, 'publication')).toThrow(/DIFFUSION REFUSÉE/);
    },
  );

  test('ne retient que neuf unités et le lien validé', () => {
    const data = selectionner(publiable(), 'publication');
    expect(data.regiments).toHaveLength(9);
    expect(data.metiers.map((m) => m.id)).toEqual(['metier-valide']);
    expect(data.postes.map((p) => p.id)).toEqual(['lien-valide']);
    expect(data.presentation).toBeUndefined();
  });

  test('élimine physiquement notes et contenus non autorisés', () => {
    expect(contenu).toContain('Texte approuvé en mémoire.');
    expect(contenu).not.toMatch(/EXCLURE_|presentation-/);
  });

  test('exige un visa et un crédit pour chaque média', () => {
    const data = publiable();
    const [unite] = data.regiments;
    if (!unite) throw new Error('Unité absente');
    unite.photo = 'assets/images/photo.jpg';
    expect(() => selectionner(data, 'publication')).toThrow(/DIFFUSION REFUSÉE/);
    unite.photoAutorisee = true;
    expect(() => selectionner(data, 'publication')).toThrow(/Crédit/);
    unite.photoCredit = 'Service de communication';
    expect(() => selectionner(data, 'publication')).not.toThrow();
  });
});

describe('médias', () => {
  let dossier = '';
  const ecrire = (nom: string, contenu: string) =>
    writeFileSync(path.join(dossier, 'assets/images', nom), contenu);
  beforeAll(() => {
    dossier = mkdtempSync(path.join(tmpdir(), 'fe-medias-'));
    mkdirSync(path.join(dossier, 'assets/images'), { recursive: true });
    ecrire('neutre.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');
    ecrire('actif.svg', '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');
  });
  afterAll(() => rmSync(dossier, { recursive: true }));

  test('seuls les médias référencés sont publiés', () => {
    const data = source();
    expect(mediasReferences(data)).toEqual([]);
    Object.assign(data.regiments[0] ?? {}, { photo: 'assets/images/neutre.svg' });
    expect(mediasReferences(data)).toEqual(['assets/images/neutre.svg']);
  });

  test('un média absent, actif ou hors dossier est refusé', () => {
    expect(lireMedia(dossier, 'assets/images/neutre.svg').length).toBeGreaterThan(0);
    expect(() => lireMedia(dossier, 'assets/images/absent.png')).toThrow(/introuvable/);
    expect(() => lireMedia(dossier, 'assets/images/actif.svg')).toThrow(/SVG actif/);
    expect(() => lireMedia(path.join(dossier, 'assets/images'), '..')).toThrow(/hors du dossier/);
  });
});

test('un mode de compilation inconnu est refusé', () => {
  expect(() => catalogue({ dossier: 'data', mode: 'production' })).toThrow(/FE_MODE inconnu/);
});
